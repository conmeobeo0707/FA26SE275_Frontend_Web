import type { BakingExperience, User } from "./user";

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

/** State of a sign-up waiting for its email OTP to be confirmed. */
export interface PendingVerification {
  email: string;
  /** Client-side cooldown only; the backend does not report OTP expiry/attempts. */
  resendAvailableAt: number;
}

export interface OnboardingPayload {
  name: string;
  avatar?: string;
  experience?: BakingExperience;
  interests?: string[];
}

export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
}

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  register: (payload: RegisterPayload) => Promise<PendingVerification>;
  verifyEmail: (code: string) => Promise<void>;
  resendVerificationCode: () => Promise<PendingVerification>;
  cancelRegistration: () => void;
  getPendingVerification: () => PendingVerification | null;
  completeOnboarding: (payload: OnboardingPayload) => Promise<User>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<User>;
  uploadAvatar: (file: File) => Promise<User>;
  removeAvatar: () => Promise<User>;
  logout: () => void;
}
