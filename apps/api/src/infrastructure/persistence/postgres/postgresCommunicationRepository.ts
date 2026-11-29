import pg from "pg";
import { ICommunicationRepository } from "../../../application/ports/communicationRepository.js";
import { CommunicationLog } from "../../../domain/communicationLog.js";
import { CommunicationStatus } from "../../../domain/types.js";
import { NotFoundError } from "../../../domain/errors.js";

export class PostgresCommunicationRepository implements ICommunicationRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(log: CommunicationLog): Promise<CommunicationLog> {
    await this.pool.query(
      `INSERT INTO communication_logs (
        id, referral_id, patient_id, channel, direction,
        recipient_phone, message, status, provider_ref,
        sent_at, delivered_at, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        log.id,
        log.referralId,
        log.patientId,
        log.channel,
        log.direction,
        log.recipientPhone,
        log.message,
        log.status,
        log.providerRef || null,
        log.sentAt || null,
        log.deliveredAt || null,
        log.createdAt,
      ]
    );
    return log;
  }

  public async findById(id: string): Promise<CommunicationLog | null> {
    const res = await this.pool.query(
      "SELECT * FROM communication_logs WHERE id = $1",
      [id]
    );
    if (res.rows.length === 0) return null;
    return this.mapRowToLog(res.rows[0]);
  }

  public async listByReferralId(referralId: string): Promise<CommunicationLog[]> {
    const res = await this.pool.query(
      "SELECT * FROM communication_logs WHERE referral_id = $1 ORDER BY created_at ASC",
      [referralId]
    );
    return res.rows.map(this.mapRowToLog);
  }

  public async updateStatus(
    id: string,
    status: CommunicationStatus,
    timestamp: Date = new Date()
  ): Promise<CommunicationLog> {
    const isSent = status === CommunicationStatus.SENT;
    const isDelivered = status === CommunicationStatus.DELIVERED;

    const res = await this.pool.query(
      `UPDATE communication_logs
       SET status = $1,
           sent_at = CASE WHEN $2 = TRUE THEN $3 ELSE sent_at END,
           delivered_at = CASE WHEN $4 = TRUE THEN $3 ELSE delivered_at END
       WHERE id = $5
       RETURNING *`,
      [status, isSent, timestamp, isDelivered, id]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError(`CommunicationLog with id ${id} not found`);
    }

    return this.mapRowToLog(res.rows[0]);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM communication_logs");
  }

  private mapRowToLog(row: any): CommunicationLog {
    return new CommunicationLog({
      id: row.id,
      referralId: row.referral_id,
      patientId: row.patient_id,
      channel: row.channel,
      direction: row.direction,
      recipientPhone: row.recipient_phone,
      message: row.message,
      status: row.status as CommunicationStatus,
      providerRef: row.provider_ref || undefined,
      sentAt: row.sent_at ? new Date(row.sent_at) : undefined,
      deliveredAt: row.delivered_at ? new Date(row.delivered_at) : undefined,
      createdAt: new Date(row.created_at),
    });
  }
}
