import { apiClient } from "../../../lib/api/client";
import type { DraftMessageRequest, DraftMessageResponse, OperationalInsightsResponse } from "../../../lib/api/contract";

/** POST /claude/draft-message: drafts an SMS for staff to review. Nothing is sent. */
export function draftMessage(payload: DraftMessageRequest): Promise<DraftMessageResponse> {
  return apiClient.post<DraftMessageResponse>("/claude/draft-message", payload);
}

export interface DraftMessageResponse {
  draft: string;
  language: string;
  channel: string;
  clinicalSafetyNotes?: string;
  isAutomated?: boolean;
}

export function draftClaudeMessage(
  payload: DraftMessagePayload,
  signal?: AbortSignal
): Promise<DraftMessageResponse> {
  return apiClient.post<DraftMessageResponse>("/claude/draft-message", payload, { signal });
}
