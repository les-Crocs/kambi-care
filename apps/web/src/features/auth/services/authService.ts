import { apiClient } from "../../../lib/api/client";
import type { LoginRequest, LoginResponse, SessionUser } from "../../../lib/api/contract";

export type { LoginRequest, LoginResponse, SessionUser };

export function login(credentials: LoginRequest): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>("/auth/login", credentials);
}

export async function fetchSessionUser(signal?: AbortSignal): Promise<SessionUser> {
  const { user } = await apiClient.get<{ user: SessionUser }>("/auth/me", { signal });
  return user;
}
