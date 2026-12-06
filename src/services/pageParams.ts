import type { ApiPageResponse, PageParams } from "@/types";

/** Builds Spring `Pageable`-compatible query params (`page`, `size`, `sort`) from optional input. */
export function toPageParams(params?: PageParams): Record<string, string | number> {
  if (!params) return {};
  const query: Record<string, string | number> = {};
  if (params.page !== undefined) query.page = params.page;
  if (params.size !== undefined) query.size = params.size;
  if (params.sort !== undefined) query.sort = params.sort;
  return query;
}

const MAX_PAGE_FETCH_SIZE = 100;

/**
 * Walks every page of a paged endpoint (`PageResponse<T>` or Spring `Page<T>`) and returns the full content.
 * `size: 100` one-shot calls silently truncate once a baker (or a recipe's comments/ratings)
 * passes 100 rows — this loops on `totalPages` instead of assuming everything fits on one page.
 */
export async function fetchAllPages<T>(
  fetchPage: (params: PageParams) => Promise<Pick<ApiPageResponse<T>, "content" | "totalPages">>,
  pageSize = MAX_PAGE_FETCH_SIZE,
): Promise<T[]> {
  const first = await fetchPage({ page: 0, size: pageSize });
  const all = [...first.content];
  for (let page = 1; page < first.totalPages; page++) {
    const next = await fetchPage({ page, size: pageSize });
    all.push(...next.content);
  }
  return all;
}
