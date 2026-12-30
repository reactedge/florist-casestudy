## Run SEO checks before deployment

The CI skill limits workflow changes to site paths. Consider adding the browser SEO test to the shared Art Mosaic workflow so each project can check its generated canonical links, Open Graph tags, robots file and sitemap before release. This would catch incorrect URLs in rendered HTML that type checking alone cannot detect.

## Let visitors withdraw analytics consent

Once visitors accept or reject analytics, the banner disappears and the privacy notice tells them to clear site data to choose again. Add a keyboard-accessible “Cookie settings” control in the shared footer. Verify that visitors can change either choice, that withdrawing consent stops further analytics requests, and that the new choice persists across pages and reloads.

## Make the consent storage key configurable

`nextjs-frontend/src/app/layout.tsx` hardcodes `myflorist:analytics-consent`. Read `NEXT_PUBLIC_COOKIE_STORAGE_KEY` and document it in `nextjs-frontend/.env.example` and the GDPR skill. Keep the current key as the fallback for missing or blank values so existing preferences survive deployment. The Art Mosaic reference spells its variable `NEXDT_PUBLIC_GTM_COOKIE`. Avoid copying that typo.

## Link the GDPR skill from AGENTS.md

Codex discovers the [GDPR skill](.agents/skills/GDPR/SKILL.md), but `AGENTS.md` does not say when to use it. Add it alongside the ReactEdge skill so future cookie consent and privacy settings work includes checks for acceptance, rejection, persistence and withdrawal.


## ReactEdge widget support for changing consent

The withdrawal request above belongs in `@reactedge/cookie-consent`. Version 1.2.0 exposes only `gtmId` and `storageKey`. It has no public control or API to reopen the banner. Add a keyboard-accessible settings control to the package so it handles consent storage, updates across tabs and stopping active analytics when consent is withdrawn. This keeps consuming sites independent of the widget’s storage format and internal events.

Once published, use the package control in the shared footer, update the privacy notice and extend the browser checks to cover changing both choices and stopping mocked analytics after withdrawal.

## Publish the journey-enabled ContactUs package

The ReactEdge integration skill calls for published npm packages. The latest published ContactUs 1.0.0 lacks the journey API requested for the florist demo. The site temporarily pins the unmodified ReactEdge package built from upstream 5efe970. Switch to a published version containing that revision when available and remove the local archive so future upgrades use normal registry checks.
