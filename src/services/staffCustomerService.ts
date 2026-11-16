import type { ApiEnvelope, SpringPage, StaffCustomerSummaryResponse } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface SearchStaffCustomersParams {
  phone?: string;
  keyword?: string;
  page?: number;
  size?: number;
}

/** Staff/manager customer search (`/api/v1/staff/customers`, roles MANAGER/STAFF). */
export const staffCustomerService = {
  async search(params: SearchStaffCustomersParams): Promise<SpringPage<StaffCustomerSummaryResponse>> {
    const { phone, keyword, ...pageParams } = params;
    const res = await api.get<ApiEnvelope<SpringPage<StaffCustomerSummaryResponse>>>("/api/v1/staff/customers", {
      params: { phone, keyword, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },
};
