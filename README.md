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

Visit http://localhost:3000. Without a Turnstile site key, the form posts to the local inbox through the /enquiries rewrite. ReactEdge ContactUs displays a disabled preview without JavaScript and requires JavaScript to submit. Submissions are stored under contact-api/inbox. Keep this mode for local development.

## Deployment

Both projects have their own PM2 configurations and ignored .env files. For a fresh checkout use [the frontend template](nextjs-frontend/.env.example) and [the contact template](contact-api/.env.sample). Follow the [API setup](contact-api/README.md) to enable email delivery, then run `npm start` in contact-api. Set the public site key and contact endpoint before running `pnpm build` and `pnpm start` in nextjs-frontend. The protected form needs JavaScript. Keep the Brevo key and Turnstile secret in the API only.

## Local delivery map

Set `NEXT_PUBLIC_GOOGLE_API_KEY` with Maps JavaScript API access and rebuild to enable the homepage map. Without a key the postcode list and contact link remain available. The card loads `/delivery-map` on first use in a separate frame because RegionMap and Google Reviews each initialise Google Maps.

The outline in `nextjs-frontend/src/app/reactedge/contracts/regionmap/default.json` is an approximate guide to the listed Bristol neighbourhoods. Confirm the polygon with the florist before treating it as a delivery boundary. To test with mocked Google responses, run `NEXT_PUBLIC_GOOGLE_API_KEY=test-key pnpm run build` in the frontend, start on port 3088 and run `node test/delivery.mjs`. Rebuild with your normal environment afterwards.

## Google reviews

Google reviews are disabled by default. Set `NEXT_PUBLIC_GOOGLE_REVIEWS_ENABLED=true` and `NEXT_PUBLIC_GOOGLE_API_KEY`, then rebuild to enable the interactive Google reviews preview on Home and Contact. Visitors can [find a Place ID](https://developers.google.com/maps/documentation/places/web-service/place-id) and submit it to see the business name and reviews. Each submission loads a fresh widget in a separate frame. The site keeps the ID in memory only. Google receives the ID on submission.

Use a browser key restricted to your website with access to the Maps JavaScript API and the widget’s [legacy PlacesService](https://developers.google.com/maps/documentation/javascript/reference/places-service). The widget does not expose errors. If no result arrives within eight seconds the preview suggests checking the ID or retrying. Without a browser key, `NEXT_PUBLIC_GOOGLE_PLACE_ID` optionally provides a direct reviews link instead.

To check the carousel without contacting Google, build with `NEXT_PUBLIC_GOOGLE_REVIEWS_ENABLED=true NEXT_PUBLIC_GOOGLE_PLACE_ID= NEXT_PUBLIC_GOOGLE_API_KEY=test-key pnpm run build`, start on port 3088 and run `node test/reviews.mjs` from the frontend. Rebuild with your normal environment afterwards.

## Analytics preferences

Set `NEXT_PUBLIC_GTM_ID` before building to enable Google Tag Manager after consent. Leave it empty to disable analytics. The optional `NEXT_PUBLIC_COOKIE_STORAGE_KEY` defaults to `myflorist:analytics-consent`. Changing it prompts returning visitors to choose again. To choose again, clear the site’s data in your browser.

## Search and sharing

Set `SITE_URL=https://florist.reactedge.net` in `nextjs-frontend/.env` before building on the production server. For local-only URLs, use `http://localhost:3000`. Rebuild after changing it. The canonical links, Open Graph URLs, `/robots.txt` and `/sitemap.xml` all use this origin. Bouquet enquiry links share the canonical `/contact` URL.

## Checks

In contact-api run `npm run typecheck` and `npm test`. In nextjs-frontend run `pnpm lint`, `pnpm run typecheck`, `pnpm build` and `node --test test/widget-ssr.test.mjs`.

For browser checks install Chromium with `pnpm exec playwright install chromium` or set CHROME to an installed executable. Run the frontend on port 3088 with `PORT=3088 pnpm start`, then run `node --env-file=.env test/seo.mjs` and `node --env-file=.env test/browser.mjs`, then `node --env-file=.env test/consent.mjs`. The SEO check uses the same SITE_URL as the build. For the responsive checks, build with an empty NEXT_PUBLIC_CLOUDFLARE_KEY to avoid loading the external challenge. Set TEST_INBOX=1 only when connected to a disposable local inbox. To check the protected form separately, run `NEXT_PUBLIC_CLOUDFLARE_KEY=local-mock PORT=3088 pnpm dev` and `node test/contact-api.mjs` in separate terminals. The latter intercepts verification and email submission.

## Content and assets

Seasonal offer content lives in `nextjs-frontend/src/app/reactedge/contracts/banner/home.json`; the contact choices and Open Graph image are derived from that contract. The ReactEdge banner's florist theme assets in `nextjs-frontend/public/assets/banner/florist` match `@reactedge/banner` 1.0.1 and should be upgraded with that package. FAQ content lives in `nextjs-frontend/src/app/reactedge/contracts/categoryfaq`. The ReactEdge FAQ renders native disclosure elements on the server. Photos are local WebP versions of Pexels images [931168](https://www.pexels.com/photo/931168/), [931176](https://www.pexels.com/photo/931176/), [931179](https://www.pexels.com/photo/931179/) and [5409710](https://www.pexels.com/photo/5409710/).

## GitHub Actions

Run **Publish Poppy and Fern** from the Actions tab or push a version tag matching `v*`. The workflow tests both services, then deploys to the `reactedge` environment. Configure these environment or repository secrets.

- `WIDGET_SSH_HOST` holds the deployment hostname.
- `WIDGET_SSH_USER` identifies the PM2 account.
- `WIDGET_SSH_KEY` holds its SSH private key.

As in Art Mosaic, each runner uses `ssh-keyscan` to populate its SSH known_hosts file. This trusts the host key presented at deployment time. ReactEdge widgets ship with the frontend through pnpm.

Provision Node.js 22.22+, npm, pnpm 12.16.1, rsync, curl and PM2 on the host. The SSH account needs write access to `/var/www/flrist-casestudy`. Before first deployment, create `nextjs-frontend/.env` and `contact-api/.env` there using the templates above. Set the production origins, Turnstile keys, Brevo credentials, sender and recipient. Match the frontend API URL to the API port and service prefix. The PM2 frontend listens on port `3007`. Point the reverse proxy to `http://127.0.0.1:3007`. The workflow preserves both environment files and checks the API status and Contact page before saving the PM2 process list.

## Image licensing

Photographs used in this website are sourced from Pexels and
remain subject to the Pexels License. They are excluded from
the source code licence.

https://www.pexels.com/license/
