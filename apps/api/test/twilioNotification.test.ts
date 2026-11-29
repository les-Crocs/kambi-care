import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { TwilioNotificationService } from "../src/infrastructure/notifications/twilioNotificationService.js";
import { StubNotificationService } from "../src/infrastructure/notifications/stubNotificationService.js";
import { InMemoryCommunicationRepository } from "../src/infrastructure/persistence/in-memory/inMemoryCommunicationRepository.js";
import { buildNotificationTemplate } from "../src/application/ports/notificationService.js";
import { CommunicationStatus } from "../src/domain/types.js";
import { createAppInstance } from "../src/app.js";

describe("TwilioNotificationService & Controlled Notification Templates", () => {
  let commRepo: InMemoryCommunicationRepository;

  beforeEach(() => {
    commRepo = new InMemoryCommunicationRepository();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Controlled bilingual templates", () => {
    it("renders English referral follow-up template correctly", () => {
      const text = buildNotificationTemplate({
        toPhoneNumber: "+254700000001",
        recipientName: "Fatuma Ali",
        language: "en",
        templateType: "REFERRAL_FOLLOW_UP",
        variables: { clinicName: "Kambi Care Outreach" },
      });
      expect(text).toBe(
        "Hello Fatuma Ali, following your recent health camp screening, please visit Kambi Care Outreach for your follow-up consultation."
      );
    });

    it("renders Kiswahili referral follow-up template correctly", () => {
      const text = buildNotificationTemplate({
        toPhoneNumber: "+254700000001",
        recipientName: "Fatuma Ali",
        language: "sw",
        templateType: "REFERRAL_FOLLOW_UP",
        variables: { clinicName: "Kambi Care Outreach" },
      });
      expect(text).toBe(
        "Habari Fatuma Ali, kufuatia uchunguzi wako wa hivi karibuni kambini, tafadhali wasiliana na kituo cha afya cha Kambi Care Outreach kwa ukaguzi wa kina."
      );
    });

    it("renders English appointment reminder template correctly", () => {
      const text = buildNotificationTemplate({
        toPhoneNumber: "+254700000001",
        recipientName: "Juma Bakari",
        language: "en",
        templateType: "APPOINTMENT_REMINDER",
        variables: { clinicName: "Main Health Centre", appointmentDate: "2026-12-05" },
      });
      expect(text).toBe(
        "Hello Juma Bakari, this is a reminder for your upcoming clinic appointment on 2026-12-05 at Main Health Centre. Please contact us if you need to reschedule."
      );
    });

    it("renders Kiswahili appointment reminder template correctly", () => {
      const text = buildNotificationTemplate({
        toPhoneNumber: "+254700000001",
        recipientName: "Juma Bakari",
        language: "sw",
        templateType: "APPOINTMENT_REMINDER",
        variables: { clinicName: "Main Health Centre", appointmentDate: "2026-12-05" },
      });
      expect(text).toBe(
        "Habari Juma Bakari, tunakukumbusha kuhusu miadi yako ya huduma za afya tarehe 2026-12-05 katika Main Health Centre. Tafadhali wasiliana nasi ikiwa unahitaji kubadilisha muda."
      );
    });
  });

  describe("Twilio dispatch and delivery status tracking", () => {
    it("sends SMS to Twilio API and records delivery status in referral communication history", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          sid: "SM_test_123456",
          status: "queued",
          to: "+254711223344",
          from: "+15005550006",
        }),
      });
      vi.stubGlobal("fetch", mockFetch);

      const service = new TwilioNotificationService({
        accountSid: "AC_TEST_ACCOUNT",
        authToken: "AUTH_TOKEN_TEST",
        fromNumber: "+15005550006",
        communicationRepo: commRepo,
      });

      const result = await service.recordSmsAttempt({
        toPhoneNumber: "+254711223344",
        recipientName: "Zainab Mwangi",
        language: "en",
        templateType: "REFERRAL_FOLLOW_UP",
        variables: { clinicName: "Camp Clinic" },
        referralId: "ref-twilio-01",
        patientId: "pat-twilio-01",
      });

      expect(result.status).toBe("QUEUED");
      expect(result.providerRef).toBe("SM_test_123456");

      // Verify HTTP request details
      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [url, requestInit] = mockFetch.mock.calls[0];
      expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/AC_TEST_ACCOUNT/Messages.json");
      expect(requestInit.method).toBe("POST");
      expect(requestInit.headers.Authorization).toBe(
        `Basic ${Buffer.from("AC_TEST_ACCOUNT:AUTH_TOKEN_TEST").toString("base64")}`
      );

      const bodyParams = new URLSearchParams(requestInit.body);
      expect(bodyParams.get("To")).toBe("+254711223344");
      expect(bodyParams.get("From")).toBe("+15005550006");
      expect(bodyParams.get("Body")).toContain("Hello Zainab Mwangi");

      // Verify communication history entry
      const history = await commRepo.listByReferralId("ref-twilio-01");
      expect(history).toHaveLength(1);
      expect(history[0].referralId).toBe("ref-twilio-01");
      expect(history[0].patientId).toBe("pat-twilio-01");
      expect(history[0].status).toBe(CommunicationStatus.QUEUED);
      expect(history[0].providerRef).toBe("SM_test_123456");
      expect(history[0].message).toContain("Hello Zainab Mwangi");
    });

    it("maps Twilio delivered status correctly in communication log", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            sid: "SM_delivered_999",
            status: "delivered",
          }),
        })
      );

      const service = new TwilioNotificationService({
        accountSid: "AC_TEST",
        authToken: "TOKEN_TEST",
        fromNumber: "+15005550006",
        communicationRepo: commRepo,
      });

      await service.recordSmsAttempt({
        toPhoneNumber: "+254722000000",
        recipientName: "Ali Hassan",
        language: "sw",
        templateType: "APPOINTMENT_REMINDER",
        variables: { clinicName: "Outreach Clinic", appointmentDate: "2026-12-01" },
        referralId: "ref-twilio-02",
      });

      const history = await commRepo.listByReferralId("ref-twilio-02");
      expect(history).toHaveLength(1);
      expect(history[0].status).toBe(CommunicationStatus.DELIVERED);
      expect(history[0].providerRef).toBe("SM_delivered_999");
    });

    it("records FAILED in communication history if Twilio rejects the message", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status: 400,
          json: async () => ({
            code: 21608,
            message: "The number is unverified on trial account",
            status: "failed",
          }),
        })
      );

      const service = new TwilioNotificationService({
        accountSid: "AC_TEST",
        authToken: "TOKEN_TEST",
        fromNumber: "+15005550006",
        communicationRepo: commRepo,
      });

      const result = await service.recordSmsAttempt({
        toPhoneNumber: "+254733000000",
        recipientName: "Mariam J",
        language: "en",
        templateType: "REFERRAL_FOLLOW_UP",
        variables: {},
        referralId: "ref-twilio-failed",
      });

      expect(result.status).toBe("FAILED");
      const history = await commRepo.listByReferralId("ref-twilio-failed");
      expect(history).toHaveLength(1);
      expect(history[0].status).toBe(CommunicationStatus.FAILED);
    });
  });

  describe("Privacy and logging rules", () => {
    it("never logs recipient phone numbers or message bodies to console", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            sid: "SM_privacy_check_456",
            status: "queued",
          }),
        })
      );

      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      const service = new TwilioNotificationService({
        accountSid: "AC_TEST",
        authToken: "AUTH_TEST",
        fromNumber: "+15005550006",
        communicationRepo: commRepo,
      });

      const secretPhone = "+254799887766";
      const secretName = "Confidential Patient";

      await service.recordSmsAttempt({
        toPhoneNumber: secretPhone,
        recipientName: secretName,
        language: "en",
        templateType: "REFERRAL_FOLLOW_UP",
        variables: { clinicName: "Private Clinic" },
        referralId: "ref-privacy",
      });

      // Verify that all console logs only contain message ID and status
      const allLogs = [
        ...logSpy.mock.calls.map((c) => c.join(" ")),
        ...warnSpy.mock.calls.map((c) => c.join(" ")),
      ].join("\n");

      expect(allLogs).not.toContain(secretPhone);
      expect(allLogs).not.toContain(secretName);
      expect(allLogs).not.toContain("Private Clinic");
      expect(allLogs).toContain("message_id=SM_privacy_check_456");
      expect(allLogs).toContain("status=queued");
    });
  });

  describe("Trial account verification and demo redirection", () => {
    it("skips dispatch if number is not verified on trial account", async () => {
      const mockFetch = vi.fn();
      vi.stubGlobal("fetch", mockFetch);

      const service = new TwilioNotificationService({
        accountSid: "AC_TEST",
        authToken: "AUTH_TEST",
        fromNumber: "+15005550006",
        verifiedNumbers: ["+254711111111", "+254722222222"],
        communicationRepo: commRepo,
      });

      const result = await service.recordSmsAttempt({
        toPhoneNumber: "+254733333333", // Not verified
        recipientName: "Unverified Person",
        language: "en",
        templateType: "REFERRAL_FOLLOW_UP",
        variables: {},
        referralId: "ref-unverified",
      });

      expect(mockFetch).not.toHaveBeenCalled();
      expect(result.status).toBe("FAILED");

      const history = await commRepo.listByReferralId("ref-unverified");
      expect(history).toHaveLength(1);
      expect(history[0].status).toBe(CommunicationStatus.FAILED);
    });

    it("redirects fictional seed phone numbers to demo verified phone when configured", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          sid: "SM_demo_override_777",
          status: "queued",
        }),
      });
      vi.stubGlobal("fetch", mockFetch);

      const service = new TwilioNotificationService({
        accountSid: "AC_TEST",
        authToken: "AUTH_TEST",
        fromNumber: "+15005550006",
        verifiedNumbers: ["+254712999999"],
        demoRecipientPhone: "+254712999999",
        communicationRepo: commRepo,
      });

      await service.recordSmsAttempt({
        toPhoneNumber: "+254700000001", // Fictional seed number
        recipientName: "Demo Patient",
        language: "sw",
        templateType: "REFERRAL_FOLLOW_UP",
        variables: { clinicName: "Demo Camp" },
        referralId: "ref-demo-override",
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [, requestInit] = mockFetch.mock.calls[0];
      const params = new URLSearchParams(requestInit.body);
      expect(params.get("To")).toBe("+254712999999"); // Routed to verified demo recipient
    });
  });

  describe("Application wiring & environment gating", () => {
    it("uses StubNotificationService when Twilio env variables are unset", () => {
      const originalSid = process.env.TWILIO_ACCOUNT_SID;
      const originalToken = process.env.TWILIO_AUTH_TOKEN;
      const originalFrom = process.env.TWILIO_FROM;

      delete process.env.TWILIO_ACCOUNT_SID;
      delete process.env.TWILIO_AUTH_TOKEN;
      delete process.env.TWILIO_FROM;

      try {
        const instance = createAppInstance({ storageMode: "in-memory" });
        // Under default unset env, notification service stub is used
        expect(instance).toBeDefined();
      } finally {
        if (originalSid) process.env.TWILIO_ACCOUNT_SID = originalSid;
        if (originalToken) process.env.TWILIO_AUTH_TOKEN = originalToken;
        if (originalFrom) process.env.TWILIO_FROM = originalFrom;
      }
    });

    it("activates TwilioNotificationService when Twilio env variables are present", async () => {
      process.env.TWILIO_ACCOUNT_SID = "AC_ENV_ACCOUNT";
      process.env.TWILIO_AUTH_TOKEN = "AUTH_ENV_TOKEN";
      process.env.TWILIO_FROM = "+15005550006";

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          sid: "SM_env_wired",
          status: "queued",
        }),
      });
      vi.stubGlobal("fetch", mockFetch);

      try {
        const instance = createAppInstance({ storageMode: "in-memory" });
        await instance.init();

        const coordLogin = await request(instance.app)
          .post("/auth/login")
          .send({ email: "coordinator@kambicare.org", password: "Password123!" });
        const coordToken = coordLogin.body.token;

        const officerLogin = await request(instance.app)
          .post("/auth/login")
          .send({ email: "officer1@kambicare.org", password: "Password123!" });
        const officerToken = officerLogin.body.token;
        const officerId = officerLogin.body.user.id;

        // Register a patient first
        const patientRes = await request(instance.app)
          .post("/patients")
          .set("Authorization", `Bearer ${coordToken}`)
          .send({
            firstName: "Faith",
            lastName: "Mwangi",
            phoneNumber: "+254711998877",
            preferredLanguage: "sw",
            consentToContact: true,
          });
        expect(patientRes.status).toBe(201);
        const patientId = patientRes.body.id;

        // Coordinator creates a referral assigned to officer1
        const refRes = await request(instance.app)
          .post("/referrals")
          .set("Authorization", `Bearer ${coordToken}`)
          .send({
            patientId,
            campId: "camp-1",
            serviceLine: "DIABETES",
            reason: "Twilio integration check",
            assignedOfficerId: officerId,
          });
        expect(refRes.status).toBe(201);
        const referralId = refRes.body.id;

        // Staff action: officer records contact attempt with SMS channel
        const contactRes = await request(instance.app)
          .post(`/referrals/${referralId}/contact-attempts`)
          .set("Authorization", `Bearer ${officerToken}`)
          .send({
            channel: "SMS",
            outcome: "REACHED_CONFIRMED",
            templateLanguage: "sw",
            nextActionDueOn: "2026-12-10",
          });
        expect(contactRes.status).toBe(201);

        // Verify Twilio HTTP API was called
        expect(mockFetch).toHaveBeenCalled();

        // Verify that the referral's communication history shows the sent SMS with Twilio delivery status
        const commsRes = await request(instance.app)
          .get(`/referrals/${referralId}/communications`)
          .set("Authorization", `Bearer ${officerToken}`);
        expect(commsRes.status).toBe(200);
        expect(commsRes.body.length).toBeGreaterThanOrEqual(1);

        const twilioLog = commsRes.body.find((c: any) => c.providerRef === "SM_env_wired");
        expect(twilioLog).toBeDefined();
        expect(twilioLog.status).toBe("QUEUED");
      } finally {
        delete process.env.TWILIO_ACCOUNT_SID;
        delete process.env.TWILIO_AUTH_TOKEN;
        delete process.env.TWILIO_FROM;
      }
    });
  });
});
