import { mockUsers } from "@/mockdata/users";
import type { LoginCredentials, OnboardingPayload, PendingVerification, RegisterPayload, User } from "@/types";

const AUTH_STORAGE_KEY = "mock_auth_user";
const MOCK_DELAY_MS = 400;
const REMEMBER_ME_DAYS = 30;
const PENDING_STORAGE_KEY = "mock_pending_registration";

// Mock email-verification rules. A real backend owns all of these.
export const MOCK_OTP = "123456";
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function stripPassword(user: (typeof mockUsers)[number]): User {
  const { password: _password, ...rest } = user;
  void _password;
  return rest;
}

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

interface PendingRegistration {
  name: string;
  email: string;
  otpExpiresAt: number;
  resendAvailableAt: number;
  attempts: number;
}

function readPending(): PendingRegistration | null {
  const raw = sessionStorage.getItem(PENDING_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PendingRegistration;
  } catch {
    return null;
  }
}

function toPendingVerification({ attempts, ...rest }: PendingRegistration): PendingVerification {
  return { ...rest, attemptsLeft: Math.max(0, MAX_OTP_ATTEMPTS - attempts) };
}

function writePending(pending: PendingRegistration): PendingVerification {
  sessionStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(pending));
  return toPendingVerification(pending);
}

function issueOtp({ name, email }: Pick<PendingRegistration, "name" | "email">): PendingVerification {
  const now = Date.now();
  // Mock-only: a real backend would email a random code here.
  console.info(`[mock] Verification code for ${email}: ${MOCK_OTP}`);
  return writePending({
    name,
    email,
    otpExpiresAt: now + OTP_TTL_MS,
    resendAvailableAt: now + RESEND_COOLDOWN_MS,
    attempts: 0,
  });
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
 * Mock implementation of the auth API surface. Swap the internals of these
 * functions for real HTTP calls (via `services/api.ts`) once the backend is
 * ready — the function signatures are designed to stay stable.
 */
export const authService = {
  async login({ email, password, rememberMe = false }: LoginCredentials): Promise<User> {
    await delay(MOCK_DELAY_MS);
    const match = mockUsers.find(
      (candidate) => candidate.email.toLowerCase() === email.toLowerCase() && candidate.password === password,
    );
    if (!match) {
      // i18n key (auth namespace), translated by the UI.
      throw new Error("errors.invalidCredentials");
    }
    const user = stripPassword(match);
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
      role: "baker",
      createdAt: new Date().toISOString(),
    };
    persistUser(user, false);
    return user;
  },

  async register({ name, email }: RegisterPayload): Promise<PendingVerification> {
    await delay(MOCK_DELAY_MS);
    const exists = mockUsers.some((candidate) => candidate.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      throw new Error("errors.emailExists");
    }
    // The account is only created once the email OTP is confirmed.
    return issueOtp({ name, email });
  },

  getPendingVerification(): PendingVerification | null {
    const pending = readPending();
    return pending ? toPendingVerification(pending) : null;
  },

  async resendVerificationCode(): Promise<PendingVerification> {
    await delay(MOCK_DELAY_MS);
    const pending = readPending();
    if (!pending) throw new Error("errors.noPendingRegistration");
    if (Date.now() < pending.resendAvailableAt) throw new Error("errors.otpResendCooldown");
    return issueOtp(pending);
  },

  async verifyEmail(code: string): Promise<User> {
<<<<<<< Updated upstream
    await delay(MOCK_DELAY_MS);
    const pending = readPending();
    if (!pending) throw new Error("errors.noPendingRegistration");
    if (pending.attempts >= MAX_OTP_ATTEMPTS) throw new Error("errors.otpTooManyAttempts");
    if (Date.now() > pending.otpExpiresAt) throw new Error("errors.otpExpired");
    if (code !== MOCK_OTP) {
      const attempts = pending.attempts + 1;
      writePending({ ...pending, attempts });
      throw new Error(attempts >= MAX_OTP_ATTEMPTS ? "errors.otpTooManyAttempts" : "errors.otpInvalid");
    }
    // Mock-only: new sign-ups default to the "baker" role and are not added
    // to the mock user list, only to the active session.
=======
    const pending = await registrationOtp.check(code);
    // Mock-only: public sign-ups are always Manager accounts and are not
    // added to the mock user list, only to the active session. Store details
    // come afterwards in store setup.
>>>>>>> Stashed changes
    const user: User = {
      id: `user-${Date.now()}`,
      name: pending.name,
      email: pending.email,
<<<<<<< Updated upstream
      role: "baker",
=======
      role: "manager",
>>>>>>> Stashed changes
      createdAt: new Date().toISOString(),
      onboardingCompleted: false,
    };
    persistUser(user, false);
    sessionStorage.removeItem(PENDING_STORAGE_KEY);
    return user;
  },

  cancelRegistration(): void {
    sessionStorage.removeItem(PENDING_STORAGE_KEY);
  },

  async completeOnboarding(payload: OnboardingPayload): Promise<User> {
    await delay(MOCK_DELAY_MS);
    const current = authService.getStoredUser();
    if (!current) throw new Error("errors.notAuthenticated");
<<<<<<< Updated upstream
    const user: User = { ...current, ...payload, onboardingCompleted: true };
=======
    // New bakeries require review, so a freshly set up store starts as pending.
    const user: User = { ...current, storeProfile: payload, storeStatus: "pending", storeSetupCompleted: true };
>>>>>>> Stashed changes
    updateStoredUser(user);
    return user;
  },

  async requestPasswordReset(email: string): Promise<void> {
    await delay(MOCK_DELAY_MS);
    // No-op mock: in a real backend this would trigger an email to `email`.
    void email;
  },

  logout(): void {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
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
