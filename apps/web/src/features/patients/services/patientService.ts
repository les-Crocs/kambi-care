import { apiClient } from "../../../lib/api/client";
import type { Patient, RegisterPatientRequest } from "../../../lib/api/contract";

/**
 * GET /patients?q=
 * The contract puts the search term in the query string, so it can appear in
 * server access logs. The backend request logger sanitises query params
 * (security.md §4). The term is kept out of the browser's page URL.
 */
export function searchPatients(q: string, signal?: AbortSignal): Promise<Patient[]> {
  return apiClient.get<Patient[]>("/patients", { query: { q }, signal });
}

/** GET /patients/:id */
export function fetchPatient(id: string, signal?: AbortSignal): Promise<Patient> {
  return apiClient.get<Patient>(`/patients/${encodeURIComponent(id)}`, { signal });
}

/** POST /patients */
export function registerPatient(payload: RegisterPatientRequest): Promise<Patient> {
  return apiClient.post<Patient>("/patients", payload);
}
