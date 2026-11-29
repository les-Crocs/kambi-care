import { apiClient } from "../../../lib/api/client";
import type { AuditLogEntry } from "../../../lib/api/contract";

/** GET /audit-logs?entityType=&entityId= (camp coordinators and supervisors only). Newest first. */
export function listAuditLogs(
  params: { entityType?: string; entityId?: string; actorId?: string },
  signal?: AbortSignal,
): Promise<AuditLogEntry[]> {
  return apiClient.get<AuditLogEntry[]>("/audit-logs", { query: params, signal });
}
