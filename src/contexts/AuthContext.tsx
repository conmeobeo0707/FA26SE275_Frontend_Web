import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { authService } from "@/services/authService";
import type { AuthContextValue, LoginCredentials, OnboardingPayload, RegisterPayload, User } from "@/types";

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Restores the mock session from localStorage so a page refresh does
    // not immediately log the user out.
    setUser(authService.getStoredUser());
    setIsLoading(false);
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const loggedInUser = await authService.login(credentials);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const googleUser = await authService.loginWithGoogle();
    setUser(googleUser);
    return googleUser;
  }, []);

  const register = useCallback((payload: RegisterPayload) => authService.register(payload), []);

  const verifyEmail = useCallback(async (code: string) => {
    const verifiedUser = await authService.verifyEmail(code);
    setUser(verifiedUser);
    return verifiedUser;
  }, []);

  const completeOnboarding = useCallback(async (payload: OnboardingPayload) => {
    const updatedUser = await authService.completeOnboarding(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      loginWithGoogle,
      register,
      verifyEmail,
      resendVerificationCode: authService.resendVerificationCode,
      cancelRegistration: authService.cancelRegistration,
      getPendingVerification: authService.getPendingVerification,
      completeOnboarding,
      logout,
    }),
    [user, isLoading, login, loginWithGoogle, register, verifyEmail, completeOnboarding, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
