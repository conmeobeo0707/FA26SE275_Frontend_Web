import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MonthPicker } from "@/components/common/MonthPicker";
import { PageHeader } from "@/components/common/PageHeader";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatNumber, formatVND } from "@/lib/format";
import { cn } from "@/lib/utils";
import { financialReportService } from "@/services/financialReportService";
import type { FinancialReportMonth } from "@/types";

// Mirrors `getStatementRows`'s fixed 10-line shape (which row is indented/bold) so the skeleton
// doesn't jump around once the real statement swaps in.
const SKELETON_ROWS = [
  { indent: false, bold: true },
  { indent: true, bold: false },
  { indent: false, bold: true },
  { indent: false, bold: false },
  { indent: false, bold: true },
  { indent: false, bold: false },
  { indent: true, bold: false },
  { indent: true, bold: false },
  { indent: false, bold: true },
  { indent: false, bold: true },
];

/** Mimics the statement paper (title block + 2-column row table) while the report loads. */
function FinancialReportSkeleton() {
  return (
    <section role="status" aria-label="Đang tải báo cáo tài chính" className="rounded-lg border bg-card p-4 sm:p-8">
      <div className="mb-6 flex flex-col items-center gap-2">
        <Skeleton className="h-7 w-72 max-w-full" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-44" />
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-col">
        <div className="flex items-center justify-between border-y bg-primary/10 px-3 py-3">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-16" />
        </div>
        {SKELETON_ROWS.map((row, i) => (
          <div key={i} className="flex items-center justify-between border-b px-3 py-3">
            <Skeleton className={cn("h-4", row.indent ? "ml-7 w-32" : row.bold ? "w-52" : "w-40")} />
            <Skeleton className={cn("h-4 w-20", row.bold && "h-5")} />
          </div>
        ))}
      </div>
    </section>
  );
}

const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

interface StatementRow {
  label: string;
  value: number;
  isSubtotal?: boolean;
  isNetProfit?: boolean;
  isIndented?: boolean;
}

/** "30/11/2026" — the last calendar day of `"yyyy-MM"`, for the "for the month ended ..." caption. */
function endOfMonthLabel(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return month;
  const year = Number(match[1]);
  const monthNum = Number(match[2]);
  const lastDay = new Date(year, monthNum, 0).getDate();
  return `${String(lastDay).padStart(2, "0")}/${match[2]}/${year}`;
}

/** Accounting convention: negative amounts in parentheses, e.g. "(1.234 ₫)" instead of "-1.234 ₫". */
function formatStatementValue(value: number): string {
  return value < 0 ? `(${formatVND(Math.abs(value))})` : formatVND(value);
}

function getStatementRows(report: FinancialReportMonth): StatementRow[] {
  return [
    { label: "Doanh thu bán hàng (1)", value: report.grossSales },
    { label: "Giảm trừ doanh thu (2)", value: report.discounts, isIndented: true },
    { label: "Doanh thu thuần (3 = 1 - 2)", value: report.netRevenue, isSubtotal: true },
    { label: "Giá vốn hàng bán (4)", value: report.cogs },
    { label: "Lợi nhuận gộp về bán hàng (5 = 3 - 4)", value: report.grossProfit, isSubtotal: true },
    { label: "Chi phí hoạt động (6)", value: report.operatingExpenses },
    { label: "Hụt qua kiểm kho", value: report.stocktakeLoss, isIndented: true },
    { label: "Hủy hàng", value: report.disposalLoss, isIndented: true },
    { label: "Tổng hao hụt (9)", value: report.totalShrinkage, isSubtotal: true },
    { label: "Lợi nhuận thuần (10 = 5 - 6 - 9)", value: report.netProfit, isNetProfit: true },
  ];
}

export default function FinancialReportPage() {
  const [month, setMonth] = useState(currentMonth);
  const [appliedMonth, setAppliedMonth] = useState(currentMonth);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["manager-financial-report", appliedMonth],
    queryFn: async () => {
      const report = await financialReportService.getMonthlyReport(appliedMonth, appliedMonth);
      const monthReport = report.months[0];
      if (report.months.length !== 1 || !monthReport) {
        throw new Error("API không trả về đúng một tháng cho kỳ báo cáo đã chọn.");
      }
      return monthReport;
    },
  });

  function applyMonth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (month) setAppliedMonth(month);
  }

  function exportPdf() {
    const originalTitle = document.title;
    document.title = `bao-cao-tai-chinh-${appliedMonth}`;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };
    window.addEventListener("afterprint", restoreTitle);
    window.print();
  }

  const statementRows = data ? getStatementRows(data) : [];

  return (
    <>
      <style>{`
        @media print {
          @page { size: portrait; margin: 14mm; }
          body, #root, #root > div, main {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            background: white !important;
          }
          aside, header, .financial-report-controls { display: none !important; }
          main { padding: 0 !important; }
          .financial-report-print { gap: 12px !important; color: black !important; }
          .financial-report-paper { border: 0 !important; padding: 0 !important; box-shadow: none !important; }
          .financial-report-paper table { font-size: 10pt !important; }
          .financial-report-paper th, .financial-report-paper td {
            height: auto !important;
            padding: 8px 6px !important;
          }
        }
      `}</style>
      <div className="financial-report-print flex flex-col gap-6">
        <PageHeader
          title="Báo cáo tài chính"
          description="Báo cáo kết quả hoạt động kinh doanh theo tháng."
          actions={
            <Button className="financial-report-controls" onClick={exportPdf} disabled={!data || isLoading}>
              <FileDown aria-hidden="true" />
              Xuất PDF
            </Button>
          }
        />

        <form className="financial-report-controls flex flex-wrap items-end gap-3" onSubmit={applyMonth}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-month" className="text-sm font-medium">Tháng báo cáo</label>
            <MonthPicker id="report-month" value={month} onChange={setMonth} className="h-9 w-40" />
          </div>
          <Button type="submit" disabled={isLoading}>Xem báo cáo</Button>
        </form>

        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
            <p>{getApiErrorMessage(error, "Không tải được báo cáo tài chính.")}</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>Thử lại</Button>
          </div>
        )}

        {isLoading ? (
          <FinancialReportSkeleton />
        ) : data ? (
          <section className="financial-report-paper rounded-lg border bg-card p-4 sm:p-8">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold tracking-tight">Báo cáo kết quả hoạt động kinh doanh</h2>
              <p className="mt-1 text-base font-medium">
                Cho tháng kết thúc ngày {endOfMonthLabel(appliedMonth)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Đơn vị: VNĐ</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Số đơn hàng đã giao: {formatNumber(data.deliveredOrders)}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="mx-auto w-full max-w-xl min-w-[420px] border-collapse text-sm">
                <caption className="sr-only">
                  Báo cáo kết quả hoạt động kinh doanh cho tháng kết thúc ngày {endOfMonthLabel(appliedMonth)}
                </caption>
                <colgroup>
                  <col className="w-[70%]" />
                  <col className="w-[30%]" />
                </colgroup>
                <thead>
                  <tr className="border-y bg-primary/10">
                    <th scope="col" className="px-3 py-3 text-left font-semibold">Chỉ tiêu</th>
                    <th scope="col" className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                      Tổng (₫)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {statementRows.map((row) => (
                    <tr
                      key={row.label}
                      className={`border-b ${row.isSubtotal || row.isNetProfit ? "font-semibold" : ""} ${row.isNetProfit ? "bg-muted/50 text-base" : ""}`}
                    >
                      <th
                        scope="row"
                        className={`px-3 py-3 text-left ${row.isIndented ? "pl-7 font-normal text-muted-foreground" : ""}`}
                      >
                        {row.label}
                      </th>
                      <td className={`whitespace-nowrap px-3 py-3 text-right tabular-nums ${row.value < 0 ? "text-destructive" : ""}`}>
                        {formatStatementValue(row.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
