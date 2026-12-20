import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AUTH_FORCED_LOGOUT_EVENT } from "@/services/api";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import { connectNotificationSocket, disconnectNotificationSocket } from "@/services/notificationSocket";
import type {
  AuthContextValue,
  LoginCredentials,
  OnboardingPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User,
} from "@/types";

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Restores the cached session from localStorage so a page refresh does
    // not immediately log the user out, then refreshes it from
    // GET /api/v1/users/me so edits made elsewhere (or on another device)
    // show up. Falls back to the cached user if the request fails.
    const cachedUser = authService.getStoredUser();
    if (!cachedUser) {
      setIsLoading(false);
      return;
    }
    setUser(cachedUser);
    connectNotificationSocket();
    userService
      .getMe()
      .then(setUser)
      .catch(() => {
        // getMe() failing means the session is no longer valid server-side —
        // keeping the stale cached user would let a dead/invalid role in.
        authService.logout();
        disconnectNotificationSocket();
        queryClient.clear();
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, [queryClient]);

  useEffect(() => {
    // Fired by api.ts when a silent token refresh fails (dead refresh
    // cookie, revoked session, etc.) — tokens are already cleared by then,
    // this just drops the user so <ProtectedRoute> redirects to /login.
    function handleForcedLogout() {
      authService.clearLocalSession();
      disconnectNotificationSocket();
      queryClient.clear();
      setUser(null);
    }
    window.addEventListener(AUTH_FORCED_LOGOUT_EVENT, handleForcedLogout);
    return () => window.removeEventListener(AUTH_FORCED_LOGOUT_EVENT, handleForcedLogout);
  }, [queryClient]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const loggedInUser = await authService.login(credentials);
    setUser(loggedInUser);
    connectNotificationSocket();
    return loggedInUser;
  }, []);

  const register = useCallback((payload: RegisterPayload) => authService.register(payload), []);

  const verifyEmail = useCallback((code: string) => authService.verifyEmail(code), []);

  const completeOnboarding = useCallback(async (payload: OnboardingPayload) => {
    const updatedUser = await authService.completeOnboarding(payload);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    disconnectNotificationSocket();
    // The next account on this browser must not see this one's cached numbers.
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const updatedUser = await userService.updateMe(payload);
    authService.updateStoredUser(updatedUser);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const uploadAvatar = useCallback(async (file: File) => {
    const updatedUser = await userService.uploadAvatar(file);
    authService.updateStoredUser(updatedUser);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const removeAvatar = useCallback(async () => {
    const updatedUser = await userService.removeAvatar();
    authService.updateStoredUser(updatedUser);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      register,
      verifyEmail,
      resendVerificationCode: authService.resendVerificationCode,
      cancelRegistration: authService.cancelRegistration,
      getPendingVerification: authService.getPendingVerification,
      completeOnboarding,
      updateProfile,
      uploadAvatar,
      removeAvatar,
      logout,
    }),
    [
      user,
      isLoading,
      login,
      register,
      verifyEmail,
      completeOnboarding,
      updateProfile,
      uploadAvatar,
      removeAvatar,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
