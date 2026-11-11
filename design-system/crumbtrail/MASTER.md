# CrumbTrail — Design System MASTER

> Source of truth for visual decisions across the app. Read this before building/restyling any
> page. If a page needs to deviate, add a file to `pages/<page-name>.md` that documents the
> deviation — never fork a parallel theme.
>
> Token source of truth: [`src/styles/globals.css`](../../src/styles/globals.css). This document
> explains *why* the tokens are what they are; the CSS file is authoritative for the *values*.

## Product context

CrumbTrail is an AI-driven recipe & ingredient marketplace for home bakers, paired with an
operations back-office (admin / manager / staff / bakerstaff roles) for bakery stores: inventory,
batches, purchase receipts, supplier debt, cash flow, recipes, AI moderation.

Two audiences, one visual language:
- **Consumer-facing** (public site, recipes): warm, editorial, appetite-driving.
- **Operator-facing** (dashboards, tables, forms): precise, calm, low-noise — the data must win,
  not the chrome.

## Theme: Kinfolk Lab & Atelier

Named for the duality above — **Lab** (precision, function, the operator tools) and **Atelier**
(craft, warmth, the consumer-facing brand). This theme already existed in the codebase
(`src/styles/globals.css`) before this pass; this document formalizes it rather than replacing it.

### Color palette

All colors are defined as OKLCH CSS custom properties with light/dark pairs, consumed through
Tailwind v4's `@theme inline` so every utility (`bg-primary`, `text-success`, etc.) stays
semantic — never reference a raw hex or a default Tailwind palette color (`bg-red-500`) in
component code.

| Token | Light hex (approx.) | Role |
|---|---|---|
| `--primary` | `#9c4a2f` Toasted Terracotta | Brand primary, main CTA |
| `--secondary` | `#fea047` Amber Honey | Secondary actions, warm accents |
| `--accent` | `#4c6954` Precision Sage | Tertiary brand accent |
| `--destructive` | `#ba1a1a` | Errors, destructive actions, "out of stock" |
| `--success` | darkened sage (new) | Positive status: in-stock, income, easy, completed |
| `--warning` | darkened amber (new) | Caution status: low-stock, pending, medium difficulty |
| `--background` / `--foreground` | white / Espresso Roast | Page surface + text |
| `--muted` / `--muted-foreground` | stone / Toasted Walnut | Secondary surfaces + text |
| `--border` / `--input` / `--ring` | Natural Grain tones | Structural lines, focus ring |

`--success` and `--warning` were added in this pass — they did not exist before, and every page
that needed "is this good/bad/caution" (inventory stock, batch expiry, cash flow in/out, recipe
difficulty, request-quote status) was reaching for raw Tailwind `green-*` / `red-*` / `amber-*`
classes instead. They're deliberately **not** aliases of `--accent` / `--secondary`: those are
brand-identity colors tuned for brand surfaces, not for AA text contrast directly on `--background`
in both themes. `--success` / `--warning` are separately tuned per mode (darker in light mode,
lighter in dark mode) the same way `--destructive` already was, so `text-success` / `text-warning`
are always safe as plain text color.

Status-color convention (see `src/lib/statusStyles.ts`, the single shared source every
status/badge mapping should import from instead of inlining its own class string):

| Meaning | Token |
|---|---|
| Positive / success / income / in-stock / easy | `success` |
| Caution / pending / low-stock / medium difficulty | `warning` |
| Negative / error / expense / out-of-stock / hard | `destructive` |
| Informational | `primary` |
| In-progress | `secondary` |
| Active / selected | `accent` |
| Neutral / default | `muted` |

Never introduce `bg-green-500`, `text-red-600`, `#rrggbb`, etc. in component code — map to one of
the tokens above, and if none fits, add a new semantic token to `globals.css` (both `:root` and
`.dark`) rather than reaching for a raw palette value.

### Typography

Added in this pass (previously the app had no font-family override and fell back to the browser's
default sans stack).

| Token | Font | Use |
|---|---|---|
| `--font-sans` (→ `font-sans`, and the `body` default) | **Inter** | All UI: dashboards, tables, forms, nav — the "Lab" side |
| `--font-display` (→ `font-display`) | **Calistoga** | Marketing display only: landing-page hero/section headings — the "Atelier" side |

Loaded via Google Fonts in `index.html` with `preconnect` + `display=swap` (no FOIT, no layout
shift from late-loading fonts since body text uses the same metric-compatible fallback stack
until Inter loads).

Rule: `font-display` is reserved for the public landing page's H1/H2 only. Dashboard/page titles
inside the authenticated app stay on the default `font-sans` — operators scanning tables need
speed and neutrality, not editorial flourish.

### Spacing & layout

No new spacing scale was introduced — Tailwind's default 4px-based scale was already used
consistently (`gap-4`, `gap-6`, `p-6`, `px-4 sm:px-6`, `py-16 sm:py-20`, etc.) and that consistency
is preserved. Conventions to keep:

- Page container: `mx-auto max-w-6xl px-4 sm:px-6`
- Card padding: `p-6` (dashboard cards use the shadcn `Card` default `py-6` + `px-6` on header/content)
- Marketing section rhythm: `py-16 sm:py-20` between major landing sections
- Grid gaps: `gap-4` for dense dashboard grids, `gap-6` for marketing feature grids
- Radius: `--radius: 0.75rem` base, scaled via `--radius-sm/md/lg/xl/2xl/3xl/4xl` — never use an
  arbitrary `rounded-[Npx]`

### Effects

- Shadows: shadcn defaults (`shadow-xs` on cards/inputs) — no custom elevation scale added.
- Motion: `tw-animate-css` utilities + the existing `shimmer` skeleton keyframe. Keep transitions
  on `color`/`opacity`/`transform` only (never `width`/`height`/`top`/`left`), and respect
  `prefers-reduced-motion` — this app doesn't currently add any motion that needs explicit
  reduced-motion overrides (no parallax, no autoplay carousels), so there's nothing to gate yet;
  if autoplaying/looping motion is added later it must stop under `prefers-reduced-motion`.

## Landing page pattern

`src/pages/public/Home.tsx` follows the **Feature-Rich Showcase** pattern (hero → feature grid →
process/how-it-works → trust strip → CTA), not a fabricated testimonials/social-proof section —
there are no real customer quotes or review counts to show yet, and inventing them would be
misleading. When real testimonials/review data exists, add a social-proof section between the
feature grid and the final CTA using the `hero-testimonials-cta` pattern instead.

Section order:
1. Hero — `font-display` H1, subcopy, dual CTA (primary: create account, secondary: browse recipes)
2. Feature grid — 6 cards (`Card` component), icon + title + description
3. How it works — 3-step numbered process
4. Trust strip — single-line verification/trust statement (not fake stats)
5. Final CTA — `bg-primary` band with inverted text

## Accessibility baseline (verified this pass)

- Text contrast: `--foreground` on `--background`, `--primary-foreground` on `--primary`, and the
  new `--success`/`--warning` are all tuned for ≥4.5:1 in both light and dark mode (destructive was
  already tuned this way; success/warning now follow the same per-mode lightness pattern).
- Focus states: `Button` already ships `focus-visible:ring-[3px] focus-visible:ring-ring/50` —
  every interactive element built from it keeps a visible focus ring; don't override it away.
- Reduced motion: no required animation exists that needs a `prefers-reduced-motion` override today.
- Responsive: layout uses Tailwind's default breakpoints (`sm` 640px, `md` 768px, `lg` 1024px,
  `xl` 1280px) which cover the 375 / 768 / 1024 / 1440 verification set; the landing page was
  checked at those four widths (see summary in the delivering conversation).
- Icons: `lucide-react` only, consistent 1.5–2px stroke family already in use — don't mix in
  another icon set or emoji.

## Anti-patterns to avoid

- Raw Tailwind palette classes (`bg-green-500`, `text-red-600`, `#9c4a2f`) in component code —
  always go through a semantic token.
- A second theme file / duplicate `:root` block — there is exactly one theme source,
  `src/styles/globals.css`.
- `font-display` outside the public marketing pages.
- Fabricated testimonials, review counts, or "trusted by N bakeries" stats without real data.
