export const AccountStatus = {
  Active: "ACTIVE",
  Blocked: "BLOCKED",
  Inactive: "INACTIVE",
} as const;

export type AccountStatus = (typeof AccountStatus)[keyof typeof AccountStatus];

export const StaffRole = {
  Staff: "STAFF",
  Manager: "MANAGER",
  BakerStaff: "BAKER_STAFF",
} as const;

export type StaffRole = (typeof StaffRole)[keyof typeof StaffRole];

export interface StaffAccount {
  id: string;
  fullName: string;
  email: string;
  role: StaffRole;
  status: AccountStatus;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffAccountRequest {
  fullName: string;
  email: string;
  role: StaffRole;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
}

export interface UpdateStaffAccountRequest {
  fullName: string;
  role: StaffRole;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
}

export interface UpdateAccountStatusRequest {
  status: AccountStatus;
}
