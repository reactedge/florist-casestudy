<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->



# Application architecture

# General instructions

Use the skills below to complete your tasks. Follow their established
conventions and architectural decisions.

If you identify an improvement that conflicts with these instructions,
document it in `issues.md` at the project root, explaining the proposed
change and its benefits. Create the file if it does not exist and append
new suggestions without overwriting existing entries.

Continue with the current task following the existing instructions.

## Next.js systems

Use [nextjs-systems](.agents/skills/nextjs-systems/SKILL.md) for
new Next.js application initialisation, application architecture, stylesheet organisation,
configuration and API service boundaries.

## Design

Use [design](.agents/skills/design/SKILL.md) for layout, brand identity,
colour palette, typography and reusable visual components, including
CardContent and HeroCard.

## SEO

Use [seo](.agents/skills/seo/SKILL.md) for page metadata, semantic HTML,
accessibility and navigation for people, search engines and AI agents.

## JSX content

Use [jsx-content](.agents/skills/jsx-content/SKILL.md) when building
or refactoring Next.js page content and components.

## ReactEdge

Use [reactedge](.agents/skills/reactedge/SKILL.md) for ReactEdge
widget integration. Never edit published widget code directly.
ReactEdge owns widget behaviour, package builds and SSR components.

## CI

Use [ci](.agents/skills/CI/SKILL.md) for continuous integration
and deployment configuration.