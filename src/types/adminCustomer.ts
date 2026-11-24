import type { AccountStatus } from "./adminAccount";
import type { SkillLevel } from "./customerProfile";

export interface AdminCustomerResponse {
  customerId: string;
  userId: string;
  fullName: string;
  email: string;
  status: AccountStatus;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
  avatarUrl?: string;
  skillLevel?: SkillLevel;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUpdateCustomerRequest {
  fullName: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
}
