# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # start Vite dev server
npm run build     # tsc -b (type-check both tsconfig projects) then vite build
npm run lint      # eslint .
npm run preview   # serve the production build locally
```

There is no test runner configured yet (`msw` is installed as a dependency but has no handlers/setup wired up).

## Environment

- Env vars live in `.env` / `.env.example` at the **project root** (Vite only reads env files from root, not `src/`). Only `VITE_`-prefixed vars are exposed to client code.
- `VITE_API_BASE_URL` is the one variable currently used, consumed in [src/services/api.ts](src/services/api.ts) as the axios `baseURL`.
- Typed via the `ImportMetaEnv` interface in [src/vite-env.d.ts](src/vite-env.d.ts) — add new `VITE_*` vars there too.

## Architecture

**Stack**: Vite + React 19 + TypeScript (strict), Tailwind CSS v4, shadcn/ui, TanStack Query, React Router, Zustand, React Hook Form + Zod, Axios.

**Bootstrap chain**: `index.html` → [src/main.tsx](src/main.tsx) → wraps `<App />` with `QueryClientProvider` (TanStack Query) and `BrowserRouter` (React Router), then imports `src/styles/globals.css`. [src/App.tsx](src/App.tsx) renders `<AppRouter />`; the top-level `<Routes>` tree lives in [src/routes/AppRouter.tsx](src/routes/AppRouter.tsx) — new pages get registered there, backed by components in `src/pages/`.

**Tailwind v4 is CSS-first**: there is no `tailwind.config.js`. All theme tokens (colors, radii, sidebar/chart palette) are defined as CSS custom properties directly in [src/styles/globals.css](src/styles/globals.css) via `@theme inline`, with light values on `:root` and dark overrides on `.dark`. The Tailwind Vite plugin (`@tailwindcss/vite`) is wired in [vite.config.ts](vite.config.ts) instead of a PostCSS config.

**Path alias**: `@/*` maps to `src/*`, configured in both [tsconfig.app.json](tsconfig.app.json) (`compilerOptions.paths`) and [vite.config.ts](vite.config.ts) (`resolve.alias`) — keep these two in sync if the alias ever changes.

**shadcn/ui**: configured via [components.json](components.json) — style `new-york`, base color `neutral`, icon library `lucide`, CSS variables enabled. Aliases point `@/components`, `@/components/ui`, `@/lib`, `@/hooks` at the matching `src/` folders. Use `npx shadcn add <component>` to generate components rather than hand-writing primitives; it writes into `src/components/ui/`. [src/lib/utils.ts](src/lib/utils.ts) provides the `cn()` helper (`clsx` + `tailwind-merge`) shadcn components expect.

**TypeScript project layout**: [tsconfig.json](tsconfig.json) is a references-only root pointing at [tsconfig.app.json](tsconfig.app.json) (app code, `src/**`, DOM libs, the `@/*` path alias) and [tsconfig.node.json](tsconfig.node.json) (build tooling — `vite.config.ts`). `npm run build` runs `tsc -b` across both before `vite build`, so a type error in either project fails the build.

**Folder scaffold under `src/`** (most are currently empty placeholders, established up front for where new code should go):
- `components/ui` — shadcn-generated primitives; `components/common` — shared app components
- `pages` — route-level views registered in `App.tsx`
- `routes` — router config/route definitions
- `layouts` — shared page shells (e.g. authenticated layout, sidebar)
- `hooks` — shared React hooks
- `stores` — Zustand stores
- `services` — API clients (`services/api.ts` is the shared axios instance; add per-resource modules here)
- `lib` — framework-agnostic helpers (e.g. `cn`)
- `config` — app-level constants/config
- `mockdata` — static/mock fixtures (pairs with the installed but not-yet-configured `msw`)
- `types` — shared TypeScript types

**ESLint**: flat config in [eslint.config.js](eslint.config.js) using `typescript-eslint` recommended (not the type-checked variant), `eslint-plugin-react-hooks`, and `eslint-plugin-react-refresh`. No Prettier is configured.
