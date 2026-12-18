# Poppy & Fern contact service

Imported from the [Art Mosaic contact API](https://github.com/reactedge/artist-club/tree/109bbc1/contact-api) with florist categories, environment settings and a separate local inbox. Requires Node.js 22.13 or later.

## Local development

Run `npm ci`, then `npm run inbox` to capture form submissions in private JSON files under `inbox/`. This development-only server listens on 127.0.0.1 and accepts ReactEdge ContactUs JSON posts at `/service/send/message`. Override CONTACT_PORT or CONTACT_INBOX in the shell if needed. No messages leave the machine.

## Verified email delivery

Copy .env.sample to .env on a fresh checkout. The TypeScript service reads this file from its own directory. Process environment values take precedence. Set these values before running `npm start` or `npm run dev` for watch mode.

- Set FRONTEND_URL to comma-separated frontend origins including the scheme and port. Set CONTACT_ALLOWED_ORIGINS to the corresponding hostnames without schemes or ports.
- Configure CLOUDFLARE_TURNSTILE_SECRET and the corresponding public NEXT_PUBLIC_CLOUDFLARE_KEY in the frontend.
- Set BREVO_API_KEY, a verified CONTACT_SENDER_EMAIL and the studio recipient ADMIN_EMAIL. The .example addresses are placeholders. Configure Brevo template 1 with name, email, message, category and origin. The customer's email is the reply address.
- CONTACT_CATEGORY_RECIPIENTS optionally maps category names to recipient addresses as JSON. Supported categories are general, bouquet, availability, delivery, privacy and the empty default.
- PORT defaults to 8001 and SERVICE_PREFIX to /service. Match the frontend CONTACT_MESSAGE_SERVICE_URL to the full POST URL before building.
- CONTACT_SUBMISSIONS_DB identifies a writable SQLite file for duplicate protection. It defaults to contact-submissions.sqlite beside this README. Use persistent storage shared across service processes on the same host.
- OTEL_HOST and OTEL_SERVICE_NAME configure trace export. The defaults are http://localhost:4318 and poppy-and-fern-contact.

GET /service/status checks liveness. POST /service/send/message accepts JSON with fields.name, fields.email, fields.message, category, origin and turnstileToken. The API limits the cleaned message to 2,000 UTF-8 bytes. It verifies the token and hostname before claiming an email attempt. Duplicate attempts are blocked for 15 minutes. A successful response means Brevo accepted the message.

Run `npm run typecheck` and `npm test` to check validation, mocked Turnstile and Brevo calls, duplicate handling, HTTP responses and tracing.
