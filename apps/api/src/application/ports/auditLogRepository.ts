import { AuditLog } from "../../domain/auditLog.js";

export interface AuditLogFilter {
  actorId?: string;
  entityType?: string;
  entityId?: string;
  limit?: number;
}

export interface IAuditLogRepository {
  create(log: AuditLog): Promise<AuditLog>;
  list(filter?: AuditLogFilter): Promise<AuditLog[]>;
  clear?(): Promise<void>;
}
