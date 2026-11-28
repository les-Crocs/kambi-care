import { apiClient } from "../../../lib/api/client";

/** `GET /health`, the only Live endpoint in docs/api/endpoints.md. */
export interface HealthResponse {
  status: "ok";
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return apiClient.get<HealthResponse>("/health", { signal });
}
