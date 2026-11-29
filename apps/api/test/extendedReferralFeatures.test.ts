import request from "supertest";
import { describe, expect, it, beforeAll } from "vitest";
import { createAppInstance } from "../src/app.js";

describe("Extended Referral Features Suite", () => {
  let app: any;
  let coordinatorToken: string;
  let officerToken: string;
  let clinicianToken: string;
  let frontDeskToken: string;

  let testPatientId: string;
  let testCampId: string;
  let testReferralId: string;
  let testSlot1Id: string;
  let testSlot2Id: string;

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

    coordinatorToken = await login("coordinator@kambicare.org");
    officerToken = await login("officer1@kambicare.org");
    clinicianToken = await login("clinician@kambicare.org");
    frontDeskToken = await login("frontdesk@kambicare.org");

    // Register patient
    const patRes = await request(app)
      .post("/patients")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({
        firstName: "Salome",
        lastName: "Nyambura",
        phoneNumber: "+254700112233",
        preferredLanguage: "sw",
        consentToContact: true,
      });
    testPatientId = patRes.body.id;

    // Create camp
    const campRes = await request(app)
      .post("/camps")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({
        name: "Kibera Eye & Diabetes Screening",
        location: "Kibera Community Hall",
        serviceLines: ["EYE", "DIABETES"],
        startDate: "2026-12-01",
        endDate: "2026-12-02",
      });
    testCampId = campRes.body.id;

    // Create slots
    const slot1Res = await request(app)
      .post("/slots")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({
        facilityId: "fac-kibera-1",
        facilityName: "Kibera Referral Center",
        serviceLine: "EYE",
        startTime: "2026-12-05T09:00:00.000Z",
        endTime: "2026-12-05T09:30:00.000Z",
      });
    testSlot1Id = slot1Res.body.id;

    const slot2Res = await request(app)
      .post("/slots")
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({
        facilityId: "fac-kibera-1",
        facilityName: "Kibera Referral Center",
        serviceLine: "EYE",
        startTime: "2026-12-05T10:00:00.000Z",
        endTime: "2026-12-05T10:30:00.000Z",
      });
    testSlot2Id = slot2Res.body.id;

    // Create referral
    const refRes = await request(app)
      .post("/referrals")
      .set("Authorization", `Bearer ${clinicianToken}`)
      .send({
        patientId: testPatientId,
        campId: testCampId,
        serviceLine: "EYE",
        reason: "Cataract suspected, visual acuity 6/36",
        priority: "ROUTINE",
      });
    testReferralId = refRes.body.id;

    // Assign to officer
    await request(app)
      .post(`/referrals/${testReferralId}/assign`)
      .set("Authorization", `Bearer ${coordinatorToken}`)
      .send({ officerId: "usr-officer-01" });
  });

  describe("1. Appointment Booking, Cancellation, and Rescheduling", () => {
    it("books a slot, cancels it, and frees the slot back to available", async () => {
      // Book slot 1
      const bookRes = await request(app)
        .post(`/referrals/${testReferralId}/booking`)
        .set("Authorization", `Bearer ${officerToken}`)
        .send({ slotId: testSlot1Id });
      expect(bookRes.status).toBe(200);
      expect(bookRes.body.referral.status).toBe("BOOKED");
      expect(bookRes.body.referral.appointmentId).toBe(testSlot1Id);

      // Verify slot 1 is no longer in available list
      const available1 = await request(app)
        .get("/slots?serviceLine=EYE")
        .set("Authorization", `Bearer ${officerToken}`);
      expect(available1.body.some((s: any) => s.id === testSlot1Id)).toBe(false);

      // Cancel the booking
      const cancelRes = await request(app)
        .post(`/referrals/${testReferralId}/booking/cancel`)
        .set("Authorization", `Bearer ${officerToken}`)
        .send({ reason: "Patient transport unavailable" });
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe("CONTACT_ATTEMPTED");
      expect(cancelRes.body.appointmentId).toBeUndefined();

      // Verify slot 1 is now available again
      const available2 = await request(app)
        .get("/slots?serviceLine=EYE")
        .set("Authorization", `Bearer ${officerToken}`);
      expect(available2.body.some((s: any) => s.id === testSlot1Id)).toBe(true);
    });

    it("reschedules an active booking to a new slot", async () => {
      // Re-book slot 1
      await request(app)
        .post(`/referrals/${testReferralId}/booking`)
        .set("Authorization", `Bearer ${officerToken}`)
        .send({ slotId: testSlot1Id });

      // Reschedule to slot 2
      const reschedRes = await request(app)
        .post(`/referrals/${testReferralId}/booking/reschedule`)
        .set("Authorization", `Bearer ${officerToken}`)
        .send({ newSlotId: testSlot2Id, reason: "Patient requested morning time" });
      expect(reschedRes.status).toBe(200);
      expect(reschedRes.body.referral.status).toBe("BOOKED");
      expect(reschedRes.body.referral.appointmentId).toBe(testSlot2Id);

      // Slot 1 should now be released, slot 2 is booked
      const available = await request(app)
        .get("/slots?serviceLine=EYE")
        .set("Authorization", `Bearer ${officerToken}`);
      expect(available.body.some((s: any) => s.id === testSlot1Id)).toBe(true);
      expect(available.body.some((s: any) => s.id === testSlot2Id)).toBe(false);
    });
  });

  describe("2. No-Show and Escalation Outcomes", () => {
    it("records a NO_SHOW for a booked referral and re-flags for follow-up", async () => {
      const noShowRes = await request(app)
        .post(`/referrals/${testReferralId}/no-show`)
        .set("Authorization", `Bearer ${frontDeskToken}`)
        .send({ reason: "Patient missed 10am eye clinic appointment" });

      expect(noShowRes.status).toBe(200);
      expect(noShowRes.body.status).toBe("NO_SHOW");
      expect(noShowRes.body.appointmentId).toBeUndefined();
      expect(noShowRes.body.nextActionDueOn).toBeDefined();
    });

    it("escalates a referral with urgent priority and reason", async () => {
      const escRes = await request(app)
        .post(`/referrals/${testReferralId}/escalate`)
        .set("Authorization", `Bearer ${officerToken}`)
        .send({ reason: "Patient uncontactable after 3 calls, neighbor reported sudden vision loss" });

      expect(escRes.status).toBe(200);
      expect(escRes.body.status).toBe("ESCALATED");
      expect(escRes.body.priority).toBe("URGENT");
    });
  });

  describe("3. Communication History & SMS Tracking", () => {
    it("sends/records outbound SMS and retrieves communication logs", async () => {
      const sendRes = await request(app)
        .post(`/referrals/${testReferralId}/communications`)
        .set("Authorization", `Bearer ${officerToken}`)
        .send({
          channel: "sms",
          message: "Habari, tafadhali fika kituoni kwa ukaguzi wa macho.",
        });

      expect(sendRes.status).toBe(201);
      expect(sendRes.body.status).toBe("SENT");
      expect(sendRes.body.recipientPhone).toBe("+254700112233");

      const listRes = await request(app)
        .get(`/referrals/${testReferralId}/communications`)
        .set("Authorization", `Bearer ${officerToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body).toHaveLength(1);
      expect(listRes.body[0].message).toContain("Habari");
    });
  });

  describe("4. Success Metrics and Scheduled Jobs", () => {
    it("computes operational follow-up success metrics", async () => {
      const res = await request(app)
        .get("/metrics/follow-up")
        .set("Authorization", `Bearer ${coordinatorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.totalReferrals).toBeGreaterThan(0);
      expect(res.body.serviceLineBreakdown.EYE).toBeGreaterThan(0);
      expect(typeof res.body.contactRate).toBe("number");
      expect(typeof res.body.bookingRate).toBe("number");
    });

    it("runs scheduled overdue evaluation job", async () => {
      const res = await request(app)
        .post("/jobs/evaluate-overdue")
        .set("Authorization", `Bearer ${coordinatorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.evaluatedAt).toBeDefined();
      expect(typeof res.body.overdueCount).toBe("number");
    });
  });

  describe("5. Laboratory Tracking", () => {
    let labOrderId: string;

    it("creates a laboratory test order", async () => {
      const res = await request(app)
        .post("/lab-orders")
        .set("Authorization", `Bearer ${clinicianToken}`)
        .send({
          referralId: testReferralId,
          testType: "Slit Lamp & Intraocular Pressure",
          notes: "Evaluate suspected glaucoma/cataract",
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("ORDERED");
      expect(res.body.testType).toBe("Slit Lamp & Intraocular Pressure");
      labOrderId = res.body.id;
    });

    it("updates laboratory workflow from sample collected to patient notified", async () => {
      // 1. Sample collected
      const sampleRes = await request(app)
        .patch(`/lab-orders/${labOrderId}`)
        .set("Authorization", `Bearer ${clinicianToken}`)
        .send({ action: "SAMPLE_COLLECTED" });
      expect(sampleRes.status).toBe(200);
      expect(sampleRes.body.status).toBe("SAMPLE_COLLECTED");

      // 2. Result ready
      const resultRes = await request(app)
        .patch(`/lab-orders/${labOrderId}`)
        .set("Authorization", `Bearer ${clinicianToken}`)
        .send({
          action: "RESULT_READY",
          resultValue: "IOP 28 mmHg (High)",
          interpretation: "ABNORMAL",
        });
      expect(resultRes.status).toBe(200);
      expect(resultRes.body.status).toBe("RESULT_READY");
      expect(resultRes.body.resultValue).toBe("IOP 28 mmHg (High)");

      // 3. Patient notified
      const notifyRes = await request(app)
        .patch(`/lab-orders/${labOrderId}`)
        .set("Authorization", `Bearer ${clinicianToken}`)
        .send({ action: "PATIENT_NOTIFIED" });
      expect(notifyRes.status).toBe(200);
      expect(notifyRes.body.status).toBe("PATIENT_NOTIFIED");
    });
  });

  describe("6. Safe Retries and Idempotency Middleware", () => {
    it("returns identical cached response on retries with Idempotency-Key", async () => {
      const idempotencyKey = `retry-key-${Date.now()}`;

      // First request
      const firstRes = await request(app)
        .post(`/referrals/${testReferralId}/contact-attempts`)
        .set("Authorization", `Bearer ${officerToken}`)
        .set("Idempotency-Key", idempotencyKey)
        .send({
          channel: "call",
          outcome: "REACHED",
          note: "First outreach call confirmed by patient",
          nextActionDueOn: "2026-12-10",
        });

      expect(firstRes.status).toBe(201);
      expect(firstRes.headers["x-idempotency-replay"]).toBeUndefined();
      const firstAttemptId = firstRes.body.attempt.id;

      // Duplicate retry request with same Idempotency-Key
      const retryRes = await request(app)
        .post(`/referrals/${testReferralId}/contact-attempts`)
        .set("Authorization", `Bearer ${officerToken}`)
        .set("Idempotency-Key", idempotencyKey)
        .send({
          channel: "call",
          outcome: "REACHED",
          note: "First outreach call confirmed by patient",
          nextActionDueOn: "2026-12-10",
        });

      expect(retryRes.status).toBe(201);
      expect(retryRes.headers["x-idempotency-replay"]).toBe("true");
      expect(retryRes.body.attempt.id).toBe(firstAttemptId);
    });
  });
});
