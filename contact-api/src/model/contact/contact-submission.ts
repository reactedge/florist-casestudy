import { config } from '../../config';
import { createEnquirySender } from './mail';
import { ContactPayload } from './payload';
import { SubmissionAttempts } from './submission-attempts';
import { TurnstileVerifier } from './turnstile';
import { ContactError, type Enquiry, type RecordContactEvent } from './types';

export type SubmitContact = ReturnType<typeof createContactSubmission>;

export function createContactSubmission(
    allowedOrigins = config.allowedOrigins,
    turnstile: Pick<TurnstileVerifier, 'verify'> = new TurnstileVerifier(config.turnstile),
    sendEnquiry = createEnquirySender(config.mail),
    attempts: Pick<SubmissionAttempts, 'claim' | 'hasToken'> = new SubmissionAttempts(config.submissionsDb),
) {
    const hostnames = new Set(allowedOrigins.map(origin => origin.toLowerCase()));

    return async (body: unknown, record?: RecordContactEvent): Promise<void> => {
        let payload: ContactPayload;
        let enquiry: Enquiry;
        try {
            payload = ContactPayload.read(body);
            enquiry = payload.readEnquiry(hostnames);
        } catch (error) {
            record?.('contact.validation.failed', errorCode(error));
            throw error;
        }
        record?.('contact.validation.succeeded');

        record?.('contact.turnstile.requested');
        try {
            await turnstile.verify(payload.turnstileToken, enquiry.origin);
        } catch (error) {
            record?.('contact.turnstile.failed', errorCode(error));
            if (record && error instanceof ContactError && error.details?.errors.includes('timeout-or-duplicate')) {
                try {
                    if (attempts.hasToken(payload.turnstileToken)) {
                        record('contact.duplicate.detected', 'duplicate-submission');
                    }
                } catch {
                    // A replay lookup must not change the Turnstile response.
                }
            }
            throw error;
        }
        record?.('contact.turnstile.succeeded');
        if (!attempts.claim(enquiry, payload.turnstileToken)) {
            record?.('contact.duplicate.detected', 'duplicate-submission');
            throw new ContactError(409, 'duplicate-submission', 'An email submission has already been attempted for this enquiry');
        }

        await sendEnquiry(enquiry, record);
    };
}

function errorCode(error: unknown): string {
    return error instanceof ContactError ? error.code : 'internal-error';
}
