import { apiClient } from "../../../lib/api/client";
import type { Camp, CreateCampRequest } from "../../../lib/api/contract";

/** GET /camps */
export function listCamps(signal?: AbortSignal): Promise<Camp[]> {
  return apiClient.get<Camp[]>("/camps", { signal });
}

/** POST /camps (camp coordinators and supervisors) */
export function createCamp(payload: CreateCampRequest): Promise<Camp> {
  return apiClient.post<Camp>("/camps", payload);
}
