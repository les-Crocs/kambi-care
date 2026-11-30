import pg from "pg";
import { IUserRepository } from "../../../application/ports/userRepository.js";
import { User } from "../../../domain/user.js";
import { ConflictError } from "../../../domain/errors.js";
import { Role } from "../../../domain/types.js";

export class PostgresUserRepository implements IUserRepository {
  private pool: pg.Pool;

  constructor(pool: pg.Pool) {
    this.pool = pool;
  }

  public async create(user: User): Promise<User> {
    try {
      await this.pool.query(
        `INSERT INTO users (
          id, name, email, password_hash, role, facility_id, is_active, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          user.id,
          user.name,
          user.email.toLowerCase(),
          user.passwordHash,
          user.role,
          user.facilityId || null,
          user.isActive,
          user.createdAt,
        ]
      );
      return { ...user };
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        throw new ConflictError(`User with email ${user.email} already exists`);
      }
      throw err;
    }
  }

  public async findById(id: string): Promise<User | null> {
    const res = await this.pool.query("SELECT * FROM users WHERE id = $1", [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToUser(res.rows[0]);
  }

  public async findByEmail(email: string): Promise<User | null> {
    const res = await this.pool.query(
      "SELECT * FROM users WHERE LOWER(email) = LOWER($1)",
      [email]
    );
    if (res.rows.length === 0) return null;
    return this.mapRowToUser(res.rows[0]);
  }

  public async list(): Promise<User[]> {
    const res = await this.pool.query("SELECT * FROM users ORDER BY created_at ASC");
    return res.rows.map(this.mapRowToUser);
  }

  public async clear(): Promise<void> {
    await this.pool.query("DELETE FROM users");
  }

  private mapRowToUser(row: Record<string, unknown>): User {
    return {
      id: row.id as string,
      name: row.name as string,
      email: row.email as string,
      passwordHash: row.password_hash as string,
      role: row.role as Role,
      facilityId: (row.facility_id as string) || undefined,
      isActive: Boolean(row.is_active),
      createdAt: new Date(row.created_at as string),
    };
  }
}
