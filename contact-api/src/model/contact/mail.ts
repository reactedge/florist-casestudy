import { BrevoClient, BrevoError, BrevoTimeoutError } from '@getbrevo/brevo';
import { ContactPayload } from './payload';
import { ContactError, type MailOptions, type SendEnquiry } from './types';

export function createEnquirySender(options: MailOptions, request: typeof fetch = fetch): SendEnquiry {
    const apiKey = options.apiKey?.trim();
    if (!apiKey) throw new Error('Set BREVO_API_KEY.');
    const senderEmail = options.senderEmail.trim();
    if (!ContactPayload.isEmail(senderEmail)) throw new Error('Set CONTACT_SENDER_EMAIL to an email address.');
    const adminEmail = options.adminEmail.trim();
    if (!ContactPayload.isEmail(adminEmail)) {
        throw new Error('Set ADMIN_EMAIL to an email address.');
    }

    const recipients = readCategoryRecipients(options.categoryRecipients);
    const brevo = new BrevoClient({
        apiKey,
        timeoutInSeconds: 10,
        maxRetries: 0,
        headers: {Accept: 'application/json'},
        logging: {silent: true},
        fetch: (_url, init) => request(options.endPoint, {...init, redirect: 'error'}),
    });

    return async ({ origin, category, name, email, message }, record) => {
        record?.('contact.email.requested');
        let status: number;
        try {
            const {rawResponse} = await brevo.transactionalEmails.sendTransacEmail({
                templateId: 1,
                sender: { email: senderEmail },
                to: [{ email: recipients.get(category) ?? adminEmail }],
                replyTo: { email },
                params: { name, email, message, category, origin },
            }).withRawResponse();
            status = rawResponse.status;
        } catch (error) {
            if (error instanceof BrevoError && error.statusCode !== undefined) {
                status = error.statusCode;
            } else {
                const timedOut = error instanceof BrevoTimeoutError ||
                    (error instanceof BrevoError && error.cause instanceof Error && error.cause.name === 'TimeoutError');
                const failure = unconfirmedSubmission(timedOut);
                record?.('contact.email.failed', failure.code, {
                    'contact.email.provider.failure_kind': timedOut ? 'timeout' : 'transport',
                });
                throw failure;
            }
        }

        const attributes = {'contact.email.provider.http.status_code': status};
        if (status !== 201) {
            const failure = status >= 500
                ? unconfirmedSubmission(status === 504)
                : new ContactError(502, 'send-failed', 'Email provider did not confirm acceptance');
            record?.('contact.email.failed', failure.code, attributes);
            throw failure;
        }
        record?.('contact.email.accepted', undefined, attributes);
    };
}

function unconfirmedSubmission(timedOut: boolean): ContactError {
    return new ContactError(timedOut ? 504 : 502, 'send-outcome-unknown', 'Email submission could not be confirmed');
}

function readCategoryRecipients(value: string): Map<string, string> {
    try {
        const recipients: unknown = JSON.parse(value);
        if (!recipients || typeof recipients !== 'object' || Array.isArray(recipients)) {
            throw new Error();
        }
        const result = new Map<string, string>();
        for (const [category, email] of Object.entries(recipients)) {
            if (!ContactPayload.isKnownCategory(category) || typeof email !== 'string' || !ContactPayload.isEmail(email)) {
                throw new Error();
            }
            result.set(category, email);
        }
        return result;
    } catch {
        throw new Error('CONTACT_CATEGORY_RECIPIENTS must map known categories to email addresses.');
    }
}
