import type { User } from "@/types";

/**
 * Mock user record including the plain-text mock password.
 * This shape is ONLY used for the mock auth layer and must never be
 * returned as-is from authService — strip `password` before exposing a User.
 */
export interface MockUserRecord extends User {
  password: string;
}

export const MOCK_PASSWORD = "123456";

export const mockUsers: MockUserRecord[] = [
  {
    id: "user-admin-1",
    name: "Alex Nguyen",
    email: "admin@example.com",
    role: "admin",
    password: MOCK_PASSWORD,
    avatar: undefined,
    bio: "Platform administrator overseeing the marketplace.",
    createdAt: "2024-01-10T00:00:00.000Z",
  },
  {
    id: "user-staff-1",
    name: "Jamie Tran",
    email: "staff@example.com",
    role: "staff",
    password: MOCK_PASSWORD,
    avatar: undefined,
    bio: "Support & moderation staff.",
    createdAt: "2024-02-15T00:00:00.000Z",
  },
  {
    id: "user-store-1",
    name: "Baking Supply Co.",
    email: "store@example.com",
    role: "store",
    password: MOCK_PASSWORD,
    avatar: undefined,
    bio: "Vendor selling baking ingredients and tools.",
    createdAt: "2024-03-01T00:00:00.000Z",
  },
  {
    id: "user-baker-1",
    name: "Sam Le",
    email: "baker@example.com",
    role: "baker",
    password: MOCK_PASSWORD,
    avatar: undefined,
    bio: "Home baker who loves sourdough and pastries.",
    createdAt: "2024-04-20T00:00:00.000Z",
  },
];
