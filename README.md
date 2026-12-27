# Poppy & Fern

A Bristol florist concept with a Next.js frontend and the Art Mosaic contact service. The brand, offers, prices and delivery areas are illustrative. Project instructions and skills live at the repository root. Installed Next.js guides are under `nextjs-frontend/node_modules/next/dist/docs/`.

## Local preview

Use Node.js 22.22 and pnpm 12.16.1. Start the inbox and frontend in separate terminals from the repository root.

```sh
cd contact-api
npm ci
npm run inbox
```

```sh
cd nextjs-frontend
cp -n .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. ReactEdge ContactUs requires JavaScript and a Turnstile token to submit. Set NEXT_PUBLIC_CLOUDFLARE_KEY to a public Turnstile site key valid for local testing. Without a key, Send stays disabled. The /enquiries rewrite routes local submissions to the inbox. Submissions are stored under contact-api/inbox. Keep this mode for local development.

## Deployment

Both projects have their own PM2 configurations and ignored .env files. For a fresh checkout use [the frontend template](nextjs-frontend/.env.example) and [the contact template](contact-api/.env.sample). Follow the [API setup](contact-api/README.md) to enable email delivery, then run `npm start` in contact-api. Set the public site key and contact endpoint before running `pnpm build` and `pnpm start` in nextjs-frontend. The protected form needs JavaScript. Keep the Brevo key and Turnstile secret in the API only.

## Local delivery map

Set `NEXT_PUBLIC_GOOGLE_API_KEY` with Maps JavaScript API access and rebuild to enable the homepage map. Without a key the postcode list and contact link remain available. The card loads RegionMap directly on the first flip and keeps it mounted when visitors switch back to the list.

The outline in `nextjs-frontend/src/app/reactedge/contracts/regionmap/default.json` is an approximate guide to the listed Bristol neighbourhoods. Confirm the polygon with the florist before treating it as a delivery boundary. To test with mocked Google responses, run `NEXT_PUBLIC_GOOGLE_API_KEY=test-key pnpm run build` in the frontend, start on port 3088 and run `node test/delivery.mjs`. Rebuild with your normal environment afterwards.

## Analytics preferences

Set `NEXT_PUBLIC_GTM_ID` before building to enable Google Tag Manager after consent. Leave it empty to disable analytics. Visitors can change their choice in Cookie settings.

- Rename any existing `NEXT_PUBLIC_COOKIE_STORAGE_KEY` to `NEXT_PUBLIC_GTM_COOKIE`. Keep the same value to reuse the storage key. To preserve the former site default, set `NEXT_PUBLIC_GTM_COOKIE=myflorist:analytics-consent`. A blank value lets ReactEdge choose its storage key. Version 1.3.1 asks again for older choices saved without a timestamp.
- Set `NEXT_PUBLIC_PRIVACY_POLICY_URL` to a root-relative path or HTTPS URL. Use `"/privacy#cookies"` for this site and keep the quotes to preserve the fragment. Leave it blank to omit the banner link.
- Rebuild after changing public settings.

## Search and sharing

Set `SITE_URL` in `nextjs-frontend/.env` before starting development or building for production. The origin is required in both environments. Rebuild after changing it. The canonical links, Open Graph URLs, `/robots.txt` and `/sitemap.xml` all use this origin. Bouquet enquiry links share the canonical `/contact` URL.

## Checks

In contact-api run `npm run typecheck` and `npm test`. In nextjs-frontend run `pnpm lint`, `pnpm run typecheck`, `pnpm build` and `node --test test/widget-ssr.test.mjs`.

For browser checks install Chromium with `pnpm exec playwright install chromium` or set CHROME to an installed executable. Run the frontend on port 3088 with `PORT=3088 pnpm start`, then run `node --env-file=.env test/seo.mjs` and `node --env-file=.env test/browser.mjs`, then `node --env-file=.env test/consent.mjs`. The SEO check uses the same SITE_URL as the build. For the responsive checks, build with `NEXT_PUBLIC_CLOUDFLARE_KEY=local-mock pnpm build`. The browser test intercepts the external challenge. Set TEST_INBOX=1 only when connected to a disposable local inbox. To check the protected form separately, run `NEXT_PUBLIC_CLOUDFLARE_KEY=local-mock PORT=3088 pnpm dev` and `node test/contact-api.mjs` in separate terminals. The latter intercepts verification and email submission.

## Content and assets

Seasonal offer content lives in `nextjs-frontend/src/app/reactedge/contracts/banner/home.json`; the contact choices and Open Graph image are derived from that contract. CMSBlock renders the story and delivery card from the structured contracts in `nextjs-frontend/src/app/reactedge/contracts/cmsblock/` at build time. The story uses [florist-banner.json](https://github.com/reactedge/widget-cmsblock/blob/main/public/florist-banner.json). No live CMS connection is required. The ReactEdge banner's florist theme assets in `nextjs-frontend/public/assets/banner/florist` match `@reactedge/banner` 2.0.0 and should be upgraded with that package. FAQ content lives in `nextjs-frontend/src/app/reactedge/contracts/categoryfaq`. The ReactEdge FAQ renders native disclosure elements on the server. Photos are local WebP versions of Pexels images [931168](https://www.pexels.com/photo/931168/), [931176](https://www.pexels.com/photo/931176/), [931179](https://www.pexels.com/photo/931179/) and [5409710](https://www.pexels.com/photo/5409710/).

## GitHub Actions

Run **Publish Poppy and Fern** from the Actions tab or push a version tag matching `v*`. The workflow tests both services, then deploys to the `reactedge` environment. Configure these environment or repository secrets.

- `WIDGET_SSH_HOST` holds the deployment hostname.
- `WIDGET_SSH_USER` identifies the PM2 account.
- `WIDGET_SSH_KEY` holds its SSH private key.

As in Art Mosaic, each runner uses `ssh-keyscan` to populate its SSH known_hosts file. This trusts the host key presented at deployment time. ReactEdge widgets ship with the frontend through pnpm.

Provision Node.js 22.22+, npm, pnpm 12.16.1, rsync, curl and PM2 on the host. Both workflows derive the deployment directory from the GitHub repository name. The SSH account needs write access to `/var/www/florist-casestudy`. Before first deployment, create `nextjs-frontend/.env` and `contact-api/.env` there using the templates above. Set the production origins, Turnstile keys, Brevo credentials, sender and recipient. Match the frontend API URL to the API port and service prefix.

If the server uses the former `/var/www/flrist-casestudy` path, migrate both service directories including their hidden `.env` files to `/var/www/florist-casestudy` before the next release. Check that the PM2 working directories point to the new locations.

PM2 reads `APP_NAME` and `PORT` directly from the deployed frontend’s `.env`. For the existing deployment set `APP_NAME=poppy-and-fern` and `PORT=3007` to keep the same process and reverse proxy upstream. Changing the name starts a separate process. Use a unique name starting with a letter or digit and containing only letters, digits, dots, underscores or hyphens. Numeric names and `all` are reserved. Use a port from 1 to 65535 without leading zeros. Run `node ecosystem.config.cjs` in the deployment directory to validate both values. The workflow preserves both environment files and checks the API status and Contact page before saving the PM2 process list.

## Image licensing

Photographs used in this website are sourced from Pexels and
remain subject to the Pexels License. They are excluded from
the source code licence.

https://www.pexels.com/license/
