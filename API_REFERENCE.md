# Backend REST API Inventory
**Repo:** `BE-AI-driven-recipe-and-ingredient-marketplace-for-bakers`
**Base package:** `com.manhnv.capstonebakerai`
**Response envelope:** every endpoint below (except `PayOSWebhookController`, which returns a raw `String`) wraps its payload in `ApiResponse<T>`:
```json
{ "message": "string | null", "success": true, "data": { /* T */ } }
```
(`ApiResponse.success(data)` sets `success=true` with no message; `ApiResponse.error(message)` sets `success=false`.)

_Last re-verified against the live BE source: 2026-11-04 (BE HEAD `6be0976`, "Merge PR #42 feat/warehouse"). 45 controllers; sections 40-45 are new since the previous revision, sections 10-12 no longer exist in the BE._

**Global auth rules** (`identity/config/SecurityConfig.java`), on top of any per-endpoint `@PreAuthorize`:
- Public (no token needed): `POST /api/v1/auth/{register,verify-email,resend-verification,login,refresh,logout,forgot-password,forgot-password/verify,reset-password}`, `POST /api/v1/payos/webhook`, Swagger/OpenAPI paths.
- `/api/v1/admin/customers/**` — `hasRole('ADMIN')`.
- `/api/v1/recommendations/**` — `hasRole('CUSTOMER')`.
- `/api/v1/notifications/**` — `permitAll()` in the filter chain (note: controller methods still carry `@PreAuthorize("isAuthenticated()")`, so in practice a token is still required at the method level despite the URL-level permitAll).
- `/api/v1/admin/accounts/**` — `hasRole('ADMIN')`.
- `/api/v1/users/me/**` — any authenticated user.
- `/api/v1/customers/me/**` — `hasRole('CUSTOMER')`.
- `/api/v1/admin/hobbies/**` — `hasRole('ADMIN')`.
- `GET /api/v1/hobbies` — `hasAnyRole('CUSTOMER','ADMIN')`.
- Everything else not explicitly listed — `anyRequest().authenticated()`.
- JWT roles arrive as the `role` claim, mapped to Spring authorities prefixed `ROLE_`. Roles enum: `ADMIN, MANAGER, STAFF, BAKER_STAFF, CUSTOMER`.
- `X-Auth-Request: 1` header required on `POST /api/v1/auth/refresh` and `POST /api/v1/auth/logout` (CSRF mitigation for cookie-based refresh token).

---

## 1. Identity — `identity/controller/AuthController.java`
Base path: `/api/v1/auth`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `/register` | `RegisterUserRequest{fullName, email, password, phone?, address?, dateOfBirth?, gender?}` | `RegisterUserResponse{id, fullName, email, role, phone, status, address, dateOfBirth, gender, createdAt}` | Public | Self-register as CUSTOMER only; creates User+Customer, sends verification email |
| POST | `/verify-email` | `VerifyEmailRequest{email, code(6 digits)}` | `MessageResponse{message}` | Public | Confirm email via 6-digit code |
| POST | `/resend-verification` | `ResendVerificationRequest{email}` | `MessageResponse{message}` | Public | Resend email verification code |
| POST | `/forgot-password` | `ForgotPasswordRequest{email}` | `MessageResponse{message}` | Public | Request password-reset code (same response regardless of account existence) |
| POST | `/forgot-password/verify` | `VerifyPasswordResetCodeRequest{email, code}` | `MessageResponse{message}` | Public | Verify reset code without consuming it |
| POST | `/reset-password` | `ResetPasswordRequest{email, code, newPassword}` | `MessageResponse{message}` | Public | Reset password, revokes refresh tokens, clears refresh cookie |
| POST | `/login` | `LoginRequest{email, password}` | `LoginResponse{accessToken, tokenType, expiresIn, userId, email, role}` (+ sets `refresh_token` HttpOnly cookie) | Public | Login, 15-min access JWT, 30-day refresh cookie |
| POST | `/refresh` | Cookie `refresh_token`; Header `X-Auth-Request: 1` (no body) | `LoginResponse` (+ rotates refresh cookie) | Public (requires valid refresh cookie + header) | Rotate access/refresh token pair |
| POST | `/logout` | Cookie `refresh_token`; Header `X-Auth-Request: 1` (no body) | `MessageResponse{message}` | Public (requires header) | Revoke refresh token chain, clear cookie |

## 2. Identity — Admin account management — `user/controller/AdminAccountController.java`
Base path: `/api/v1/admin/accounts`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `CreateStaffAccountRequest{fullName, email, role(STAFF\|MANAGER\|BAKER_STAFF), phone?, address?, dateOfBirth?, gender?}` | `StaffAccountResponse{id, fullName, email, role, status, phone, address, dateOfBirth, gender, avatarUrl, createdAt, updatedAt}` | `ROLE_ADMIN` (URL-level) | Create STAFF/MANAGER/BAKER_STAFF account, random password emailed via forgot-password flow |
| GET | `` | query `status?(ACTIVE\|BLOCKED\|INACTIVE)` | `List<StaffAccountResponse>` (no paging) | `ROLE_ADMIN` | List staff/manager/baker_staff accounts, optionally filtered by status |
| GET | `/{id}` | path `id` | `StaffAccountResponse` | `ROLE_ADMIN` | Get one staff account |
| PUT | `/{id}` | `UpdateStaffAccountRequest{fullName, role, phone?, address?, dateOfBirth?, gender?}` | `StaffAccountResponse` | `ROLE_ADMIN` | Update staff account; revokes refresh tokens on role/status change |
| PATCH | `/{id}/status` | `UpdateAccountStatusRequest{status(ACTIVE\|BLOCKED\|INACTIVE)}` | `StaffAccountResponse` | `ROLE_ADMIN` | Change account status |

## 3. User — `user/controller/UserProfileController.java`
Base path: `/api/v1/users/me`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | — | `UserProfileResponse{id, fullName, email, role, status, phone, address, dateOfBirth, gender, avatarUrl, createdAt, updatedAt}` | Authenticated (any role, URL-level) | Get own profile |
| PUT | `` | `UpdateUserProfileRequest{fullName?, phone?, address?, dateOfBirth?, gender?}` | `UserProfileResponse` | Authenticated | Update own profile |
| PUT | `/avatar` (multipart) | form field `file` (MultipartFile) | `UserProfileResponse` | Authenticated | Upload/replace avatar |
| DELETE | `/avatar` | — | `UserProfileResponse` | Authenticated | Remove avatar |

## 4. Customer — `customer/controller/CustomerProfileController.java`
Base path: `/api/v1/customers/me`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | — | `CustomerProfileResponse{customerId, skillLevel(BEGINNER\|INTERMEDIATE\|ADVANCED), emailVerified, hobbies: HobbyResponse[]}` | `ROLE_CUSTOMER` (URL-level) | Get own customer profile |
| PUT | `` | `UpdateCustomerProfileRequest{skillLevel?}` | `CustomerProfileResponse` | `ROLE_CUSTOMER` | Update skill level |
| PUT | `/hobbies` | `UpdateCustomerHobbiesRequest{hobbyIds: UUID[]}` | `CustomerProfileResponse` | `ROLE_CUSTOMER` | Replace own hobby list |

## 5. Hobby — `hobby/controller/HobbyController.java` (public-facing) and `hobby/controller/AdminHobbyController.java` (admin CRUD)

Base path `/api/v1/hobbies`:

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | — | `List<HobbyResponse{id, name, description, active}>` | `hasAnyRole('CUSTOMER','ADMIN')` (URL-level) | List active hobbies only |

Base path `/api/v1/admin/hobbies`:

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | — | `List<HobbyResponse>` | `ROLE_ADMIN` (URL-level) | List all hobbies (active + inactive) |
| GET | `/{id}` | path `id` | `HobbyResponse` | `ROLE_ADMIN` | Get hobby by id |
| POST | `` | `SaveHobbyRequest{name, description?}` | `HobbyResponse` (201) | `ROLE_ADMIN` | Create hobby |
| PUT | `/{id}` | `SaveHobbyRequest{name, description?}` | `HobbyResponse` | `ROLE_ADMIN` | Update hobby |
| PATCH | `/{id}/active` | `UpdateHobbyActiveRequest{active: boolean}` | `HobbyResponse` | `ROLE_ADMIN` | Toggle active flag |
| DELETE | `/{id}` | — | `HobbyResponse` | `ROLE_ADMIN` | Soft-delete (sets active=false) |

## 6. Cart — `cart/controller/CartController.java`
Base path: `/api/v1/carts`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | — | `CartResponse{id, items: CartItemResponse[], totalItems, totalAmount}` where `CartItemResponse{id, productId, productName, imgUrl, uomId, unitName, unitPrice, quantity, subtotal, addedAt}` | `hasAnyRole('CUSTOMER','STAFF','MANAGER')` | Get current user's cart |
| POST | `/items` | `AddCartItemRequest{productId, uomId, quantity(>0, 3dp)}` | `CartResponse` | same | Add item to cart |
| PATCH | `/items/{itemId}` | `UpdateCartItemQuantityRequest{quantity(>0, 3dp)}` | `CartResponse` | same | Update item quantity |
| DELETE | `/items/{itemId}` | path `itemId` | `CartResponse` | same | Remove item from cart |

## 7. Expense — `expense/controller/ExpenseCategoryController.java`
Base path: `/api/v1/expense-categories`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `ExpenseCategoryRequest{name, type(SALARY\|RENT\|MARKETING\|SHIPPING\|UTILITY\|OTHER)}` | `ExpenseCategoryResponse{id, name, type, createdAt}` | `hasAnyRole('MANAGER','STAFF')` | Create expense category |
| PUT | `/{id}` | `ExpenseCategoryRequest` | `ExpenseCategoryResponse` | same | Update category |
| DELETE | `/{id}` | — | `Void` | same | Delete category |
| GET | `` | — | `List<ExpenseCategoryResponse>` | same | List categories |

## 8. Expense — `expense/controller/ExpenseVoucherController.java`
Base path: `/api/v1/expense-vouchers`

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `CreateExpenseVoucherRequest{expenseCategoryId, amount(≥0.01), reason?}` | `ExpenseVoucherResponse{id, code, expenseCategoryId, expenseCategoryName, amount, reason, status(ACTIVE\|CANCELLED), createdBy, createdAt}` | `hasAnyRole('MANAGER','STAFF')` | Create expense voucher |
| PUT | `/{id}` | `UpdateExpenseVoucherRequest{expenseCategoryId, amount, reason?}` | `ExpenseVoucherResponse` | same | Update voucher |
| PATCH | `/{id}/cancel` | `CancelExpenseVoucherRequest{cancelReason?}` (optional body) | `ExpenseVoucherResponse` | same | Cancel voucher |
| GET | `/{id}` | path `id` | `ExpenseVoucherResponse` | same | Get voucher by id |
| GET | `` | `Pageable` (page/size/sort) | `Page<ExpenseVoucherResponse>` | same | List vouchers, paged |
| GET | `/report` | query `month?(yyyy-MM)`, `categoryId?` | `ExpenseReportResponse{month, categoryId, totalAmount, totalVouchers, categories: ExpenseCategorySummary[]}` where `ExpenseCategorySummary{categoryId, categoryName, categoryType, totalAmount, voucherCount}` | same | Aggregated expense report |
| GET | `/report-detail` | query `month?`, `categoryId?`, `page=0`, `size=20` | `Page<ExpenseVoucherResponse>` (sorted by createdAt desc) | same | Drill-down voucher list behind a report |

## 9. Notification — `notification/controller/NotificationController.java`
Base path: `/api/v1/notifications`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | query `read?(boolean)`, `page=0`, `size=10` | `Page<NotificationResponse{id, title, content, refType(ORDER\|COMMENT\|RATING\|REQUEST_QUOTE), refId, read, readAt, createdAt}>` (sorted createdAt desc) | `isAuthenticated()` (method-level; URL is permitAll at filter-chain level) | List own notifications |
| GET | `/unread-count` | — | `UnreadCountResponse{unreadCount}` | `isAuthenticated()` | Count unread |
| GET | `/{id}` | path `id` | `NotificationResponse` | `isAuthenticated()` | Get one notification |
| PATCH | `/{id}/read` | path `id` | `NotificationResponse` | `isAuthenticated()` | Mark one as read |
| PATCH | `/read-all` | — | `MarkAllReadResponse{updatedCount}` | `isAuthenticated()` | Mark all as read |

## 10-12. Payment — Wallet / TopUp / Payout — **REMOVED from BE**
`WalletController`, `TopUpController` and `PayoutController` no longer exist (verified 2026-11-04). The only payment controllers left are `PaymentController` (section 27) and `PayOSWebhookController` (section 13). Do not build against `/api/v1/wallet`, `/api/v1/payment/{storeId}/topup-transactions` or `/api/v1/payouts`.

## 13. Payment — `payment/controller/PayOSWebhookController.java`
Base path: `/api/v1/payos`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `/webhook` | PayOS SDK `Webhook` object (external payload, not a project DTO) | Raw `String` `"OK"` (NOT wrapped in ApiResponse) | `permitAll()` (explicit matcher in `SecurityConfig`) | PayOS payment gateway webhook callback (updates order payment status) |

## 14. Product — `product/controller/CategoryController.java`
Base path: `/api/product-categories` (note: **no `/v1` prefix**, inconsistent with the rest of the API)

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `CategoryRequest{categoryName}` | `CategoryResponse{productCategoryId, categoryName, createdAt}` (201) | Global default (authenticated) | Create product category |
| PUT | `/{id}` | `CategoryRequest{categoryName}` | `CategoryResponse` | Global default | Update category |
| GET | `` | — | `List<CategoryResponse>` | Global default | List categories |
| DELETE | `/{id}` | — | `Void` | Global default | Delete category |

## 15. Product — `product/controller/ProductController.java`
Base path: `/api/products` (note: **no `/v1` prefix**)

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `ProductUpsertRequest{sku, name, description?, categoryId?, imgUrl?, discountPercent?, storageGuide?, minStock?, maxStock?, status?, brand?, combo?, units: ProductUnitRequest[]}` where `ProductUnitRequest{unitId?, unitName(≤100), conversionFactor(≥0.01), base, sale?, sellingPrice(≥0), status?, weightGram?(1-1,000,000)}` | `ProductResponse{productId, sku, name, description, categoryId, imgUrl, discountPercent, storageGuide, minStock, maxStock, stockQuantity, status(ACTIVE\|INACTIVE\|DISCONTINUE), brand, combo, createdAt, updatedAt, units: ProductUnitResponse[]{unitId, unitName, conversionFactor, base, sale, sellingPrice, status, weightGram}}` (201) | Global default | Create product |
| PUT | `/{productId}` | `ProductUpsertRequest` | `ProductResponse` | Global default | Update product |
| GET | `/{productId}` | path `productId` | `ProductResponse` | Global default | Get product |
| GET | `` | query `categoryId?`, `brand?`, `Pageable` | `Page<ProductResponse>` | Global default | List/search products |
| DELETE | `/{productId}` | — | `Void` | Global default | Deactivate product |
| GET | `/{productId}/units/{unitId}/price-history` | path `productId, unitId` | `List<UnitPriceHistoryResponse{unitHistoryId, unitId, updatedBy, sellingPrice, createdAt}>` | Global default | Price history for a unit |
| PUT | `/{productId}/combo-items` | `List<ComboItemRequest{productId, quantity}>` | `List<ComboItemRequest>` (echoes request — response DTO is same as request type) | Global default | Set combo (bundle) items for a combo product |
| GET | `/{productId}/combo-stock` | path `productId` | `BigDecimal` (raw number, not wrapped in a named DTO) | Global default | Calculate computed stock for a combo product |

## 16. Recipe — `recipe/controller/RecipeController.java`
Base path: `/api/v1/recipes`

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `/{recipeId}` | path `recipeId` | `RecipeResponse{id, userId, categoryId, title, description, videoId, videoUrl, imageIds, imageUrls, difficulty(EASY\|MEDIUM\|HARD), prepTimeMinutes, cookTimeMinutes, servings, averageRating, recipeStatus(DRAFT\|PUBLISHED\|HIDDEN), createdAt, tools: ToolResponse[], ingredients: IngredientResponse[], steps: RecipeStepResponse[]}` | Global default | Get recipe detail (with nested tools/ingredients/steps) |
| POST | `` | `RecipeRequest{categoryId?, title*, description?, videoId?, imageIds?, difficulty*, prepTimeMinutes*, cookTimeMinutes*, servings*, recipeStatus*, tools: ToolEmbeddedRequest[]{name}, ingredients: IngredientEmbeddedRequest[]{name, unit, quantity}, steps: RecipeStepEmbeddedRequest[]{stepNumber, instruction, imageIds}}` (`*` = `@NotNull`) | `RecipeResponse` | Global default | Create recipe with nested tools/ingredients/steps in one call |
| PUT | `/{recipeId}` | `RecipeRequest` | `RecipeResponse` | Global default | Update recipe (full replace of nested lists) |
| DELETE | `/{recipeId}` | — | `String` `"Deleted"` | Global default | Delete recipe |
| GET | `/search` | query `userId?`, `categoryId?`, `search?`, `difficulty?`, `recipeStatus?`, `Pageable` (default sort createdAt desc) | `PageResponse<RecipeResponse>` where `PageResponse<T>{content, totalElements, totalPages, currentPage}` | Global default | Search/filter recipes |

## 17. Recipe — `recipe/controller/RecipeCategoryController.java`
Base path: `/api/v1/recipe-categories`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | query `search?`, `Pageable` (default sort name asc) | `PageResponse<RecipeCategoryResponse{id, name}>` | Global default | List categories |
| GET | `/{categoryId}` | path | `RecipeCategoryResponse` | Global default | Get category |
| POST | `` | `RecipeCategoryRequest{name}` | `RecipeCategoryResponse` | Global default | Create category |
| PUT | `/{categoryId}` | `RecipeCategoryRequest{name}` | `RecipeCategoryResponse` | Global default | Update category |
| DELETE | `/{categoryId}` | — | `String` `"Deleted"` | Global default | Delete category |

## 18. Recipe — `recipe/controller/IngredientController.java`
Base path: `/api/v1/ingredients`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | query `search?`, `Pageable` (default sort name asc) | `PageResponse<IngredientResponse{id, recipeId, name, unit, quantity}>` | Global default | List all ingredients |
| GET | `/{ingredientId}` | path | `IngredientResponse` | Global default | Get ingredient |
| GET | `/recipe/{recipeId}` | path `recipeId`; query `search?`, `Pageable` | `PageResponse<IngredientResponse>` | Global default | List ingredients for a recipe |
| POST | `` | `IngredientRequest{recipeId, name, unit, quantity}` | `IngredientResponse` | Global default | Add ingredient to a recipe |
| PUT | `/{ingredientId}` | `IngredientRequest` | `IngredientResponse` | Global default | Update ingredient |
| DELETE | `/{ingredientId}` | — | `String` `"Deleted"` | Global default | Delete ingredient |

## 19. Recipe — `recipe/controller/RecipeStepController.java`
Base path: `/api/v1/recipe-steps`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | query `search?`, `Pageable` (default sort stepNumber asc) | `PageResponse<RecipeStepResponse{id, recipeId, stepNumber, instruction, imageIds, imageUrls}>` | Global default | List all steps |
| GET | `/{recipeStepId}` | path | `RecipeStepResponse` | Global default | Get step |
| GET | `/recipe/{recipeId}` | path `recipeId`; query `search?`, `Pageable` | `PageResponse<RecipeStepResponse>` | Global default | List steps for a recipe |
| POST | `` | `RecipeStepRequest{recipeId, stepNumber, instruction, imageIds}` | `RecipeStepResponse` | Global default | Create step |
| PUT | `/{recipeStepId}` | `RecipeStepEmbeddedRequest{stepNumber, instruction, imageIds?}` (no `recipeId` — differs from POST) | `RecipeStepResponse` | Global default | Update step |
| DELETE | `/{recipeStepId}` | — | `String` `"Deleted"` | Global default | Delete step |

## 20. Recipe — `recipe/controller/ToolController.java`
Base path: `/api/v1/tools`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | query `search?`, `Pageable` (default sort name asc) | `PageResponse<ToolResponse{id, recipeId, name}>` | Global default | List all tools |
| GET | `/{toolId}` | path | `ToolResponse` | Global default | Get tool |
| GET | `/recipe/{recipeId}` | path `recipeId`; query `search?`, `Pageable` | `PageResponse<ToolResponse>` | Global default | List tools for a recipe |
| POST | `` | `ToolRequest{recipeId, name}` | `ToolResponse` | Global default | Add tool to recipe |
| PUT | `/{toolId}` | `ToolRequest` | `ToolResponse` | Global default | Update tool |
| DELETE | `/{toolId}` | — | `String` `"Deleted"` | Global default | Delete tool |

## 21. Recipe — `recipe/controller/RecipeCommentController.java`
Base path: `/api/v1/recipe-comments`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | query `search?`, `Pageable` (default sort createdAt desc) | `PageResponse<RecipeCommentResponse{id, recipeId, userId, user: {id, avatar_url, full_name}, content, parentId, createdAt, updatedAt}>` (note snake_case keys inside `user`) | Global default | List all comments |
| GET | `/{commentId}` | path | `RecipeCommentResponse` | Global default | Get comment |
| GET | `/recipe/{recipeId}` | path `recipeId`; query `search?`, `Pageable` | `PageResponse<RecipeCommentResponse>` | Global default | Comments for a recipe |
| GET | `/user/{userId}` | path `userId`; query `search?`, `Pageable` | `PageResponse<RecipeCommentResponse>` | Global default | Comments by a user |
| GET | `/reply/{parentId}` | path `parentId`; query `search?`, `Pageable` | `PageResponse<RecipeCommentResponse>` | Global default | Replies to a comment |
| POST | `` | `RecipeCommentRequest{recipeId, content, parentId?}` | `RecipeCommentResponse` | Global default | Create comment/reply |
| PUT | `/{commentId}` | `RecipeCommentRequest` | `RecipeCommentResponse` | Global default | Update comment |
| DELETE | `/{commentId}` | — | `String` `"Deleted"` | Global default | Delete comment |

## 22. Recipe — `recipe/controller/RecipeRatingController.java`
Base path: `/api/v1/recipe-ratings`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | query `search?`, `Pageable` (default sort createdAt desc) | `PageResponse<RecipeRatingResponse{id, recipeId, customerId, score, createdAt}>` | Global default | List all ratings |
| GET | `/{ratingId}` | path | `RecipeRatingResponse` | Global default | Get rating |
| GET | `/user/{customerId}` | path `customerId`; query `search?`, `Pageable` | `PageResponse<RecipeRatingResponse>` | Global default | Ratings by a customer |
| GET | `/recipe/{recipeId}` | path `recipeId`; query `search?`, `Pageable` | `PageResponse<RecipeRatingResponse>` | Global default | Ratings for a recipe |
| POST | `` | `RecipeRatingRequest{recipeId, score(e.g. 1-5)}` | `RecipeRatingResponse` | Global default | Create rating |
| PUT | `/{ratingId}` | `RecipeRatingRequest` | `RecipeRatingResponse` | Global default | Update rating |
| DELETE | `/{ratingId}` | — | `String` `"Deleted"` | Global default | Delete rating |

## 23. Recipe — `recipe/controller/RecipeBookmarkController.java`
Base path: `/api/v1/recipe-bookmarks`

| Method | Path | Request/Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | `Pageable` (default sort createdAt desc) | `PageResponse<RecipeBookmarkResponse{id, recipeId, customerId, createdAt}>` | Global default | List all bookmarks |
| GET | `/{recipeBookmarkId}` | path | `RecipeBookmarkResponse` | Global default | Get bookmark |
| GET | `/user/{customerId}` | path `customerId`; `Pageable` | `PageResponse<RecipeBookmarkResponse>` | Global default | Bookmarks by customer |
| GET | `/recipe/{recipeId}` | path `recipeId`; `Pageable` | `PageResponse<RecipeBookmarkResponse>` | Global default | Bookmarks for a recipe |
| POST | `` | `RecipeBookmarkRequest{recipeId}` | `RecipeBookmarkResponse` | Global default | Bookmark a recipe |
| PUT | `/{recipeBookmarkId}` | `RecipeBookmarkRequest{recipeId}` | `RecipeBookmarkResponse` | Global default | Update bookmark |
| DELETE | `/{recipeBookmarkId}` | — | `String` `"Deleted"` | Global default | Remove bookmark |

## 24. Media — `media/controller/MediaController.java` (moved out of `recipe/`)
Base path: `/api/v1/media`

| Method | Path | Request Body (multipart) | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `/images` | form field **`files`** (repeatable, `List<MultipartFile>`) | `List<MediaResponse{id, url, type(IMAGE\|VIDEO), status(TEMP\|ATTACHED\|DELETING)}>` | Global default | Upload one or many images (TEMP status) — **changed**: was single `file` → single `MediaResponse` |
| POST | `/videos` | form field `file` (single) | `MediaResponse` | Global default | Upload video |
| DELETE | `/{id}` | path `id` | `MediaResponse` | Global default | Delete an uploaded image (new) |

## 25. Order — `order/controller/CustomerOrderController.java`
Base path: `/api/v1/orders`
Auth note: class-level `@PreAuthorize("hasRole('CUSTOMER')")` — this path is **not** covered by any `SecurityConfig` URL matcher, so it relies entirely on method security.

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `CreateOrderRequest{paymentMethod(COD\|PAYOS), note?, receiverName, receiverPhone, provinceCode, districtCode, wardCode, addressDetail, fullAddress, shippingRateId, items: OrderItemRequest[]{productUnitId, quantity(1-1000)}}` | `OrderResponse{id, code, customerId, createdBy, status(AWAITING_PAYMENT\|PENDING\|CONFIRMED\|READY_TO_SHIP\|SHIPPING\|DELIVERED\|CANCELLED), paymentMethod(COD\|PAYOS), productsPrice, shippingFee, discountPercent, discountAmount, total, revenue, note, receiverName, receiverPhone, provinceCode, districtCode, wardCode, addressDetail, fullAddress, cancelReason, carrierName, shippingService, cancelledAt, deliveredAt, receivedConfirmedAt, createdAt, items: OrderItemResponse[]{id, productId, productUnitId, productName, sku, unitName, quantity, unitPrice, lineTotal}}` | `hasRole('CUSTOMER')` (method-level) | Place order from checkout; snapshots the chosen shipping rate (`shippingRateId`) |
| GET | `/me` | query `status?`, `page=0`, `size=20` | `Page<OrderSummaryResponse{id, code, customerId, status, paymentMethod, total, receiverName, createdAt}>` (sorted createdAt desc) | same | List own orders |
| GET | `/{id}` | path `id` | `OrderResponse` | same | Get own order detail |
| GET | `/{id}/tracking` | path `id` | `OrderTrackingResponse{id, code, status, paymentMethod, createdAt, updatedAt, deliveredAt, cancelledAt}` | same | Lightweight tracking view |
| PATCH | `/{id}/cancel` | path `id`; `CancelOrderRequest{reason?}` (optional body) | `OrderResponse` | same | Cancel own order (only valid from `AWAITING_PAYMENT`/`PENDING`/`CONFIRMED`) |
| PATCH | `/{id}/confirm-received` | path `id` | `OrderResponse` | same | Customer confirms delivery received |

## 26. Order — `order/controller/StaffOrderController.java`
Base path: `/api/v1/staff/orders`
Auth note: class-level `@PreAuthorize("hasAnyRole('MANAGER', 'STAFF')")` — also not covered by a `SecurityConfig` URL matcher.

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `StaffCreateOrderRequest{customerId, discountPercent?(0-100), order: CreateOrderRequest}` | `OrderResponse` | `hasAnyRole('MANAGER','STAFF')` | Staff-created order on behalf of a customer (e.g. phone/walk-in order), with optional manual discount |
| GET | `` | query `status?`, `paymentMethod?(COD\|PAYOS)`, `page=0`, `size=20` | `Page<OrderSummaryResponse>` (sorted createdAt desc) | same | List all orders |
| GET | `/revenue` | query `type(DAY\|WEEK\|MONTH)`, `from?(yyyy-MM-dd)`, `to?(yyyy-MM-dd)` (defaults to last 30 days ending today) | `RevenueReportResponse{type, from, to, totalRevenue, totalOrders, points: RevenuePoint[]{period, revenue, orderCount}}` | same | Revenue report, bucketed by day/week/month |
| GET | `/{id}` | path `id` | `OrderResponse` | same | Get any order detail |
| PATCH | `/{id}/status` | `UpdateOrderStatusRequest{status(AWAITING_PAYMENT\|PENDING\|CONFIRMED\|READY_TO_SHIP\|SHIPPING\|DELIVERED\|CANCELLED)}` | `OrderResponse` | same | Advance order status (server enforces the state-machine transitions in `OrderStatus`) |
| PATCH | `/{id}/cancel` | path `id`; `CancelOrderRequest{reason?}` | `OrderResponse` | same | Cancel order (only valid from `PENDING`/`CONFIRMED`/`READY_TO_SHIP`) |

## 27. Payment — `payment/controller/PaymentController.java`
Base path: `/api/v1/payments`
Auth note: **no `@PreAuthorize` at all**, class or method level — falls straight through to the `anyRequest().authenticated()` global default, so any authenticated role (including another customer) can request a PayOS link for an arbitrary `orderId` unless `PaymentService.createPayosLink` does its own ownership check internally.

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `/orders/{orderId}/payos-link` | path `orderId` | `PayosLinkResponse{paymentId, checkoutUrl}` | Global default (authenticated, no role restriction) | Create a PayOS checkout link for paying an order (the old wallet / top-up / payout flow no longer exists — see the note at sections 10-12) |

## 28. Warehouse — `warehouse/controller/SupplierController.java`
Base path: `/api/suppliers` (note: **no `/v1` prefix**, and no `/api/v1/suppliers` alias either — inconsistent with the rest of the API, same pattern as `ProductController`/`CategoryController` in section 14-15)
Auth note: no `@PreAuthorize` anywhere in the class — Global default (authenticated, any role).

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `SupplierRequest{supplierName, phoneNumber?, email?, address?}` | `SupplierResponse{supplierId, supplierName, phoneNumber, email, address, createdAt}` (201) | Global default | Create supplier |
| PUT | `/{id}` | `SupplierRequest` | `SupplierResponse` | Global default | Update supplier |
| GET | `/{id}` | path `id` | `SupplierResponse` | Global default | Get supplier |
| GET | `` | query `keyword?`, `Pageable` (default `size=20, sort=supplierName ASC`) | `Page<SupplierResponse>` | Global default | List/search suppliers |
| DELETE | `/{id}` | — | `Void` | Global default | Delete supplier |

## 29. Warehouse — `warehouse/controller/InventoryController.java`
Base path: `/api/warehouse/inventory` (note: **no `/v1` prefix**)
Auth note: no `@PreAuthorize` — Global default (authenticated, any role).

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `/available` | query `productId` | `AvailableInventoryResponse{productId, availableQuantity}` | Global default | Sellable quantity for a product (new; reservation logic was removed in PR #42) |
| GET | `/lots` | query `productId` | `List<StockLot>` — **raw JPA entity** (`lotId, productId, stockInNoteId, lotCode, initialQuantity, currentQuantity, unitCost, expiryDate, status(STORAGE\|EXPIRED\|CANCELED\|EMPTY), createdAt`), not a DTO | Global default | List stock lots for a product, ordered by expiry then created date |
| GET | `/low-stock` | — | `List<ProductResponse>` (same shape as section 15's `ProductResponse`) | Global default | List products currently below `minStock` |
| GET | `/expiring-lots` | query `withinDays=30` (0-3650) | `List<StockLot>` — raw entity | Global default | Lots with status `STORAGE` expiring within N days |

## 30. Warehouse — `warehouse/controller/StockInController.java`
Base path: `/api/warehouse/stock-in` (note: **no `/v1` prefix**)
Auth note: no `@PreAuthorize` — Global default (authenticated, any role).

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `StockInCreateRequest{supplierId, receiptDate?, paidAmount?(≥0, 2dp), note?, items: StockInItemRequest[]{productId, unitId, quantity(≥0.01, 2dp), unitPrice(≥0, 2dp), expiryDate?}}` | `StockInNote` — **raw JPA entity** (`noteId, code, supplierId, receiptDate, totalAmount, paidAmount, debtAmount, paymentStatus(UNPAID\|PARTIAL\|PAID), note, status(PENDING\|COMPLETED\|CANCELLED), updatedAt, createdAt`) (201) | Global default | Create stock-in note (status `PENDING`) |
| POST | `/{id}/complete` | path `id` | `StockInNote` (raw) | Global default | Complete stock-in note; generates `StockLot` rows |
| POST | `/{id}/cancel` | path `id` | `StockInNote` (raw) | Global default | Cancel stock-in note |
| GET | `` | query `status?(PENDING\|COMPLETED\|CANCELLED)`, `Pageable` (default `size=20, sort=createdAt DESC`) | `Page<StockInNote>` (raw) | Global default | List stock-in notes |
| GET | `/{id}` | path `id` | `StockInDetailResponse{note: StockInNote, items: List<StockInItem>}` — both nested types are **raw JPA entities** | Global default | Get stock-in note with its line items |

## 31. Warehouse — `warehouse/controller/StockOutController.java`
Base path: `/api/warehouse/stock-out` (note: **no `/v1` prefix**)
Auth note: no `@PreAuthorize` — Global default (authenticated, any role).

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `StockOutCreateRequest{type(SALE\|DISPOSAL), referenceOrderId?, note?, items: StockOutItemRequest[]{productId, unitId, lotId?, quantity(≥0.01, 2dp)}}` | `StockOutNote` — **raw entity** (`noteId, code, type, referenceOrderId, totalCost, note, status(PENDING\|COMPLETED\|CANCELLED), updatedAt, createdAt`) (201) | Global default | Create stock-out note (sale or disposal) |
| POST | `/{id}/complete` | path `id` | `StockOutNote` (raw) | Global default | Complete stock-out note; deducts lot quantities |
| POST | `/{id}/cancel` | path `id` | `StockOutNote` (raw) | Global default | Cancel stock-out note |
| GET | `` | query `status?`, `type?(SALE\|DISPOSAL)`, `Pageable` (default `size=20, sort=createdAt DESC`) | `Page<StockOutNote>` (raw) | Global default | List stock-out notes |
| GET | `/{id}` | path `id` | `StockOutDetailResponse{note: StockOutNote, items: List<StockOutItem>}` — raw entities | Global default | Get stock-out note with line items |

## 32. Warehouse — `warehouse/controller/StocktakeController.java`
Base path: `/api/warehouse/stocktakes` (note: **no `/v1` prefix**)
Auth note: no `@PreAuthorize` — Global default (authenticated, any role).

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `StocktakeCreateRequest{productIds: UUID[], handleBy?}` | `StocktakeDetailResponse{note: StocktakeNote(raw entity: noteId, code, stocktakeDate, handleBy, createdBy, status(DRAFT\|COMPLETED\|CANCELLED), updatedAt, createdAt), products: ProductLots[]{productId, lots: List<StocktakeItem>(raw entity)}}` (201) | Global default | Start a stocktake (DRAFT) snapshotting current lots for given products |
| PUT | `/{noteId}/counts` | `StocktakeCountRequest{products: [{productId, lots: [{itemId, actualQuantity(≥0, 2dp), reason?, note?}]}]}` | `StocktakeDetailResponse` | Global default | Record counted quantities per lot |
| POST | `/{noteId}/complete` | path `noteId` | `StocktakeDetailResponse` | Global default | Complete stocktake; applies quantity adjustments |
| POST | `/{noteId}/cancel` | path `noteId` | `StocktakeNote` (raw entity) | Global default | Cancel stocktake |
| GET | `` | query `status?(DRAFT\|COMPLETED\|CANCELLED)`, `Pageable` (default `size=20, sort=createdAt DESC`) | `Page<StocktakeNote>` (raw) | Global default | List stocktakes |
| GET | `/{noteId}` | path `noteId` | `StocktakeDetailResponse` | Global default | Get stocktake detail |

## 33. Receipt — `receipt/controller/ReceiptCategoryController.java`
Base path: `/api/v1/receipt-categories`

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `ReceiptCategoryRequest{name, type(SALE\|SETTLEMENT\|OTHER)}` | `ReceiptCategoryResponse{id, name, type, createdAt}` | `hasRole('MANAGER')` | Create receipt category |
| PUT | `/{id}` | `ReceiptCategoryRequest` | `ReceiptCategoryResponse` | `hasRole('MANAGER')` | Update category |
| DELETE | `/{id}` | — | `Void` | `hasRole('MANAGER')` | Delete category |
| GET | `/{id}` | path `id` | `ReceiptCategoryResponse` | `hasAnyRole('MANAGER','STAFF')` | Get category |
| GET | `` | — | `List<ReceiptCategoryResponse>` (no paging) | `hasAnyRole('MANAGER','STAFF')` | List all categories |

## 34. Receipt — `receipt/controller/ReceiptVoucherController.java`
Base path: `/api/v1/receipt-vouchers`

| Method | Path | Request Body / Query | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `CreateReceiptVoucherRequest{receiptCategoryId, amount(≥0.01), note?}` | `ReceiptVoucherResponse{id, code, receiptCategoryId, receiptCategoryName, receiptCategoryType(SALE\|SETTLEMENT\|OTHER), paymentId, amount, note, createdBy, createdAt}` | `hasAnyRole('MANAGER','STAFF')` | Create receipt (money-in) voucher |
| GET | `/{id}` | path `id` | `ReceiptVoucherResponse` | `hasAnyRole('MANAGER','STAFF')` | Get voucher |
| GET | `` | query `categoryId?`, `page=0`†, `size=10` | `Page<ReceiptVoucherResponse>` (sorted createdAt desc) | `hasAnyRole('MANAGER','STAFF')` | List vouchers, paged — †see anomaly 13, the source's `page` default literal has a leading space |

## 35. Shipment — `shipment/controller/ShippingController.java`
Base path: `/api/v1/shipping`
Auth note: class-level `@PreAuthorize("hasAnyRole('CUSTOMER', 'MANAGER', 'STAFF')")` — note `BAKER_STAFF` and `ADMIN` are excluded.

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `/cities` | — | `List<AddressOptionResponse{code, name}>` | `hasAnyRole('CUSTOMER','MANAGER','STAFF')` | List Goship cities for address pickers |
| GET | `/cities/{cityId}/districts` | path `cityId` | `List<AddressOptionResponse>` | same | List districts in a city |
| GET | `/districts/{districtId}/wards` | path `districtId` | `List<AddressOptionResponse>` | same | List wards in a district |
| POST | `/rates` | `ShippingRatesRequest{paymentMethod(COD\|PAYOS), provinceCode, districtCode, wardCode, items: OrderItemRequest[]{productUnitId, quantity(1-1000)}}` | `List<ShippingRateResponse{id, carrierName, carrierLogo, service, expected, codFee, totalFee, shippingFee}>` | same | Preview shipping rate quotes for a prospective order before checkout |

## 36. Shipment — `shipment/controller/ShipmentWebhookController.java`
Base path: `/api/v1/webhooks/goship`
Auth note: **no `@PreAuthorize` anywhere, and this path is absent from the `SecurityConfig` `permitAll()` matcher list** (only `/api/v1/payos/webhook` is listed there) — see anomaly 9.

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| POST | `` | `ShipmentWebhookRequest{externalId, statusCode}` | `ApiResponse<Void>` (wrapped, unlike `PayOSWebhookController`'s raw `"OK"` string) | Global default (`anyRequest().authenticated()`) — **likely unreachable by Goship's actual server-to-server callback**, which can't supply a Bearer JWT | Goship shipment-status webhook callback |

## 37. Shipment — `shipment/controller/StaffShipmentController.java`
Base path: `/api/v1/staff/orders/{orderId}/shipment`
Auth note: class-level `@PreAuthorize("hasAnyRole('MANAGER', 'STAFF')")`.

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | path `orderId` | `ShipmentResponse{id, orderId, provider, carrier, trackingCode, status(PENDING\|PICKING\|IN_TRANSIT\|DELIVERED\|FAILED\|RETURNED\|CANCELLED), shippingFee, codAmount, weightGram, shippedAt, deliveredAt, createdAt}` | `hasAnyRole('MANAGER','STAFF')` | Get the shipment record tied to an order |

## 38. Customer — `customer/controller/CustomerAddressController.java`
Base path: `/api/v1/customers/me/addresses`
Auth note: class-level `@PreAuthorize("hasRole('CUSTOMER')")`, redundant with (but consistent with) `SecurityConfig`'s `/api/v1/customers/me/**` → `hasRole('CUSTOMER')` matcher.

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | — | `List<CustomerAddressResponse{id, receiverName, receiverPhone, provinceCode, districtCode, wardCode, addressDetail, fullAddress, defaultAddress, createdAt}>` (no paging) | `hasRole('CUSTOMER')` | List own saved addresses |
| POST | `` | `CustomerAddressRequest{receiverName, receiverPhone(pattern ^(0\|+84)\d{9,10}$), provinceCode, districtCode, wardCode, addressDetail, fullAddress, defaultAddress?}` | `CustomerAddressResponse` | same | Add address |
| PUT | `/{id}` | `CustomerAddressRequest` | `CustomerAddressResponse` | same | Update address |
| DELETE | `/{id}` | — | `Void` | same | Delete address |
| PATCH | `/{id}/default` | path `id` | `CustomerAddressResponse` | same | Set this address as the default |

## 39. Customer — `customer/controller/StaffCustomerAddressController.java`
Base path: `/api/v1/staff/customers/{customerId}/addresses`
Auth note: class-level `@PreAuthorize("hasAnyRole('MANAGER', 'STAFF')")`.

| Method | Path | Request Body | Response Body | Auth | Purpose |
|---|---|---|---|---|---|
| GET | `` | path `customerId` | `List<CustomerAddressResponse>` | `hasAnyRole('MANAGER','STAFF')` | Staff view of a given customer's saved addresses (read-only; no create/update/delete exposed to staff) |

## 40. Warehouse — `warehouse/controller/SupplierPaymentController.java` (new)
Base path: `/api/suppliers/{supplierId}/payments` (no `/v1`). Auth: none beyond global default (any authenticated role).

| Method | Path | Request Body / Query | Response Body | Purpose |
|---|---|---|---|---|
| POST | `` | `SupplierPaymentCreateRequest{amount(≥0.01, 2dp), details: [{stockInNoteId, amount(≥0.01)}]}` (`details` non-empty) | `SupplierPaymentDetailResponse{payment: SupplierPaymentResponse{id, code, supplierId, amount, createdAt, createdBy}, details: [{id, stockInNoteId, stockInNoteCode, amount}]}` (201) | Pay down supplier debt, allocating the amount across stock-in notes |
| GET | `` | `Pageable` (default `size=20, sort=createdAt DESC`) | `Page<SupplierPaymentResponse>` | List payments to a supplier |
| GET | `/{paymentId}` | path `supplierId, paymentId` | `SupplierPaymentDetailResponse` | One payment with its allocations |

Business rules (from BE `API_DOCUMENTATION.md`): `sum(details.amount)` must equal `amount` exactly (400 otherwise); each `stockInNoteId` may appear once per request; every note must be `COMPLETED` and belong to that supplier (404 otherwise); an allocation larger than the note's remaining `debtAmount` → 409. When `debtAmount` reaches 0 the note's `paymentStatus` becomes `PAID`, otherwise `PARTIAL`. The BE team's Vietnamese `API_DOCUMENTATION.md` (Product + Warehouse + Supplier, with per-endpoint error codes) sits next to this file and stays authoritative for those modules.

## 41. Quote — `quote/controller/CustomerRequestQuoteController.java` (new)
Base path: `/api/v1/request-quotes`. Auth: class-level `hasRole('CUSTOMER')`.

| Method | Path | Request Body / Query | Response Body | Purpose |
|---|---|---|---|---|
| POST | `` | `RequestQuoteRequest{contactPhone(≤20), contactName?(≤150), content?(≤1000), items: [{productUnitId, quantity(≥1)}]}` (items non-empty) | `RequestQuoteResponse` | Create a wholesale quote request |
| GET | `/me` | query `status?`, `page=0`, `size=20` | `Page<RequestQuoteSummaryResponse>` (createdAt desc) | List own requests |
| GET | `/{id}` | path `id` | `RequestQuoteResponse` | Own request detail |
| PUT | `/{id}` | `RequestQuoteRequest` | `RequestQuoteResponse` | Edit own request (only while `PENDING`) |
| PATCH | `/{id}/cancel` | — | `RequestQuoteResponse` | Cancel own request (from `PENDING`/`IN_PROGRESS`) |

## 42. Quote — `quote/controller/StaffRequestQuoteController.java` (new)
Base path: `/api/v1/staff/request-quotes`. Auth: class-level `hasAnyRole('STAFF','MANAGER')`.

| Method | Path | Request Body / Query | Response Body | Purpose |
|---|---|---|---|---|
| GET | `` | query `status?`, `page=0`, `size=20` | `Page<RequestQuoteSummaryResponse>` (createdAt desc) | List all requests |
| GET | `/{id}` | path `id` | `RequestQuoteResponse` | Detail |
| PATCH | `/{id}/claim` | — | `RequestQuoteResponse` | `PENDING → IN_PROGRESS`, records `handledBy`; 409 if already claimed |
| PATCH | `/{id}/ordered` | `MarkOrderedRequest{resultNote?(≤500)}` (body optional) | `RequestQuoteResponse` | `IN_PROGRESS → ORDERED`. Service receives an `isManager` flag (manager can presumably act on requests claimed by others) |
| PATCH | `/{id}/reject` | `RejectRequestQuoteRequest{reason(required, ≤500)}` | `RequestQuoteResponse` | Reject (from `PENDING`/`IN_PROGRESS`), same `isManager` flag |

Shared types:
- `RequestQuoteStatus` = `PENDING | IN_PROGRESS | ORDERED | REJECTED | CANCELLED`. Transitions: `PENDING→{IN_PROGRESS,REJECTED,CANCELLED}`, `IN_PROGRESS→{ORDERED,REJECTED,CANCELLED}`; the rest are terminal.
- `RequestQuoteSummaryResponse{id, customerId, contactPhone, contactName, status, itemCount, handledBy, createdAt}`
- `RequestQuoteResponse{id, customerId, contactPhone, contactName, content, status, handledBy, handledAt, rejectReason, resultNote, createdAt, items: [{productUnitId, productId, productName, sku, unitName, quantity}]}`
- Staff/manager get notifications with `refType=REQUEST_QUOTE` (see section 9).

## 43. Customer — `customer/controller/AdminCustomerController.java` (new)
Base path: `/api/v1/admin/customers`. Auth: `ROLE_ADMIN` (URL-level).

| Method | Path | Request | Response Body | Purpose |
|---|---|---|---|---|
| GET | `` | — | `List<AdminCustomerResponse{customerId, userId, fullName, email, status(ACTIVE\|BLOCKED\|INACTIVE), phone, address, dateOfBirth, gender, avatarUrl, skillLevel, emailVerified, createdAt, updatedAt}>` (no paging) | List all customers — closes the old "no endpoint lists CUSTOMER accounts" gap. Still no way to list `ADMIN` accounts or to change a customer's status |

## 44. Customer — `customer/controller/CustomerPublicProfileController.java` (new)
Base path: `/api/v1/customers`. Auth: global default (any authenticated role; `/customers/me/**` is the only CUSTOMER-gated sub-path).

| Method | Path | Request | Response Body | Purpose |
|---|---|---|---|---|
| GET | `/{userId}` | path `userId` (**user** id, not customer id) | `CustomerPublicProfileResponse{userId, customerId, fullName, avatarUrl, skillLevel, gender, dateOfBirth, hobbies: HobbyResponse[]}` | Public-facing customer profile (e.g. next to a comment/rating) |

## 45. Recipe interactions & recommendations (new)

`recipe/controller/RecipeInteractionController.java` — base `/api/v1/customers/me/interaction-history` (CUSTOMER via `/customers/me/**` matcher):

| Method | Path | Request / Query | Response Body | Purpose |
|---|---|---|---|---|
| GET | `` | query `type?(VIEW\|BOOKMARK\|RATING\|SEARCH)`, `Pageable` (default `size=20, sort=occurredAt DESC`) | `PageResponse<RecipeInteractionResponse{id, type, recipeId, recipeTitle, ratingScore, recommId, searchQuery, source(DIRECT\|RECOMMENDATION\|SEARCH\|OTHER), occurredAt}>` | Own interaction history |
| POST | `/views/{recipeId}` | query `source=DIRECT`, `recommId?(≤100)` | `String` (`"View recorded"`) | Record a recipe view (feeds Recombee) |

`recommendation/controller/RecipeRecommendationController.java` — base `/api/v1/recommendations` (`hasRole('CUSTOMER')` URL-level):

| Method | Path | Request / Query | Response Body | Purpose |
|---|---|---|---|---|
| GET | `/recipes` | query `count=10` (1-20) | `RecipeRecommendationResponse{source, recommId, recipes: RecipeResponse[]}` | Personalised recipe recommendations (Recombee). Pass `recommId` back on `POST /views/{recipeId}` |

---

## Notes / anomalies to flag for frontend planning

1. **Inconsistent prefixes**: `product/controller/CategoryController` uses `/api/product-categories` and `product/controller/ProductController` uses `/api/products` — both missing the `/v1` segment that every other module uses. Confirm with backend before wiring these up, in case it's a bug that gets fixed.
2. `ProductController.comboStock` returns a raw `BigDecimal` (inside `ApiResponse`) and `setComboItems` echoes the request type rather than a dedicated response DTO. (The old `PayoutController` raw-response note was dropped — that controller no longer exists.)
3. **Removed**: Wallet / TopUp / Payout controllers (old sections 10-12) are gone from the BE. Any FE service built against them (`walletService`, `topUpService`, `payoutService`) has no backend.
4. ~~PayOS webhook not public~~ — **resolved**: `/api/v1/payos/webhook` is in the `permitAll()` list. It is a gateway-to-backend callback; FE never calls it.
5. **`/api/v1/notifications/**`** is `permitAll()` at the Spring Security filter-chain level, but every controller method is separately annotated `@PreAuthorize("isAuthenticated()")`, so in practice the frontend still needs a valid Bearer token to get anything but a 401/403 from the method-security layer.
6. **Pagination**: most `recipe/*` list endpoints use a custom `PageResponse<T>{content, totalElements, totalPages, currentPage}`. Other modules (expense, notification, product) use Spring's native `Page<T>` (has more fields: `content, totalElements, totalPages, number, size, ...`). Frontend typing should distinguish these two page-wrapper shapes per endpoint.
7. Delete endpoints across the `recipe/*` module return a bare `String` `"Deleted"` wrapped in `ApiResponse<String>`, not `Void`.
8. Anomaly 4 is confirmed fixed (re-verified 2026-11-04). Anomaly 9 (Goship webhook) is the live instance of that same class of bug.
9. **`ShipmentWebhookController` (`POST /api/v1/webhooks/goship`) is a PayOS-style external gap, currently unfixed**: it has no `@PreAuthorize` and is **not** in `SecurityConfig`'s `permitAll()` matcher list, so it falls under `anyRequest().authenticated()`. Goship's own server-to-server callback almost certainly cannot supply a Bearer JWT, meaning this webhook is likely unreachable in production exactly like the old `PayOSWebhookController` bug — flag for backend before building anything that depends on shipment-status push updates.
10. **The entire `warehouse/*` module (`SupplierController`, `InventoryController`, `StockInController`, `StockOutController`, `StocktakeController`) has zero `@PreAuthorize` annotations**, class- or method-level, and none of their base paths (`/api/suppliers`, `/api/warehouse/inventory`, `/api/warehouse/stock-in`, `/api/warehouse/stock-out`, `/api/warehouse/stocktakes`) appear in `SecurityConfig`'s matcher list. Every endpoint there is reachable by **any authenticated role**, including `CUSTOMER` — unlike the analogous `expense/*` and `receipt/*` modules which restrict to `MANAGER`/`STAFF`. Confirm whether this is intentional before exposing warehouse screens to non-staff roles.
11. **Inconsistent prefixes, part 2**: `SupplierController` (`/api/suppliers`) and all four warehouse note/inventory controllers (`/api/warehouse/**`) omit the `/v1` segment, joining `ProductController`/`CategoryController` (anomaly 1) in that inconsistency.
12. **Warehouse responses leak raw JPA entities** instead of DTOs: `InventoryController` returns `List<StockLot>` directly; `StockInController`/`StockOutController`/`StocktakeController` return `StockInNote`/`StockOutNote`/`StocktakeNote` (and their nested `StockInItem`/`StockOutItem`/`StocktakeItem`) directly, wrapped only in `ApiResponse<T>`. These are Hibernate `@Entity` classes with JPA annotations and lazy-loaded fields — serializing them risks leaking internal column names/DB enum types and `LazyInitializationException`s depending on fetch strategy. Frontend should treat their field shapes as unstable/implementation-detail compared to the hand-written DTOs used everywhere else in this doc.
13. **`ReceiptVoucherController.getAll` has a malformed default**: `@RequestParam(defaultValue = " 0") int page` — the default literal is the string `" 0"` (leading space), not `"0"`. Spring's `Integer` conversion via `Integer.valueOf`/`parseInt` rejects leading whitespace, so a request that omits the `page` query parameter entirely will likely throw a 400/500 instead of defaulting to page 0. Frontend should always pass `page` explicitly on this endpoint as a workaround until fixed.
14. **No blanket `/api/v1/staff/**` rule exists in `SecurityConfig`.** Staff-role protection for `StaffRequestQuoteController` (`/api/v1/staff/request-quotes`), `StaffOrderController` (`/api/v1/staff/orders`), `StaffShipmentController` (`/api/v1/staff/orders/{orderId}/shipment`), and `StaffCustomerAddressController` (`/api/v1/staff/customers/{customerId}/addresses`) relies entirely on each controller's own class-level `@PreAuthorize("hasAnyRole('MANAGER','STAFF')")`, not a URL-pattern matcher. Any future endpoint added under `/api/v1/staff/**` without its own `@PreAuthorize` would silently fall through to `anyRequest().authenticated()` — reachable by any authenticated role, not just staff/manager.
15. **`PaymentController` (`POST /api/v1/payments/orders/{orderId}/payos-link`) has no `@PreAuthorize` at all** (class or method level) and its base path isn't in the `SecurityConfig` matcher list either, so it's reachable by any authenticated user regardless of role; whether the caller actually owns `orderId` is enforced (if at all) only inside `PaymentService.createPayosLink`, not at the security layer. Contrast with `CustomerOrderController`/`StaffOrderController`, which both gate by role at the controller level.
16. **Pagination shape split, part 2**: the new `order/*` controllers (`CustomerOrderController`, `StaffOrderController`) build `PageRequest` manually from raw `page`/`size` int query params (not a bound `Pageable`) and return Spring's native `Page<T>` — consistent with the `Page<T>` family noted in existing anomaly 6, as do `warehouse/*` and `receipt/receipt-vouchers`. None of the newly documented controllers use the `recipe/*` module's custom `PageResponse<T>` shape.
17. **Re-verification 2026-11-04 — what changed since the previous revision**: (a) new controllers: `SupplierPaymentController`, `CustomerRequestQuoteController`, `StaffRequestQuoteController`, `AdminCustomerController`, `CustomerPublicProfileController`, `RecipeInteractionController`, `RecipeRecommendationController` (sections 40-45); (b) removed: Wallet/TopUp/Payout (10-12); (c) changed: `POST /media/images` now takes multipart `files[]` and returns a list, `DELETE /media/{id}` added, `MediaStatus` gained `DELETING`; `RecipeResponse.averageRating`; `RecipeRequest` fields `difficulty/prepTimeMinutes/cookTimeMinutes/servings/recipeStatus` are now required; `PUT /recipe-steps/{id}` body has no `recipeId`; comments carry `user{id, avatar_url, full_name}`; `ProductUnit*` gained `weightGram`; `GET /admin/accounts` accepts `?status=`; `GET /warehouse/inventory/available`; `NotificationRefType` gained `REQUEST_QUOTE`.
18. **Warehouse entity shapes** (raw JPA, still leaked): `StockInItem{itemId, noteId, productId, unitId, quantity, conversionFactor, unitPrice, totalPrice, expiryDate}`, `StockOutItem{itemId, noteId, productId, lotId, unitId, quantity, unitPrice, totalPrice}`, `StocktakeItem{itemId, noteId, productId, lotId, systemQuantity, actualQuantity, diffQuantity, unitCost, costAmount, reason, note, createdAt}`. `NoteStatusRequest{status}` exists as a DTO but no controller uses it.
19. **Role-gap summary for Staff/Manager UI**: only `expense/*`, `receipt/*` (category writes are MANAGER-only), `order/staff`, `quote/staff`, `shipment/staff`, `customers/staff`, `shipping`, `carts` carry role checks. `products`, `product-categories`, `suppliers`, `suppliers/{id}/payments` and all of `warehouse/*` are open to any authenticated user (including CUSTOMER).
