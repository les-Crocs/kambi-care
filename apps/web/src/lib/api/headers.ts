/**
 * Headers added to every API request.
 *
 * This is the single place to attach authentication when the backend team
 * defines it. Authentication is NOT implemented yet (see docs/api/endpoints.md),
 * so this deliberately returns nothing.
 */
export function getAuthHeaders(): Record<string, string> {
  return {};
}
