/**
 * Where the session token is kept. The only module that touches it.
 *
 * Keeps the existing team behaviour (commit 2d0b157): the JWT from
 * POST /auth/login goes in localStorage under "kambi_token". Only the token is
 * stored, never patient data or the user profile. Moving to an httpOnly cookie
 * would need a backend change and should be agreed with the backend team.
 */
const TOKEN_KEY = "kambi_token";

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export const tokenStorage = {
  get(): string | null {
    return storage()?.getItem(TOKEN_KEY) ?? null;
  },
  set(token: string): void {
    storage()?.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    storage()?.removeItem(TOKEN_KEY);
  },
};
