import { apiClient } from "../../../lib/api/client";

export interface DraftMessagePayload {
  referralId: string;
  channel?: "SMS" | "WHATSAPP";
  language?: "EN" | "SW";
  tone?: "standard" | "urgent" | "gentle_reminder";
}

export interface DraftMessageResponse {
  draft: string;
  language: string;
  channel: string;
  clinicalSafetyNotes?: string;
  generatedByAi: boolean;
}

export function draftClaudeMessage(
  payload: DraftMessagePayload,
  signal?: AbortSignal
): Promise<DraftMessageResponse> {
  return apiClient.post<DraftMessageResponse>("/claude/draft-message", payload, { signal });
}
