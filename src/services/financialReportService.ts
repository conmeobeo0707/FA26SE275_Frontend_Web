import type { ApiEnvelope, FinancialReportResponse } from "@/types";
import api from "./api";

export const financialReportService = {
  async getMonthlyReport(from: string, to: string): Promise<FinancialReportResponse> {
    const response = await api.get<ApiEnvelope<FinancialReportResponse>>("/api/v1/staff/reports/financial", {
      params: { from, to },
    });
    return response.data.data;
  },
};
