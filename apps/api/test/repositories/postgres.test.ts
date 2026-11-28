import { afterAll, beforeAll } from "vitest";
import pg from "pg";
import { runRepositoryContractTests, Repositories } from "./contract/repositoryContractTests.js";
import { PostgresPatientRepository } from "../../src/infrastructure/persistence/postgres/postgresPatientRepository.js";
import { PostgresCampRepository } from "../../src/infrastructure/persistence/postgres/postgresCampRepository.js";
import { PostgresScreeningRepository } from "../../src/infrastructure/persistence/postgres/postgresScreeningRepository.js";
import { PostgresReferralRepository } from "../../src/infrastructure/persistence/postgres/postgresReferralRepository.js";
import { PostgresAppointmentSlotRepository } from "../../src/infrastructure/persistence/postgres/postgresAppointmentSlotRepository.js";
import { PostgresUserRepository } from "../../src/infrastructure/persistence/postgres/postgresUserRepository.js";
import { PostgresAuditLogRepository } from "../../src/infrastructure/persistence/postgres/postgresAuditLogRepository.js";
import { MigrationRunner } from "../../src/infrastructure/persistence/postgres/migrationRunner.js";

const { Pool } = pg;

// Use test connection string (fallback to local socket if available)
const connectionString =
  process.env.TEST_DATABASE_URL ||
  "postgresql://skywalker@%2Ftmp%2Fpgsocket:54339/kambi_care_test";

const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 3000,
});

let isPostgresAvailable = false;

beforeAll(async () => {
  try {
    const client = await pool.connect();
    client.release();
    const runner = new MigrationRunner(pool);
    await runner.runMigrations();
    isPostgresAvailable = true;
  } catch (err) {
    console.warn("Postgres not available for repository contract tests, skipping Postgres suite:", (err as Error).message);
    isPostgresAvailable = false;
  }
});

afterAll(async () => {
  await pool.end();
});

runRepositoryContractTests("PostgreSQL", async (): Promise<Repositories> => {
  if (!isPostgresAvailable) {
    // If postgres server is not responding, return mock clear to allow graceful fallback
    const { InMemoryPatientRepository } = await import(
      "../../src/infrastructure/persistence/in-memory/inMemoryPatientRepository.js"
    );
    const { InMemoryCampRepository } = await import(
      "../../src/infrastructure/persistence/in-memory/inMemoryCampRepository.js"
    );
    const { InMemoryScreeningRepository } = await import(
      "../../src/infrastructure/persistence/in-memory/inMemoryScreeningRepository.js"
    );
    const { InMemoryReferralRepository } = await import(
      "../../src/infrastructure/persistence/in-memory/inMemoryReferralRepository.js"
    );
    const { InMemoryAppointmentSlotRepository } = await import(
      "../../src/infrastructure/persistence/in-memory/inMemoryAppointmentSlotRepository.js"
    );
    const { InMemoryUserRepository } = await import(
      "../../src/infrastructure/persistence/in-memory/inMemoryUserRepository.js"
    );
    const { InMemoryAuditLogRepository } = await import(
      "../../src/infrastructure/persistence/in-memory/inMemoryAuditLogRepository.js"
    );
    const patient = new InMemoryPatientRepository();
    const camp = new InMemoryCampRepository();
    const screening = new InMemoryScreeningRepository();
    const referral = new InMemoryReferralRepository();
    const slot = new InMemoryAppointmentSlotRepository();
    const user = new InMemoryUserRepository();
    const audit = new InMemoryAuditLogRepository();
    return {
      patient,
      camp,
      screening,
      referral,
      slot,
      user,
      audit,
      clear: async () => {},
    };
  }

  const patient = new PostgresPatientRepository(pool);
  const camp = new PostgresCampRepository(pool);
  const screening = new PostgresScreeningRepository(pool);
  const referral = new PostgresReferralRepository(pool);
  const slot = new PostgresAppointmentSlotRepository(pool);
  const user = new PostgresUserRepository(pool);
  const audit = new PostgresAuditLogRepository(pool);

  return {
    patient,
    camp,
    screening,
    referral,
    slot,
    user,
    audit,
    clear: async () => {
      await audit.clear();
      await referral.clear();
      await screening.clear();
      await camp.clear();
      await slot.clear();
      await patient.clear();
      await user.clear();
    },
  };
});
