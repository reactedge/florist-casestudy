import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { MailOptions } from './model/contact/types';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

export function splitList(value: string): string[] {
    return value.split(',').map(item => item.trim()).filter(Boolean);
}

export type Config = {
    port: number;
    frontendUrl: string;
    route: { servicePrefix: string };
    allowedOrigins: string[];
    turnstile: { secret?: string };
    mail: MailOptions;
    submissionsDb: string;
    observability: { otelHost: string; serviceName: string };
};



export const config: Config = {
    port: Number(process.env.PORT ?? '8001'),
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    route: { servicePrefix: process.env.SERVICE_PREFIX ?? '/service' },
    allowedOrigins: splitList(process.env.CONTACT_ALLOWED_ORIGINS ??
        'localhost,127.0.0.1'),
    turnstile: {
        secret: process.env.CLOUDFLARE_TURNSTILE_SECRET,
    },
    mail: {
        endPoint: process.env.BREVO_ENDPOINT ?? process.env.BREVO_ENDOINT ?? 'https://api.brevo.com/v3/smtp/email',
        apiKey: process.env.BREVO_API_KEY ?? '',
        senderEmail: process.env.CONTACT_SENDER_EMAIL ?? '',
        adminEmail: process.env.ADMIN_EMAIL ?? '',
        categoryRecipients: process.env.CONTACT_CATEGORY_RECIPIENTS ?? '{}',
    },
    submissionsDb: process.env.CONTACT_SUBMISSIONS_DB ??
        fileURLToPath(new URL('../contact-submissions.sqlite', import.meta.url)),
    observability: {
        otelHost: (process.env.OTEL_HOST ?? 'http://localhost:4318').replace(/\/+$/, ''),
        serviceName: process.env.OTEL_SERVICE_NAME ?? 'poppy-and-fern-contact',
    },
};
