import {SpanKind, SpanStatusCode, trace} from '@opentelemetry/api';
import {BasicTracerProvider, InMemorySpanExporter, SimpleSpanProcessor} from '@opentelemetry/sdk-trace-base';
import assert from 'node:assert/strict';
import {EventEmitter, once} from 'node:events';
import type {AddressInfo} from 'node:net';
import test, {type TestContext} from 'node:test';
import {setImmediate} from 'node:timers/promises';
import express, {type Application} from 'express';
import {config} from '../src/config';
import {ContactHandler} from '../src/controller/contact-handler';
import {createContactSubmission, type SubmitContact} from '../src/model/contact/contact-submission';
import {createEnquirySender} from '../src/model/contact/mail';
import {SubmissionAttempts} from '../src/model/contact/submission-attempts';
import {TurnstileVerifier} from '../src/model/contact/turnstile';
import {setupContactRoutes} from '../src/routes/contactRouter';
import {setupStatusRoutes} from '../src/routes/status-router';

async function startContactServer(t: TestContext, app: Application, submit: SubmitContact) {
    const exporter = new InMemorySpanExporter();
    const provider = new BasicTracerProvider({spanProcessors: [new SimpleSpanProcessor(exporter)]});
    assert.ok(trace.setGlobalTracerProvider(provider));
    setupContactRoutes(app, new ContactHandler(submit));
    const server = app.listen(0);
    t.after(async () => {
        await new Promise<void>((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
        trace.disable();
        await provider.shutdown();
    });
    await once(server, 'listening');
    const {port} = server.address() as AddressInfo;
    return {endpoint: `http://localhost:${port}${config.route.servicePrefix}/send/message`, exporter};
}

test('HTTP-03 serves liveness at the configured service prefix', async t => {
    const app = express();
    const servicePrefix = config.route.servicePrefix;
    config.route.servicePrefix = '/contact-probe';
    try {
        setupStatusRoutes(app);
    } finally {
        config.route.servicePrefix = servicePrefix;
    }

    const {endpoint, exporter} = await startContactServer(t, app, async () => {
        assert.fail('Liveness must not submit an enquiry');
    });
    const response = await fetch(new URL('/contact-probe/status', endpoint));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), {status: 'ok'});
    assert.equal((await fetch(new URL('/status', endpoint))).status, 404);
    assert.equal(exporter.getFinishedSpans().length, 0);
});

test('HTTP-01 maps submission outcomes to controlled responses and ordered trace events', async t => {
    const origin = 'poppyandfern.example';
    const validatorCalls: string[] = [];
    const redeemedTokens = new Set<string>();
    const verifier = new TurnstileVerifier({secret: 'test-secret'}, async (_url, init) => {
        validatorCalls.push('turnstile');
        const token = (init?.body as URLSearchParams).get('response');
        assert.ok(token);
        if (token === 'expired-token' || redeemedTokens.has(token)) {
            return Response.json({success: false, 'error-codes': ['timeout-or-duplicate']});
        }
        redeemedTokens.add(token);
        return Response.json({success: token !== 'rejected-token', hostname: origin});
    });
    const send = createEnquirySender({
        endPoint: 'https://api.brevo.com/v3/smtp/email', apiKey: 'test-key', senderEmail: 'contact@example.com',
        adminEmail: 'admin@example.com', categoryRecipients: '{}',
    }, async (_url, init) => {
        validatorCalls.push('brevo');
        const {params} = JSON.parse(String(init?.body));
        if (params.message === 'Time out') return new Response(null, {status: 504});
        if (params.message === 'Reject email') return Response.json({message: 'Private provider error'}, {status: 401});
        return Response.json({messageId: 'message-id'}, {status: 201});
    });
    const attempts = new SubmissionAttempts(':memory:');
    const submit = createContactSubmission([origin], verifier, send, {
        claim(enquiry, token) {
            if (enquiry.message === 'Storage failure') throw new Error('Private storage error');
            return attempts.claim(enquiry, token);
        },
        hasToken: token => attempts.hasToken(token),
    });
    const {endpoint, exporter} = await startContactServer(t, express(), submit);
    t.after(() => attempts.close());
    const payload = {
        fields: {name: 'Jane', email: 'jane@example.com', message: 'Hello'},
        origin,
        category: '',
    };

    function checkObservation(status: number, stages: string[], reason?: string): void {
        const span = exporter.getFinishedSpans().at(-1);
        assert.ok(span);
        assert.equal(span.name, `POST ${new URL(endpoint).pathname}`);
        assert.equal(span.kind, SpanKind.SERVER);
        assert.equal(span.attributes['http.response.status_code'], status);
        assert.equal(span.status.code, status >= 400 ? SpanStatusCode.ERROR : SpanStatusCode.OK);
        assert.deepEqual(span.events.map(event => event.name), [
            'contact.api.received',
            ...stages,
            status >= 400 ? 'contact.api.failed' : 'contact.api.succeeded',
        ]);
        if (reason) {
            if (status !== 500) {
                assert.ok(span.events.slice(1, -1).some(event => event.attributes?.['contact.error.code'] === reason));
            }
            assert.equal(span.events.at(-1)?.attributes?.['contact.error.code'], reason);
        }
    }

    for (const [body, contentType, status, reason, encoding] of [
        ['{', 'application/json', 400, 'invalid-payload'],
        [JSON.stringify({...payload, ignored: 'x'.repeat(32 * 1024)}), 'application/json', 413, 'payload-too-large'],
        [JSON.stringify(payload), 'text/plain', 415, 'unsupported-media-type'],
        [JSON.stringify(payload), 'application/json', 415, 'unsupported-encoding', 'gzip'],
        [JSON.stringify(payload), 'application/json', 400, 'missing-cloudflare-token'],
        [JSON.stringify({...payload, turnstileToken: 'x'.repeat(2049)}), 'application/json', 400, 'invalid-cloudflare-token'],
    ] as const) {
        const headers = new Headers({'Content-Type': contentType});
        if (encoding) headers.set('Content-Encoding', encoding);
        const response = await fetch(endpoint, {
            method: 'POST', headers, body,
        });
        assert.equal(response.status, status);
        assert.equal(typeof (await response.json()).error, 'string');
        checkObservation(status, ['contact.validation.failed'], reason);
    }
    assert.deepEqual(validatorCalls, []);

    for (const [token, message, status, reason, stages, providerStatus] of [
        ['rejected-token', 'Hello', 403, 'cloudflare-rejected', ['contact.turnstile.failed']],
        ['expired-token', 'Hello', 403, 'cloudflare-rejected', ['contact.turnstile.failed']],
        ['valid-token', 'Hello', 200, undefined, ['contact.turnstile.succeeded', 'contact.email.requested', 'contact.email.accepted'], 201],
        ['valid-token', 'Hello', 403, 'cloudflare-rejected', ['contact.turnstile.failed', 'contact.duplicate.detected']],
        ['second-token', 'Hello', 409, 'duplicate-submission', ['contact.turnstile.succeeded', 'contact.duplicate.detected']],
        ['timeout-token', 'Time out', 504, 'send-outcome-unknown', ['contact.turnstile.succeeded', 'contact.email.requested', 'contact.email.failed'], 504],
        ['rejected-email-token', 'Reject email', 502, 'send-failed', ['contact.turnstile.succeeded', 'contact.email.requested', 'contact.email.failed'], 401],
        ['storage-error-token', 'Storage failure', 500, 'internal-error', ['contact.turnstile.succeeded']],
    ] as const) {
        const response = await fetch(endpoint, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({...payload, fields: {...payload.fields, message}, turnstileToken: token}),
        });
        assert.equal(response.status, status);
        const body = await response.json();
        if (status === 200) assert.deepEqual(body, {status: 'ok'});
        else if (status === 500) assert.deepEqual(body, {error: 'Unable to process request'});
        else if (status === 502) {
            assert.deepEqual(body, {error: 'Email provider did not confirm acceptance', reason});
        } else assert.equal(body.reason, reason);
        checkObservation(status, ['contact.validation.succeeded', 'contact.turnstile.requested', ...stages], reason);
        const outcome = exporter.getFinishedSpans().at(-1)?.events.at(-2);
        assert.equal(outcome?.attributes?.['contact.email.provider.http.status_code'], providerStatus);
    }
    assert.deepEqual(validatorCalls, [
        'turnstile', 'turnstile', 'turnstile', 'brevo', 'turnstile', 'turnstile', 'turnstile', 'brevo',
        'turnstile', 'brevo', 'turnstile',
    ]);
    const spans = exporter.getFinishedSpans();
    assert.equal(spans.length, 14);
    assert.equal(new Set(spans.map(span => span.spanContext().traceId)).size, spans.length);
    const telemetry = JSON.stringify(spans.map(({attributes, events}) => ({attributes, events})));
    for (const privateValue of [
        'jane@example.com', 'Jane', 'Hello', 'valid-token', 'test-secret', 'test-key',
        'Private provider error', 'Private storage error',
    ]) {
        assert.ok(!telemetry.includes(privateValue));
    }
});

test('HTTP-02 waits for Brevo acceptance and records the outcome after a client disconnects', {timeout: 5000}, async t => {
    const origin = 'poppyandfern.example';
    const events = new EventEmitter();
    const app = express();
    let responsesFinished = 0;
    app.use((_req, res, next) => {
        res.once('finish', () => { responsesFinished++; });
        res.once('close', () => {
            if (!res.writableFinished) events.emit('client-disconnected');
        });
        next();
    });

    const send = createEnquirySender({
        endPoint: 'https://api.brevo.com/v3/smtp/email', apiKey: 'test-key', senderEmail: 'contact@example.com',
        adminEmail: 'admin@example.com', categoryRecipients: '{}',
    }, async () => {
        const accepted = once(events, 'brevo-accepted');
        events.emit('brevo-requested');
        await accepted;
        return Response.json({messageId: 'message-id'}, {status: 201});
    });
    const attempts = new SubmissionAttempts(':memory:');
    const submit = createContactSubmission([origin], {verify: async () => {}}, send, attempts);
    const {endpoint, exporter} = await startContactServer(t, app, submit);
    t.after(() => attempts.close());

    function sendForm(token: string, message: string, signal?: AbortSignal): Promise<Response> {
        return fetch(endpoint, {
            method: 'POST', headers: {'Content-Type': 'application/json'}, signal,
            body: JSON.stringify({
                fields: {name: 'Jane', email: 'jane@example.com', message},
                origin, category: '', turnstileToken: token,
            }),
        });
    }

    try {
        const firstRequested = once(events, 'brevo-requested');
        const firstResponse = sendForm('first-token', 'First enquiry');
        await firstRequested;
        await setImmediate();
        assert.equal(responsesFinished, 0);
        assert.equal(exporter.getFinishedSpans().length, 0);
        events.emit('brevo-accepted');
        const response = await firstResponse;
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), {status: 'ok'});

        const secondRequested = once(events, 'brevo-requested');
        const disconnected = once(events, 'client-disconnected');
        const abort = new AbortController();
        const secondResponse = sendForm('second-token', 'Second enquiry', abort.signal);
        await secondRequested;
        abort.abort();
        await assert.rejects(secondResponse, {name: 'AbortError'});
        await disconnected;
        assert.equal(exporter.getFinishedSpans().length, 1);
        events.emit('brevo-accepted');
        await setImmediate();

        const [success, interrupted] = exporter.getFinishedSpans();
        assert.deepEqual(success.events.slice(-2).map(event => event.name),
            ['contact.email.accepted', 'contact.api.succeeded']);
        assert.deepEqual(interrupted.events.slice(-2).map(event => event.name),
            ['contact.email.accepted', 'contact.api.failed']);
        assert.equal(interrupted.events.at(-1)?.attributes?.['contact.error.code'], 'client-disconnected');
        assert.equal(interrupted.attributes['http.response.status_code'], undefined);
        assert.equal(responsesFinished, 1);
    } finally {
        events.emit('brevo-accepted');
    }
});
