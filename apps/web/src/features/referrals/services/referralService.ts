import { apiClient } from "../../../lib/api/client";
import type {
  AppointmentSlot,
  ContactAttempt,
  CreateReferralRequest,
  RecordContactAttemptRequest,
  Referral,
  ReferralDetail,
  ReferralFilters,
  ReferralStatus,
  TodayQueueResponse,
} from "../../../lib/api/contract";

const referralPath = (id: string) => `/referrals/${encodeURIComponent(id)}`;

/** GET /queue/today */
export function fetchTodayQueue(signal?: AbortSignal): Promise<TodayQueueResponse> {
  return apiClient.get<TodayQueueResponse>("/queue/today", { signal });
}

/** GET /referrals?status=&serviceLine=&assignedOfficerId=&camp=&patientId= */
export function listReferrals(filters: ReferralFilters, signal?: AbortSignal): Promise<Referral[]> {
  return apiClient.get<Referral[]>("/referrals", { query: { ...filters }, signal });
}

/** GET /referrals/:id */
export function fetchReferralDetail(id: string, signal?: AbortSignal): Promise<ReferralDetail> {
  return apiClient.get<ReferralDetail>(referralPath(id), { signal });
}

/** POST /referrals */
export function createReferral(payload: CreateReferralRequest): Promise<Referral> {
  return apiClient.post<Referral>("/referrals", payload);
}

/** POST /referrals/:id/contact-attempts */
export function recordContactAttempt(
  id: string,
  payload: RecordContactAttemptRequest,
): Promise<{ referral: Referral; attempt: ContactAttempt }> {
  return apiClient.post(`${referralPath(id)}/contact-attempts`, payload);
}

/** POST /referrals/:id/booking */
export function bookSlot(id: string, slotId: string): Promise<{ referral: Referral; slot: AppointmentSlot }> {
  return apiClient.post(`${referralPath(id)}/booking`, { slotId });
}

/** PATCH /referrals/:id/status */
export function updateReferralStatus(id: string, status: ReferralStatus, reason?: string): Promise<Referral> {
  return apiClient.patch<Referral>(`${referralPath(id)}/status`, { status, reason });
}

/** POST /referrals/:id/booking/cancel */
export function cancelBooking(id: string, reason?: string): Promise<Referral> {
  return apiClient.post<Referral>(`${referralPath(id)}/booking/cancel`, { reason });
}

/** POST /referrals/:id/booking/reschedule */
export function rescheduleBooking(
  id: string,
  newSlotId: string,
  reason?: string
): Promise<{ referral: Referral; slot: AppointmentSlot }> {
  return apiClient.post<{ referral: Referral; slot: AppointmentSlot }>(
    `${referralPath(id)}/booking/reschedule`,
    { newSlotId, reason }
  );
}

/** POST /referrals/:id/no-show */
export function recordNoShow(id: string, reason?: string): Promise<Referral> {
  return apiClient.post<Referral>(`${referralPath(id)}/no-show`, { reason });
}

/** POST /referrals/:id/escalate */
export function escalateReferral(id: string, reason: string): Promise<Referral> {
  return apiClient.post<Referral>(`${referralPath(id)}/escalate`, { reason });
}

/** GET /metrics/follow-up */
export function fetchFollowUpMetrics(signal?: AbortSignal): Promise<{
  totalReferrals: number;
  contactRate: number;
  bookingRate: number;
  attendanceRate: number;
  overdueCount: number;
  unownedCount: number;
  attendedCount: number;
  bookedCount: number;
  escalatedCount: number;
  serviceLineBreakdown: Record<string, number>;
}> {
  return apiClient.get("/metrics/follow-up", { signal });
}
