export class ContactError extends Error {
    constructor(
        readonly status: number,
        readonly code: string,
        message: string,
        readonly details?: { errors: string[] },
    ) {
        super(message);
    }
}

export interface Enquiry {
    origin: string;
    category: string;
    name: string;
    email: string;
    message: string;
}

export type SendEnquiry = (enquiry: Enquiry, record?: RecordContactEvent) => Promise<void>;

type ContactEvent =
    | 'contact.api.received'
    | 'contact.validation.succeeded'
    | 'contact.validation.failed'
    | 'contact.turnstile.requested'
    | 'contact.turnstile.succeeded'
    | 'contact.turnstile.failed'
    | 'contact.email.requested'
    | 'contact.email.accepted'
    | 'contact.email.failed'
    | 'contact.api.succeeded'
    | 'contact.api.failed'
    | 'contact.duplicate.detected';

interface ContactEventAttributes {
    'contact.email.provider.http.status_code'?: number;
    'contact.email.provider.failure_kind'?: 'timeout' | 'transport';
}

export type RecordContactEvent = (
    event: ContactEvent,
    reason?: string,
    attributes?: ContactEventAttributes,
) => void;

export interface MailOptions {
    endPoint: string;
    apiKey: string;
    senderEmail: string;
    adminEmail: string;
    categoryRecipients: string;
}
