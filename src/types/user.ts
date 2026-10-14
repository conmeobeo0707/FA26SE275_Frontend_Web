import type { PaginatedResponse } from "./common";

export const UserRole = {
  Admin: "admin",
  Manager: "manager",
  Staff: "staff",
  BakerStaff: "bakerstaff",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const BakingExperience = {
  Beginner: "beginner",
  Intermediate: "intermediate",
  Advanced: "advanced",
  Professional: "professional",
} as const;

export type BakingExperience = (typeof BakingExperience)[keyof typeof BakingExperience];

export const UserStatus = {
  Active: "active",
  Inactive: "inactive",
} as const;

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  createdAt: string;
  /** `false` until a new sign-up finishes onboarding; absent on seeded users. */
  onboardingCompleted?: boolean;
  experience?: BakingExperience;
  interests?: string[];
  // Fields from GET /api/v1/users/me (backend-authoritative profile data).
  status?: UserStatus;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
  updatedAt?: string;
}

/** Admin-created staff/manager accounts (self-registration uses RegisterPayload in auth.ts instead). */
export interface UserCreateDTO {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UserUpdateDTO {
  name?: string;
  avatar?: string;
  bio?: string;
  role?: UserRole;
  experience?: BakingExperience;
  interests?: string[];
}

export type UserListResponse = PaginatedResponse<User>;
