# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault is a platform for playing games online and competing for the highest score. The README is written in Spanish.

The code is still the `create-next-app` scaffold (`app/layout.tsx`, `app/page.tsx`, `app/globals.css`): there are no games, scoring, persistence or auth yet, so there is no established application architecture to follow.

## Workflow: Spec Driven Design

Features are built spec-first, using the skills from https://github.com/Klerith/fernando-skills (`npx skills@latest add Klerith/fernando-skills`):

1. `/spec <description>` designs a spec and saves it in `specs/`. No code is written in this step.
2. `/spec-impl <NN-spec-name>` implements a spec whose status is "Approved", on a branch named after it.

Only the user can start these two skills. When asked for a large feature that has no spec, suggest `/spec` first.

## Commands

```bash
npm run dev                          # dev server at http://localhost:3000
npm run build                        # production build
npm run start                        # serve the production build
npm run lint                         # ESLint (flat config)
npx eslint app/page.tsx              # lint a single file
npx next typegen && npx tsc --noEmit # type check; typegen creates route types such as LayoutProps
```

No test framework is installed.

## Stack notes

- Next.js 16.5 (App Router), React 19.3, strict TypeScript. The `@/*` import alias maps to the repository root, not to `src/`.
- `next.config.ts` enables `cacheComponents` and `partialPrefetching`, which changes how pages are written:
  - Data fetching is dynamic by default; cache explicitly with the `use cache` directive, `cacheLife` and `cacheTag`. Routes are prerendered as a static shell with dynamic content streamed in.
  - The `runtime` route segment config is not supported.
  - Client-side navigation keeps previous routes mounted but hidden (React `<Activity>`), so component state survives and effects are cleaned up and re-run. Game loops, timers, audio and input listeners must be torn down in effect cleanups, and games need to handle resuming with old state.
  - Docs are in `node_modules/next/dist/docs/app/`: see `getting-started/caching.md` and `guides/preserving-ui-state.md`.
- Tailwind CSS v4 runs through a Turbopack loader (`@tailwindcss/turbopack`, configured in `next.config.ts`). There is no PostCSS or `tailwind.config` file; theme tokens are defined with `@theme` in `app/globals.css`.


## Skills
Usa siempre /frontend-design para diseñar la interfaz de usuario. 