import { apiClient } from "../../../lib/api/client";
import type { DraftMessageRequest, DraftMessageResponse, OperationalInsightsResponse } from "../../../lib/api/contract";

/** POST /claude/draft-message: drafts an SMS for staff to review. Nothing is sent. */
export function draftMessage(payload: DraftMessageRequest): Promise<DraftMessageResponse> {
  return apiClient.post<DraftMessageResponse>("/claude/draft-message", payload);
}

/** GET /claude/operational-insights (camp coordinators and supervisors) */
export function fetchOperationalInsights(signal?: AbortSignal): Promise<OperationalInsightsResponse> {
  return apiClient.get<OperationalInsightsResponse>("/claude/operational-insights", {
    signal,
    // Generating insights calls the model, which can be slow.
    timeoutMs: 45_000,
  });
}
