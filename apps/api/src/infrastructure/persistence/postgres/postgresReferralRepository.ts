import pg from "pg";
import {
  IReferralRepository,
  ReferralFilter,
} from "../../../application/ports/referralRepository.js";
import { Referral } from "../../../domain/referral.js";
import { ContactAttempt } from "../../../domain/contactAttempt.js";
import { ConflictError, NotFoundError } from "../../../domain/errors.js";
import {
  ContactChannel,
  ContactOutcome,
  PreferredLanguage,
  ReferralPriority,
  ReferralStatus,
} from "../../../domain/types.js";

export class PostgresReferralRepository implements IReferralRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(referral: Referral): Promise<Referral> {
    try {
      await this.pool.query(
        `INSERT INTO referrals (
          id, patient_id, camp_id, camp_visit_id, service_line, reason,
          priority, status, assigned_officer_id, appointment_id,
          next_action_due_on, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          referral.id,
          referral.patientId,
          referral.campId,
          referral.campVisitId || null,
          referral.serviceLine,
          referral.reason,
          referral.priority,
          referral.status,
          referral.assignedOfficerId || null,
          referral.appointmentId || null,
          referral.nextActionDueOn || null,
          referral.createdAt,
          referral.updatedAt,
        ]
      );
      return new Referral(referral);
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`Referral with id ${referral.id} already exists`);
      }
      throw err;
    }
  }

  public async findById(id: string): Promise<Referral | null> {
    const res = await this.pool.query("SELECT * FROM referrals WHERE id = $1", [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToReferral(res.rows[0]);
  }

  public async update(referral: Referral): Promise<Referral> {
    const res = await this.pool.query(
      `UPDATE referrals SET
        patient_id = $1,
        camp_id = $2,
        camp_visit_id = $3,
        service_line = $4,
        reason = $5,
        priority = $6,
        status = $7,
        assigned_officer_id = $8,
        appointment_id = $9,
        next_action_due_on = $10,
        updated_at = $11
      WHERE id = $12
      RETURNING *`,
      [
        referral.patientId,
        referral.campId,
        referral.campVisitId || null,
        referral.serviceLine,
        referral.reason,
        referral.priority,
        referral.status,
        referral.assignedOfficerId || null,
        referral.appointmentId || null,
        referral.nextActionDueOn || null,
        referral.updatedAt,
        referral.id,
      ]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError(`Referral with id ${referral.id} not found`);
    }
    return this.mapRowToReferral(res.rows[0]);
  }

  public async list(filter?: ReferralFilter): Promise<Referral[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filter) {
      if (filter.status) {
        values.push(filter.status);
        conditions.push(`status = $${values.length}`);
      }
      if (filter.campId) {
        values.push(filter.campId);
        conditions.push(`camp_id = $${values.length}`);
      }
      if (filter.serviceLine) {
        values.push(filter.serviceLine);
        conditions.push(`service_line = $${values.length}`);
      }
      if (filter.assignedOfficerId) {
        values.push(filter.assignedOfficerId);
        conditions.push(`assigned_officer_id = $${values.length}`);
      }
      if (filter.patientId) {
        values.push(filter.patientId);
        conditions.push(`patient_id = $${values.length}`);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const query = `SELECT * FROM referrals ${whereClause} ORDER BY created_at DESC`;
    const res = await this.pool.query(query, values);
    return res.rows.map(this.mapRowToReferral);
  }

  public async getTodayQueue(targetDate: Date = new Date()): Promise<Referral[]> {
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const res = await this.pool.query(
      `SELECT * FROM referrals
       WHERE status NOT IN ('BOOKED', 'ATTENDED', 'CLOSED')
         AND (status = 'NEW' OR next_action_due_on IS NULL OR next_action_due_on <= $1)
       ORDER BY
         CASE priority
           WHEN 'EMERGENCY' THEN 1
           WHEN 'URGENT' THEN 2
           ELSE 3
         END,
         created_at ASC`,
      [endOfDay]
    );
    return res.rows.map(this.mapRowToReferral);
  }

  public async createContactAttempt(attempt: ContactAttempt): Promise<ContactAttempt> {
    try {
      await this.pool.query(
        `INSERT INTO contact_attempts (
          id, referral_id, actor_id, channel, outcome, note,
          template_language, next_action_due_on, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          attempt.id,
          attempt.referralId,
          attempt.actorId,
          attempt.channel,
          attempt.outcome,
          attempt.note || null,
          attempt.templateLanguage || "en",
          attempt.nextActionDueOn || null,
          attempt.createdAt,
        ]
      );
      return { ...attempt };
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`Contact attempt with id ${attempt.id} already exists`);
      }
      throw err;
    }
  }

  public async getContactAttempts(referralId: string): Promise<ContactAttempt[]> {
    const res = await this.pool.query(
      "SELECT * FROM contact_attempts WHERE referral_id = $1 ORDER BY created_at DESC",
      [referralId]
    );
    return res.rows.map(this.mapRowToContactAttempt);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM contact_attempts");
    await this.pool.query("DELETE FROM referrals");
  }

  private mapRowToReferral(row: Record<string, unknown>): Referral {
    return new Referral({
      id: row.id as string,
      patientId: row.patient_id as string,
      campId: row.camp_id as string,
      campVisitId: (row.camp_visit_id as string) || undefined,
      serviceLine: row.service_line as string,
      reason: row.reason as string,
      priority: row.priority as ReferralPriority,
      status: row.status as ReferralStatus,
      assignedOfficerId: (row.assigned_officer_id as string) || undefined,
      appointmentId: (row.appointment_id as string) || undefined,
      nextActionDueOn: row.next_action_due_on
        ? new Date(row.next_action_due_on as string)
        : undefined,
      createdAt: new Date(row.created_at as string),
      updatedAt: new Date(row.updated_at as string),
    });
  }

  private mapRowToContactAttempt(row: Record<string, unknown>): ContactAttempt {
    return {
      id: row.id as string,
      referralId: row.referral_id as string,
      actorId: row.actor_id as string,
      channel: row.channel as ContactChannel,
      outcome: row.outcome as ContactOutcome,
      note: (row.note as string) || undefined,
      templateLanguage: (row.template_language as PreferredLanguage) || undefined,
      nextActionDueOn: row.next_action_due_on
        ? new Date(row.next_action_due_on as string)
        : undefined,
      createdAt: new Date(row.created_at as string),
    };
  }
}
