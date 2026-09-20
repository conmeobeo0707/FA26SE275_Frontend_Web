import { mockUsers } from "@/mockdata/users";
import type { LoginCredentials, RegisterPayload, User } from "@/types";

const AUTH_STORAGE_KEY = "mock_auth_user";
const MOCK_DELAY_MS = 400;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function stripPassword(user: (typeof mockUsers)[number]): User {
  const { password: _password, ...rest } = user;
  void _password;
  return rest;
}

/**
 * Mock implementation of the auth API surface. Swap the internals of these
 * functions for real HTTP calls (via `services/api.ts`) once the backend is
 * ready — the function signatures are designed to stay stable.
 */
export const authService = {
  async login({ email, password }: LoginCredentials): Promise<User> {
    await delay(MOCK_DELAY_MS);
    const match = mockUsers.find(
      (candidate) => candidate.email.toLowerCase() === email.toLowerCase() && candidate.password === password,
    );
    if (!match) {
      throw new Error("Invalid email or password.");
    }
    const user = stripPassword(match);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    return user;
  },

  async register({ name, email }: RegisterPayload): Promise<User> {
    await delay(MOCK_DELAY_MS);
    const exists = mockUsers.some((candidate) => candidate.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      throw new Error("An account with this email already exists.");
    }
    // Mock-only: new registrations default to the "baker" role and are not
    // persisted to the mock user list, only to the active session.
    const user: User = {
      id: `user-${Date.now()}`,
      name,
      email,
      role: "baker",
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    return user;
  },

  async requestPasswordReset(email: string): Promise<void> {
    await delay(MOCK_DELAY_MS);
    // No-op mock: in a real backend this would trigger an email to `email`.
    void email;
  },

  logout(): void {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  },

  getStoredUser(): User | null {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },
};
