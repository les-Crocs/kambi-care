import pg from "pg";
import { IScreeningRepository } from "../../../application/ports/screeningRepository.js";
import { Screening } from "../../../domain/screening.js";
import { ConflictError } from "../../../domain/errors.js";

export class PostgresScreeningRepository implements IScreeningRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(screening: Screening): Promise<Screening> {
    try {
      await this.pool.query(
        `INSERT INTO screenings (
          id, camp_visit_id, patient_id, service_line, systolic_bp,
          diastolic_bp, blood_glucose_mmol_l, notes, performed_by, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          screening.id,
          screening.campVisitId,
          screening.patientId,
          screening.serviceLine,
          screening.systolicBP ?? null,
          screening.diastolicBP ?? null,
          screening.bloodGlucoseMmolL ?? null,
          screening.notes || null,
          screening.performedBy,
          screening.createdAt,
        ]
      );
      return { ...screening };
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`Screening with id ${screening.id} already exists`);
      }
      throw err;
    }
  }

  public async findById(id: string): Promise<Screening | null> {
    const res = await this.pool.query("SELECT * FROM screenings WHERE id = $1", [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToScreening(res.rows[0]);
  }

  public async findByVisitId(campVisitId: string): Promise<Screening[]> {
    const res = await this.pool.query(
      "SELECT * FROM screenings WHERE camp_visit_id = $1 ORDER BY created_at DESC",
      [campVisitId]
    );
    return res.rows.map(this.mapRowToScreening);
  }

  public async findByPatientId(patientId: string): Promise<Screening[]> {
    const res = await this.pool.query(
      "SELECT * FROM screenings WHERE patient_id = $1 ORDER BY created_at DESC",
      [patientId]
    );
    return res.rows.map(this.mapRowToScreening);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM screenings");
  }

  private mapRowToScreening(row: Record<string, unknown>): Screening {
    return {
      id: row.id as string,
      campVisitId: row.camp_visit_id as string,
      patientId: row.patient_id as string,
      serviceLine: row.service_line as string,
      systolicBP: row.systolic_bp != null ? Number(row.systolic_bp as number) : undefined,
      diastolicBP: row.diastolic_bp != null ? Number(row.diastolic_bp as number) : undefined,
      bloodGlucoseMmolL:
        row.blood_glucose_mmol_l != null
          ? Number(row.blood_glucose_mmol_l as number)
          : undefined,
      notes: (row.notes as string) || undefined,
      performedBy: row.performed_by as string,
      createdAt: new Date(row.created_at as string),
    };
  }
}
