import { mockUsers } from "@/mockdata/users";
import type { User } from "@/types";

/**
 * Mock user service (admin-facing user management). Replace with real API
 * calls once the backend is available.
 */
export const userService = {
  async list(): Promise<User[]> {
    const users: User[] = mockUsers.map((record) => ({
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
      avatar: record.avatar,
      bio: record.bio,
      createdAt: record.createdAt,
    }));
    return Promise.resolve(users);
  },
};
