# Poppy & Fern

A Bristol florist concept with a Next.js frontend and the ReactEdge contact service. The brand, offers, prices and delivery areas are illustrative. Project instructions and skills live at the repository root. Installed Next.js guides are under `nextjs-frontend/node_modules/next/dist/docs/`.

## Local preview

Use Node.js 22.22 and pnpm 12.16.1.

```sh
cd nextjs-frontend
cp -n .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. The contact form posts directly to the hosted ReactEdge service. Send stays disabled without JavaScript and a valid Turnstile token. Use the mocked form test below for local checks.

## Deployment

Configure the frontend using [the environment template](nextjs-frontend/.env.example). Set `NEXT_PUBLIC_CLOUDFLARE_KEY` to the public Turnstile site key and `CONTACT_MESSAGE_SERVICE_URL=https://contact.reactedge.net/contact/send/message`. The endpoint is visible to browsers. Run `pnpm build` and `pnpm start` in nextjs-frontend.

## Local delivery map

Set `NEXT_PUBLIC_GOOGLE_API_KEY` with Maps JavaScript API access and rebuild to enable the homepage map. Without a key the postcode list and contact link remain available. The card loads RegionMap directly on the first flip and keeps it mounted when visitors switch back to the list.

The outline in `nextjs-frontend/src/app/reactedge/contracts/regionmap/default.json` is an approximate guide to the listed Bristol neighbourhoods. Confirm the polygon with the florist before treating it as a delivery boundary. To test with mocked Google responses, run `NEXT_PUBLIC_GOOGLE_API_KEY=test-key pnpm run build` in the frontend, start on port 3088 and run `node test/delivery.mjs`. Rebuild with your normal environment afterwards.

## Analytics preferences

Set `NEXT_PUBLIC_GTM_ID` before building to enable Google Tag Manager after consent. Leave it empty to disable GTM. Contact journey tracking has its own setting. Visitors can change their choice in Cookie settings.

- Rename any existing `NEXT_PUBLIC_COOKIE_STORAGE_KEY` to `NEXT_PUBLIC_GTM_COOKIE`. Keep the same value to reuse the storage key. To preserve the former site default, set `NEXT_PUBLIC_GTM_COOKIE=myflorist:analytics-consent`. A blank value lets ReactEdge choose its storage key. Version 1.3.2 asks again for older choices saved without a timestamp.
- Set `NEXT_PUBLIC_PRIVACY_POLICY_URL` to a root-relative path or HTTPS URL. Use `"/privacy#cookies"` for this site and keep the quotes to preserve the fragment. Leave it blank to omit the banner link.
- Rebuild after changing public settings.

## Contact form traces

ContactUs is pinned to a local test package in `nextjs-frontend/vendor` built from `widget-contactus` commit `a84892d`. The version `1.1.2-rc.a84892d` is local to this validation build. Switch to the corresponding published release before rollout.

The Contact API must accept `feature-seen`, `feature-complete` and `feature-failed` before deploying this widget. Update dashboards that use the old form events. With journey tracking enabled and consent granted, the widget also pushes `form_start` and `form_submit` with `form_id: "contactus"` to the browser data layer. Check GTM forwarding and avoid duplicate automatic form tracking.

Set `CONTACT_JOURNEY_URL` in the frontend environment to the Python Contact API's public `/events/contact` URL with the same service prefix as `/send/message`. Leave it blank to disable journey tracking. Restart the frontend after changing these URLs. Configure the API consumer with the exact browser origin, hostname and florist categories. Only a visible form with analytics consent starts a journey. Withdrawal reloads the page to stop tracking and may clear a draft.

The Python service exports OpenTelemetry spans. For production, point its `OTEL_ENDPOINT` at the OTLP/gRPC collector forwarding to Grafana and keep credentials there. In Grafana, filter by service `reactedge-contact` and `journey.event`, then count distinct `correlation.id` values by `contact.journey.origin`. Each request has its own trace. Email acceptance means the provider accepted the request.

### Repeat the local Jaeger check

Run these commands from `nextjs-frontend` in separate terminals. Use Jaeger with OTLP/gRPC on port 4317 and its query API on 16686. The fixture uses the [Python API](https://github.com/reactedge/py-api-contact) dev dependencies and test providers (tested at 06da098). Adjust the checkout path as needed. It uses temporary storage and sends no email.

```sh
API="$HOME/py-api-contact"
PYTHONPATH="$API/src:$API/tests" "$API/.venv/bin/python" -B test/contact_api_demo.py
```

```sh
NEXT_PUBLIC_CLOUDFLARE_KEY=local-mock pnpm build
CONTACT_MESSAGE_SERVICE_URL=http://127.0.0.1:8002/send/message \
CONTACT_JOURNEY_URL=http://127.0.0.1:8002/events/contact \
pnpm start -H 127.0.0.1 -p 3088
```

```sh
TEST_CONTACT_API=1 node test/contact-journey.mjs
```

The test mocks browser Turnstile and GTM. It checks consent, withdrawal and data layer payloads, then queries Jaeger for `feature-seen`, `api-received`, `email-accepted` and `feature-complete` with the same correlation ID. Mocked retries check `feature-failed` and submission ID reuse. Restart the fixture before repeating to clear duplicate protection. Omit `TEST_CONTACT_API=1` for a browser-only test with both API endpoints mocked. Rebuild with the normal site key after testing.

## Search and sharing

Set `SITE_URL` in `nextjs-frontend/.env` before starting development or building for production. The origin is required in both environments. Rebuild after changing it. The canonical links, Open Graph URLs, `/robots.txt` and `/sitemap.xml` all use this origin. Bouquet enquiry links share the canonical `/contact` URL.

## Checks

In nextjs-frontend run `pnpm lint`, `pnpm run typecheck`, `pnpm build` and `node --test test/widget-ssr.test.mjs`.

For browser checks install Chromium with `pnpm exec playwright install chromium` or set CHROME to an installed executable. Build with `NEXT_PUBLIC_CLOUDFLARE_KEY=local-mock pnpm build` and run `PORT=3088 pnpm start`. In another terminal run the following checks from nextjs-frontend. The form test mocks Turnstile and intercepts submissions before they reach the service.

```sh
node --env-file=.env test/seo.mjs
node --env-file=.env test/browser.mjs
node --env-file=.env test/consent.mjs
node --env-file=.env test/contact-form.mjs
```

## Content and assets

### Edit a homepage CMS block

Each block has its own ReactEdge JSON contract. To update the displayed content, edit **`data.structured.initialContent`** in the relevant file. No React changes or live CMS connection are needed.

| Homepage block | Contract | What you can edit |
| --- | --- | --- |
| Our story, including the photo on the left | [florist-banner.json](nextjs-frontend/src/app/reactedge/contracts/cmsblock/florist-banner.json) | Photo, alternative text, heading, paragraphs and contact link |
| Local delivery, on the front of the map card | [florist-region.json](nextjs-frontend/src/app/reactedge/contracts/cmsblock/florist-region.json) | Delivery time, postcode list, map button label and contact link |

1. Open the contract and search for `"initialContent"`. Leave `blockId`, `templateId`, `fields` and the integration settings unchanged. The top-level `data.title` and the labels in `fields` do not control the visible copy.
2. Edit the values inside `initialContent`. For example, to change “Our story” to “Meet the team”, change `eyebrow`. To change “Your local Bristol florist”, edit `title`. The following example shows just three entries. Keep the other entries in place.

   ```json
   {
     "eyebrow": "Meet the team",
     "title": "Our Bristol flower studio",
     "content": "<p>We’re Poppy &amp; Fern.</p>\n<p>We hand-tie every bouquet in Bishopston.</p>"
   }
   ```

3. Save the JSON and check [the story](http://localhost:3000/#story) or [the delivery card](http://localhost:3000/#delivery) using the [local preview](#local-preview). Check the image, text and links at mobile and desktop widths.
4. Commit the edited contract and deploy a fresh frontend build. Next.js renders these blocks at build time.

**Images and links.** For the story photo, set `image.src` to an existing public path such as `/5409710.webp` and update `image.alt` to describe it. A new photo also needs its file in `nextjs-frontend/public/`. The story has one `cta` object. Edit `cta.label` for the link text and `cta.href` for the destination. Keep `className` to preserve styling.

**Delivery actions.** The delivery block has a `cta` array. Edit the `label` of the entry with `href` set to `#delivery-map` to rename the green button. Keep that exact destination so the button flips the card. The button requires a configured Google Maps key. The `/contact` entry controls the postcode enquiry link.

**Delivery area.** Edit the list items in `content` using the existing HTML pattern, for example `<li><strong>BS8</strong> Clifton &amp; Hotwells</li>`. If the boundary changes too, update the separate [RegionMap contract](nextjs-frontend/src/app/reactedge/contracts/regionmap/default.json) and check the [local delivery map](#local-delivery-map).

### Seasonal banner, FAQs and assets

The top carousel uses [banner/home.json](nextjs-frontend/src/app/reactedge/contracts/banner/home.json). Its offers also supply the contact choices and Open Graph image. The ReactEdge banner's florist theme assets in `nextjs-frontend/public/assets/banner/florist` match `@reactedge/banner` 2.0.0 and should be upgraded with that package. FAQ content lives in `nextjs-frontend/src/app/reactedge/contracts/categoryfaq`. The ReactEdge FAQ renders native disclosure elements on the server. Photos are local WebP versions of Pexels images [931168](https://www.pexels.com/photo/931168/), [931176](https://www.pexels.com/photo/931176/), [931179](https://www.pexels.com/photo/931179/) and [5409710](https://www.pexels.com/photo/5409710/).

## GitHub Actions

Run **Publish Poppy and Fern** from the Actions tab or push a version tag matching `v*`. The workflow tests the frontend, then deploys to the `reactedge` environment. Configure these environment or repository secrets.

- `WIDGET_SSH_HOST` holds the deployment hostname.
- `WIDGET_SSH_USER` identifies the PM2 account.
- `WIDGET_SSH_KEY` holds its SSH private key.

As in Art Mosaic, each runner uses `ssh-keyscan` to populate its SSH known_hosts file. This trusts the host key presented at deployment time. ReactEdge widgets ship with the frontend through pnpm.

Provision Node.js 22.22+, pnpm 12.16.1, rsync, curl and PM2 on the host. The workflow derives the deployment directory from the GitHub repository name. Give the SSH account write access to `/var/www/florist-casestudy/nextjs-frontend` and configure its `.env` before deployment.

For an existing installation, verify the deployed form uses the hosted endpoint before retiring the old PM2 process. Check `pm2 describe poppy-and-fern-contact` to confirm its identity. If present, run `pm2 delete poppy-and-fern-contact` followed by `pm2 save` once under the deployment account.

PM2 reads `APP_NAME` and `PORT` directly from the deployed frontend’s `.env`. For the existing deployment set `APP_NAME=poppy-and-fern` and `PORT=3007` to keep the same process and reverse proxy upstream. Changing the name starts a separate process. Use a unique name starting with a letter or digit and containing only letters, digits, dots, underscores or hyphens. Numeric names and `all` are reserved. Use a port from 1 to 65535 without leading zeros. Run `node ecosystem.config.cjs` in the deployment directory to validate both values. The workflow preserves the frontend environment file and checks the home, privacy and contact pages before saving the PM2 process list.

## Image licensing

Photographs used in this website are sourced from Pexels and
remain subject to the Pexels License. They are excluded from
the source code licence.

https://www.pexels.com/license/
