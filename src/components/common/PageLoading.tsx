import { Skeleton } from "@/components/ui/skeleton";

/** Suspense fallback while a lazily loaded page's code is downloading: a page header + content block. */
export function PageLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải trang">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}
