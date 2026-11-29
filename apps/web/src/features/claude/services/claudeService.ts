import { apiClient } from "../../../lib/api/client";

export interface DraftMessagePayload {
  referralId: string;
  channel?: "SMS" | "WHATSAPP";
  language?: "EN" | "SW";
  tone?: "standard" | "urgent" | "gentle_reminder";
}

/** GET /claude/operational-insights (camp coordinators and supervisors) */
export function fetchOperationalInsights(signal?: AbortSignal): Promise<OperationalInsightsResponse> {
  return apiClient.get<OperationalInsightsResponse>("/claude/operational-insights", {
    signal,
    // Generating insights calls the model, which can be slow.
    timeoutMs: 45_000,
  });
}
