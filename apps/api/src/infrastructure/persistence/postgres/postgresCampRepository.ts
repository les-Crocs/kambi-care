import pg from "pg";
import { ICampRepository } from "../../../application/ports/campRepository.js";
import { Camp, CampVisit } from "../../../domain/camp.js";
import { ConflictError } from "../../../domain/errors.js";

export class PostgresCampRepository implements ICampRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(camp: Camp): Promise<Camp> {
    try {
      await this.pool.query(
        `INSERT INTO camps (
          id, name, location, service_lines, start_date, end_date, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          camp.id,
          camp.name,
          camp.location,
          JSON.stringify(camp.serviceLines),
          camp.startDate,
          camp.endDate,
          camp.status,
          camp.createdAt,
        ]
      );
      return { ...camp, serviceLines: [...camp.serviceLines] };
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`Camp with id ${camp.id} already exists`);
      }
      throw err;
    }
  }

  public async findById(id: string): Promise<Camp | null> {
    const res = await this.pool.query("SELECT * FROM camps WHERE id = $1", [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToCamp(res.rows[0]);
  }

  public async list(): Promise<Camp[]> {
    const res = await this.pool.query("SELECT * FROM camps ORDER BY start_date DESC");
    return res.rows.map(this.mapRowToCamp);
  }

  public async createVisit(visit: CampVisit): Promise<CampVisit> {
    try {
      await this.pool.query(
        `INSERT INTO camp_visits (id, camp_id, patient_id, attended_at, notes)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          visit.id,
          visit.campId,
          visit.patientId,
          visit.attendedAt,
          visit.notes || null,
        ]
      );
      return { ...visit };
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`Visit with id ${visit.id} already exists`);
      }
      throw err;
    }
  }

  public async findVisitsByCamp(campId: string): Promise<CampVisit[]> {
    const res = await this.pool.query(
      "SELECT * FROM camp_visits WHERE camp_id = $1 ORDER BY attended_at DESC",
      [campId]
    );
    return res.rows.map(this.mapRowToVisit);
  }

  public async findVisitsByPatient(patientId: string): Promise<CampVisit[]> {
    const res = await this.pool.query(
      "SELECT * FROM camp_visits WHERE patient_id = $1 ORDER BY attended_at DESC",
      [patientId]
    );
    return res.rows.map(this.mapRowToVisit);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM camp_visits");
    await this.pool.query("DELETE FROM camps");
  }

  private mapRowToCamp(row: any): Camp {
    const serviceLines =
      typeof row.service_lines === "string"
        ? JSON.parse(row.service_lines)
        : row.service_lines;
    return {
      id: row.id,
      name: row.name,
      location: row.location,
      serviceLines: Array.isArray(serviceLines) ? serviceLines : [],
      startDate: new Date(row.start_date),
      endDate: new Date(row.end_date),
      status: row.status,
      createdAt: new Date(row.created_at),
    };
  }

  private mapRowToVisit(row: any): CampVisit {
    return {
      id: row.id,
      campId: row.camp_id,
      patientId: row.patient_id,
      attendedAt: new Date(row.attended_at),
      notes: row.notes || undefined,
    };
  }
}
