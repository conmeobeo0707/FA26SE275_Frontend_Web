export interface CustomerAddressRequest {
  receiverName: string;
  receiverPhone: string;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  addressDetail: string;
  fullAddress: string;
  defaultAddress?: boolean;
}

export interface ApiCustomerAddress {
  id: string;
  receiverName: string;
  receiverPhone: string;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  addressDetail: string;
  fullAddress: string;
  defaultAddress: boolean;
  createdAt: string;
}

/** A row from the staff/manager customer search (`GET /api/v1/staff/customers`). */
export interface StaffCustomerSummaryResponse {
  customerId: string;
  userId: string;
  fullName: string;
  phone: string;
}
