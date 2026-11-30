import pg from "pg";
import {
  AuditLogFilter,
  IAuditLogRepository,
} from "../../../application/ports/auditLogRepository.js";
import { AuditLog } from "../../../domain/auditLog.js";
import { AuditAction, Role } from "../../../domain/types.js";

export class PostgresAuditLogRepository implements IAuditLogRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(log: AuditLog): Promise<AuditLog> {
    await this.pool.query(
      `INSERT INTO audit_logs (
        id, actor_id, actor_role, action, entity_type, entity_id, details, timestamp
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        log.id,
        log.actorId,
        log.actorRole,
        log.action,
        log.entityType,
        log.entityId,
        log.details ? JSON.stringify(log.details) : null,
        log.timestamp,
      ]
    );
    return { ...log };
  }

  public async list(filter?: AuditLogFilter): Promise<AuditLog[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filter) {
      if (filter.actorId) {
        values.push(filter.actorId);
        conditions.push(`actor_id = $${values.length}`);
      }
      if (filter.entityType) {
        values.push(filter.entityType);
        conditions.push(`entity_type = $${values.length}`);
      }
      if (filter.entityId) {
        values.push(filter.entityId);
        conditions.push(`entity_id = $${values.length}`);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const limit = filter?.limit && filter.limit > 0 ? filter.limit : 100;
    values.push(limit);

    const query = `SELECT * FROM audit_logs ${whereClause} ORDER BY timestamp DESC LIMIT $${values.length}`;
    const res = await this.pool.query(query, values);
    return res.rows.map(this.mapRowToAuditLog);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM audit_logs");
  }

  private mapRowToAuditLog(row: Record<string, unknown>): AuditLog {
    const details =
      typeof row.details === "string"
        ? JSON.parse(row.details as string)
        : (row.details as Record<string, unknown> | undefined);
    return {
      id: row.id as string,
      actorId: row.actor_id as string,
      actorRole: row.actor_role as Role,
      action: row.action as AuditAction,
      entityType: row.entity_type as string,
      entityId: row.entity_id as string,
      details: details || undefined,
      timestamp: new Date(row.timestamp as string),
    };
  }
}
