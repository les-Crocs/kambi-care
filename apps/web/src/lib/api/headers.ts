import { tokenStorage } from "../auth/tokenStorage";

/**
 * Headers added to every API request.
 *
 * Attaches the JWT Bearer token from POST /auth/login when there is a session.
 */
export function getAuthHeaders(): Record<string, string> {
  const token = tokenStorage.get();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
