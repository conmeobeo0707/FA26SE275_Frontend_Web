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
