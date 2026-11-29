import pg from "pg";
import {
  ILabOrderRepository,
  LabOrderFilter,
} from "../../../application/ports/labOrderRepository.js";
import { LabOrder } from "../../../domain/labOrder.js";
import { LabInterpretation, LabOrderStatus } from "../../../domain/types.js";
import { ConflictError, NotFoundError } from "../../../domain/errors.js";

export class PostgresLabOrderRepository implements ILabOrderRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(order: LabOrder): Promise<LabOrder> {
    try {
      await this.pool.query(
        `INSERT INTO lab_orders (
          id, referral_id, patient_id, test_type, status,
          ordered_by, ordered_at, sample_collected_at, result_ready_at,
          result_value, result_interpretation, patient_notified_at, notes,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          order.id,
          order.referralId,
          order.patientId,
          order.testType,
          order.status,
          order.orderedBy,
          order.orderedAt,
          order.sampleCollectedAt || null,
          order.resultReadyAt || null,
          order.resultValue || null,
          order.resultInterpretation || null,
          order.patientNotifiedAt || null,
          order.notes || null,
          order.createdAt,
          order.updatedAt,
        ]
      );
      return order;
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`LabOrder with id ${order.id} already exists`);
      }
      throw err;
    }
  }

  public async findById(id: string): Promise<LabOrder | null> {
    const res = await this.pool.query("SELECT * FROM lab_orders WHERE id = $1", [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToOrder(res.rows[0]);
  }

  public async list(filter?: LabOrderFilter): Promise<LabOrder[]> {
    const conditions: string[] = [];
    const values: any[] = [];

    if (filter) {
      if (filter.referralId) {
        values.push(filter.referralId);
        conditions.push(`referral_id = $${values.length}`);
      }
      if (filter.patientId) {
        values.push(filter.patientId);
        conditions.push(`patient_id = $${values.length}`);
      }
      if (filter.status) {
        values.push(filter.status);
        conditions.push(`status = $${values.length}`);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const res = await this.pool.query(
      `SELECT * FROM lab_orders ${whereClause} ORDER BY created_at DESC`,
      values
    );

    return res.rows.map(this.mapRowToOrder);
  }

  public async update(order: LabOrder): Promise<LabOrder> {
    const res = await this.pool.query(
      `UPDATE lab_orders
       SET status = $1,
           sample_collected_at = $2,
           result_ready_at = $3,
           result_value = $4,
           result_interpretation = $5,
           patient_notified_at = $6,
           notes = $7,
           updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [
        order.status,
        order.sampleCollectedAt || null,
        order.resultReadyAt || null,
        order.resultValue || null,
        order.resultInterpretation || null,
        order.patientNotifiedAt || null,
        order.notes || null,
        order.id,
      ]
    );

    if (res.rows.length === 0) {
      throw new NotFoundError(`LabOrder with id ${order.id} not found`);
    }

    return this.mapRowToOrder(res.rows[0]);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM lab_orders");
  }

  private mapRowToOrder(row: any): LabOrder {
    return new LabOrder({
      id: row.id,
      referralId: row.referral_id,
      patientId: row.patient_id,
      testType: row.test_type,
      status: row.status as LabOrderStatus,
      orderedBy: row.ordered_by,
      orderedAt: new Date(row.ordered_at),
      sampleCollectedAt: row.sample_collected_at ? new Date(row.sample_collected_at) : undefined,
      resultReadyAt: row.result_ready_at ? new Date(row.result_ready_at) : undefined,
      resultValue: row.result_value || undefined,
      resultInterpretation: (row.result_interpretation as LabInterpretation) || undefined,
      patientNotifiedAt: row.patient_notified_at ? new Date(row.patient_notified_at) : undefined,
      notes: row.notes || undefined,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}
