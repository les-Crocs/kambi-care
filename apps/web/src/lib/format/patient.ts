import type { Patient } from "../api/contract";

/** Full name for screens where staff need to identify the patient. Never log the result. */
export function patientName(patient: Pick<Patient, "firstName" | "lastName"> | null | undefined): string {
  if (!patient) return "Unknown patient";
  return `${patient.firstName} ${patient.lastName}`.trim() || "Unnamed patient";
}

/**
 * Masks a phone number down to its last 3 digits (data minimisation for lists
 * and search results). The full number only appears where staff need it to call.
 */
export function maskPhone(phone: string | undefined | null): string {
  if (!phone) return "-";
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 3) return "•••";
  return `••• ••• ${digits.slice(-3)}`;
}

/** Short, non-identifying label for a record ID. */
export const shortId = (id: string) => (id.length > 10 ? id.slice(0, 8) : id);
