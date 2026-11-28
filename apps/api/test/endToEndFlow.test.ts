import { describe, expect, it, beforeAll } from "vitest";
import request from "supertest";
import { createAppInstance } from "../src/app.js";
import { JwtTokenService } from "../src/infrastructure/auth/jwtTokenService.js";
import { Role } from "../src/domain/types.js";

describe("End-to-End Hospital & Outreach Flow", () => {
  let app: any;
  let coordinatorToken: string;
  let officerToken: string;
  let frontDeskToken: string;
  const officerId = "usr-officer-99";

  beforeAll(async () => {
    const tokenService = new JwtTokenService("super-secret-test-jwt-key-minimum-32-bytes!");
    const instance = createAppInstance({ tokenService });
    await instance.init();
    app = instance.app;

    coordinatorToken = tokenService.generateToken({
      userId: "usr-coordinator-1",
      email: "coord@kambicare.org",
      role: Role.CAMP_COORDINATOR,
    });
    officerToken = tokenService.generateToken({
      userId: officerId,
      email: "officer@kambicare.org",
      role: Role.FOLLOW_UP_OFFICER,
    });
    frontDeskToken = tokenService.generateToken({
      userId: "usr-frontdesk-1",
      email: "frontdesk@kambicare.org",
      role: Role.FRONT_DESK,
    });
  });

  it("executes the complete patient referral, follow-up outreach, and Claude assistant flow", async () => {
    // 1. Register a new patient at community health camp
    const patientRes = await request(app)
      .post("/patients")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({
        firstName: "Amina",
        lastName: "Juma",
        patientNumber: "KC-2026-E2E-001",
        phoneNumber: "+254712345678",
        gender: "FEMALE",
        dateOfBirth: "1988-06-15",
        county: "Mombasa",
        preferredLanguage: "SW",
        consentToContact: true,
      });

    expect(patientRes.status).toBe(201);
    const patientId = patientRes.body.id;
    expect(patientId).toBeDefined();

    // 2. Create a health camp
    const campRes = await request(app)
      .post("/camps")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({
        name: "Likoni Community Health Camp",
        location: "Likoni Primary Grounds",
        serviceLines: ["OPHTHALMOLOGY"],
        startDate: "2026-11-28",
        endDate: "2026-11-30",
      });

    expect(campRes.status).toBe(201);
    const campId = campRes.body.id;
    expect(campId).toBeDefined();

    // 3. Create a clinical referral with EMERGENCY priority
    const referralRes = await request(app)
      .post("/referrals")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({
        patientId,
        campId,
        serviceLine: "OPHTHALMOLOGY",
        priority: "EMERGENCY",
        reason: "Acute vision loss suspected retinal detachment",
        assignedOfficerId: officerId,
      });

    expect(referralRes.status).toBe(201);
    const referralId = referralRes.body.id;
    expect(referralId).toBeDefined();
    expect(referralRes.body.status).toBe("NEW");

    // 4. Follow-up officer queries GET /queue/today
    const queueRes = await request(app)
      .get("/queue/today")
      .set("Authorization", `Bearer ${officerToken}`);

    expect(queueRes.status).toBe(200);
    expect(queueRes.body.count).toBeGreaterThanOrEqual(1);

    const queuedItem = queueRes.body.items.find(
      (item: any) => item.referral.id === referralId
    );
    expect(queuedItem).toBeDefined();
    expect(queuedItem.referral.priority).toBe("EMERGENCY");
    expect(queuedItem.referral.assignedOfficerId).toBe(officerId);

    // 5. Follow-up officer logs an unreached contact attempt (requires nextActionDueOn)
    const nextActionDate = new Date(Date.now() + 86400000).toISOString();
    const attemptRes = await request(app)
      .post(`/referrals/${referralId}/contact-attempts`)
      .set("Authorization", `Bearer ${officerToken}`)
      .send({
        channel: "PHONE_CALL",
        outcome: "NO_ANSWER",
        note: "Phone rang 5 times without answer; will retry tomorrow morning",
        nextActionDueOn: nextActionDate,
      });

    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body.referral.status).toBe("UNREACHABLE");
    expect(attemptRes.body.attempt.outcome).toBe("NO_ANSWER");

    // 6. Officer requests messaging service to draft a Kiswahili SMS reminder
    const claudeRes = await request(app)
      .post("/claude/draft-message")
      .set("Authorization", `Bearer ${officerToken}`)
      .send({
        referralId,
        channel: "SMS",
        language: "SW",
      });

    expect(claudeRes.status).toBe(200);
    expect(claudeRes.body.draft).toContain("Habari");
    expect(claudeRes.body.language).toBe("sw");

    // 7. Verify referral detail aggregate
    const detailRes = await request(app)
      .get(`/referrals/${referralId}`)
      .set("Authorization", `Bearer ${officerToken}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.referral.id).toBe(referralId);
    expect(detailRes.body.patient.firstName).toBe("Amina");
    expect(detailRes.body.contactAttempts).toHaveLength(1);
    expect(detailRes.body.contactAttempts[0].outcome).toBe("NO_ANSWER");
  });
});
