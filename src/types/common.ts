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

export interface ApiErrorBody {
  success: false;
  message: string;
  code?: string;
}

/** The backend's custom pager, used by the `recipe/*` module (`PageResponse<T>`). */
export interface ApiPageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  size?: number;
  hasNext?: boolean;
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

/** Lightweight actor info (`com.manhnv.capstonebakerai.user.dto.UserSummaryResponse`) embedded
 * in place of a raw user id on fields like `createdBy`/`handledBy`/`updatedBy`. `fullName` and
 * `avatarUrl` are null if the account was deleted or never set an avatar. */
export interface ApiActorSummary {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
}
