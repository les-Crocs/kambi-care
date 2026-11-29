/**
 * Headers added to every API request.
 *
 * Attaches JWT Bearer authentication token when present in storage.
 */
export function getAuthHeaders(): Record<string, string> {
  if (typeof window !== "undefined" && window.localStorage) {
    const token = window.localStorage.getItem("kambi_token");
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  return {};
}
