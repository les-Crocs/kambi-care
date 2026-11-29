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
