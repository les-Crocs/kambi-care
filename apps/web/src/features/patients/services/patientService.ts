import { apiClient } from "../../../lib/api/client";

export interface PatientRecord {
  id: string;
  patientNumber: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  dateOfBirth?: string;
  county?: string;
  preferredLanguage?: "EN" | "SW";
  consentToContact: boolean;
}

export interface RegisterPatientPayload {
  patientNumber?: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  dateOfBirth?: string;
  county?: string;
  preferredLanguage?: "EN" | "SW";
  consentToContact?: boolean;
}

export function searchPatients(query: string, signal?: AbortSignal): Promise<PatientRecord[]> {
  return apiClient.get<PatientRecord[]>("/patients", {
    query: { q: query },
    signal,
  });
}

export function registerPatient(
  payload: RegisterPatientPayload,
  signal?: AbortSignal
): Promise<PatientRecord> {
  return apiClient.post<PatientRecord>("/patients", payload, { signal });
}
