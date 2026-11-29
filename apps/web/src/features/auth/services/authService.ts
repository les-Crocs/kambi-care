import { apiClient } from "../../../lib/api/client";
import type { LoginRequest, LoginResponse, SessionUser } from "../../../lib/api/contract";
import { tokenStorage } from "../../../lib/auth/tokenStorage";

export type { LoginRequest, LoginResponse, SessionUser };

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: "CAMP_COORDINATOR" | "CLINICIAN" | "FRONT_DESK" | "FOLLOW_UP_OFFICER" | "SUPERVISOR";
}

export function login(credentials: LoginRequest): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>("/auth/login", credentials);
}

export async function fetchSessionUser(signal?: AbortSignal): Promise<SessionUser> {
  const { user } = await apiClient.get<{ user: SessionUser }>("/auth/me", { signal });
  return user;
}

export async function loginUser(email: string, password: string): Promise<LoginResponse> {
  const result = await login({ email, password });
  tokenStorage.set(result.token);
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem("kambi_user", JSON.stringify(result.user));
  }
  return result;
}

export function getStoredUser(): UserProfile | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  const raw = window.localStorage.getItem("kambi_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  tokenStorage.clear();
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem("kambi_user");
    window.location.href = "/login";
  }
}

export function isUserAuthenticated(): boolean {
  return Boolean(tokenStorage.get());
}
