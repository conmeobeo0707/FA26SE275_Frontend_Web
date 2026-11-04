import type { LoginCredentials, OnboardingPayload, PendingVerification, RegisterPayload, User } from "@/types";
import api from "./api";
import { clearAccessToken, setAccessToken } from "./tokenStorage";
import { userService } from "./userService";

interface LoginResponseData {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
  email: string;
  role: string;
}

const AUTH_STORAGE_KEY = "auth_user";
const MOCK_DELAY_MS = 400;
const REMEMBER_ME_DAYS = 30;
const PENDING_STORAGE_KEY = "pending_registration";
const PENDING_RESET_STORAGE_KEY = "pending_password_reset";

export interface PendingPasswordReset {
  email: string;
}

// The backend doesn't report OTP expiry/resend availability, so this cooldown
// is purely a client-side UX throttle to stop repeated resend clicks.
const RESEND_COOLDOWN_MS = 60 * 1000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface StoredSession {
  user: User;
  expiresAt: number | null;
}

// "Remember me" sessions live in localStorage for 30 days; otherwise the
// session only lasts for the browser tab (sessionStorage).
function persistUser(user: User, remember: boolean): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  if (remember) {
    const session: StoredSession = {
      user,
      expiresAt: Date.now() + REMEMBER_ME_DAYS * 24 * 60 * 60 * 1000,
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } else {
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user, expiresAt: null } satisfies StoredSession));
  }
}

function readPending(): PendingVerification | null {
  const raw = sessionStorage.getItem(PENDING_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PendingVerification;
  } catch {
    return null;
  }
}

function writePending(pending: PendingVerification): PendingVerification {
  sessionStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(pending));
  return pending;
}

function readPendingReset(): PendingPasswordReset | null {
  const raw = sessionStorage.getItem(PENDING_RESET_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PendingPasswordReset;
  } catch {
    return null;
  }
}

function writePendingReset(pending: PendingPasswordReset): PendingPasswordReset {
  sessionStorage.setItem(PENDING_RESET_STORAGE_KEY, JSON.stringify(pending));
  return pending;
}

// Keeps the session in whichever storage already holds it (and its expiry).
function updateStoredUser(user: User): void {
  for (const storage of [localStorage, sessionStorage]) {
    const raw = storage.getItem(AUTH_STORAGE_KEY);
    if (!raw) continue;
    const session = JSON.parse(raw) as StoredSession;
    storage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ ...session, user }));
    return;
  }
}

/**
 * Auth API surface. Everything calls the real backend except
 * `loginWithGoogle` and `completeOnboarding`, which have no backend
 * endpoint yet and remain mocked.
 */
export const authService = {
  async login({ email, password, rememberMe = false }: LoginCredentials): Promise<User> {
    const response = await api.post<{ success: boolean; data: LoginResponseData }>("/api/v1/auth/login", {
      email,
      password,
    });
    const { accessToken } = response.data.data;
    setAccessToken(accessToken, rememberMe);
    // The login endpoint only returns identity + role; the full profile
    // (name, avatar, phone, ...) comes from GET /api/v1/users/me.
    const user = await userService.getMe();
    // Customers use the mobile app; don't keep a web session for them.
    if (user.role === "CUSTOMER") {
      authService.clearLocalSession();
      throw new Error("errors.customerNotAllowed");
    }
    persistUser(user, rememberMe);
    return user;
  },

  async loginWithGoogle(): Promise<User> {
    await delay(MOCK_DELAY_MS);
    // Mock-only: stands in for the Google OAuth flow. Replace with the real
    // Google sign-in (ID token exchanged with the backend) once it exists.
    const user: User = {
      id: "user-google-mock",
      name: "Google User",
      email: "google.user@gmail.com",
      role: "BAKER_STAFF",
      createdAt: new Date().toISOString(),
    };
    persistUser(user, false);
    return user;
  },

  async register({ name, email, password }: RegisterPayload): Promise<PendingVerification> {
    await api.post("/api/v1/auth/register", {
      fullName: name,
      email,
      password,
      phone: "",
      address: "",
      dateOfBirth: "",
      gender: "",
    });
    return writePending({ email, resendAvailableAt: Date.now() + RESEND_COOLDOWN_MS });
  },

  getPendingVerification(): PendingVerification | null {
    return readPending();
  },

  async resendVerificationCode(): Promise<PendingVerification> {
    const pending = readPending();
    if (!pending) throw new Error("errors.noPendingRegistration");
    await api.post("/api/v1/auth/resend-verification", { email: pending.email });
    return writePending({ ...pending, resendAvailableAt: Date.now() + RESEND_COOLDOWN_MS });
  },

  async verifyEmail(code: string): Promise<void> {
    const pending = readPending();
    if (!pending) throw new Error("errors.noPendingRegistration");
    await api.post("/api/v1/auth/verify-email", { email: pending.email, code });
    sessionStorage.removeItem(PENDING_STORAGE_KEY);
  },

  cancelRegistration(): void {
    sessionStorage.removeItem(PENDING_STORAGE_KEY);
  },

  async completeOnboarding(payload: OnboardingPayload): Promise<User> {
    await delay(MOCK_DELAY_MS);
    const current = authService.getStoredUser();
    if (!current) throw new Error("errors.notAuthenticated");
    const user: User = { ...current, ...payload, onboardingCompleted: true };
    updateStoredUser(user);
    return user;
  },

  async requestPasswordReset(email: string): Promise<PendingPasswordReset> {
    await api.post("/api/v1/auth/forgot-password", { email });
    return writePendingReset({ email });
  },

  getPendingPasswordReset(): PendingPasswordReset | null {
    return readPendingReset();
  },

  cancelPasswordReset(): void {
    sessionStorage.removeItem(PENDING_RESET_STORAGE_KEY);
  },

  async verifyPasswordResetCode(email: string, code: string): Promise<void> {
    await api.post("/api/v1/auth/forgot-password/verify", { email, code });
  },

  async resetPassword(email: string, code: string, newPassword: string): Promise<void> {
    await api.post("/api/v1/auth/reset-password", { email, code, newPassword });
    sessionStorage.removeItem(PENDING_RESET_STORAGE_KEY);
  },

  async refreshToken(): Promise<void> {
    const response = await api.post<{ success: boolean; data: LoginResponseData }>(
      "/api/v1/auth/refresh",
      undefined,
      { headers: { "X-Auth-Request": "1" } },
    );
    const { accessToken } = response.data.data;
    setAccessToken(accessToken, true);
  },

  /** Keeps the cached session (localStorage/sessionStorage) in sync after a
   * profile/avatar edit, so a page reload doesn't briefly show stale data
   * before the next `getMe()` refresh lands. */
  updateStoredUser(user: User): void {
    updateStoredUser(user);
  },

  async logout(): Promise<void> {
    try {
      await api.post("/api/v1/auth/logout", undefined, { headers: { "X-Auth-Request": "1" } });
    } finally {
      authService.clearLocalSession();
    }
  },

  /** Wipes the locally cached session without calling the backend. Used by
   * `logout()` above and by the axios response interceptor when a silent
   * token refresh fails and the session must be dropped client-side. */
  clearLocalSession(): void {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    clearAccessToken();
  },

  getStoredUser(): User | null {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY) ?? sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    try {
      const session = JSON.parse(raw) as StoredSession;
      if (session.expiresAt !== null && session.expiresAt < Date.now()) {
        authService.logout();
        return null;
      }
      return session.user ?? null;
    } catch {
      return null;
    }
  },
};
