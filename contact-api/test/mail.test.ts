import assert from 'node:assert/strict';
import test from 'node:test';
import {createEnquirySender} from '../src/model/contact/mail';
import type {RecordContactEvent} from '../src/model/contact/types';

const options = {
    endPoint: 'https://api.brevo.com/v3/smtp/email',
    apiKey: 'test-key',
    senderEmail: 'contact@example.com',
    adminEmail: 'admin@example.com',
    categoryRecipients: '{}',
};
const enquiry = {
    name: 'Jane',
    email: 'jane@example.com',
    message: 'Are winter bouquets available?',
    category: 'availability',
    origin: 'poppyandfern.example',
};

test('MAIL-01 sends the configured sender and recipient and validated Reply-To to Brevo', async () => {
    let requests = 0;
    const send = createEnquirySender(options, async (url, init) => {
        requests++;
        assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
        assert.equal(init?.method, 'POST');
        assert.equal(init.redirect, 'error');
        assert.ok(init.signal instanceof AbortSignal);
        const headers = new Headers(init.headers);
        assert.equal(headers.get('api-key'), 'test-key');
        assert.equal(headers.get('Content-Type'), 'application/json');
        assert.deepEqual(JSON.parse(String(init.body)), {
            templateId: 1,
            sender: {email: 'contact@example.com'},
            to: [{email: 'admin@example.com'}],
            replyTo: {email: 'jane@example.com'},
            params: enquiry,
        });
        return Response.json({messageId: 'test-message-id'}, {status: 201});
    });

    await send(enquiry);
    assert.equal(requests, 1);
});

test('MAIL-02 preserves category-specific recipients when configured', async () => {
    let recipient;
    const endPoint = 'https://mail.example.test/custom/submit';
    const send = createEnquirySender({
        ...options,
        endPoint,
        categoryRecipients: '{"availability":"studio@example.com"}',
    }, async (url, init) => {
        assert.equal(url, endPoint);
        recipient = JSON.parse(String(init?.body)).to;
        return Response.json({messageId: 'test-message-id'}, {status: 201});
    });

    await send(enquiry);
    assert.deepEqual(recipient, [{email: 'studio@example.com'}]);
});

test('MAIL-03 distinguishes provider rejection from an unconfirmed submission without retrying', async () => {
    const sendUnavailable = createEnquirySender(options, async () => {
        throw new TypeError('Unable to connect');
    });
    const sendWithLocalTimeout = createEnquirySender(options, async () => {
        throw new DOMException('Private timeout details', 'TimeoutError');
    });
    for (const [providerStatus, status, code] of [
        [200, 502, 'send-failed'],
        [401, 502, 'send-failed'],
        [429, 502, 'send-failed'],
        [504, 504, 'send-outcome-unknown'],
    ] as const) {
        let requests = 0;
        const send = createEnquirySender(options, async () => {
            requests++;
            return Response.json({message: 'Private provider details'}, {status: providerStatus});
        });
        const events: Parameters<RecordContactEvent>[] = [];
        await assert.rejects(send(enquiry, (...event) => events.push(event)), {status, code});
        assert.equal(requests, 1, `Brevo HTTP ${providerStatus}`);
        assert.deepEqual(events, [
            ['contact.email.requested'],
            ['contact.email.failed', code, {'contact.email.provider.http.status_code': providerStatus}],
        ]);
    }
    for (const [send, status, kind] of [
        [sendUnavailable, 502, 'transport'],
        [sendWithLocalTimeout, 504, 'timeout'],
    ] as const) {
        const events: Parameters<RecordContactEvent>[] = [];
        await assert.rejects(send(enquiry, (...event) => events.push(event)), {status, code: 'send-outcome-unknown'});
        assert.deepEqual(events, [
            ['contact.email.requested'],
            ['contact.email.failed', 'send-outcome-unknown', {'contact.email.provider.failure_kind': kind}],
        ]);
    }
});

test('MAIL-04 rejects invalid sender and recipient configuration before any email attempt', () => {
    const request = async () => assert.fail('Unexpected email');
    assert.throws(() => createEnquirySender({...options, apiKey: ''}, request), /BREVO_API_KEY/);
    assert.throws(() => createEnquirySender({...options, senderEmail: 'invalid'}, request), /CONTACT_SENDER_EMAIL/);
    assert.throws(() => createEnquirySender({...options, adminEmail: 'invalid'}, request), /ADMIN_EMAIL/);
    assert.throws(() => createEnquirySender({...options, categoryRecipients: '{"availability":"invalid"}'}, request),
        /CONTACT_CATEGORY_RECIPIENTS/);
});
