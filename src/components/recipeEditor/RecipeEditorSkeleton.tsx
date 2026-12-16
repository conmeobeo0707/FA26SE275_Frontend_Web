import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

/** Placeholder with the editor's two-column layout, shown while an existing recipe loads. */
export function RecipeEditorSkeleton() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true" aria-label="Đang tải công thức">
      <div className="flex min-w-0 flex-col gap-6">
        {/* title + description */}
        <Card>
          <CardContent className="flex flex-col gap-4 pt-6">
            <div className="grid gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-12 w-full" />
              <div className="flex justify-between">
                <Skeleton className="h-3 w-56" />
                <Skeleton className="h-3 w-12" />
              </div>
            </div>
            <div className="grid gap-2">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-24 w-full" />
            </div>
          </CardContent>
        </Card>

        {/* ingredients / tools */}
        {[3, 2].map((rows, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-3 w-80 max-w-full" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-64 max-w-[60%]" />
                <Skeleton className="h-8 w-28" />
              </div>
              {Array.from({ length: rows }).map((_, r) => (
                <div key={r} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <Skeleton className="size-6 shrink-0" />
                    <Skeleton className="h-9 flex-1" />
                    <Skeleton className="h-9 w-20" />
                    {i === 0 && <Skeleton className="h-9 w-28" />}
                    <Skeleton className="size-8" />
                  </div>
                  <Skeleton className="ml-8 h-9" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}

        {/* steps */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3 w-72 max-w-full" />
            </div>
            <Skeleton className="h-8 w-24" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <div className="flex gap-1">
                    <Skeleton className="size-8" />
                    <Skeleton className="size-8" />
                    <Skeleton className="size-8" />
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <Skeleton className="h-20 w-full" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="aspect-4/3 w-full max-w-xs" />
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      </div>

      <aside className="flex flex-col gap-6">
        <Card className="gap-0 overflow-hidden py-0">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="px-4 py-3"><Skeleton className="h-3 w-40" /></div>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-5 w-24" /></CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-9 w-full" />
            </div>
            <div className="grid gap-2">
              <Skeleton className="h-4 w-14" />
              <div className="grid grid-cols-3 gap-2">
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-5 w-40" /></CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
            <Skeleton className="h-14" />
            <Skeleton className="h-16 rounded-lg" />
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}
