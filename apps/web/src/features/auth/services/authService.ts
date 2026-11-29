import { apiClient } from "../../../lib/api/client";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: "CAMP_COORDINATOR" | "CLINICIAN" | "FRONT_DESK" | "FOLLOW_UP_OFFICER" | "SUPERVISOR";
}

export interface LoginResponse {
  token: string;
  user: UserProfile;
}

export async function loginUser(email: string, password: string): Promise<LoginResponse> {
  const result = await apiClient.post<LoginResponse>("/auth/login", { email, password });
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem("kambi_token", result.token);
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
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem("kambi_token");
    window.localStorage.removeItem("kambi_user");
    window.location.href = "/login";
  }
}

export function isUserAuthenticated(): boolean {
  if (typeof window === "undefined" || !window.localStorage) return false;
  return Boolean(window.localStorage.getItem("kambi_token"));
}
