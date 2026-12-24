import type { ComponentProps, ReactNode } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  BarChartSkeleton,
  LinesSkeleton,
  ListItemCardSkeleton,
  ProductCardSkeleton,
  StatCardSkeleton,
  TableRowsSkeleton,
} from "@/components/ui/skeleton-patterns"
import { cn } from "@/lib/utils"

/*
 * Suspense fallbacks shown while a lazily loaded page's code downloads. Each route in
 * AppRouter picks the archetype matching its page and tunes it with props (stat cards,
 * tabs, filters, table columns…), so the placeholder has the page's shape instead of
 * one big block. When a page's layout changes, update its props in AppRouter too.
 */

type Columns = ComponentProps<typeof TableRowsSkeleton>["columns"]
type Filter = "search" | "select"

// ---------------------------------------------------------------- building blocks

function PageShell({ label = "Đang tải trang", className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-6", className)} aria-busy="true" aria-label={label}>
      {children}
    </div>
  )
}

/** Mimics <PageHeader>: title, optional description, optional action buttons on the right. */
function HeaderSkeleton({ actions = 0, description = false }: { actions?: number; description?: boolean }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56 max-w-full" />
        {description && <Skeleton className="h-4 w-80 max-w-full" />}
      </div>
      {actions > 0 && (
        <div className="flex shrink-0 items-center gap-2">
          {Array.from({ length: actions }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-32 rounded-md" />
          ))}
        </div>
      )}
    </div>
  )
}

/** Mimics a <TabsList> with `count` triggers. */
function TabsSkeleton({ count }: { count: number }) {
  return (
    <div className="inline-flex w-fit flex-wrap gap-1 rounded-lg bg-muted p-1">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-7 w-20 rounded-md bg-background/70" />
      ))}
    </div>
  )
}

function StatsSkeleton({ count, cols = 4 }: { count: number; cols?: 2 | 3 | 4 | 5 }) {
  const grid = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
    5: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
  }[cols]
  return (
    <div className={cn("grid grid-cols-1 gap-4", grid)}>
      {Array.from({ length: count }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  )
}

/** Mimics a row of filters: a flexible search box and fixed-width selects, plus trailing buttons. */
function FiltersSkeleton({ filters, actions = 0 }: { filters: Filter[]; actions?: number }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {filters.map((f, i) =>
        f === "search" ? (
          <Skeleton key={i} className="h-9 w-full rounded-md sm:max-w-sm sm:flex-1" />
        ) : (
          <Skeleton key={i} className="h-9 w-full rounded-md sm:w-48" />
        ),
      )}
      {actions > 0 && (
        <div className="flex gap-2 sm:ml-auto">
          {Array.from({ length: actions }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-32 rounded-md" />
          ))}
        </div>
      )}
    </div>
  )
}

/** Mimics a filter form inside a card: labelled fields on a grid, then two buttons. */
function FilterCardSkeleton({ fields }: { fields: number }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: fields }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      </CardContent>
    </Card>
  )
}

/** Mimics a table card: a header row of column labels, then skeleton rows. */
function TableCardSkeleton({ columns, rows = 5, children }: { columns: Columns; rows?: number; children?: ReactNode }) {
  return (
    <Card className="gap-0 py-0">
      {children}
      <div className="flex items-center gap-4 border-b px-4 py-3">
        {columns.map((_, i) => (
          <Skeleton key={i} className="h-3.5 flex-1" />
        ))}
      </div>
      <TableRowsSkeleton columns={columns} rows={rows} />
    </Card>
  )
}

function PaginationSkeleton() {
  return (
    <div className="flex justify-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="size-9 rounded-md" />
      ))}
    </div>
  )
}

/** Mimics a titled content card (title + description bars, then a body). */
function BlockCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function FieldSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-28" />
      <Skeleton className={cn("w-full rounded-md", tall ? "h-24" : "h-9")} />
    </div>
  )
}

// ---------------------------------------------------------------- 1. list pages

export interface ListPageSkeletonProps {
  /** Buttons in the page header. */
  actions?: number
  description?: boolean
  /** Page-level tabs right under the page header, before everything else (e.g. Inventory: lots / overview). */
  topTabs?: number
  stats?: number
  statsCols?: 2 | 3 | 4
  tabs?: number
  /** A button at the right end of the tabs row. */
  tabsAction?: boolean
  filters?: Filter[]
  /** Buttons at the right end of the filters row. */
  filterActions?: number
  /** A filter form card (labelled fields) instead of a plain filters row. */
  filterCardFields?: number
  /** An extra table card shown before the filters (e.g. expired lots on the batches page). */
  leadTable?: Columns
  /** Search + tabs live inside the table card's toolbar instead of above it. */
  toolbarInCard?: boolean
  columns: Columns
  rows?: number
  pagination?: boolean
}

/** Header, optional stat cards / tabs / filters, a table card and pagination. */
export function ListPageSkeleton({
  actions = 0,
  description = false,
  topTabs = 0,
  stats = 0,
  statsCols = 4,
  tabs = 0,
  tabsAction = false,
  filters = [],
  filterActions = 0,
  filterCardFields = 0,
  leadTable,
  toolbarInCard = false,
  columns,
  rows,
  pagination = true,
}: ListPageSkeletonProps) {
  const toolbar = toolbarInCard ? (
    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
      <Skeleton className="h-9 w-full rounded-md sm:max-w-sm" />
      {tabs > 0 && <TabsSkeleton count={tabs} />}
    </div>
  ) : null

  return (
    <PageShell>
      <HeaderSkeleton actions={actions} description={description} />
      {topTabs > 0 && <TabsSkeleton count={topTabs} />}
      {stats > 0 && <StatsSkeleton count={stats} cols={statsCols} />}
      {leadTable && <TableCardSkeleton columns={leadTable} rows={3} />}
      {!toolbarInCard && (tabs > 0 || tabsAction) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {tabs > 0 ? <TabsSkeleton count={tabs} /> : <span />}
          {tabsAction && <Skeleton className="h-9 w-36 rounded-md" />}
        </div>
      )}
      {filterCardFields > 0 && <FilterCardSkeleton fields={filterCardFields} />}
      {!toolbarInCard && (filters.length > 0 || filterActions > 0) && (
        <FiltersSkeleton filters={filters} actions={filterActions} />
      )}
      <TableCardSkeleton columns={columns} rows={rows}>
        {toolbar}
      </TableCardSkeleton>
      {pagination && <PaginationSkeleton />}
    </PageShell>
  )
}

// ---------------------------------------------------------------- 2. card grid pages

export interface CardGridPageSkeletonProps {
  actions?: number
  description?: boolean
  tabs?: number
  filters?: Filter[]
  /** Columns at the widest breakpoint. */
  cols?: 2 | 3 | 4
  items?: number
  /** product: square image + badges; media: wide image + text lines; tile: one plain tall tile. */
  card?: "product" | "media" | "tile"
  pagination?: boolean
  /** Public pages render inside PublicLayout's centered container. */
  publicContainer?: boolean
}

function MediaCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="flex flex-col gap-2 p-4">
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-4/6" />
      </div>
    </div>
  )
}

/** Header, optional tabs / filters, then a grid of cards. */
export function CardGridPageSkeleton({
  actions = 0,
  description = false,
  tabs = 0,
  filters = [],
  cols = 3,
  items = 6,
  card = "product",
  pagination = true,
  publicContainer = false,
}: CardGridPageSkeletonProps) {
  const grid = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 lg:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  }[cols]
  return (
    <PageShell className={cn(publicContainer && "mx-auto max-w-6xl px-4 py-8 sm:px-6")}>
      <HeaderSkeleton actions={actions} description={description} />
      {tabs > 0 && <TabsSkeleton count={tabs} />}
      {filters.length > 0 && <FiltersSkeleton filters={filters} />}
      <div className={cn("grid gap-4", grid)}>
        {Array.from({ length: items }).map((_, i) =>
          card === "product" ? (
            <ProductCardSkeleton key={i} />
          ) : card === "media" ? (
            <MediaCardSkeleton key={i} />
          ) : (
            <Skeleton key={i} className="aspect-4/5 rounded-xl" />
          ),
        )}
      </div>
      {pagination && <PaginationSkeleton />}
    </PageShell>
  )
}

// ---------------------------------------------------------------- 3. form pages

export interface FormPageSkeletonProps {
  actions?: number
  description?: boolean
  tabs?: number
  /** Number of fields in each form card, top to bottom. */
  sections?: number[]
  /** The first card starts with an image upload box beside its fields. */
  withImage?: boolean
  /** Last field of each card is a textarea. */
  textarea?: boolean
  /** Save/cancel buttons under the cards. */
  footer?: boolean
  className?: string
}

/** Header, optional tabs, one or more cards of labelled fields, then save buttons. */
export function FormPageSkeleton({
  actions = 0,
  description = false,
  tabs = 0,
  sections = [4],
  withImage = false,
  textarea = false,
  footer = true,
  className,
}: FormPageSkeletonProps) {
  return (
    <PageShell>
      <HeaderSkeleton actions={actions} description={description} />
      {tabs > 0 && <TabsSkeleton count={tabs} />}
      <div className={cn("flex flex-col gap-6", className)}>
        {sections.map((fields, s) => {
          const body = (
            <div className="grid content-start gap-4 sm:grid-cols-2">
              {Array.from({ length: fields }).map((_, i) => {
                const tall = textarea && i === fields - 1
                return (
                  <div key={i} className={cn(tall && "sm:col-span-2")}>
                    <FieldSkeleton tall={tall} />
                  </div>
                )
              })}
            </div>
          )
          return (
            <BlockCard key={s}>
              {withImage && s === 0 ? (
                <div className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
                  <Skeleton className="aspect-square w-full rounded-lg" />
                  {body}
                </div>
              ) : (
                body
              )}
            </BlockCard>
          )
        })}
      </div>
      {footer && (
        <div className="flex justify-end gap-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      )}
    </PageShell>
  )
}

// ---------------------------------------------------------------- 4. detail pages

/**
 * Mimics the recipe detail pages: a toolbar, a hero card (cover image beside title,
 * badges and meta), tabs, then a 300px side column next to the main column.
 */
export function DetailPageSkeleton({ toolbarActions = 0, tabs = 2, publicContainer = false }: { toolbarActions?: number; tabs?: number; publicContainer?: boolean }) {
  return (
    <PageShell className={cn(publicContainer && "mx-auto max-w-6xl px-4 py-8 sm:px-6")}>
      {toolbarActions > 0 && (
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-8 w-24 rounded-md" />
          <div className="flex gap-2">
            {Array.from({ length: toolbarActions }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-24 rounded-md" />
            ))}
          </div>
        </div>
      )}
      <Card className="overflow-hidden py-0">
        <div className="grid md:grid-cols-[360px_1fr]">
          <Skeleton className="aspect-4/3 w-full rounded-none md:h-[270px]" />
          <div className="flex flex-col gap-3 p-6">
            <div className="flex gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="mt-2 flex flex-wrap gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        </div>
      </Card>
      <TabsSkeleton count={tabs} />
      <div className="grid items-start gap-4 lg:grid-cols-[300px_1fr]">
        <BlockCard>
          <LinesSkeleton lines={6} className="h-6 w-full" />
        </BlockCard>
        <BlockCard>
          <div className="flex flex-col gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="size-7 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/6" />
                </div>
              </div>
            ))}
          </div>
        </BlockCard>
      </div>
    </PageShell>
  )
}

/** Mimics the profile page: header with an edit button, then a card with avatar + name lines. */
export function ProfilePageSkeleton() {
  return (
    <PageShell>
      <HeaderSkeleton actions={1} />
      <Card>
        <CardContent className="flex items-center gap-4">
          <Skeleton className="size-20 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
        </CardContent>
      </Card>
    </PageShell>
  )
}

// ---------------------------------------------------------------- 5. report pages

type BlockKind = "chart" | "table" | "lines" | "list"

export interface ReportPageSkeletonProps {
  actions?: number
  description?: boolean
  filters?: Filter[]
  stats?: number
  statsCols?: 2 | 3 | 4 | 5
  /**
   * Rows of content cards. `split` 2 = two equal columns; `split` 5 = a 3/5 + 2/5 pair;
   * `split` 1 = full width.
   */
  rows?: { split: 1 | 2 | 5; items: BlockKind[] }[]
}

function Block({ kind }: { kind: BlockKind }) {
  if (kind === "chart") return <BarChartSkeleton height={240} />
  if (kind === "table") return <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} rows={4} />
  if (kind === "list") return <ListItemCardSkeleton items={3} />
  return <LinesSkeleton lines={5} className="h-8 w-full" />
}

/** Header, optional filters and stat cards, then rows of chart/table/list cards. */
export function ReportPageSkeleton({
  actions = 0,
  description = false,
  filters = [],
  stats = 0,
  statsCols = 4,
  rows = [],
}: ReportPageSkeletonProps) {
  return (
    <PageShell>
      <HeaderSkeleton actions={actions} description={description} />
      {filters.length > 0 && <FiltersSkeleton filters={filters} />}
      {stats > 0 && <StatsSkeleton count={stats} cols={statsCols} />}
      {rows.map((row, r) => (
        <div
          key={r}
          className={cn("grid items-start gap-6", row.split === 2 && "lg:grid-cols-2", row.split === 5 && "lg:grid-cols-5")}
        >
          {row.items.map((kind, i) => (
            <BlockCard key={i} className={cn(row.split === 5 && (i === 0 ? "lg:col-span-3" : "lg:col-span-2"))}>
              <Block kind={kind} />
            </BlockCard>
          ))}
        </div>
      ))}
    </PageShell>
  )
}

/** Mimics the printable financial statement: header, a period filter, then a centered statement sheet. */
export function StatementPageSkeleton() {
  return (
    <PageShell>
      <HeaderSkeleton actions={1} />
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-9 w-44 rounded-md" />
        <Skeleton className="h-9 w-24 rounded-md" />
      </div>
      <div className="rounded-lg border bg-card p-4 sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-2">
          <Skeleton className="h-7 w-72 max-w-full" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="mx-auto flex w-full max-w-xl flex-col">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between border-b px-3 py-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  )
}

// ---------------------------------------------------------------- 6. feed pages

/** Mimics a feed of entries (notifications, comments): avatar + text lines per row. */
export function FeedPageSkeleton({ tabs = 0, items = 5, narrow = false }: { tabs?: number; items?: number; narrow?: boolean }) {
  return (
    <PageShell className={cn(narrow && "mx-auto w-full max-w-3xl")}>
      <HeaderSkeleton description />
      {tabs > 0 && <TabsSkeleton count={tabs} />}
      <div className="flex flex-col gap-3">
        {Array.from({ length: items }).map((_, i) => (
          <Card key={i}>
            <CardContent className="flex gap-3">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-24" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  )
}

/** The recipe editor's own skeleton under a page header. */
export function EditorPageSkeleton({ children }: { children: ReactNode }) {
  return (
    <PageShell>
      <HeaderSkeleton actions={2} />
      {children}
    </PageShell>
  )
}
