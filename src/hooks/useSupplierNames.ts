import { useQueries } from "@tanstack/react-query";

import { supplierApiService } from "@/services/supplierApiService";

/** Cache key of one supplier, so a picked supplier can be stored without refetching it. */
export const supplierQueryKey = (id: string) => ["purchase-receipt-supplier", id];

/** Names by supplier id. Receipts only carry the id; suppliers still loading are missing from the map. */
export function useSupplierNames(ids: (string | undefined)[]): Map<string, string> {
  const uniqueIds = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const queries = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: supplierQueryKey(id),
      queryFn: () => supplierApiService.get(id),
      staleTime: 30_000,
    })),
  });
  return new Map(queries.flatMap(({ data }) => (data ? [[data.supplierId, data.supplierName] as const] : [])));
}
