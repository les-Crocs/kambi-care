import { apiClient } from "../../../lib/api/client";

export interface AvailableSlot {
  id: string;
  facilityId: string;
  facilityName: string;
  serviceLine: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
}

export function fetchAvailableSlots(serviceLine?: string, signal?: AbortSignal): Promise<AvailableSlot[]> {
  return apiClient.get<AvailableSlot[]>("/slots", {
    query: serviceLine ? { serviceLine } : undefined,
    signal,
  });
}

export function bookReferralSlot(
  referralId: string,
  slotId: string,
  signal?: AbortSignal
): Promise<{ referral: unknown; slot: AvailableSlot }> {
  return apiClient.post<{ referral: unknown; slot: AvailableSlot }>(
    `/referrals/${referralId}/booking`,
    { slotId },
    { signal }
  );
}
