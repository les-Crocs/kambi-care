import {
  AuditLogFilter,
  IAuditLogRepository,
} from "../../../application/ports/auditLogRepository.js";
import { AuditLog } from "../../../domain/auditLog.js";

export class InMemoryAuditLogRepository implements IAuditLogRepository {
  private logs: AuditLog[] = [];

  public async create(log: AuditLog): Promise<AuditLog> {
    const cloned: AuditLog = {
      ...log,
      timestamp: new Date(log.timestamp),
      details: log.details ? JSON.parse(JSON.stringify(log.details)) : undefined,
    };
    this.logs.push(cloned);
    return { ...cloned };
  }

  public async list(filter?: AuditLogFilter): Promise<AuditLog[]> {
    let items = [...this.logs];

    if (filter) {
      if (filter.actorId) {
        items = items.filter((l) => l.actorId === filter.actorId);
      }
      if (filter.entityType) {
        items = items.filter((l) => l.entityType === filter.entityType);
      }
      if (filter.entityId) {
        items = items.filter((l) => l.entityId === filter.entityId);
      }
    }

    items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    if (filter?.limit && filter.limit > 0) {
      items = items.slice(0, filter.limit);
    }

    return items.map((l) => ({ ...l }));
  }

  public async clear(): Promise<void> {
    this.logs = [];
  }
}
