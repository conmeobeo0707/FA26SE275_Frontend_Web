import type { PageParams } from "@/types";

/** Builds Spring `Pageable`-compatible query params (`page`, `size`, `sort`) from optional input. */
export function toPageParams(params?: PageParams): Record<string, string | number> {
  if (!params) return {};
  const query: Record<string, string | number> = {};
  if (params.page !== undefined) query.page = params.page;
  if (params.size !== undefined) query.size = params.size;
  if (params.sort !== undefined) query.sort = params.sort;
  return query;
}
