import { apiClient } from "../../../lib/api/client";

export interface QueueReferralItem {
  referral: {
    id: string;
    patientId: string;
    campId: string;
    serviceLine: string;
    priority: "EMERGENCY" | "URGENT" | "ROUTINE";
    status: string;
    assignedOfficerId?: string;
    nextActionDueOn?: string;
    reason: string;
    createdAt: string;
    updatedAt: string;
  };
  patient?: {
    id: string;
    patientNumber: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    county?: string;
  } | null;
  isOverdue: boolean;
}

export interface TodayQueueResponse {
  count: number;
  items: QueueReferralItem[];
}

export interface ContactAttemptRecord {
  id: string;
  referralId: string;
  officerId: string;
  attemptedAt: string;
  channel: "PHONE_CALL" | "SMS" | "WHATSAPP" | "HOME_VISIT";
  outcome:
    | "REACHED_CONFIRMED"
    | "REACHED_RESCHEDULED"
    | "REACHED_DECLINED"
    | "NO_ANSWER"
    | "BUSY"
    | "WRONG_NUMBER"
    | "CALL_LATER"
    | "LEFT_MESSAGE";
  note?: string;
  nextActionDueOn?: string;
}

export interface ReferralDetailResponse {
  referral: {
    id: string;
    patientId: string;
    campId: string;
    serviceLine: string;
    priority: "EMERGENCY" | "URGENT" | "ROUTINE";
    reason: string;
    status: string;
    assignedOfficerId?: string;
    nextActionDueOn?: string;
    createdAt: string;
    updatedAt: string;
  };
  patient?: {
    id: string;
    patientNumber: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    county?: string;
    preferredLanguage?: string;
  } | null;
  contactAttempts: ContactAttemptRecord[];
  booking?: {
    id: string;
    serviceLine: string;
    facilityName: string;
    startTime: string;
  } | null;
}

export interface RecordContactAttemptPayload {
  channel: "PHONE_CALL" | "SMS" | "WHATSAPP" | "HOME_VISIT";
  outcome:
    | "REACHED_CONFIRMED"
    | "REACHED_RESCHEDULED"
    | "REACHED_DECLINED"
    | "NO_ANSWER"
    | "BUSY"
    | "WRONG_NUMBER"
    | "CALL_LATER"
    | "LEFT_MESSAGE";
  note?: string;
  nextActionDueOn?: string;
}

export function fetchTodayQueue(signal?: AbortSignal): Promise<TodayQueueResponse> {
  return apiClient.get<TodayQueueResponse>("/queue/today", { signal });
}

export function fetchReferralDetails(id: string, signal?: AbortSignal): Promise<ReferralDetailResponse> {
  return apiClient.get<ReferralDetailResponse>(`/referrals/${id}`, { signal });
}

export function recordContactAttempt(
  referralId: string,
  payload: RecordContactAttemptPayload,
  signal?: AbortSignal
): Promise<{ referral: unknown; attempt: ContactAttemptRecord }> {
  return apiClient.post(`/referrals/${referralId}/contact-attempts`, payload, { signal });
}
