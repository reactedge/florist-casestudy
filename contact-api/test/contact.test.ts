import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {createContactSubmission} from '../src/model/contact/contact-submission';
import {createEnquirySender} from '../src/model/contact/mail';
import {SubmissionAttempts} from '../src/model/contact/submission-attempts';
import {TurnstileVerifier} from '../src/model/contact/turnstile';
import type {Enquiry} from '../src/model/contact/types';

const origin = 'poppyandfern.example';
const allowAttempt = {claim: () => true, hasToken: () => false};
const acceptTurnstile = {verify: async () => {}};
const payload = {
    origin,
    category: 'availability',
    fields: {name: '<b>Jane</b>', email: 'jane@example.com', message: 'Hello<script>ignore</script>\r\n<b>there</b>'},
    turnstileToken: 'widget-token',
};

test('SUB-01 cleans the enquiry and verifies Turnstile before sending email', async () => {
    const events: string[] = [];
    const sent: Enquiry[] = [];
    const submit = createContactSubmission([origin], {
        async verify(token, hostname) {
            assert.deepEqual([token, hostname], ['widget-token', origin]);
            events.push('verify');
        },
    }, async enquiry => {
        events.push('mail');
        sent.push(enquiry);
    }, allowAttempt);
    await submit(payload);

    assert.deepEqual(events, ['verify', 'mail']);
    assert.deepEqual(sent, [{
        origin,
        category: 'availability',
        name: 'Jane',
        email: 'jane@example.com',
        message: 'Hello\nthere',
    }]);
});

test('SUB-02 rejects disallowed origins, invalid fields and categories before external calls', async () => {
    const submit = createContactSubmission([origin], {verify: async () => assert.fail('Unexpected verification')},
        async () => assert.fail('Unexpected email'), allowAttempt);
    await assert.rejects(submit({...payload, origin: 'other.example.com'}),
        {status: 403, code: 'forbidden-origin'});
    await assert.rejects(submit({...payload, category: 'unknown'}),
        {status: 400, code: 'invalid-category'});
    await assert.rejects(submit({...payload, fields: {...payload.fields, name: '<b></b>'}}),
        {status: 400, code: 'missing-fields'});
    for (const requiredField of ['name', 'email', 'message']) {
        const fields: Record<string, string> = {...payload.fields};
        delete fields[requiredField];
        await assert.rejects(submit({...payload, fields}), {status: 400, code: 'missing-fields'}, requiredField);
    }
    await assert.rejects(submit({...payload, fields: {...payload.fields, email: 'jane@example.com\r\nBcc: fake@example.com'}}),
        {status: 400, code: 'invalid-email'});
    await assert.rejects(submit({...payload, fields: {...payload.fields, message: 'é'.repeat(1001)}}),
        {status: 400, code: 'message-too-long'});
    await assert.rejects(submit({...payload, fields: {...payload.fields, another: 42}}),
        {status: 400, code: 'invalid-payload'});
});

test('SUB-03 accepts an empty category and a message at the byte limit', async () => {
    const message = 'é'.repeat(1000);
    const sent: Enquiry[] = [];
    const submit = createContactSubmission([origin], acceptTurnstile,
        async enquiry => { sent.push(enquiry); }, allowAttempt);
    await submit({...payload, category: '', fields: {...payload.fields, message}});
    assert.equal(sent[0].message, message);
    assert.equal(sent[0].category, '');
});

test('SUB-04 suppresses a concurrent duplicate while a distinct enquiry completes', async t => {
    const attempts = new SubmissionAttempts(':memory:');
    t.after(() => attempts.close());
    const sent: string[] = [];
    let markStarted!: () => void;
    const firstStarted = new Promise<void>(resolve => { markStarted = resolve; });
    let acceptFirst!: () => void;
    const firstAccepted = new Promise<void>(resolve => { acceptFirst = resolve; });
    const submit = createContactSubmission([origin], acceptTurnstile, async ({message}) => {
        sent.push(message);
        if (sent.length === 1) {
            markStarted();
            await firstAccepted;
        }
    }, attempts);
    const first = submit(payload);
    await firstStarted;
    try {
        await assert.rejects(submit({...payload, turnstileToken: 'fresh-token'}),
            {status: 409, code: 'duplicate-submission'});
        await assert.rejects(submit({...payload, fields: {...payload.fields, message: 'Token reused'}}),
            {status: 409, code: 'duplicate-submission'});
        await submit({...payload, turnstileToken: 'independent-token',
            fields: {...payload.fields, message: 'Independent enquiry'}});
        assert.deepEqual(sent, ['Hello\nthere', 'Independent enquiry']);
    } finally {
        acceptFirst();
        await first;
    }
});

test('SUB-05 persists a timed-out attempt across connections and a restart', async t => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'contact-attempts-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const file = path.join(directory, 'attempts.sqlite');
    const attempts = new SubmissionAttempts(file);
    const concurrentConnection = new SubmissionAttempts(file);
    let requests = 0;
    const send = createEnquirySender({
        endPoint: 'https://api.brevo.com/v3/smtp/email', apiKey: 'test-key', senderEmail: 'contact@example.com',
        adminEmail: 'admin@example.com', categoryRecipients: '{}',
    }, async () => {
        requests++;
        throw new DOMException('Timed out', 'TimeoutError');
    });
    const submit = createContactSubmission([origin], acceptTurnstile, send, attempts);
    try {
        await assert.rejects(submit(payload), {status: 504, code: 'send-outcome-unknown'});
        const concurrentSubmit = createContactSubmission([origin], acceptTurnstile, send, concurrentConnection);
        await assert.rejects(concurrentSubmit({...payload, turnstileToken: 'fresh-token'}),
            {status: 409, code: 'duplicate-submission'});
    } finally {
        attempts.close();
        concurrentConnection.close();
    }
    const restartedAttempts = new SubmissionAttempts(file);
    try {
        const restarted = createContactSubmission([origin], acceptTurnstile, send, restartedAttempts);
        await assert.rejects(restarted({...payload, turnstileToken: 'another-token'}),
            {status: 409, code: 'duplicate-submission'});
        assert.equal(requests, 1);
    } finally {
        restartedAttempts.close();
    }
});

test('SUB-06 requires a token regardless of legacy client flags and checks the verified hostname', async () => {
    let attempts = 0;
    const verifier = new TurnstileVerifier({secret: 'test-secret'}, async (url, options) => {
        attempts++;
        assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
        assert.equal(options?.method, 'POST');
        assert.deepEqual(Object.fromEntries(options?.body as URLSearchParams), {
            secret: 'test-secret', response: 'widget-token',
        });
        return Response.json({success: true, hostname: origin});
    });
    let messages = 0;
    const submit = createContactSubmission([origin, 'other.example.com'], verifier, async () => { messages++; }, allowAttempt);
    await assert.rejects(submit({...payload, turnstileToken: null, cloudflareEnabled: false}),
        {status: 400, code: 'missing-cloudflare-token'});
    assert.equal(attempts, 0);
    await assert.rejects(submit({...payload, origin: 'other.example.com'}),
        {status: 403, code: 'cloudflare-rejected', details: {errors: ['hostname-mismatch']}});
    await submit(payload);
    assert.equal(messages, 1);
});

test('SUB-07 distinguishes a rejected challenge from a verification outage', async () => {
    const rejected = new TurnstileVerifier({secret: 'test-secret'}, async () =>
        Response.json({success: false, 'error-codes': ['timeout-or-duplicate', 'unexpected-details']}));
    await assert.rejects(rejected.verify('widget-token', origin),
        {status: 403, code: 'cloudflare-rejected', details: {errors: ['timeout-or-duplicate']}});
    const unavailable = new TurnstileVerifier({secret: 'test-secret'}, async () => {
        const cause = Object.assign(new Error('DNS lookup failed'), {code: 'ENOTFOUND'});
        throw new TypeError('Network unavailable', {cause});
    });
    await assert.rejects(unavailable.verify('widget-token', origin), {
        status: 502, code: 'cloudflare-unreachable',
        details: {errors: ['siteverify-transport-error', 'ENOTFOUND']},
    });
});

test('SUB-08 distinguishes Siteverify HTTP errors, malformed replies, and internal failures', async () => {
    const cases = [
        [new Response(null, {status: 503}), 'siteverify-http-503'],
        [new Response('<html>Unexpected page</html>'), 'siteverify-invalid-response'],
        [Response.json({}), 'siteverify-invalid-response'],
        [Response.json({success: false, 'error-codes': ['internal-error']}), 'internal-error'],
    ] as const;
    for (const [response, error] of cases) {
        const verifier = new TurnstileVerifier({secret: 'test-secret'}, async () => response);
        await assert.rejects(verifier.verify('widget-token', origin),
            {status: 502, code: 'cloudflare-unreachable', details: {errors: [error]}});
    }
});

test('SUB-09 allows a fresh token for a repeated enquiry after the duplicate window expires', async t => {
    let now = 0;
    const attempts = new SubmissionAttempts(':memory:', () => now);
    t.after(() => attempts.close());
    let requests = 0;
    const submit = createContactSubmission([origin], acceptTurnstile, async () => { requests++; }, attempts);
    await submit(payload);

    now = 15 * 60 * 1000 - 1;
    assert.equal(attempts.hasToken(payload.turnstileToken), true);
    await assert.rejects(submit({...payload, turnstileToken: 'fresh-token'}),
        {status: 409, code: 'duplicate-submission'});
    assert.equal(requests, 1);

    now++;
    assert.equal(attempts.hasToken(payload.turnstileToken), false);
    await submit({...payload, turnstileToken: 'fresh-token'});
    assert.equal(attempts.hasToken('fresh-token'), true);
    assert.equal(requests, 2);
});
