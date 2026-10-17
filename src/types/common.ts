export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

/** The real backend's response envelope (`com.manhnv.capstonebakerai.common.response.ApiResponse`). */
export interface ApiEnvelope<T> {
  message: string | null;
  success: boolean;
  data: T;
}

/** The backend's custom pager, used by the `recipe/*` module (`PageResponse<T>`). */
export interface ApiPageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
}

/** Spring Data's native `Page<T>` serialization, used by expense/notification/product/topup modules. */
export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}

export interface PageParams {
  page?: number;
  size?: number;
  sort?: string;
}
