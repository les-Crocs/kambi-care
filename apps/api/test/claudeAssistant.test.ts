import request from "supertest";
import { Express } from "express";
import { describe, expect, it, beforeAll } from "vitest";
import { createAppInstance } from "../src/app.js";

describe("Claude Operations Assistant", () => {
  let app: Express;
  let tokenCoordinator: string;
  let tokenOfficer: string;
  let tokenClinician: string;
  let testPatientId: string;
  let testCampId: string;
  let testReferralId: string;

  beforeAll(async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    app = instance.app;

    const login = async (email: string) => {
      const res = await request(app)
        .post("/auth/login")
        .send({ email, password: "Password123!" });
      return res.body.token;
    };

    tokenCoordinator = await login("coordinator@kambicare.org");
    tokenOfficer = await login("officer1@kambicare.org");
    tokenClinician = await login("clinician@kambicare.org");

    // Seed test patient
    const patRes = await request(app)
      .post("/patients")
      .set("Authorization", `Bearer ${tokenCoordinator}`)
      .send({
        firstName: "Halima",
        lastName: "Omwamba",
        phoneNumber: "+254722888999",
        preferredLanguage: "sw",
        consentToContact: true,
      });
    testPatientId = patRes.body.id;

    // Seed test camp
    const campRes = await request(app)
      .post("/camps")
      .set("Authorization", `Bearer ${tokenCoordinator}`)
      .send({
        name: "Kawangware Community Screening",
        location: "Kawangware Chief's Camp",
        serviceLines: ["DIABETES", "HYPERTENSION"],
        startDate: "2026-12-01",
        endDate: "2026-12-02",
      });
    testCampId = campRes.body.id;

    // Seed referral
    const refRes = await request(app)
      .post("/referrals")
      .set("Authorization", `Bearer ${tokenClinician}`)
      .send({
        patientId: testPatientId,
        campId: testCampId,
        serviceLine: "DIABETES",
        reason: "Fasting glucose elevated to 13.8 mmol/L",
        priority: "URGENT",
      });
    testReferralId = refRes.body.id;
  });

  describe("POST /claude/draft-message", () => {
    it("drafts culturally attuned Kiswahili follow-up SMS for patient", async () => {
      const res = await request(app)
        .post("/claude/draft-message")
        .set("Authorization", `Bearer ${tokenOfficer}`)
        .send({
          referralId: testReferralId,
          language: "sw",
        });

      expect(res.status).toBe(200);
      expect(res.body.draft).toBeDefined();
      expect(res.body.language).toBe("sw");
      expect(res.body.recipientPhone).toBe("+254722888999");
      expect(res.body.draft).toContain("Halima");
      expect(res.body.draft).toMatch(/Habari|Tafadhali|miadi/i);
    });

    it("drafts English reminder when requested", async () => {
      const res = await request(app)
        .post("/claude/draft-message")
        .set("Authorization", `Bearer ${tokenOfficer}`)
        .send({
          referralId: testReferralId,
          language: "en",
        });

      expect(res.status).toBe(200);
      expect(res.body.draft).toContain("Halima");
      expect(res.body.draft).toMatch(/Hello|consultation|screening/i);
      expect(res.body.language).toBe("en");
    });
  });

  describe("POST /claude/summarize-referral", () => {
    it("generates concise operational executive summary and next action", async () => {
      const res = await request(app)
        .post("/claude/summarize-referral")
        .set("Authorization", `Bearer ${tokenOfficer}`)
        .send({
          referralId: testReferralId,
        });

      expect(res.status).toBe(200);
      expect(res.body.referralId).toBe(testReferralId);
      expect(res.body.summary).toBeDefined();
      expect(res.body.recommendedAction).toBeDefined();
      expect(res.body.summary.length).toBeGreaterThan(20);
    });
  });

  describe("GET /claude/operational-insights", () => {
    it("allows Camp Coordinator to view operational analysis and bottlenecks", async () => {
      const res = await request(app)
        .get("/claude/operational-insights")
        .set("Authorization", `Bearer ${tokenCoordinator}`);

      expect(res.status).toBe(200);
      expect(res.body.insights).toBeDefined();
      expect(Array.isArray(res.body.recommendations)).toBe(true);
      expect(res.body.metrics).toBeDefined();
      expect(res.body.metrics.totalReferrals).toBeGreaterThan(0);
    });

    it("restricts operational insights from non-management roles (403)", async () => {
      const res = await request(app)
        .get("/claude/operational-insights")
        .set("Authorization", `Bearer ${tokenClinician}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("rejects unauthorized access without token (401)", async () => {
      const res = await request(app).get("/claude/operational-insights");
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    });
  });
});
