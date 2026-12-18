---
name: jsx-content
description: Build or refactor Artist Club page content in nextjs-frontend/src/app, including JSX sections, component extraction and semantic HTML. Use reactedge-integration for ReactEdge widgets.
---

# Artist Club JSX

Adapt the ReactEdge widget-agent component conventions to Next.js App Router pages. Read the nearest AGENTS.md and inspect the route, its stylesheet and surrounding components before editing.

## Compose a page

- Keep metadata and page composition in page.tsx. Default to Server Components. Isolate browser APIs, event handlers and state in the smallest interactive client component.
- Return one JSX tree per component. Render mutually exclusive states as conditional children within that tree.
- Give distinct UI sections their own PascalCase .tsx files. Render them as components with typed inputs. Put children in a folder named for the parent beside its file. For example, Home in page.tsx renders Home/Intro.tsx, which renders Home/Intro/Ribbon.tsx.
- Keep formatting and data transforms as ordinary functions. Extract local JSX-producing functions into components.
- Keep returned JSX to 30 lines or fewer per new component. Split by purpose when it grows. Aim for 60–150 characters on substantive JSX lines including indentation, with a maximum of 150. Leave short labels short and give sibling elements separate lines.
- Limit components to six top-level props. Group related data by purpose. Keep handlers within two forwarding components of their owner. Move ownership closer to the consumer or use local context for genuinely shared actions.
- For complex client features, move related transitions and effects into a focused hook and expose typed state and actions. Keep static content simple.

## Preserve meaning and layout

- Keep one page-level main. The intro can own the page h1. Follow the heading hierarchy for labelled sections and connect aria-labelledby to a unique heading ID.
- Use article for standalone items, nav for navigation, p for prose, lists for collections, dl for term pairs, tables for tabular data and figure with figcaption for captioned media. Reserve div for layout wrappers without semantic meaning.
- Use Next.js Link for internal routes, anchors for fragments and buttons for actions. Label controls and embedded frames. Hide purely decorative repetitions and icons from assistive technology.
- During extraction, preserve copy, whitespace, anchor targets, accessible names, class names and DOM relationships used by CSS. Keep unrelated sections untouched.

From nextjs-frontend run `pnpm run typecheck` and `pnpm exec eslint` with the changed TSX paths. For a pure extraction compare rendered markup before and after. For layout changes check narrow and wide views.
