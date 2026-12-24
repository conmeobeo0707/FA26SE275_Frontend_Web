import { useEffect, useState } from "react";
import { inventoryService } from "@/services/inventoryService";

export interface LotCodeLookup {
  /** Lot code by lotId, kept across calls so earlier pages stay resolved. */
  codes: Map<string, string>;
  /** True until the lots of the current products have loaded: show a placeholder, not "—". */
  isLoading: boolean;
}

/** Lot codes for the lots of the given products (one request per product). A failed product is skipped. */
export function useLotCodeLookup(productIds: string[]): LotCodeLookup {
  const [codes, setCodes] = useState(new Map<string, string>());
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const key = productIds.join(",");

  useEffect(() => {
    if (!productIds.length) return;
    let active = true;
    const requestKey = productIds.join(",");
    Promise.all(productIds.map((id) => inventoryService.lots(id, true).catch(() => [])))
      .then((results) => {
        if (!active) return;
        setCodes((previous) => {
          const updated = new Map(previous);
          for (const lot of results.flat()) updated.set(lot.lotId, lot.lotCode);
          return updated;
        });
        setLoadedKey(requestKey);
      });
    return () => { active = false; };
  }, [productIds]);

  return { codes, isLoading: key !== "" && loadedKey !== key };
}

export function useLotCodes(productIds: string[]) {
  return useLotCodeLookup(productIds).codes;
}
