# FA26SE275_Frontend — Project Structure

React 19 + TypeScript + Vite web application. This document describes how `src/` is organized
and where a new page, dialog or helper should go.

## Stack

- **React 19** + **TypeScript**, bundled with **Vite 6**
- **react-router-dom v7** for routing (declarative `<Routes>`, nested layouts, route guards)
- **Tailwind CSS 4** for styling, **shadcn/ui** (Radix primitives) for the component kit
- **react-hook-form** + **zod** for the larger forms; small dialogs use plain `useState`
- **axios** for HTTP; **@tanstack/react-query** on some pages, plain `useEffect` loading on the rest
- **zustand** for client-side state (`src/stores/`)

## Layout of `src/`

Folders are split by technical layer first. Inside `pages/`, they are split by role or by feature.

```
src/
├── App.tsx, main.tsx        # Root component and Vite entry point
├── assets/                  # Static assets
├── components/
│   ├── common/                # Reusable app components (PageHeader, DataPagination, Banner, CopyableId, ...)
│   ├── layout/                # Sidebar, Header, Breadcrumbs
│   ├── ui/                    # shadcn/ui primitives
│   └── <feature>/             # Dialogs, tabs and pickers of one feature: customers, ingredientCatalog,
│                                inventory, inventoryChecks, orders, products, purchaseReceipts, recipeEditor, recipes, ...
├── config/
│   ├── navigation.ts          # Sidebar items and the roles that see them
│   └── routes.ts              # ROUTES path constants
├── contexts/                # AuthContext
├── hooks/                   # All custom hooks (useAuth, useUrlState, useDebouncedEffect, useCatalogList, ...)
├── layouts/                 # PublicLayout, AuthLayout, DashboardLayout
├── lib/                     # Helpers and label/tone maps (apiError, format, orderStatus, ...)
├── pages/                   # Route-level screens, see below
├── routes/                  # AppRouter, ProtectedRoute, PublicRoute, RoleGuard
├── services/                # API access, one file per backend resource, on the axios instance in api.ts
├── stores/                  # zustand stores (notifications, breadcrumb labels)
├── styles/                  # globals.css (Tailwind theme tokens)
└── types/                   # Shared types, re-exported from index.ts
```

## Where pages go

| Case | Location | Examples |
|---|---|---|
| Used by one role | `pages/<role>/` | `manager/CashFlowPage`, `admin/HobbyManagementPage`, `bakerstaff/MyRecipesPage` |
| Shared by several roles: the real page | `pages/<feature>/XPage.tsx` | `orders/OrdersPage`, `suppliers/SuppliersPage`, `purchaseReceipts/PurchaseReceiptPage` |
| Shared by several roles: one entry file per role | `pages/<role>/<Role>XPage.tsx` | `manager/ManagerOrdersPage`, `staff/StaffOrdersPage` |
| Dashboard content per role | `pages/dashboard/` | `ManagerDashboard`, `StaffDashboard` |

Rules:

- No subfolders inside a `pages/<role>/` or `pages/<feature>/` folder.
- Opening `pages/<role>/` shows every page of that role, and that role's routes only point there.
- A file named `<Role>XPage` (`StaffOrdersPage`) is an entry file: one `export { default } from` line to the real
  page. Put no logic in it. If roles see different actions, the real page checks `useAuth().user.role`.
- A role folder never imports from another role folder.
- Route pages in role and feature folders end in `Page`. The `auth`, `dashboard`, `errors`, `profile`,
  `public`, `recipes` and `support` folders don't use the suffix.
- `pages/` holds pages only, and `components/` holds no pages: anything with its own route goes in `pages/`.
  New dialogs, tabs, pickers and detail panels go in `components/<feature>/`,
  even when a single page uses them. Some older pages still have their dialogs inline.
- Summary cards are the exception: `XSummaryCards.tsx` sits beside its page.
- Custom hooks go in `hooks/`; label maps and other non-component helpers go in `lib/`.
- Debounce search boxes with `useDebouncedEffect` instead of a hand-written `setTimeout`.

## Role model

Roles are the `UserRole` values in `types/user.ts`, matching the backend exactly, and are enforced
with `RoleGuard`: **`ADMIN` | `MANAGER` | `STAFF` | `BAKER_STAFF` | `CUSTOMER`**.

- **`ADMIN`**: customer and staff accounts, hobbies, allergens, recommendation knowledge and training.
- **`MANAGER`**: products, orders, quotes, support requests, vouchers, receipts and expenses, cash flow,
  financial report, suppliers and supplier debt, inventory, stocktaking, damaged goods.
- **`STAFF`**: orders, quotes, purchase receipts, receipt and expense vouchers, suppliers, stocktaking,
  batches, inventory, damaged goods.
- **`BAKER_STAFF`**: recipes, the ingredient catalog, AI video generation, comments, ratings.
- **`CUSTOMER`**: mobile app only. Web login is refused for this role.

## Routing (`src/routes/AppRouter.tsx`)

1. **`PublicLayout`**: public routes (home, recipes, unauthorized, customer notice).
2. **`PublicRoute` → `AuthLayout`**: guest-only auth pages. Signed-in users are redirected away.
3. **`ProtectedRoute` → `DashboardLayout`**: everything that needs a login. Shared pages (profile,
   settings, notifications, support) have no role guard; the rest sit in one
   `<RoleGuard allowedRoles={[...]} />` block per role.

All paths live in `src/config/routes.ts` (`ROUTES.ADMIN.*`, `ROUTES.MANAGER.*`, `ROUTES.STAFF.*`,
`ROUTES.BAKERSTAFF.*`, plus top-level keys for public and shared routes). Never hardcode a path.

## Adding a feature

- **Page**: pick the folder from the table above (a shared page also needs an entry file per role), add its path to `ROUTES`, register it in every role's
  block in `AppRouter.tsx`, and add a sidebar item in `config/navigation.ts`.
- **API resource**: add `xxxService.ts` in `services/` using the shared `api` instance.
- **UI primitive**: generate it with the shadcn CLI into `components/ui/`.
- **Component**: `components/<feature>/` if it belongs to one feature, `components/common/` if several use it.
