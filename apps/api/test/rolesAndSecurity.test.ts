import request from "supertest";
import { Express } from "express";
import { describe, expect, it, beforeAll } from "vitest";
import { createAppInstance } from "../src/app.js";

describe("Role-Based Access Control (Resolving A-22)", () => {
  let app: Express;
  const tokens: Record<string, string> = {};

  beforeAll(async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    app = instance.app;

    const emails = {
      coordinator: "coordinator@kambicare.org",
      clinician: "clinician@kambicare.org",
      frontdesk: "frontdesk@kambicare.org",
      officer: "officer1@kambicare.org",
      supervisor: "supervisor@kambicare.org",
    };

    for (const [key, email] of Object.entries(emails)) {
      const res = await request(app)
        .post("/auth/login")
        .send({ email, password: "Password123!" });
      tokens[key] = res.body.token;
    }
  });

  describe("Camp Coordinator Role", () => {
    it("can create outreach camps", async () => {
      const res = await request(app)
        .post("/camps")
        .set("Authorization", `Bearer ${tokens.coordinator}`)
        .send({
          name: "Mathare Diabetes Outreach",
          location: "Mathare Chief Camp",
          serviceLines: ["DIABETES"],
          startDate: "2026-12-10",
          endDate: "2026-12-11",
        });
      expect(res.status).toBe(201);
    });

    it("can access audit logs", async () => {
      const res = await request(app)
        .get("/audit-logs")
        .set("Authorization", `Bearer ${tokens.coordinator}`);
      expect(res.status).toBe(200);
    });
  });

  describe("Clinician Role", () => {
    it("can record screenings and referrals", async () => {
      // First register a patient as frontdesk
      const patRes = await request(app)
        .post("/patients")
        .set("Authorization", `Bearer ${tokens.frontdesk}`)
        .send({
          firstName: "Esther",
          lastName: "Njeri",
          phoneNumber: "+254711222333",
        });

      // Coordinator creates camp
      const campRes = await request(app)
        .post("/camps")
        .set("Authorization", `Bearer ${tokens.coordinator}`)
        .send({
          name: "Kariobangi Outreach",
          location: "Social Hall",
          serviceLines: ["HYPERTENSION"],
          startDate: "2026-12-12",
          endDate: "2026-12-13",
        });

      // Frontdesk records visit
      const visitRes = await request(app)
        .post(`/camps/${campRes.body.id}/visits`)
        .set("Authorization", `Bearer ${tokens.frontdesk}`)
        .send({ patientId: patRes.body.id });

      // Clinician records screening
      const scrRes = await request(app)
        .post(`/camps/${campRes.body.id}/screenings`)
        .set("Authorization", `Bearer ${tokens.clinician}`)
        .send({
          campVisitId: visitRes.body.id,
          patientId: patRes.body.id,
          serviceLine: "HYPERTENSION",
          systolicBP: 165,
          diastolicBP: 105,
        });
      expect(scrRes.status).toBe(201);

      // Clinician creates referral
      const refRes = await request(app)
        .post("/referrals")
        .set("Authorization", `Bearer ${tokens.clinician}`)
        .send({
          patientId: patRes.body.id,
          campId: campRes.body.id,
          serviceLine: "HYPERTENSION",
          reason: "Stage 2 Hypertension crisis",
          priority: "URGENT",
        });
      expect(refRes.status).toBe(201);
    });

    it("is denied (403) from creating camps", async () => {
      const res = await request(app)
        .post("/camps")
        .set("Authorization", `Bearer ${tokens.clinician}`)
        .send({
          name: "Unauthorized Camp",
          location: "Unknown",
          serviceLines: ["EYE"],
          startDate: "2026-12-01",
          endDate: "2026-12-02",
        });
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });
  });

  describe("Front Desk Role", () => {
    it("can register patients and search directory", async () => {
      const createRes = await request(app)
        .post("/patients")
        .set("Authorization", `Bearer ${tokens.frontdesk}`)
        .send({
          firstName: "Samuel",
          lastName: "Kipchoge",
          phoneNumber: "+254744555666",
        });
      expect(createRes.status).toBe(201);

      const searchRes = await request(app)
        .get("/patients?q=Kipchoge")
        .set("Authorization", `Bearer ${tokens.frontdesk}`);
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.length).toBeGreaterThan(0);
    });

    it("is denied (403) from recording clinical screenings", async () => {
      const res = await request(app)
        .post("/camps/any-id/screenings")
        .set("Authorization", `Bearer ${tokens.frontdesk}`)
        .send({
          campVisitId: "v1",
          patientId: "p1",
          serviceLine: "DIABETES",
        });
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });
  });

  describe("Follow-up Officer Role", () => {
    it("is denied (403) from creating outreach camps", async () => {
      const res = await request(app)
        .post("/camps")
        .set("Authorization", `Bearer ${tokens.officer}`)
        .send({
          name: "Officer Created Camp",
          location: "Nairobi",
          serviceLines: ["DIABETES"],
          startDate: "2026-12-01",
          endDate: "2026-12-02",
        });
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("is denied (403) from viewing audit logs", async () => {
      const res = await request(app)
        .get("/audit-logs")
        .set("Authorization", `Bearer ${tokens.officer}`);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });
  });

  describe("Supervisor Role", () => {
    it("has access across management and audit routes", async () => {
      const auditRes = await request(app)
        .get("/audit-logs")
        .set("Authorization", `Bearer ${tokens.supervisor}`);
      expect(auditRes.status).toBe(200);

      const queueRes = await request(app)
        .get("/queue/today")
        .set("Authorization", `Bearer ${tokens.supervisor}`);
      expect(queueRes.status).toBe(200);
      expect(queueRes.body.count).toBeDefined();
    });
  });
});
