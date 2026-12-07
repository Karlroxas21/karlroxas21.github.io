# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server with HMR
npm run build        # tsc type-check + Vite production build
npm run lint         # ESLint
npm run format       # Prettier (auto-fix)
npm run format:check # Prettier (check only)
npm run preview      # Preview production build locally
npm run deploy-worker # Deploy Cloudflare Worker (AI proxy)
```

No test suite exists. Husky runs Prettier on staged files before each commit via lint-staged.

## Architecture

**Stack**: React 19 + TypeScript + Vite 7 + Tailwind CSS 4 + React Router 7 (HashRouter)

HashRouter is intentional — GitHub Pages static hosting can't handle history API, hashes avoid 404s.

### Content Architecture

All site content lives in a single file: `src/components/data.tsx` — exports `PROFILE`, `ABOUT`, `EXPERIENCE`, `PROJECTS`, `POSTS`, `NOW_ITEMS`, `LINKS`. No CMS or database. The AI chatbot system prompt at `src/constants/chatbot-context.ts` compiles this data into natural language.

### Routing

```
/                   → App.tsx (portfolio home, all sections)
/blogs/:title       → Blog.tsx (markdown post, fetched from public/files/articles/; a lazy chunk)
*                   → NotFound.tsx
```

### Theme

`src/providers/ThemeProvider.tsx` + `src/providers/theme-context.ts` — Context API. Follows `prefers-color-scheme`, live, until the visitor uses the toggle; only that pick goes to localStorage. Sets `data-theme` on `<html>` + `dark` class. The inline script in `index.html` applies the same rule before first paint, so change the two together. The product pages have colours of their own and ignore the theme. Use `useTheme()` hook.

### Site design: the thread

The personal site (home, blog post, 404) is paper, ink and one red thread. Each of its pages is wrapped in `.site`, which scopes its type and focus ring so the product pages stay untouched, and opens with `Chrome`, the top bar. Its styles are the first part of `src/index.css`; the RainyDays block at the end of that file is separate. Type is Mona Sans with IBM Plex Mono labels, loaded in `index.html` (Inter there is for the product pages).

`src/features/thread/` is the motif. `Knot` is a 2D canvas tangle that fills its positioned parent and combs out into the page's 12 lanes (6 on a phone) by the time it reaches that parent's `[data-thread-end]` element, where the red thread comes out. `lost`, the 404, never untangles. It redraws only during its intro, while the page scrolls past it, or while a mouse stirs it. `Rule` is a hairline along the top of its positioned parent that rings when a mouse crosses it. The feature's CSS must stay inside `@layer components`: unlayered, it would beat the page styles.

From the knot the thread runs down the left margin in CSS. `Section` (`src/components/Section.tsx`) is one stop on it and every home section goes through it; their numbers come from a CSS counter. A scroll timeline named `--section` turns the thread red as far as the reading line, 55% down the screen, and `Chrome` marks the current section with an IntersectionObserver on that same line, so change the two together. `NAV` in `Chrome.tsx` must match the section `id`s. With reduced motion, or without scroll timelines, the whole thread is red and the knot is still.

The earlier three.js cube cover is parked in `archive/cover/`. It is not built, and needs `three` installed again to come back.

### AI Chatbot

Two providers in `src/lib/ai-chat.ts`: Gemini (direct) or OpenRouter (via Cloudflare Worker proxy in production). Worker at `withered-shape-02b5/` proxies OpenRouter so the API key never ships in frontend JS.

Env vars:

- `VITE_G_ID` — Google Analytics 4 measurement ID
- `VITE_AI_ENDPOINT` — Cloudflare Worker URL (proxies OpenRouter)
- `VITE_OPENROUTER_MODEL` — model string, defaults to `anthropic/claude-haiku-4-5`

### Cloudflare Worker

Lives in `withered-shape-02b5/`. Deploy with Wrangler: `wrangler secret put OPENROUTER_API_KEY`, then `wrangler deploy`. CORS origin allowlist is hardcoded in `withered-shape-02b5/src/worker.js`.

## Project Structure (Bullet Proof React)

Strict feature-sliced architecture. No exceptions.

### Directory Layout

```
src/
  assets/           # global static assets
  components/       # shared UI only — no feature-specific code
  constants/        # global constants
  features/         # feature modules (self-contained)
    <feature>/
      components/   # feature-local components
      hooks/        # feature-local hooks
      types/        # feature-local types
      utils/        # feature-local utils
      index.ts      # public API — ONLY export from here
  hooks/            # shared hooks (used by 2+ features)
  lib/              # 3rd-party configs and wrappers
  pages/            # route-level components (thin — orchestrate features only)
  providers/        # React context providers
  routes/           # route config
  types/            # global types
  utils/            # shared utils (used by 2+ features)
```

### Strict Rules

**1. No cross-feature imports.**
`features/foo` MUST NOT import from `features/bar`. Shared code → extract to `src/components/`, `src/hooks/`, `src/utils/`, or `src/lib/`.

**2. Barrel exports only.**
All external imports from a feature MUST go through `features/<name>/index.ts`. Never import internal paths like `features/foo/components/Bar` from outside that feature. Internals are private.

**3. Colocate feature code.**
Feature-specific components, hooks, types, and utils live inside `features/<name>/`. Do NOT place feature-specific code in shared directories.

**4. Pages are thin.**
`src/pages/` components contain no business logic, no API calls, no state management. They only compose and arrange feature exports.

**5. Shared dirs are strictly shared.**
`src/components/`, `src/hooks/`, `src/utils/` contain ONLY code used by 2+ features or pages. If only one feature uses it → colocate inside that feature directory.

**6. No implicit public APIs.**
Never import from a feature's internal file from outside its directory. If something must be shared externally, add it explicitly to that feature's `index.ts`.

### Current Feature Mapping

| Feature     | Location                  | Status     |
| ----------- | ------------------------- | ---------- |
| `rainydays` | `src/features/rainydays/` | Migrated   |
| `postwall`  | `src/features/postwall/`  | Migrated   |
| `thread`    | `src/features/thread/`    | Built here |

All of them live under `src/features/` with a barrel `index.ts`; their pages only compose barrel exports. The `mmg` feature was deleted (components, pages, routes and `public/images/mmg`); recover it from git history if needed.

Do not create new code in `src/components/<feature>/` — shared UI only.

## Code Style

Prettier config (`.prettierrc`): single quotes, trailing commas (es5), `printWidth: 120`, `tabWidth: 4`.

Path alias `@components/*` maps to `src/components/` (configured in `tsconfig.app.json` + `vite.config.ts`).

## Deployment

GitHub Actions (`.github/workflows/deploy.yml`) deploys on push to `main` → `gh-pages` branch → `karlroxas.is-a.dev`.
