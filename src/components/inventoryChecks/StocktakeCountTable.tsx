import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TREND_TONE_CLASS } from "@/lib/statusStyles";
import { lotCount, type LotCount, type LotCounts } from "@/lib/stocktakeCounts";
import type { ApiProduct, ApiStocktakeItem } from "@/types";

interface StocktakeCountTableProps {
  /** Undefined when the product no longer exists in the catalog. */
  product: ApiProduct | undefined;
  lots: ApiStocktakeItem[];
  lotCodes: Map<string, string>;
  /** Shows inputs bound to `counts`; otherwise the saved numbers. */
  canCount: boolean;
  counts: LotCounts;
  disabled: boolean;
  onCountChange: (itemId: string, changes: Partial<LotCount>) => void;
}

/** One product's lots: system quantity against what staff counted. */
export function StocktakeCountTable({ product, lots, lotCodes, canCount, counts, disabled, onCountChange }: StocktakeCountTableProps) {
  const baseUnit = product?.units.find((unit) => unit.base) ?? product?.units[0];

  return (
    <section className="mb-6">
      <h2 className="mb-2 font-semibold">
        {product?.name ?? "Không rõ sản phẩm"}{" "}
        <span className="text-sm font-normal text-muted-foreground">
          ({baseUnit?.unitName ?? "đơn vị cơ sở"})
        </span>
      </h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mã lô</TableHead>
            <TableHead>Tồn hệ thống</TableHead>
            <TableHead>Tổng thực tế</TableHead>
            <TableHead>Hỏng</TableHead>
            <TableHead>Hàng tốt</TableHead>
            <TableHead>Lý do hỏng</TableHead>
            <TableHead>Chênh lệch</TableHead>
            <TableHead>Lý do chênh lệch</TableHead>
            <TableHead>Ghi chú</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lots.map((lot) => {
            const count = lotCount(counts, lot.itemId);
            const difference = count.actual === "" ? null : Number(count.actual) - lot.systemQuantity;
            return (
              <TableRow key={lot.itemId}>
                <TableCell className="font-mono text-xs">
                  {lotCodes.get(lot.lotId) ?? "—"}
                </TableCell>
                <TableCell className="text-right">{lot.systemQuantity}</TableCell>
                <TableCell className="text-right">
                  {canCount ? (
                    <Input
                      aria-label="Số lượng thực tế"
                      className="w-28 text-right"
                      type="number"
                      min="0"
                      step="0.01"
                      value={count.actual}
                      onChange={(event) => onCountChange(lot.itemId, { actual: event.target.value })}
                    />
                  ) : (
                    lot.actualQuantity
                  )}
                </TableCell>
                <TableCell>
                  {canCount ? (
                    <Input aria-label="Số lượng hỏng" type="number" min="0" step="0.01"
                      max={count.actual || undefined} className="w-24"
                      value={count.damaged}
                      disabled={disabled}
                      onChange={(event) => onCountChange(lot.itemId, { damaged: event.target.value })} />
                  ) : (lot.damagedQuantity ?? 0)}
                </TableCell>
                <TableCell>
                  {canCount
                    ? (count.actual ? Number((Number(count.actual) - Number(count.damaged || 0)).toFixed(2)) : "—")
                    : (lot.goodQuantity ?? "—")}
                </TableCell>
                <TableCell>
                  {canCount && Number(count.damaged) > 0 ? (
                    <Input aria-label="Lý do hỏng" maxLength={255} className="min-w-36"
                      value={count.damageReason}
                      disabled={disabled}
                      onChange={(event) => onCountChange(lot.itemId, { damageReason: event.target.value })} />
                  ) : (canCount ? "—" : (lot.damageReason ?? "—"))}
                </TableCell>
                <TableCell
                  className={
                    difference === null
                      ? ""
                      : difference < 0
                        ? TREND_TONE_CLASS.down
                        : difference > 0
                          ? TREND_TONE_CLASS.up
                          : "text-muted-foreground"
                  }
                >
                  {canCount ? (difference ?? "—") : (lot.diffQuantity ?? "—")}
                </TableCell>
                <TableCell>
                  {canCount ? (
                    <Input
                      aria-label="Lý do chênh lệch"
                      className="min-w-40"
                      value={count.reason}
                      onChange={(event) => onCountChange(lot.itemId, { reason: event.target.value })}
                    />
                  ) : (
                    (lot.reason ?? "—")
                  )}
                </TableCell>
                <TableCell>
                  {canCount ? (
                    <Input
                      className="min-w-40"
                      aria-label="Ghi chú kiểm kê"
                      name={`stocktake-note-${lot.itemId}`}
                      autoComplete="off"
                      value={count.note}
                      onChange={(event) => onCountChange(lot.itemId, { note: event.target.value })}
                    />
                  ) : (
                    (lot.note ?? "—")
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}
