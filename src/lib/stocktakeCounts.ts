import type { ApiStocktakeDetail, ApiStocktakeItem, StocktakeCountRequest } from "@/types";

/** What staff typed for one lot. Numbers stay strings while they are being typed. */
export interface LotCount {
  actual: string;
  damaged: string;
  damageReason: string;
  reason: string;
  note: string;
}

/** By stocktake item id (one item per lot). */
export type LotCounts = Record<string, LotCount>;

const EMPTY_COUNT: LotCount = { actual: "", damaged: "", damageReason: "", reason: "", note: "" };

export const lotCount = (counts: LotCounts, itemId: string): LotCount => counts[itemId] ?? EMPTY_COUNT;

const allLots = (detail: ApiStocktakeDetail): ApiStocktakeItem[] => detail.products.flatMap((product) => product.lots);

export function countsFromDetail(detail: ApiStocktakeDetail): LotCounts {
  return Object.fromEntries(
    allLots(detail).map((lot) => [
      lot.itemId,
      {
        actual: lot.actualQuantity == null ? "" : String(lot.actualQuantity),
        damaged: String(lot.damagedQuantity ?? 0),
        damageReason: lot.damageReason ?? "",
        reason: lot.reason ?? "",
        note: lot.note ?? "",
      },
    ]),
  );
}

export function buildCountRequest(detail: ApiStocktakeDetail, counts: LotCounts): StocktakeCountRequest {
  return {
    products: detail.products.map((product) => ({
      productId: product.productId,
      lots: product.lots.map((lot) => {
        const count = lotCount(counts, lot.itemId);
        return {
          itemId: lot.itemId,
          actualQuantity: Number(count.actual),
          damagedQuantity: Number(count.damaged || 0),
          damageReason: count.damageReason.trim() || undefined,
          reason: count.reason.trim() || undefined,
          note: count.note.trim() || undefined,
        };
      }),
    })),
  };
}

/** Rules for saving a draft count: reasons may still be missing. */
export function findSaveError(detail: ApiStocktakeDetail, counts: LotCounts): string | null {
  const typed = allLots(detail).map((lot) => lotCount(counts, lot.itemId));
  if (typed.some(({ actual }) => !actual.trim() || !Number.isFinite(Number(actual)) || Number(actual) < 0)) {
    return "Nhập số lượng thực tế không âm cho tất cả các lô.";
  }
  if (typed.some(({ actual, damaged }) => !isValidDamage(Number(damaged || 0), Number(actual)))) {
    return "Số lượng hỏng phải từ 0 đến tổng số lượng thực tế.";
  }
  return null;
}

/** Rules for submitting the result: every difference and every damaged lot needs a reason. */
export function findSubmitError(detail: ApiStocktakeDetail, counts: LotCounts): string | null {
  const lots = allLots(detail).map((lot) => ({ lot, count: lotCount(counts, lot.itemId) }));
  if (lots.some(({ count }) => count.actual === "" || !Number.isFinite(Number(count.actual)) || Number(count.actual) < 0)) {
    return "Nhập số đếm cho tất cả lô trước khi hoàn tất.";
  }
  const hasInvalidDamage = lots.some(({ count }) => {
    const damaged = Number(count.damaged || 0);
    return !isValidDamage(damaged, Number(count.actual)) || (damaged > 0 && !count.damageReason.trim());
  });
  if (hasInvalidDamage) return "Số hàng hỏng phải từ 0 đến số đếm thực tế. Nhập lý do cho lô có hàng hỏng.";
  if (lots.some(({ lot, count }) => Number(count.actual) !== lot.systemQuantity && !count.reason.trim())) {
    return "Nhập lý do cho tất cả các lô có chênh lệch.";
  }
  return null;
}

function isValidDamage(damaged: number, actual: number): boolean {
  return Number.isFinite(damaged) && damaged >= 0 && damaged <= actual;
}

/** True when the BE kept every damaged quantity that was sent. */
export function damageWasSaved(request: StocktakeCountRequest, saved: ApiStocktakeDetail): boolean {
  const savedLots = new Map(allLots(saved).map((lot) => [lot.itemId, lot]));
  return request.products
    .flatMap((product) => product.lots)
    .every(({ itemId, damagedQuantity }) => savedLots.has(itemId) && Number(savedLots.get(itemId)?.damagedQuantity ?? 0) === damagedQuantity);
}
