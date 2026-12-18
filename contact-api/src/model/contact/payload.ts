import {Parser} from 'htmlparser2';
import {ContactError, type Enquiry} from './types';

export class ContactPayload {
    private static readonly categories = new Set([
        '', 'general', 'bouquet', 'delivery', 'availability', 'privacy',
    ]);

    private constructor(
        private readonly origin: string,
        private readonly category: string,
        private readonly fields: Record<string, string | undefined>,
        readonly turnstileToken: string,
    ) {}

    static read(body: unknown): ContactPayload {
        if (!ContactPayload.isRecord(body)) {
            throw new ContactError(400, 'invalid-payload', 'Invalid payload');
        }
        const {origin, category, fields, turnstileToken} = body;
        if (
            typeof origin !== 'string' ||
            typeof category !== 'string' ||
            !ContactPayload.isFieldMap(fields) ||
            (turnstileToken != null && typeof turnstileToken !== 'string')
        ) {
            throw new ContactError(400, 'invalid-payload', 'Invalid payload');
        }
        if (!turnstileToken?.trim()) {
            throw new ContactError(400, 'missing-cloudflare-token', 'Missing Cloudflare token');
        }
        return new ContactPayload(origin.trim().toLowerCase(), category.trim(), fields, turnstileToken);
    }

    readEnquiry(allowedOrigins: ReadonlySet<string>): Enquiry {
        this.validateOrigin(allowedOrigins);
        const {category, origin, fields} = this;
        if (!ContactPayload.isKnownCategory(category)) {
            throw new ContactError(400, 'invalid-category', 'Invalid category');
        }

        const name = this.stripMarkup(fields.name ?? '').replace(/\p{Cc}+/gu, ' ').trim();
        const email = fields.email?.trim();
        const message = this.cleanMessage(fields.message);
        if (!name || !email || !message) {
            throw new ContactError(400, 'missing-fields', 'Missing fields');
        }
        if (!ContactPayload.isEmail(email)) {
            throw new ContactError(400, 'invalid-email', 'Invalid email address');
        }
        if (Buffer.byteLength(message, 'utf8') > 2000) {
            throw new ContactError(400, 'message-too-long', 'Message too long');
        }
        this.validateTurnstileToken();
        return {origin, category, name, email, message};
    }

    static isKnownCategory(category: string): boolean {
        return ContactPayload.categories.has(category);
    }

    static isEmail(email: string): boolean {
        const [local, domain, extra] = email.split('@');
        const domainLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
        return email.length <= 254 && extra === undefined && Boolean(
            local && local.length <= 64 &&
            local.split('.').every(part => /^[a-z0-9!#$%&'*+/=?^`{|}~_-]+$/i.test(part)) &&
            domain?.includes('.') && domain.split('.').every(label => domainLabel.test(label)),
        );
    }

    private validateOrigin(allowedOrigins: ReadonlySet<string>): void {
        if (!allowedOrigins.has(this.origin)) {
            throw new ContactError(403, 'forbidden-origin', 'Forbidden');
        }
    }

    private validateTurnstileToken(): void {
        if (this.turnstileToken.length > 2048) {
            throw new ContactError(400, 'invalid-cloudflare-token', 'Invalid Cloudflare token');
        }
    }

    private static isRecord(value: unknown): value is Record<string, unknown> {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    private static isFieldMap(value: unknown): value is Record<string, string | undefined> {
        return ContactPayload.isRecord(value) && Object.values(value).every(field => typeof field === 'string');
    }

    private cleanMessage(value = ''): string {
        return this.stripMarkup(value)
            .replace(/\r\n?/g, '\n')
            .replace(/\p{Cc}/gu, character => character === '\n' || character === '\t' ? character : '')
            .trim();
    }

    private stripMarkup(text: string): string {
        let result = '';
        let hidden = false;
        new Parser({
            onopentag(name) {
                if (name === 'script' || name === 'style') hidden = true;
            },
            onclosetag(name) {
                if (name === 'script' || name === 'style') hidden = false;
            },
            ontext(value) {
                if (!hidden) result += value;
            },
        }, {decodeEntities: false}).end(text);
        return result;
    }
}
