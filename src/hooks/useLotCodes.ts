import { useEffect, useState } from "react";
import { inventoryService } from "@/services/inventoryService";

export function useLotCodes(productIds: string[]) {
  const [codes, setCodes] = useState(new Map<string, string>());

  useEffect(() => {
    if (!productIds.length) return;
    let active = true;
    Promise.all(productIds.map((id) => inventoryService.lots(id, true).catch(() => [])))
      .then((results) => {
        if (!active) return;
        setCodes((previous) => {
          const updated = new Map(previous);
          for (const lot of results.flat()) updated.set(lot.lotId, lot.lotCode);
          return updated;
        });
      });
    return () => { active = false; };
  }, [productIds]);

  return codes;
}
