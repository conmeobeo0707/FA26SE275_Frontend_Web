import type { User, UserRole, UserStatus } from "@/types";
import api from "./api";

interface UserMeResponseData {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  gender: string;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
}

// Maps the backend's field names (fullName, avatarUrl, ...) onto the FE's `User` shape.
function toUser(data: UserMeResponseData): User {
  return {
    id: data.id,
    name: data.fullName,
    email: data.email,
    // UserRole's values match the backend's role strings exactly (see types/user.ts) — no transform needed.
    role: data.role as UserRole,
    avatar: data.avatarUrl || undefined,
    status: data.status.toLowerCase() as UserStatus,
    phone: data.phone || undefined,
    address: data.address || undefined,
    dateOfBirth: data.dateOfBirth || undefined,
    gender: data.gender || undefined,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export interface UpdateUserProfileRequest {
  fullName?: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
}

export const userService = {
  async getMe(): Promise<User> {
    const response = await api.get<{ success: boolean; data: UserMeResponseData }>("/api/v1/users/me");
    return toUser(response.data.data);
  },

  async updateMe(payload: UpdateUserProfileRequest): Promise<User> {
    const response = await api.put<{ success: boolean; data: UserMeResponseData }>("/api/v1/users/me", payload);
    return toUser(response.data.data);
  },

  async uploadAvatar(file: File): Promise<User> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.put<{ success: boolean; data: UserMeResponseData }>(
      "/api/v1/users/me/avatar",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return toUser(response.data.data);
  },

  async removeAvatar(): Promise<User> {
    const response = await api.delete<{ success: boolean; data: UserMeResponseData }>("/api/v1/users/me/avatar");
    return toUser(response.data.data);
  },
};
