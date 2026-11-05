# Frontend–Backend Integration: Progress Report

_Scope: `FA26SE275_Frontend` (web app) wired to the Spring Boot backend at `BE-AI-driven-recipe-and-ingredient-marketplace-for-bakers`. Last updated 2026-11-04 (BE HEAD `6be0976`, 45 controllers)._

## 1. Executive Summary

**Correction to the 2026-10-15 version of this report**: that version undercounted the backend (claimed 24 controllers; actual count is 35) and wrongly marked Order, order-level Payment, Supplier, and Inventory as "backend doesn't exist at all." A verification pass against the live BE source on 2026-10-17 found all four modules fully implemented server-side (plus Receipt Voucher, Shipping, and Customer Address — modules the original report didn't mention). The previously claimed `walletService`/`topUpService`/`payoutService` backend controllers do not exist in the BE at all — that part of the original report had it backwards.

**2026-11-04 update:** the Staff/Manager side is now wired to the real backend. The service layers built on 2026-10-17 are consumed by real pages: orders (`OrdersView` → `OrderManagementPage` + `StaffOrdersPage`), wholesale request-quotes (`RequestQuotesPage`, new BE module), receipt vouchers/categories (`ReceiptVoucherPage`), cash flow (`CashFlowPage`), payments overview (`PaymentManagement`), supplier debt + supplier payments (`SupplierDebt`, new BE endpoints), supplier CRUD (`SuppliersView` → `SupplierManagementPage` + `StaffSupplierPage`) and the manager `DashboardPage`. Still mocked: `ShrinkageManagement`, the dashboard's top-products table and low-stock count, `PaymentManagement`'s per-payment list (no BE endpoint), the warehouse pages (`InventoryPage`, `DamagedGoodsPage`, staff inventory/batch/check/purchase pages) and the admin pages listed in §4. Also since 2026-10-17 the BE **removed** the Wallet/TopUp/Payout controllers and **added** `request-quotes`, `suppliers/{id}/payments`, `admin/customers`, customer public profile, recipe interactions and recommendations — see `API_REFERENCE.md` (sections 40-45, anomalies 17-19). `tsc -b` shows only the 4 pre-existing `StoreDashboard.tsx` errors; `eslint` is clean on every new/touched file. No backend was reachable in this environment, so nothing below has been verified against live HTTP responses.

Genuinely still absent from the backend (confirmed against the live controller inventory, not just the old report's guess): a dedicated **Reports** controller, **AI-moderation-log** controller, and **Store-management** controller. The **admin-accounts gap is also confirmed real**: `AdminAccountController` only accepts/lists `STAFF|MANAGER|BAKER_STAFF`; no endpoint lists `ADMIN` or `CUSTOMER` accounts.

Also still true: three recipe sub-resource services (`ingredientService`, `toolService`, `recipeStepService`) are built but unused — the recipe editor manages ingredients/steps/tools as embedded fields on the recipe payload. Other built services with no consuming page: `cartService`, `hobbyService`/`adminHobbyService`, `customerProfileService`, `orderService` (customer-side), `paymentService`, `customerAddressApiService`, and the warehouse services other than the read-only `stockInService.list` used by `SupplierDebt` (see §5).

**Cross-reference**: `API_REFERENCE.md` (re-verified 2026-11-04) documents all 45 controllers. Points that affect the wired pages:
- **`receiptVoucherService.ts`'s `list()` always passes `page` explicitly** — the backend's `ReceiptVoucherController.getAll` has a malformed `@RequestParam(defaultValue = " 0")` (leading space); the service now enforces `page`/`size` so callers cannot omit it (API_REFERENCE.md anomaly 13).
- **The entire `warehouse/*` module and `/api/suppliers/**` have no role gating** (no `@PreAuthorize`) — any authenticated role, including CUSTOMER, can call them. The FE hides write actions by role (supplier delete = Manager only, receipt-category writes = Manager only) but that is UI-level only (API_REFERENCE.md anomalies 10, 19).
- A **`ShipmentWebhookController` (`/api/v1/webhooks/goship`) gap** is still open: no `@PreAuthorize` and not in the `permitAll()` list, so Goship's server-to-server callback likely cannot authenticate; shipment status in the order detail may therefore lag (API_REFERENCE.md anomaly 9).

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
| **Wallet/top-up/payout** | ❌ Does not exist | Backend has no Wallet/TopUp/Payout controller at all — the prior report's claim that these were built-but-unused was wrong; nothing to build against. |
| **Orders** | ✅ Integrated | `OrdersView` (shared by `OrderManagementPage` + `StaffOrdersPage`) via `staffOrderService`: server-side status/payment filters + paging, detail sheet with shipment (`staffShipmentService`), status advance, cancel with reason, and "create order for customer" (`CreateOrderDialog`: saved addresses via `staffCustomerAddressService`, products via `productApiService`, shipping quote via `shippingService`). Customer id is still typed by hand — see `BE_REQUESTS.md` §1. Customer-side `orderService` unused (no CUSTOMER UI). |
| **Order payments** | 🟡 Partial | `PaymentManagement.tsx` now shows monthly revenue vs expense and last-30-day daily revenue (`staffOrderService.revenueReport` + `expenseVoucherService.report`). The per-payment list stays unavailable: BE has only `POST /payments/orders/{id}/payos-link`, no listing endpoint. `paymentService` unused. |
| **Request quotes (wholesale)** | ✅ Integrated | New BE module. `RequestQuotesPage` (Manager + Staff routes) via new `requestQuoteService`: list/detail, claim (409 → "already handled"), mark ordered, reject (reason required, ≤500). Verified BE rule: while `IN_PROGRESS` only the handler or a MANAGER may act (403); `reject` from `PENDING` is open to any staff. |
| **Cash flow / receipt vouchers** | ✅ Integrated | `ReceiptVoucherPage` (vouchers + categories; category writes MANAGER-only in the UI, `page` always explicit) via `receiptVoucherService`/`receiptCategoryService`. `CashFlowPage` = yearly chart (order revenue vs expense report, `useYearCashFlow`) + month transaction list (receipt + expense vouchers; receipt vouchers have no month filter so the newest 100 are filtered client-side). |
| **Suppliers** | ✅ Integrated | `SuppliersView` (shared by `SupplierManagementPage` + `StaffSupplierPage`) via `supplierApiService`: keyword search, paging, create/edit; delete is Manager-only in the UI (BE answers 409 when stock-in notes reference the supplier). Mock-only fields with no BE counterpart (code, contact person, tax code, active flag, debt/import-history sheets) were dropped. |
| **Supplier debt / payments** | ✅ Integrated | `SupplierDebt.tsx` via new `supplierPaymentService` (`POST/GET /api/suppliers/{id}/payments`). Debt per supplier is derived from COMPLETED stock-in notes (`stockInService.list`, read-only, up to 2,000 notes) because the BE has no debt-summary endpoint; payment dialog allocates per note (BE: sum must equal amount, ≤ remaining debt → 409). |
| **Inventory (stock in/out/stocktake)** | 🟡 Service layer built, UI not wired | `inventoryService.ts`, `stockInService.ts`, `stockOutService.ts`, `stocktakeService.ts` (`/api/warehouse/*`) built 2026-10-17. `InventoryPage.tsx`, `DamagedGoodsPage.tsx` + staff equivalents still mocked. None of these 5 warehouse controllers have `@PreAuthorize` — no role gating server-side. |
| **Shipping / Customer address** | ✅ Used by orders | `staffShipmentService` (order detail), `staffCustomerAddressService` + `shippingService` (create-order dialog). `customerAddressApiService` unused (no CUSTOMER UI). |
| **Admin accounts (staff)** | ✅ Integrated | `StaffManagementPage.tsx` via `adminAccountService` (STAFF/MANAGER/BAKER_STAFF only). |
| **Admin accounts (all roles)** | 🚫 Blocked | `UserManagementPage.tsx` left mocked — backend's admin-accounts endpoint excludes ADMIN and CUSTOMER entirely; no endpoint lists either. Confirmed still true (`AdminAccountServiceImpl.MANAGED_ROLES`). |
| **Notifications** | ✅ Integrated | `NotificationButton.tsx`, `dashboard/Notifications.tsx` via `notificationService`, including working mark-read/mark-all-read (previously inert). |
| **Manager dashboard** | 🟡 Partial | `DashboardPage.tsx`: revenue/orders (+ % vs previous window), pending-order count, yearly chart and 5 recent orders are real. **Top products table and low-stock count remain mock** (no sales-by-product report; low-stock endpoint exists but belongs to the warehouse scope). |
| **Shrinkage** | 🟡 Mock (intentional) | `ShrinkageManagement.tsx` kept on mock with an on-screen notice: no BE write-off report; closest sources are `DISPOSAL` stock-out notes + stocktake diffs (warehouse scope). |
| **Reports** | 🚫 Blocked | `ReportsManagement.tsx` still uses `reportService`/`mockAdminDashboard` — no dedicated Reports controller exists. (A reports page could now be assembled from `staffOrderService.revenueReport` + the expense report, as `CashFlowPage` already does.) |
| **AI Moderation logs / Store management** | 🚫 Blocked | Confirmed no moderation-log or store-management controller anywhere in the backend. |

## 3. Files Created and Modified, Grouped by Area

### 2026-10-15 session (unchanged, kept for history)
**New service files (21):** `pageParams.ts`, `customerProfileService.ts`, `hobbyService.ts`, `adminAccountService.ts`, `cartService.ts`, `expenseCategoryService.ts`, `expenseVoucherService.ts`, `notificationService.ts`, `walletService.ts`, `topUpService.ts`, `payoutService.ts`, `productCategoryService.ts`, `productApiService.ts`, `recipeApiService.ts`, `recipeCategoryService.ts`, `ingredientService.ts`, `recipeStepService.ts`, `toolService.ts`, `recipeCommentService.ts`, `recipeRatingService.ts`, `recipeBookmarkService.ts`, `mediaService.ts`

**Extended existing services:** `api.ts` (response interceptor, `withCredentials`), `authService.ts` (password-reset flow, refresh/logout, `clearLocalSession`/`updateStoredUser`), `userService.ts` (`updateMe`/`uploadAvatar`/`removeAvatar`)

**New type files (10):** `cart.ts`, `hobby.ts`, `customerProfile.ts`, `adminAccount.ts`, `expenseApi.ts`, `notificationApi.ts`, `wallet.ts`, `media.ts`, `catalogApi.ts`, `recipeApi.ts` — plus `common.ts` extended (`ApiEnvelope`, `ApiPageResponse`, `SpringPage`, `PageParams`) and `auth.ts` extended (`UpdateProfilePayload`, context methods)

**New adapter:** `src/lib/recipeAdapters.ts`

**Pages rewired to real services:** `ForgotPassword.tsx`, `ResetPassword.tsx` (rebuilt from a disabled placeholder), `EditProfile.tsx`, `Recipes.tsx`, `RecipeDetails.tsx`, `CommentManagement.tsx`, `RatingOverview.tsx`, `BakerstaffDashboard.tsx`, `AIVideoGeneration.tsx`, `MyRecipesPage.tsx`, `RecipeEditorPage.tsx`, `RecipeDetailPage.tsx`, `NotificationButton.tsx`, `dashboard/Notifications.tsx`, `ProductManagementPage.tsx`, `ExpenseVoucherPage.tsx`, `StaffManagementPage.tsx`

**Routing/infra fixes made along the way:** `ProtectedRoute.tsx` (removed leftover git-conflict markers in a comment), `routes.ts`/`AppRouter.tsx` (added missing `ROUTES.resetPassword`, re-enabled its route), `AuthContext.tsx` (forced-logout listener, new profile methods)

**Unrelated pre-existing changes in the working tree (not from this session):** `config/navigation.ts`, `mockdata/dashboard.ts`, `mockdata/users.ts`, `pages/dashboard/Dashboard.tsx`, `services/adminService.ts` — all part of an uncommitted role-casing change (`"admin"` → `"ADMIN"` etc.) that predates this integration work.

### 2026-10-17 session (this update)

**New type files (7), all `Api*`-prefixed to sit alongside the old mock types without colliding:**
`orderApi.ts`, `paymentApi.ts`, `inventoryApi.ts`, `supplierApi.ts`, `receiptApi.ts`, `shippingApi.ts`, `addressApi.ts` — registered in `types/index.ts`'s barrel export.

**New service files (14):**
`orderService.ts`, `staffOrderService.ts`, `paymentService.ts`, `inventoryService.ts`, `stockInService.ts`, `stockOutService.ts`, `stocktakeService.ts`, `supplierApiService.ts`, `receiptCategoryService.ts`, `receiptVoucherService.ts`, `shippingService.ts`, `staffShipmentService.ts`, `customerAddressApiService.ts`, `staffCustomerAddressService.ts`

**Pages touched:** none. This was deliberately scoped to service/type layer only, group by group, for review before any UI rewiring.

**Old mock type files left untouched (still consumed by mock pages):** `types/order.ts`, `types/payment.ts`, `types/inventory.ts`, `types/supplier.ts`.

### 2026-11-04 session
**New type files:** `quoteApi.ts`; supplier-payment types appended to `supplierApi.ts`. Existing types fixed: `ApiShipment.shippedAt/deliveredAt` nullable, `ProductUnit.weightGram`, `ApiReceiptVoucher.paymentId/note` nullable.

**New services:** `requestQuoteService.ts`, `supplierPaymentService.ts`. Changed: `receiptVoucherService.list()` always sends `page`/`size`.

**New shared code:** `lib/apiError.ts` (`getApiErrorMessage`, `getApiErrorStatus`), `lib/format.ts`, `hooks/useYearCashFlow.ts`, `components/orders/{OrdersView,CreateOrderDialog,orderUi}`, `components/suppliers/SuppliersView.tsx`, `pages/shared/{RequestQuotesPage,ReceiptVoucherPage}`.

**Pages moved from mock to real data:** `OrderManagementPage`, `StaffOrdersPage`, `CashFlowPage`, `PaymentManagement` (partial), `SupplierDebt`, `SupplierManagementPage`, `StaffSupplierPage`, manager `DashboardPage` (partial). **New pages/routes:** request quotes and receipt vouchers for both MANAGER and STAFF (`ROUTES.*.requestQuotes`, `ROUTES.*.receiptVouchers`, sidebar entries in `config/navigation.ts`).

**Docs added:** `BE_REQUESTS.md` (proposal for a staff customer-search endpoint).

## 4. Remaining Mock Pages and Reasons

| Page | Reason |
|---|---|
| `UserManagementPage.tsx` | Backend admin-accounts endpoint can't list ADMIN accounts or change a customer's status. (`GET /admin/customers` now lists customers — could back a customers-only view.) |
| `ShrinkageManagement.tsx` | No write-off/shrinkage endpoint; would be built from `DISPOSAL` stock-out + stocktake diffs (warehouse scope). Has an on-screen notice. |
| `DashboardPage.tsx` (manager) — top products, low-stock count | No sales-by-product report; low-stock needs the warehouse integration. |
| `PaymentManagement.tsx` — per-payment list | No payment listing endpoint (only PayOS link creation). |
| `InventoryPage.tsx`, `DamagedGoodsPage.tsx`, `StaffInventoryPage.tsx`, `StaffDamagedGoodsPage.tsx`, `BatchManagementPage.tsx`, `InventoryCheckPage.tsx`, `PurchaseReceiptPage.tsx` | Warehouse (B3) not wired yet. Services exist (`inventoryService`, `stockInService`, `stockOutService`, `stocktakeService`). `PurchaseReceiptPage`: the supplier dropdown is now real (`supplierApiService.list`, `MOCK_SUPPLIERS` removed); the receipt list, line items and save button are still mock until stock-in is wired. |
| `ReportsManagement.tsx` | No Reports controller; partially assemblable from revenue + expense reports. |
| `AIModerationLogs.tsx`, `StoreManagement.tsx` | No moderation-log or store-management endpoint. |
| `AdminDashboard.tsx`, `StaffDashboard.tsx`, `StoreDashboard.tsx` | Still mocked; `StoreDashboard.tsx` also has pre-existing type errors (missing `mockStoreDashboard`). |

## 5. Unused Services and Why

- `customerProfileService.ts`, `hobbyService.ts`/`adminHobbyService`, `cartService.ts` — no CUSTOMER role / hobby / cart UI in this web app.
- `ingredientService.ts`, `toolService.ts`, `recipeStepService.ts` — recipe editor sends these embedded in the recipe payload.
- `orderService.ts`, `paymentService.ts`, `customerAddressApiService.ts` — customer-side endpoints; no CUSTOMER UI.
- `inventoryService.ts`, `stockOutService.ts`, `stocktakeService.ts`, and the write methods of `stockInService` — warehouse pages not wired yet (only `stockInService.list` is used, by `SupplierDebt`).
- `walletService.ts` / `topUpService.ts` / `payoutService.ts` — **delete candidates**: the backend controllers no longer exist.

## 6. Backend Gaps and Prioritized Recommendations

| Priority | Gap | Affected page(s) | Evidence / status |
|---|---|---|---|
| High | **No staff-facing customer search** — Staff must type a customer UUID to create an order | `CreateOrderDialog` | Proposal in `BE_REQUESTS.md` §1 (`GET /api/v1/staff/customers?phone=&keyword=`). Open — backend scope |
| High | Admin accounts endpoint excludes ADMIN accounts | `UserManagementPage.tsx` | `AdminAccountServiceImpl.MANAGED_ROLES`. Open |
| Medium | No payment listing/history endpoint | `PaymentManagement.tsx` | Open |
| Medium | No supplier-debt summary endpoint (FE derives it from stock-in notes, max 2,000) | `SupplierDebt.tsx` | Open — an aggregate endpoint would remove the client-side loop |
| Medium | No month filter / report on receipt vouchers | `CashFlowPage.tsx` | FE fetches the newest 100 and filters client-side |
| Medium | No reports / moderation-log / store-management controllers; no sales-by-product report | Reports, moderation, store pages, dashboard top products | Open |
| Medium | No role gating on `/api/suppliers/**`, `/api/warehouse/**`, `/api/products/**` | Staff/Manager UIs | UI-level hiding only; API_REFERENCE.md anomalies 10, 19 |
| Low | Goship webhook not public; no per-status order counts (order tabs show no counts) | Order list/detail | Open |
| Resolved | Orders, cash-flow aggregate, supplier/inventory controllers | — | Services built 2026-10-17; UI wired 2026-11-04 (warehouse UI still pending) |

## 7. Validation and Testing Results

- **TypeScript (`npx tsc -b`)**: only the 4 pre-existing `StoreDashboard.tsx` errors (missing `mockStoreDashboard` export, unrelated). Every file touched in the 2026-10-15, 10-17 and 11-04 sessions compiles clean.
- **ESLint**: clean on every new/touched file in all sessions.
- **Automated tests**: none configured (`package.json` has no `test` script).
- **Live backend**: still not available in this environment. All field names/shapes come from reading BE controllers/DTOs/services, not live responses. To verify once a backend is reachable: order create (shipping rate id round trip), request-quote claim 409 / handler 403, supplier-payment allocation rules, receipt-voucher paging, `LocalDateTime` formats, and whether the warehouse/supplier endpoints are really open to all roles.

## 8. Recommended Next Steps

1. **Send `BE_REQUESTS.md` to the backend team**, then replace the UUID input in `CreateOrderDialog` with a phone/name search.
2. **Wire the warehouse pages** (stock-in/out/stocktake, shrinkage, staff inventory pages) to the existing services; wire `PurchaseReceiptPage`'s receipt list, line items and save (its supplier dropdown is already real).
3. **Run against a live backend** and walk through the §7 checklist.
4. **Delete `walletService`/`topUpService`/`payoutService`** and `types/wallet.ts` (backend removed the controllers).
5. Decide the fate of `UserManagementPage.tsx` (narrow to the real scope, possibly using `GET /admin/customers`).
6. Fix or remove `StoreDashboard.tsx` (pre-existing type errors) and resolve the uncommitted role-casing change in `navigation.ts`/`mockdata/*`/`Dashboard.tsx`/`adminService.ts` separately.
