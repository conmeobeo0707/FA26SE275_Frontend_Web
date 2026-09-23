# FA26SE275_Frontend — Project Structure

React 19 + TypeScript + Vite web application. This document describes the layering
strategy used in `src/`, why it's organized this way, and how a new feature or role
should be slotted in.

## Stack

- **React 19** + **TypeScript**, bundled with **Vite 6**
- **react-router-dom v7** for routing (declarative `<Routes>`, nested layouts, route guards)
- **Tailwind CSS 4** for styling, **shadcn/ui** (Radix primitives) for the component kit
- **react-hook-form** + **zod** for form state/validation
- **axios** for HTTP, **@tanstack/react-query** for server-state caching (installed, not yet wired up)
- **zustand** for client-side state (installed; `src/stores/` currently empty — reserved for future use)

## Top-level layering pattern: package by *layer*, with role/feature subfolders inside `pages/`

The codebase is organized primarily as **package by technical layer** (`components`,
`pages`, `services`, `routes`, `types`, etc. are the first-level folders), not package
by feature/module. Inside the `pages` layer specifically, folders are further split
**by role/feature** (`admin/`, `baker/`, `staff/`, `store/`, `recipes/`, ...), which is
a hybrid: layer-first, then role-second.

```
src/
├── App.tsx                # Root component, mounts providers + router
├── main.tsx                # Vite/React entry point
├── vite-env.d.ts
│
├── assets/                 # Static assets (images, svgs) imported by components
│
├── components/              ── LAYER: presentation building blocks
│   ├── common/               # App-specific reusable components (cards, headers)
│   ├── layout/                # Structural/chrome components (Sidebar, Header, Breadcrumbs)
│   └── ui/                    # Generic shadcn/ui primitives (button, dialog, table, ...)
│
├── config/                  ── LAYER: static configuration
│   ├── navigation.ts          # Sidebar/nav menu definitions (likely role-aware)
│   └── routes.ts               # Centralized ROUTES path constants (single source of truth)
│
├── contexts/                ── LAYER: React context providers
│   └── AuthContext.tsx        # Auth state provider (current user, login/logout)
│
├── hooks/                   ── LAYER: reusable hooks
│   └── useAuth.ts             # Consumes AuthContext
│
├── layouts/                 ── LAYER: page shells / route-level layout components
│   ├── PublicLayout.tsx        # Wraps unauthenticated/public pages
│   ├── AuthLayout.tsx           # Wraps login/register/forgot-password pages
│   └── DashboardLayout.tsx      # Wraps authenticated app shell (sidebar + header)
│
├── lib/                     ── LAYER: framework-agnostic helpers
│   └── utils.ts                # e.g. `cn()` class-merging helper for Tailwind
│
├── mockdata/                ── LAYER: static mock/fixture data (pre-backend-integration)
│   ├── dashboard.ts, notifications.ts, recipes.ts, stores.ts, users.ts
│
├── pages/                   ── LAYER: route-level screens, sub-split BY ROLE/FEATURE
│   ├── public/                 # Unauthenticated pages (Home)
│   ├── auth/                   # Login, Register, ForgotPassword, ResetPassword
│   ├── dashboard/               # Role-specific dashboard variants + shared Settings/Notifications
│   ├── profile/                  # Profile, EditProfile (shared across roles)
│   ├── recipes/                   # Recipe browsing/detail/create/favorites (shared feature)
│   ├── reports/, support/           # Shared features
│   ├── errors/                       # NotFound, Unauthorized
│   ├── admin/                          # role="admin" only screens
│   ├── staff/                            # role="staff" only screens
│   ├── store/                              # role="store" only screens
│   └── baker/                                # role="baker" only screens
│
├── routes/                  ── LAYER: routing/guard logic
│   ├── AppRouter.tsx            # Central route tree (see below)
│   ├── ProtectedRoute.tsx        # Redirects unauthenticated users to /login
│   ├── PublicRoute.tsx            # Redirects authenticated users away from auth pages
│   └── RoleGuard.tsx               # Restricts a route subtree to `allowedRoles`
│
├── services/                ── LAYER: API access (one file per backend resource)
│   ├── api.ts                   # Shared axios instance (baseURL from VITE_API_BASE_URL)
│   ├── authService.ts, campaignService.ts, recipeService.ts, reportService.ts, userService.ts
│
├── stores/                  ── LAYER: zustand client-state stores (currently empty/reserved)
│
├── styles/                  ── LAYER: global CSS
│   └── globals.css
│
├── types/                   ── LAYER: shared TypeScript types
│   └── auth.ts, recipe.ts, user.ts, index.ts
│
└── utils/                   ── LAYER: generic utility functions (currently empty/reserved)
```

## Role model

Roles are defined implicitly by string literals used in `RoleGuard` and `types/user.ts`:
**`admin` | `staff` | `store` | `baker`**, plus an implicit "authenticated, no special role"
tier (shared dashboard/profile/recipes pages) and a "guest" (unauthenticated) tier.

> Note: the Mobile app's `AppRole` enum uses `learner` instead of a role-less
> authenticated tier, and has no `admin`/`staff` roles. The two apps' role models are
> **not** 1:1 — see `app_role.dart` in the Mobile project for the documented mismatch.

## Routing architecture (`src/routes/AppRouter.tsx`)

Routes are nested three levels deep to compose layout + auth-guard + role-guard:

1. **`PublicLayout`** — public routes (`/`, `/recipes`, `/recipes/:id`, `/unauthorized`), no auth required.
2. **`PublicRoute` → `AuthLayout`** — guest-only auth pages (login/register/forgot/reset);
   `PublicRoute` redirects *away* if already authenticated.
3. **`ProtectedRoute` → `DashboardLayout`** — everything requiring authentication.
   Inside this branch, common authenticated pages (dashboard, profile, settings,
   notifications, recipes, reports, support) are unguarded by role, while
   role-exclusive subtrees are wrapped in `<RoleGuard allowedRoles={[...]} />`
   (one guard block per role: admin, staff, store, baker).

All path strings are centralized in `src/config/routes.ts` (`ROUTES` object) —
components should reference `ROUTES.xxx`, never hardcode path strings.

## Data flow / where things live

- **Auth state**: `contexts/AuthContext.tsx`, consumed via `hooks/useAuth.ts`.
- **Server calls**: one function-per-resource file in `services/`, all built on the
  shared `axios` instance in `services/api.ts`.
- **Mock data**: `mockdata/` provides static fixtures for pages built ahead of backend
  endpoints being ready; expect these to be swapped for real `services/*` calls over time.
- **Forms**: `react-hook-form` + `zod` resolvers (`@hookform/resolvers`) — form schemas
  are expected to live near their page or in `types/`.
- **Styling**: Tailwind utility classes; shared/generic primitives in `components/ui/`
  (shadcn-generated, treat as vendored — avoid hand-editing beyond what shadcn's CLI
  produces); app-specific composites in `components/common/`; structural chrome in
  `components/layout/`.

## Conventions to follow when adding a feature

- **New shared page** (visible to any authenticated role): add under the relevant
  existing `pages/<feature>/` folder (or create one), route it inside the
  `ProtectedRoute → DashboardLayout` block in `AppRouter.tsx`, and add its path to
  `ROUTES`.
- **New role-exclusive page**: add under `pages/<role>/`, route it inside that role's
  existing `<RoleGuard allowedRoles={["<role>"]} />` block (create a new one only for
  a genuinely new role).
- **New API resource**: add a `xxxService.ts` in `services/`, using the shared `api`
  axios instance — don't instantiate a new axios client per service.
- **New generic UI primitive**: prefer generating via shadcn's CLI into `components/ui/`;
  reusable app-specific components go in `components/common/`.
