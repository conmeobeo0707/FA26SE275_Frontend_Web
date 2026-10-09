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
<<<<<<< Updated upstream
    name: "Jamie Tran",
=======
    name: "Casey Vo",
>>>>>>> Stashed changes
    email: "staff@example.com",
    role: "staff",
    password: MOCK_PASSWORD,
    avatar: undefined,
<<<<<<< Updated upstream
    bio: "Support & moderation staff.",
    createdAt: "2024-02-15T00:00:00.000Z",
  },
  {
    id: "user-store-1",
=======
    bio: "Shop staff handling orders, goods receipts, and inventory.",
    createdAt: "2024-02-20T00:00:00.000Z",
  },
  {
    id: "user-manager-1",
>>>>>>> Stashed changes
    name: "Baking Supply Co.",
    email: "manager@example.com",
    role: "manager",
    password: MOCK_PASSWORD,
    avatar: undefined,
    bio: "Store manager running day-to-day bakery operations.",
    createdAt: "2024-03-01T00:00:00.000Z",
  },
  {
    id: "user-baker-1",
    name: "Sam Le",
    email: "bakerstaff@example.com",
    role: "bakerstaff",
    password: MOCK_PASSWORD,
    avatar: undefined,
    bio: "Bakery staff authoring recipes and instructional videos.",
    createdAt: "2024-04-20T00:00:00.000Z",
  },
];
