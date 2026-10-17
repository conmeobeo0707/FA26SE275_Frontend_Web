export interface SupplierRequest {
  supplierName: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
}

export interface ApiSupplier {
  supplierId: string;
  supplierName: string;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  createdAt: string;
}
