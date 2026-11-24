export interface FinancialReportMonth {
  month: string;
  deliveredOrders: number;
  grossSales: number;
  discounts: number;
  netRevenue: number;
  cogs: number;
  grossProfit: number;
  operatingExpenses: number;
  stocktakeLoss: number;
  disposalLoss: number;
  totalShrinkage: number;
  netProfit: number;
}

export interface FinancialReportResponse {
  from: {
    year: number;
    month: string;
    monthValue: number;
    leapYear: boolean;
  };
  to: {
    year: number;
    month: string;
    monthValue: number;
    leapYear: boolean;
  };
  months: FinancialReportMonth[];
  total: FinancialReportMonth;
}
