import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TREND_TONE_CLASS } from "@/lib/statusStyles";
import { cn } from "@/lib/utils";
import { lotCount, type LotCount, type LotCounts } from "@/lib/stocktakeCounts";
import type { ApiProduct, ApiStocktakeItem } from "@/types";

interface StocktakeCountTableProps {
  /** For the base unit; undefined when the product no longer exists in the catalog. */
  product: ApiProduct | undefined;
  lots: ApiStocktakeItem[];
  /** Shows inputs bound to `counts`; otherwise the saved numbers. */
  canCount: boolean;
  /**
   * Only "Mã lô" and "Tồn hệ thống": nothing has been counted yet (e.g. the manager looking at a
   * DRAFT or ASSIGNED stocktake), so the count columns would all be empty.
   */
  compact: boolean;
  counts: LotCounts;
  disabled: boolean;
  onCountChange: (itemId: string, changes: Partial<LotCount>) => void;
}

const EMPTY = "—";

function differenceClass(difference: number | null) {
  if (difference === null) return "";
  if (difference < 0) return TREND_TONE_CLASS.down;
  if (difference > 0) return TREND_TONE_CLASS.up;
  return "text-muted-foreground";
}

/** One product's lots: system quantity against what staff counted. */
export function StocktakeCountTable({ product, lots, canCount, compact, counts, disabled, onCountChange }: StocktakeCountTableProps) {
  const baseUnit = product?.units.find((unit) => unit.base) ?? product?.units[0];
  const productName = lots[0]?.productName ?? product?.name ?? "Không rõ sản phẩm";

  return (
    <section className="mb-6">
      <h2 className="mb-2 font-semibold">
        {productName}{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({baseUnit?.unitName ?? "đơn vị cơ sở"})
        </span>
      </h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mã lô</TableHead>
            <TableHead className="text-right">Tồn hệ thống</TableHead>
            {!compact && (
              <>
                <TableHead className="text-right">Tổng thực tế</TableHead>
                <TableHead className="text-right">Hỏng</TableHead>
                <TableHead className="text-right">Hàng tốt</TableHead>
                <TableHead>Lý do hỏng</TableHead>
                <TableHead className="text-right">Chênh lệch</TableHead>
                <TableHead>Lý do chênh lệch</TableHead>
                <TableHead>Ghi chú</TableHead>
              </>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {lots.map((lot) => {
            const count = lotCount(counts, lot.itemId);
            const difference = canCount
              ? (count.actual === "" ? null : Number((Number(count.actual) - lot.systemQuantity).toFixed(2)))
              : lot.diffQuantity;
            const damaged = canCount ? Number(count.damaged || 0) : (lot.damagedQuantity ?? 0);
            // Tint lots the manager has to look at: a difference or damaged goods.
            const flagged = !compact && ((difference ?? 0) !== 0 || damaged > 0);
            return (
              <TableRow key={lot.itemId} className={cn(flagged && "bg-warning/10 hover:bg-warning/15")}>
                <TableCell className="font-mono text-xs">{lot.lotCode ?? EMPTY}</TableCell>
                <TableCell className="text-right tabular-nums">{lot.systemQuantity}</TableCell>
                {!compact && (
                  <>
                    <TableCell className="text-right tabular-nums">
                      {canCount ? (
                        <Input
                          aria-label="Số lượng thực tế"
                          className="ml-auto w-28 text-right"
                          type="number"
                          min="0"
                          step="0.01"
                          value={count.actual}
                          disabled={disabled}
                          onChange={(event) => onCountChange(lot.itemId, { actual: event.target.value })}
                        />
                      ) : (lot.actualQuantity ?? EMPTY)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {canCount ? (
                        <Input aria-label="Số lượng hỏng" type="number" min="0" step="0.01"
                          max={count.actual || undefined} className="ml-auto w-24 text-right"
                          value={count.damaged}
                          disabled={disabled}
                          onChange={(event) => onCountChange(lot.itemId, { damaged: event.target.value })} />
                      ) : (lot.damagedQuantity ?? EMPTY)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {canCount
                        ? (count.actual ? Number((Number(count.actual) - Number(count.damaged || 0)).toFixed(2)) : EMPTY)
                        : (lot.goodQuantity ?? EMPTY)}
                    </TableCell>
                    <TableCell>
                      {canCount && Number(count.damaged) > 0 ? (
                        <Input aria-label="Lý do hỏng" maxLength={255} className="min-w-36"
                          value={count.damageReason}
                          disabled={disabled}
                          onChange={(event) => onCountChange(lot.itemId, { damageReason: event.target.value })} />
                      ) : (canCount ? EMPTY : (lot.damageReason ?? EMPTY))}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${differenceClass(difference)}`}>
                      {difference ?? EMPTY}
                    </TableCell>
                    <TableCell>
                      {canCount ? (
                        <Input
                          aria-label="Lý do chênh lệch"
                          className="min-w-40"
                          maxLength={255}
                          value={count.reason}
                          disabled={disabled}
                          onChange={(event) => onCountChange(lot.itemId, { reason: event.target.value })}
                        />
                      ) : (lot.reason ?? EMPTY)}
                    </TableCell>
                    <TableCell>
                      {canCount ? (
                        <Input
                          className="min-w-40"
                          aria-label="Ghi chú kiểm kê"
                          name={`stocktake-note-${lot.itemId}`}
                          autoComplete="off"
                          maxLength={5000}
                          value={count.note}
                          disabled={disabled}
                          onChange={(event) => onCountChange(lot.itemId, { note: event.target.value })}
                        />
                      ) : (lot.note ?? EMPTY)}
                    </TableCell>
                  </>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}
