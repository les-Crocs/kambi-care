import pg from "pg";

const { Pool } = pg;

export class DbConnection {
  private static instance: pg.Pool | null = null;

  public static getPool(connectionString?: string): pg.Pool {
    if (!DbConnection.instance) {
      const connStr =
        connectionString ||
        process.env.DATABASE_URL ||
        process.env.TEST_DATABASE_URL ||
        "postgresql://skywalker@127.0.0.1:54339/kambi_care_test?host=/tmp/pgsocket";
      DbConnection.instance = new Pool({
        connectionString: connStr,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      });
    }
    return DbConnection.instance;
  }

  public static async close(): Promise<void> {
    if (DbConnection.instance) {
      await DbConnection.instance.end();
      DbConnection.instance = null;
    }
  }
}
