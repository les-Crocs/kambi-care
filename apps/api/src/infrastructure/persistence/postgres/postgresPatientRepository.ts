import pg from "pg";
import { IPatientRepository } from "../../../application/ports/patientRepository.js";
import { Patient } from "../../../domain/patient.js";
import { ConflictError } from "../../../domain/errors.js";
import { PreferredLanguage } from "../../../domain/types.js";

export class PostgresPatientRepository implements IPatientRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(patient: Patient): Promise<Patient> {
    try {
      await this.pool.query(
        `INSERT INTO patients (
          id, patient_number, first_name, last_name, phone_number,
          alternative_phone, gender, age, date_of_birth, preferred_language,
          consent_to_contact, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          patient.id,
          patient.patientNumber,
          patient.firstName,
          patient.lastName,
          patient.phoneNumber,
          patient.alternativePhone || null,
          patient.gender || null,
          patient.age ?? null,
          patient.dateOfBirth || null,
          patient.preferredLanguage,
          patient.consentToContact,
          patient.createdAt,
        ]
      );
      return { ...patient };
    } catch (err: unknown) {
      const pgErr = err as { code?: string; constraint?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`Patient already exists: ${pgErr.constraint || "duplicate key"}`);
      }
      throw err;
    }
  }

  public async findById(id: string): Promise<Patient | null> {
    const res = await this.pool.query(
      "SELECT * FROM patients WHERE id = $1",
      [id]
    );
    if (res.rows.length === 0) return null;
    return this.mapRowToPatient(res.rows[0]);
  }

  public async findByPatientNumber(patientNumber: string): Promise<Patient | null> {
    const res = await this.pool.query(
      "SELECT * FROM patients WHERE patient_number = $1",
      [patientNumber]
    );
    if (res.rows.length === 0) return null;
    return this.mapRowToPatient(res.rows[0]);
  }

  public async search(query: string): Promise<Patient[]> {
    const q = query.trim();
    if (!q) {
      const res = await this.pool.query("SELECT * FROM patients ORDER BY created_at DESC");
      return res.rows.map(this.mapRowToPatient);
    }

    const res = await this.pool.query(
      `SELECT * FROM patients
       WHERE patient_number ILIKE $1
          OR first_name ILIKE $1
          OR last_name ILIKE $1
          OR phone_number ILIKE $1
       ORDER BY created_at DESC`,
      [`%${q}%`]
    );
    return res.rows.map(this.mapRowToPatient);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM patients");
  }

  private mapRowToPatient(row: Record<string, unknown>): Patient {
    return {
      id: row.id as string,
      patientNumber: row.patient_number as string,
      firstName: row.first_name as string,
      lastName: row.last_name as string,
      phoneNumber: row.phone_number as string,
      alternativePhone: (row.alternative_phone as string) || undefined,
      gender: (row.gender as Patient["gender"]) || undefined,
      age: row.age != null ? Number(row.age as number) : undefined,
      dateOfBirth: (row.date_of_birth as string) || undefined,
      preferredLanguage: row.preferred_language as PreferredLanguage,
      consentToContact: Boolean(row.consent_to_contact),
      createdAt: new Date(row.created_at as string),
    };
  }
}
