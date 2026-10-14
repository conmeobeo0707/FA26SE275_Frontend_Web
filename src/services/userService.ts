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
    role: data.role.toLowerCase() as UserRole,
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

export const userService = {
  async getMe(): Promise<User> {
    const response = await api.get<{ success: boolean; data: UserMeResponseData }>("/api/v1/users/me");
    return toUser(response.data.data);
  },
};
