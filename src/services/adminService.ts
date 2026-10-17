import { mockUsers } from "@/mockdata/users";
import type { User, UserRole } from "@/types";

/**
 * Mock admin service (user & staff account management). Replace the
 * internals with real API calls (via `services/api.ts`) once available.
 */
function toUser(record: (typeof mockUsers)[number]): User {
  const { password: _password, ...rest } = record;
  void _password;
  return rest;
}

export const adminService = {
  async list(): Promise<User[]> {
    return Promise.resolve(mockUsers.map(toUser));
  },

  /** Non-admin accounts: manager, staff, bakerstaff. */
  async listStaff(): Promise<User[]> {
    const users = await adminService.list();
    return users.filter((user) => user.role !== "ADMIN");
  },

  async createStaff(input: { name: string; email: string; role: Exclude<UserRole, "ADMIN" | "CUSTOMER"> }): Promise<User> {
    const user: User = {
      id: `user-${Date.now()}`,
      name: input.name,
      email: input.email,
      role: input.role,
      createdAt: new Date().toISOString(),
    };
    mockUsers.push({ ...user, password: "123456" });
    return user;
  },

  async updateStaff(id: string, changes: Partial<Pick<User, "name" | "email" | "role">>): Promise<User> {
    const record = mockUsers.find((candidate) => candidate.id === id);
    if (!record) throw new Error("User not found");
    Object.assign(record, changes);
    return toUser(record);
  },

  async deactivateStaff(id: string): Promise<void> {
    const index = mockUsers.findIndex((candidate) => candidate.id === id);
    if (index !== -1) mockUsers.splice(index, 1);
  },
};
