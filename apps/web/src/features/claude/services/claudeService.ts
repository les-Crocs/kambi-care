import { apiClient } from "../../../lib/api/client";
import type { DraftMessageRequest, DraftMessageResponse, OperationalInsightsResponse } from "../../../lib/api/contract";

export type { DraftMessageRequest, DraftMessageResponse, OperationalInsightsResponse };

export interface DraftMessagePayload {
  referralId: string;
  channel?: "SMS" | "WHATSAPP";
  language?: "EN" | "SW" | "en" | "sw";
  tone?: "standard" | "urgent" | "gentle_reminder";
  templateType?: "REFERRAL_FOLLOW_UP" | "APPOINTMENT_REMINDER";
}

/** POST /claude/draft-message: drafts an SMS for staff to review. Nothing is sent. */
export function draftMessage(payload: DraftMessageRequest, signal?: AbortSignal): Promise<DraftMessageResponse> {
  return apiClient.post<DraftMessageResponse>("/claude/draft-message", payload, { signal });
}

export const draftClaudeMessage = draftMessage;

/** GET /claude/operational-insights (camp coordinators and supervisors) */
export function fetchOperationalInsights(signal?: AbortSignal): Promise<OperationalInsightsResponse> {
  return apiClient.get<OperationalInsightsResponse>("/claude/operational-insights", {
    signal,
    // Generating insights calls the model, which can be slow.
    timeoutMs: 45_000,
  });
}
