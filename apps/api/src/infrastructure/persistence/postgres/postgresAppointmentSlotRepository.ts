import pg from "pg";
import {
  IAppointmentSlotRepository,
  SlotFilter,
} from "../../../application/ports/appointmentSlotRepository.js";
import { AppointmentSlot } from "../../../domain/appointmentSlot.js";
import { ConflictError, NotFoundError } from "../../../domain/errors.js";

export class PostgresAppointmentSlotRepository implements IAppointmentSlotRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(slot: AppointmentSlot): Promise<AppointmentSlot> {
    try {
      await this.pool.query(
        `INSERT INTO appointment_slots (
          id, facility_id, facility_name, service_line, start_time,
          end_time, is_booked, booked_referral_id, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          slot.id,
          slot.facilityId,
          slot.facilityName,
          slot.serviceLine,
          slot.startTime,
          slot.endTime,
          slot.isBooked,
          slot.bookedReferralId || null,
          slot.createdAt,
        ]
      );
      return { ...slot };
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`Slot with id ${slot.id} already exists`);
      }
      throw err;
    }
  }

  public async findById(id: string): Promise<AppointmentSlot | null> {
    const res = await this.pool.query(
      "SELECT * FROM appointment_slots WHERE id = $1",
      [id]
    );
    if (res.rows.length === 0) return null;
    return this.mapRowToSlot(res.rows[0]);
  }

  public async listAvailable(filter?: SlotFilter): Promise<AppointmentSlot[]> {
    const conditions: string[] = ["is_booked = FALSE"];
    const values: any[] = [];

    if (filter) {
      if (filter.serviceLine) {
        values.push(filter.serviceLine);
        conditions.push(`service_line = $${values.length}`);
      }
      if (filter.from) {
        values.push(filter.from);
        conditions.push(`start_time >= $${values.length}`);
      }
      if (filter.to) {
        values.push(filter.to);
        conditions.push(`end_time <= $${values.length}`);
      }
    }

    const query = `SELECT * FROM appointment_slots WHERE ${conditions.join(" AND ")} ORDER BY start_time ASC`;
    const res = await this.pool.query(query, values);
    return res.rows.map(this.mapRowToSlot);
  }

  public async book(slotId: string, referralId: string): Promise<AppointmentSlot> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const selectRes = await client.query(
        "SELECT * FROM appointment_slots WHERE id = $1 FOR UPDATE",
        [slotId]
      );

      if (selectRes.rows.length === 0) {
        throw new NotFoundError(`AppointmentSlot with id ${slotId} not found`);
      }

      const slot = selectRes.rows[0];
      if (slot.is_booked) {
        throw new ConflictError(`Slot ${slotId} is already booked`, "SLOT_UNAVAILABLE");
      }

      const updateRes = await client.query(
        `UPDATE appointment_slots
         SET is_booked = TRUE, booked_referral_id = $1
         WHERE id = $2
         RETURNING *`,
        [referralId, slotId]
      );

      await client.query("COMMIT");
      return this.mapRowToSlot(updateRes.rows[0]);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  public async release(slotId: string): Promise<AppointmentSlot> {
    const res = await this.pool.query(
      `UPDATE appointment_slots
       SET is_booked = FALSE, booked_referral_id = NULL
       WHERE id = $1
       RETURNING *`,
      [slotId]
    );
    if (res.rows.length === 0) {
      throw new NotFoundError(`AppointmentSlot with id ${slotId} not found`);
    }
    return this.mapRowToSlot(res.rows[0]);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM appointment_slots");
  }

  private mapRowToSlot(row: any): AppointmentSlot {
    return {
      id: row.id,
      facilityId: row.facility_id,
      facilityName: row.facility_name,
      serviceLine: row.service_line,
      startTime: new Date(row.start_time),
      endTime: new Date(row.end_time),
      isBooked: Boolean(row.is_booked),
      bookedReferralId: row.booked_referral_id || undefined,
      createdAt: new Date(row.created_at),
    };
  }
}
