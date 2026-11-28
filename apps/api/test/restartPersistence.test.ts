import request from "supertest";
import { describe, expect, it, beforeAll } from "vitest";
import { createAppInstance } from "../src/app.js";
import { DbConnection } from "../src/infrastructure/persistence/postgres/dbConnection.js";

describe("Server Restart Persistence (PostgreSQL)", () => {
  let hasPostgres = false;

  beforeAll(async () => {
    try {
      const pool = DbConnection.getPool();
      const client = await pool.connect();
      client.release();
      hasPostgres = true;
    } catch {
      console.warn("PostgreSQL not reachable in this environment, skipping live DB restart test");
      hasPostgres = false;
    }
  });

  it("keeps all data intact across server restarts", async (ctx) => {
    if (!hasPostgres) {
      ctx.skip();
      return;
    }

    // Reset pool before starting
    await DbConnection.close();

    // Phase 1: Initialize server instance #1 with PostgreSQL
    const serverInstance1 = createAppInstance({ storageMode: "postgres" });
    await serverInstance1.init();

    // Login as coordinator
    const loginRes1 = await request(serverInstance1.app)
      .post("/auth/login")
      .send({ email: "coordinator@kambicare.org", password: "Password123!" });
    const token1 = loginRes1.body.token;

    // Create a new patient on server 1
    const uniquePatientNumber = `PERSIST-${Date.now()}`;
    const patRes = await request(serverInstance1.app)
      .post("/patients")
      .set("Authorization", `Bearer ${token1}`)
      .send({
        patientNumber: uniquePatientNumber,
        firstName: "Amina",
        lastName: "Zuberi",
        phoneNumber: "+254701234567",
      });
    expect(patRes.status).toBe(201);
    const createdPatientId = patRes.body.id;

    // Create a new camp on server 1
    const campRes = await request(serverInstance1.app)
      .post("/camps")
      .set("Authorization", `Bearer ${token1}`)
      .send({
        name: "Persistence Test Camp",
        location: "Mombasa Sub-county Clinic",
        serviceLines: ["DIABETES"],
        startDate: "2026-12-05",
        endDate: "2026-12-06",
      });
    expect(campRes.status).toBe(201);
    const createdCampId = campRes.body.id;

    // "Shut down" server 1: close pool connection
    await DbConnection.close();

    // Start fresh server instance #2 connecting to the same DB
    const serverInstance2 = createAppInstance({ storageMode: "postgres" });
    await serverInstance2.init();

    // Login on server 2
    const loginRes2 = await request(serverInstance2.app)
      .post("/auth/login")
      .send({ email: "coordinator@kambicare.org", password: "Password123!" });
    const token2 = loginRes2.body.token;

    // Verify patient created on server 1 is retrieved on server 2
    const getPatRes = await request(serverInstance2.app)
      .get(`/patients/${createdPatientId}`)
      .set("Authorization", `Bearer ${token2}`);
    expect(getPatRes.status).toBe(200);
    expect(getPatRes.body.id).toBe(createdPatientId);
    expect(getPatRes.body.patientNumber).toBe(uniquePatientNumber);
    expect(getPatRes.body.firstName).toBe("Amina");

    // Verify camp created on server 1 is retrieved on server 2
    const getCampRes = await request(serverInstance2.app)
      .get(`/camps/${createdCampId}`)
      .set("Authorization", `Bearer ${token2}`);
    expect(getCampRes.status).toBe(200);
    expect(getCampRes.body.name).toBe("Persistence Test Camp");

    await DbConnection.close();
  });
});
