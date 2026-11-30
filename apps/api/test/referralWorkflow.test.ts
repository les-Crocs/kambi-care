import request from "supertest";
import { Express } from "express";
import { describe, expect, it, beforeAll } from "vitest";
import { createAppInstance } from "../src/app.js";

describe("Track 2 Outreach Follow-Up Workflow & Ownership", () => {
  let app: Express;
  let tokenCoordinator: string;
  let tokenClinician: string;
  let tokenOfficer1: string;
  let tokenOfficer2: string;
  let tokenSupervisor: string;
  let officer1UserId: string;

  beforeAll(async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    app = instance.app;

    const login = async (email: string) => {
      const res = await request(app)
        .post("/auth/login")
        .send({ email, password: "Password123!" });
      return { token: res.body.token, user: res.body.user };
    };

    const c = await login("coordinator@kambicare.org");
    tokenCoordinator = c.token;

    const cl = await login("clinician@kambicare.org");
    tokenClinician = cl.token;

    const o1 = await login("officer1@kambicare.org");
    tokenOfficer1 = o1.token;
    officer1UserId = o1.user.id;

    const o2 = await login("officer2@kambicare.org");
    tokenOfficer2 = o2.token;

    const s = await login("supervisor@kambicare.org");
    tokenSupervisor = s.token;
  });

  it("completes full lifecycle: intake -> referral -> queue -> attempt -> booking", async () => {
    // 1. Register Patient
    const patientRes = await request(app)
      .post("/patients")
      .set("Authorization", `Bearer ${tokenCoordinator}`)
      .send({
        firstName: "Grace",
        lastName: "Muthoni",
        phoneNumber: "+254712999888",
        preferredLanguage: "sw",
        consentToContact: true,
      });
    expect(patientRes.status).toBe(201);
    const patientId = patientRes.body.id;

    // 2. Create Camp
    const campRes = await request(app)
      .post("/camps")
      .set("Authorization", `Bearer ${tokenCoordinator}`)
      .send({
        name: "Mukuru Outreach Camp",
        location: "Community Center",
        serviceLines: ["DIABETES", "HYPERTENSION"],
        startDate: "2026-11-28",
        endDate: "2026-11-29",
      });
    const campId = campRes.body.id;

    // 3. Record Clinician Referral assigned to Officer 1
    const refRes = await request(app)
      .post("/referrals")
      .set("Authorization", `Bearer ${tokenClinician}`)
      .send({
        patientId,
        campId,
        serviceLine: "DIABETES",
        reason: "Random blood sugar 15.8 mmol/L, polydipsia symptoms",
        priority: "URGENT",
        assignedOfficerId: officer1UserId,
      });
    expect(refRes.status).toBe(201);
    const referralId = refRes.body.id;
    expect(refRes.body.status).toBe("NEW");
    expect(refRes.body.assignedOfficerId).toBe(officer1UserId);

    // 4. GET /queue/today - answers demo question: who needs action today, who owns it?
    const queueRes = await request(app)
      .get("/queue/today")
      .set("Authorization", `Bearer ${tokenOfficer1}`);
    expect(queueRes.status).toBe(200);
    expect(queueRes.body.count).toBeGreaterThan(0);
    const queueItem = queueRes.body.items.find(
      (item: { referral: { id: string } }) => item.referral.id === referralId
    );
    expect(queueItem).toBeDefined();
    expect(queueItem.referral.assignedOfficerId).toBe(officer1UserId);

    // 5. Ownership Rule Check: Officer 2 tries to record contact attempt on Officer 1's referral
    const unownedRes = await request(app)
      .post(`/referrals/${referralId}/contact-attempts`)
      .set("Authorization", `Bearer ${tokenOfficer2}`)
      .send({
        channel: "call",
        outcome: "REACHED",
        note: "Intruder attempt",
      });
    expect(unownedRes.status).toBe(403);
    expect(unownedRes.body.error.code).toBe("NOT_CURRENT_OWNER");

    // 6. Assigned Officer 1 records contact attempt
    const attemptRes = await request(app)
      .post(`/referrals/${referralId}/contact-attempts`)
      .set("Authorization", `Bearer ${tokenOfficer1}`)
      .send({
        channel: "call",
        outcome: "REACHED",
        note: "Patient agreed to clinic visit next week",
        nextActionDueOn: "2026-12-05",
      });
    expect(attemptRes.status).toBe(201);
    expect(attemptRes.body.referral.status).toBe("CONTACT_ATTEMPTED");

    // 7. Get available slots
    const slotsRes = await request(app)
      .get("/slots?serviceLine=DIABETES")
      .set("Authorization", `Bearer ${tokenOfficer1}`);
    expect(slotsRes.status).toBe(200);
    expect(slotsRes.body.length).toBeGreaterThan(0);
    const slotId = slotsRes.body[0].id;

    // 8. Book appointment slot
    const bookRes = await request(app)
      .post(`/referrals/${referralId}/booking`)
      .set("Authorization", `Bearer ${tokenOfficer1}`)
      .send({ slotId });
    expect(bookRes.status).toBe(200);
    expect(bookRes.body.referral.status).toBe("BOOKED");
    expect(bookRes.body.referral.appointmentId).toBe(slotId);

    // 9. Inspect referral details (contact history + booking)
    const detailRes = await request(app)
      .get(`/referrals/${referralId}`)
      .set("Authorization", `Bearer ${tokenOfficer1}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.referral.status).toBe("BOOKED");
    expect(detailRes.body.contactAttempts).toHaveLength(1);
    expect(detailRes.body.booking).not.toBeNull();
    expect(detailRes.body.booking.id).toBe(slotId);

    // 10. Audit log verification: records authenticated actorId and role
    const auditRes = await request(app)
      .get(`/audit-logs?entityId=${referralId}`)
      .set("Authorization", `Bearer ${tokenSupervisor}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.length).toBeGreaterThanOrEqual(3); // CREATE_REFERRAL, RECORD_CONTACT_ATTEMPT, BOOK_SLOT
    const actions = auditRes.body.map((a: { action: string }) => a.action);
    expect(actions).toContain("CREATE_REFERRAL");
    expect(actions).toContain("RECORD_CONTACT_ATTEMPT");
    expect(actions).toContain("BOOK_SLOT");
  });
});
