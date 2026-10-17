const TOKEN_COOKIE_NAME = "access_token";
const REMEMBER_ME_DAYS = 30;

function setCookie(name: string, value: string, days?: number): void {
  const expires = days ? `; expires=${new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString()}` : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/${expires}; SameSite=Lax${secure}`;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function deleteCookie(name: string): void {
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC`;
}

// Separate from authService's user storage so api.ts can read the token
// without importing authService (which itself imports api.ts).
export function getAccessToken(): string | null {
  return getCookie(TOKEN_COOKIE_NAME);
}

export function setAccessToken(token: string, remember: boolean): void {
  // No `days` -> session cookie, cleared when the browser closes.
  setCookie(TOKEN_COOKIE_NAME, token, remember ? REMEMBER_ME_DAYS : undefined);
}

export function clearAccessToken(): void {
  deleteCookie(TOKEN_COOKIE_NAME);
}
