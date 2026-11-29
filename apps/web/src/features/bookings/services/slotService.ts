import { apiClient } from "../../../lib/api/client";
import type { AppointmentSlot } from "../../../lib/api/contract";

/** GET /slots?from=&to=&serviceLine= (returns unbooked slots only). */
export function listAvailableSlots(
  params: { serviceLine?: string; from?: string; to?: string },
  signal?: AbortSignal,
): Promise<AppointmentSlot[]> {
  return apiClient.get<AppointmentSlot[]>("/slots", { query: params, signal });
}
