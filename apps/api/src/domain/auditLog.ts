import { AuditAction, Role } from "./types.js";

export interface AuditLog {
  id: string;
  actorId: string;
  actorRole: Role;
  action: AuditAction;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
  timestamp: Date;
}
