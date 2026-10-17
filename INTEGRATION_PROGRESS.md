# Frontend–Backend Integration: Progress Report

_Scope: `FA26SE275_Frontend` (web app) wired to the Spring Boot backend documented in `API_REFERENCE.md`. Last updated 2026-10-15._

## 1. Executive Summary

All backend-API groups with a corresponding real page have been wired to the real services built earlier in this effort. **TypeScript and ESLint are clean** on every file this work touched — the only pre-existing failures (`StoreDashboard.tsx`) predate this session and are unrelated (confirmed via `git diff`, which shows zero changes to that file). **No backend was reachable in this environment**, so every integration below is implemented and locally type/lint-validated but **not verified against live data**.

Three pages were deliberately **left on mock data** because the backend has no matching capability at all (not "incomplete," genuinely absent): `UserManagementPage.tsx` (admin+customer listing), `PaymentManagement.tsx` and `CashFlowPage.tsx` (order payments / income cash-flow). Several built services have **no consuming page** (`cartService`, `hobbyService`/`adminHobbyService`, `walletService`/`topUpService`/`payoutService`, `customerProfileService`), and three recipe sub-resource services (`ingredientService`, `toolService`, `recipeStepService`) were built but turned out **unused in practice** — the recipe editor manages ingredients/steps/tools as embedded fields on the recipe itself, not via their standalone CRUD endpoints.

Also found, **outside this integration work**: another uncommitted change in the working tree flipped `UserRole`/`AccountStatus` string casing (`"admin"` → `"ADMIN"`, etc.) across `navigation.ts`, `mockdata/dashboard.ts`, `mockdata/users.ts`, `Dashboard.tsx`, and `adminService.ts`. That change is **not part of this integration session** — noted here so it isn't misattributed.

## 2. Integration Status by Functional Group

| Group | Status | Notes |
|---|---|---|
| **Auth** | ✅ Integrated | login, register, verify-email, forgot/reset password, refresh-on-401 interceptor, forced-logout event all real. `loginWithGoogle`/`completeOnboarding` stay mocked — no backend endpoint. |
| **Profile (user)** | ✅ Integrated | `GET/PUT /users/me`, avatar upload/remove — via `AuthContext.updateProfile/uploadAvatar/removeAvatar`, consumed by `EditProfile.tsx`. |
| **Profile (customer)** | ⬜ N/A | `customerProfileService` built, zero consumers — this web app has no `CUSTOMER` role in its UI. |
| **Recipes (public)** | ✅ Integrated | `Recipes.tsx`, `RecipeDetails.tsx` via `recipeApiService`/`recipeCommentService`/`recipeRatingService`/`recipeCategoryService`. |
| **Recipe authoring (bakerstaff)** | ✅ Integrated | `MyRecipesPage.tsx`, `RecipeEditorPage.tsx`, `RecipeDetailPage.tsx`, `CommentManagement.tsx`, `RatingOverview.tsx`, `AIVideoGeneration.tsx`, `BakerstaffDashboard.tsx`. Ingredients/steps/tools go through the recipe's own create/update payload, not the dedicated `ingredientService`/`toolService`/`recipeStepService` (those three are built, unused). |
| **Hobbies** | ⬜ N/A | `hobbyService`/`adminHobbyService` built, zero consumers — no hobby-management page exists anywhere in the app. |
| **Cart** | ⬜ N/A | `cartService` built, zero consumers — no cart/checkout page exists. |
| **Product/catalog** | ✅ Integrated | `ProductManagementPage.tsx` via `productApiService`/`productCategoryService`/`mediaService`. Cost price and manual stock-qty inputs kept local-only (no backend field for either). |
| **Expense vouchers** | ✅ Integrated | `ExpenseVoucherPage.tsx` via `expenseVoucherService`/`expenseCategoryService`. Draft/approve workflow dropped (backend has only ACTIVE/CANCELLED). |
| **Wallet/top-up/payout** | ⬜ N/A | All three services built, zero consumers — no page references wallet/top-up/payout concepts. |
| **Order payments / cash flow** | 🚫 Blocked | `PaymentManagement.tsx`, `CashFlowPage.tsx` left mocked — no Order, Payment, or cash-flow-aggregate controller exists in the backend at all. |
| **Admin accounts (staff)** | ✅ Integrated | `StaffManagementPage.tsx` via `adminAccountService` (STAFF/MANAGER/BAKER_STAFF only). |
| **Admin accounts (all roles)** | 🚫 Blocked | `UserManagementPage.tsx` left mocked — backend's admin-accounts endpoint excludes ADMIN and CUSTOMER entirely; no endpoint lists either. |
| **Notifications** | ✅ Integrated | `NotificationButton.tsx`, `dashboard/Notifications.tsx` via `notificationService`, including working mark-read/mark-all-read (previously inert). |
| **Reports** | 🚫 Blocked | `ReportsManagement.tsx` still uses `reportService`/`mockAdminDashboard` — no real "reports" endpoint exists anywhere in the backend. |
| **Suppliers / Inventory / Orders (manager+staff)** | 🚫 Blocked | `SupplierManagementPage.tsx`, `InventoryPage.tsx`, `OrderManagementPage.tsx`, `DamagedGoodsPage.tsx`, and their staff-side equivalents remain on inline `MOCK_*` arrays — no Supplier, Inventory, or Order controller exists in the backend. Not touched this session. |

## 3. Files Created and Modified, Grouped by Area

**New service files (21):** `pageParams.ts`, `customerProfileService.ts`, `hobbyService.ts`, `adminAccountService.ts`, `cartService.ts`, `expenseCategoryService.ts`, `expenseVoucherService.ts`, `notificationService.ts`, `walletService.ts`, `topUpService.ts`, `payoutService.ts`, `productCategoryService.ts`, `productApiService.ts`, `recipeApiService.ts`, `recipeCategoryService.ts`, `ingredientService.ts`, `recipeStepService.ts`, `toolService.ts`, `recipeCommentService.ts`, `recipeRatingService.ts`, `recipeBookmarkService.ts`, `mediaService.ts`

**Extended existing services:** `api.ts` (response interceptor, `withCredentials`), `authService.ts` (password-reset flow, refresh/logout, `clearLocalSession`/`updateStoredUser`), `userService.ts` (`updateMe`/`uploadAvatar`/`removeAvatar`)

**New type files (10):** `cart.ts`, `hobby.ts`, `customerProfile.ts`, `adminAccount.ts`, `expenseApi.ts`, `notificationApi.ts`, `wallet.ts`, `media.ts`, `catalogApi.ts`, `recipeApi.ts` — plus `common.ts` extended (`ApiEnvelope`, `ApiPageResponse`, `SpringPage`, `PageParams`) and `auth.ts` extended (`UpdateProfilePayload`, context methods)

**New adapter:** `src/lib/recipeAdapters.ts`

**Pages rewired to real services:** `ForgotPassword.tsx`, `ResetPassword.tsx` (rebuilt from a disabled placeholder), `EditProfile.tsx`, `Recipes.tsx`, `RecipeDetails.tsx`, `CommentManagement.tsx`, `RatingOverview.tsx`, `BakerstaffDashboard.tsx`, `AIVideoGeneration.tsx`, `MyRecipesPage.tsx`, `RecipeEditorPage.tsx`, `RecipeDetailPage.tsx`, `NotificationButton.tsx`, `dashboard/Notifications.tsx`, `ProductManagementPage.tsx`, `ExpenseVoucherPage.tsx`, `StaffManagementPage.tsx`

**Routing/infra fixes made along the way:** `ProtectedRoute.tsx` (removed leftover git-conflict markers in a comment), `routes.ts`/`AppRouter.tsx` (added missing `ROUTES.resetPassword`, re-enabled its route), `AuthContext.tsx` (forced-logout listener, new profile methods)

**Unrelated pre-existing changes in the working tree (not from this session):** `config/navigation.ts`, `mockdata/dashboard.ts`, `mockdata/users.ts`, `pages/dashboard/Dashboard.tsx`, `services/adminService.ts` — all part of an uncommitted role-casing change (`"admin"` → `"ADMIN"` etc.) that predates this integration work.

## 4. Remaining Mock Pages and Reasons

| Page | Reason |
|---|---|
| `UserManagementPage.tsx` | Backend admin-accounts endpoint can't list ADMIN or CUSTOMER |
| `PaymentManagement.tsx` | No order-payment entity/endpoint |
| `CashFlowPage.tsx` | No income/cash-flow aggregate endpoint |
| `ReportsManagement.tsx` | No reports endpoint |
| `AIModerationLogs.tsx`, `StoreManagement.tsx` | No moderation-log or store-management endpoint |
| `SupplierManagementPage.tsx` + staff equivalent | No Supplier controller |
| `InventoryPage.tsx`, `DamagedGoodsPage.tsx` + staff equivalents | No Inventory controller |
| `OrderManagementPage.tsx` + staff equivalent | No Order controller |
| `AdminDashboard.tsx`, `StaffDashboard.tsx`, `StoreDashboard.tsx` | Depend on the same missing aggregates above |

## 5. Unused Services and Why

- `customerProfileService.ts` — no `CUSTOMER` role in this web app's UI
- `hobbyService.ts` / `adminHobbyService` (same file) — no hobby-management page built
- `cartService.ts` — no cart/checkout page built
- `walletService.ts`, `topUpService.ts`, `payoutService.ts` — no page references these concepts
- `ingredientService.ts`, `toolService.ts`, `recipeStepService.ts` — built per-controller as planned, but the recipe editor sends ingredients/steps/tools embedded in the recipe's own create/update call rather than through their standalone CRUD endpoints; nothing currently needs the standalone list/get/update/delete operations they expose

## 6. Backend Gaps and Prioritized Recommendations

| Priority | Gap | Affected page(s) | Evidence | Why mocking can't be safely replaced | Suggested next step |
|---|---|---|---|---|---|
| High | No Order entity/endpoint | `OrderManagementPage.tsx` + staff equivalent, `PaymentManagement.tsx` | 0 of 24 BE controllers mention Order | Can't represent a customer order's lifecycle (status, items, totals) with any existing endpoint | Design/implement an Order controller + persistence before any order-facing page can be integrated |
| High | No order-level Payment or cash-flow aggregate | `PaymentManagement.tsx`, `CashFlowPage.tsx` | Payment controllers only cover store `Wallet`/`TopUp`/`Payout` (store-funding concepts), not per-order payment records or income | Fabricating income figures would misrepresent real revenue | Add an order-payment record endpoint and a cash-flow aggregate (or compute client-side once Order+Payment exist) |
| High | Admin accounts endpoint excludes ADMIN/CUSTOMER | `UserManagementPage.tsx` | `AdminAccountController` only accepts `STAFF\|MANAGER\|BAKER_STAFF` in `CreateStaffAccountRequest`/list results | No endpoint returns admin or customer rows at all | Either extend this endpoint's scope or add a dedicated customer-listing endpoint, depending on intended admin UX |
| Medium | No Supplier/Inventory controllers | `SupplierManagementPage.tsx`, `InventoryPage.tsx`, `DamagedGoodsPage.tsx` + staff equivalents | 0 of 24 BE controllers mention Supplier or Inventory (stock lives only as `ApiProduct.stockQuantity`, a read-only rollup) | No way to record goods receipts, supplier debt, or stock adjustments | Needs a dedicated inventory/supplier module; significant backend scope, not a quick add |
| Medium | No reports/moderation-log endpoint | `ReportsManagement.tsx`, `AIModerationLogs.tsx` | No Report/Moderation controller found | Nothing to fetch | Define what "reports" means on this product (recipe-flagging? sales reports?) before building an endpoint |
| Low | Dashboard aggregates | `AdminDashboard.tsx`, `StaffDashboard.tsx`, `StoreDashboard.tsx` | Depend on the Order/Payment/Report gaps above | Downstream of the above — not independently blocked | Revisit once Order/Payment/Reports exist |

## 7. Validation and Testing Results

- **TypeScript (`npx tsc -b --noEmit`)**: 4 pre-existing errors in `StoreDashboard.tsx` only (confirmed via `git diff` — zero changes to that file in this session, so these predate this work). Every file this session touched compiles clean.
- **ESLint (`npx eslint .`)**: 0 errors, 5 warnings — all pre-existing `react-refresh/only-export-components` style warnings on shadcn boilerplate (`badge.tsx`, `button.tsx`, `form.tsx`, `tabs.tsx`) and `AuthContext.tsx` (context+hook co-exported, a pattern that predates this session's edits to that file).
- **Automated tests**: none configured (`package.json` has no `test` script).
- **Live backend**: not available in this environment at any point — every "✅ Integrated" item above is **implemented and type/lint-validated only**, not verified against real HTTP responses. Specific things that most need a live check: the refresh-token retry/concurrency logic in `api.ts`, image upload round-trips (`mediaService`), the fetch-full→flip→resubmit pattern used for recipe/product status toggles, and pagination shapes (`ApiPageResponse` vs `SpringPage`) actually matching what the server returns.

## 8. Recommended Next Steps

1. **Run against a live backend** once available — prioritize the auth refresh flow and the two fetch-then-resubmit status toggles (recipe publish/hide, product active/inactive), since those have the most moving parts.
2. **Confirm the backend-gaps register with the backend team** before any further FE work in Order/Supplier/Inventory/Report territory — those are backend scope, not something the frontend can route around.
3. **Decide the fate of `UserManagementPage.tsx`** — either narrow it to match `StaffManagementPage.tsx`'s real scope (making one of the two pages redundant) or wait for a broader admin-accounts endpoint.
4. Resolve the pre-existing uncommitted role-casing change in `navigation.ts`/`mockdata/*`/`Dashboard.tsx`/`adminService.ts` separately — it's unrelated to this integration and should be reviewed/committed (or reverted) on its own.
