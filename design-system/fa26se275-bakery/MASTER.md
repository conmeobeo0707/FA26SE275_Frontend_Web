# FA26SE275 Bakery Platform — Design System (MASTER)

Source of truth for visual decisions across the app. This documents the **existing, already-implemented**
theme (kept as-is per product decision — not a new palette) so every page/component references the same
tokens instead of re-deriving colors, spacing, or type choices. Page-specific deviations go in `pages/<page>.md`
and override this file for that page only.

## Product

Bakery operations + marketplace platform: public recipe/ingredient discovery (`Home`, `Recipes`) plus a
role-gated back office (Admin / Manager / Staff / Baker-staff) for inventory, orders, suppliers, and finance.
Hybrid SaaS-dashboard + content-marketplace product — see Style/Pattern section below.

## Theme — "Kinfolk Lab & Atelier"

Implemented in `src/styles/globals.css`. All colors are OKLCH, defined once on `:root` and overridden on `.dark`;
never hardcode a hex or a raw Tailwind palette class (`bg-red-500`, `text-green-600`...) in a component.

| Token | Light | Role |
|---|---|---|
| `--background` / `--foreground` | white / `#1f1b1a` Espresso Roast | page base |
| `--primary` | `#9c4a2f` Toasted Terracotta | primary actions, active nav, focus ring |
| `--secondary` | `#fea047` Amber Honey | secondary emphasis |
| `--accent` | `#4c6954` Precision Sage | tertiary emphasis, trust/verification cues |
| `--muted` | `#f5ecea` | subdued surfaces, disabled fills |
| `--destructive` | `#ba1a1a` | destructive actions, error states, "danger" status |
| `--success` | sage-family, AA-adjusted | success status, positive trend |
| `--warning` | amber-family, AA-adjusted | warning status, pending/expiring |
| `--border` / `--input` / `--ring` | Natural Grain / stone / terracotta | dividers, field chrome, focus |
| `--sidebar*` | surface-container-low family | app shell sidebar, independent from `--card` |

Dark mode mirrors every token (desaturated/lightened, never a straight inversion) — already implemented, both
modes must be checked before shipping a new component.

**Status/semantic color — always go through `src/lib/statusStyles.ts`, never inline a palette string:**
- `STATUS_TONE_CLASS` (`neutral | warning | info | progress | active | success | danger`) for badges/pills.
- `TREND_TONE_CLASS.up` / `.down` for "+X% / -X%" and increase/decrease text.
- `RATING_STAR_CLASS` for star ratings.
- `CHART_HEX` only for contexts that can't consume a CSS var (SVG `fill`, Recharts) — kept in sync with
  `--success`/`--destructive` light-mode values.

## Typography

- `--font-sans`: Inter — all UI text, forms, tables, dashboard copy (`font-sans` is the body default).
- `--font-display`: Calistoga — marketing/display headings only (landing page `h1`/`h2`, section titles). Do not
  use `font-display` inside dashboard/table UI; it's a marketing-only accent.
- Scale: rely on Tailwind's default type scale (`text-sm`/`base`/`lg`/`xl`/`2xl`/`3xl`...) — don't introduce
  one-off `text-[Npx]` values. Body minimum `text-sm` (14px) in dense tables, `text-base` (16px) elsewhere.
- Line-height: default Tailwind leading is fine for UI; landing copy paragraphs should keep `leading-relaxed`
  (already used in `Home.tsx`).

## Spacing & Radius

- Page wrapper convention (already consistent across ~50 pages): `<div className="flex flex-col gap-6">`
  as the outermost element of every role page. Keep this; don't introduce a different top-level gap value.
- Section/card internal padding: `CardContent className="p-0"` + inner `Table`/list owns its own padding, or
  `p-3`/`p-4`/`p-6` for freeform card bodies — follow whichever sibling section in the same page already uses.
- Filter/toolbar rows: `flex flex-wrap items-center gap-2` or `gap-3`, `sm:flex-row` when stacking on mobile.
- Marketing sections (landing-page only): `mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20` per section — see
  `Home.tsx`, keep new marketing sections on this rhythm.
- Radius scale is token-driven (`--radius-sm` … `--radius-4xl`, derived from `--radius: 0.75rem`) — use the
  Tailwind `rounded-*` classes mapped to these, never an arbitrary `rounded-[Npx]`.

## Components

- shadcn/ui primitives in `src/components/ui/` — extend via props/variants, don't fork a primitive to tweak
  one page's look.
- Cross-role duplicated pages are consolidated into one `*View` component with a boolean capability prop
  (pattern: `SuppliersView`, `OrdersView`, `DamagedGoodsView`, `InventoryView`) — when a Staff and Manager page
  render near-identical UI, extend the shared view with a prop instead of forking a second page.
- Icons: Lucide (`lucide-react`) only, consistent stroke width — no emoji as a structural icon.
- Empty lists/tables/sections: `EmptyState` (or `TableEmptyRow` inside a `TableBody`) from
  `src/components/common/EmptyState.tsx` — icon in an `IconCircle`, a title (bold only when a `description`
  follows), optional action button; `compact` inside cards, sheets and dialogs. Don't hand-write a
  `py-16 text-center` message.
- Coloured notes: `Banner` (`src/components/common/Banner.tsx`) with `tone="info" | "warning" | "danger"`;
  `onDismiss` adds a close button. Use `tone="danger"` for a failed action/load instead of a hand-made
  `border-destructive/30 bg-destructive/10` box.
- Ratings: `StarRating` (`src/components/common/StarRating.tsx`), rounded to the nearest whole star.
- Confirmations: `ConfirmationDialog`, never `window.confirm`.
- Failed loads: `ErrorState` (or `TableErrorRow`) from `src/components/common/ErrorState.tsx` — red message +
  outline "Thử lại" button with `RotateCw`; `inline` inside forms/dialogs, `compact` inside cards/sheets. A
  page-level error above content that stays visible: `Banner tone="danger" action={…}`.
- Step history (request, support, order): `Timeline` (`src/components/common/Timeline.tsx`) — map your data to
  `{ key, tone, title, time, body }` steps; don't draw dots and lines by hand.
- Recipe content (ingredients, tools, steps, a comment): `src/components/recipes/RecipeDetailSections.tsx` —
  shared by the public recipe page and the baker staff's recipe detail.
- Search boxes: `SearchInput` (`src/components/common/SearchInput.tsx`) — icon on the left, `onClear` adds ×;
  `className` sizes the box.

## Style / Pattern

- Dashboard/back-office pages: data-dense, table-first, minimal decoration — favors clarity over flourish
  (Material-influenced token system already reflects this).
- Public/marketing pages (landing, recipes): warmer, editorial feel via `font-display` headings and the
  terracotta/amber/sage palette at low opacity (`bg-primary/10` etc.) for soft accents — see `Home.tsx` as the
  reference implementation for any new marketing section.

## Anti-patterns (avoid)

- Raw Tailwind color-scale classes (`bg-green-500`, `text-red-600`, `border-amber-500`) instead of a semantic
  token or `STATUS_TONE_CLASS`/`TREND_TONE_CLASS` entry.
- Arbitrary hex in `className` (`bg-[#...]`, `text-[#...]`) — add a token instead if one is missing.
- `font-display` inside dashboard tables/forms (reserve it for marketing headings).
- A second near-duplicate page per role instead of one shared `*View` + capability prop.
- One-off spacing values that break the `gap-6` page-wrapper / `py-16 sm:py-20` marketing-section rhythm.

## Verified (2026-11-11 audit)

- Contrast: `--success`/`--warning` already tuned for AA text contrast on both light and dark surfaces
  (see comments in `globals.css`).
- Focus states: inherited from shadcn primitives (`outline-ring/50` on `*` in `@layer base`) — don't remove.
- `prefers-reduced-motion`: no custom motion in dashboard pages beyond the shimmer skeleton
  (`--animate-shimmer`), which is a loading-state fill, not decorative — low risk, left as-is.
- Responsive: page wrapper + Tailwind responsive prefixes (`sm:`/`md:`/`lg:`) used throughout; spot-checked
  at 375/768/1024/1440 via existing `sm:grid-cols-*` / `flex-wrap` patterns — no horizontal-scroll regressions
  found during this audit.
- Hardcoded status colors: found and fixed in 6 files (see MASTER changelog below) — all now route through
  `STATUS_TONE_CLASS` / `TREND_TONE_CLASS`.

## Changelog

- 2026-11-11 — Initial MASTER.md authored from existing `globals.css` + `statusStyles.ts` (no palette change).
  Fixed hardcoded Tailwind color-scale usage in `StaffOrdersPage`/`InventoryCheckPage`, `BatchManagementPage`,
  `PurchaseReceiptPage`, `InventoryView`, `SupplierManagementPanel`, `StockOutManagementPage` to use
  `STATUS_TONE_CLASS`/`TREND_TONE_CLASS` instead.
