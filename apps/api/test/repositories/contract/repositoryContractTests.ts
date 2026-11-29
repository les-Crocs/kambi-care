import { describe, it, expect, beforeEach } from "vitest";
import { IPatientRepository } from "../../../src/application/ports/patientRepository.js";
import { ICampRepository } from "../../../src/application/ports/campRepository.js";
import { IScreeningRepository } from "../../../src/application/ports/screeningRepository.js";
import { IReferralRepository } from "../../../src/application/ports/referralRepository.js";
import { IAppointmentSlotRepository } from "../../../src/application/ports/appointmentSlotRepository.js";
import { IUserRepository } from "../../../src/application/ports/userRepository.js";
import { IAuditLogRepository } from "../../../src/application/ports/auditLogRepository.js";
import { ICommunicationRepository } from "../../../src/application/ports/communicationRepository.js";
import { ILabOrderRepository } from "../../../src/application/ports/labOrderRepository.js";
import { Referral } from "../../../src/domain/referral.js";
import { CommunicationLog } from "../../../src/domain/communicationLog.js";
import { LabOrder } from "../../../src/domain/labOrder.js";
import {
  AuditAction,
  CommunicationStatus,
  ContactChannel,
  ContactOutcome,
  LabInterpretation,
  LabOrderStatus,
  ReferralPriority,
  ReferralStatus,
  Role,
} from "../../../src/domain/types.js";
import { ConflictError, NotFoundError } from "../../../src/domain/errors.js";

export interface Repositories {
  patient: IPatientRepository;
  camp: ICampRepository;
  screening: IScreeningRepository;
  referral: IReferralRepository;
  slot: IAppointmentSlotRepository;
  user: IUserRepository;
  audit: IAuditLogRepository;
  communication?: ICommunicationRepository;
  lab?: ILabOrderRepository;
  clear: () => Promise<void>;
}

export function runRepositoryContractTests(
  adapterName: string,
  factory: () => Promise<Repositories>
) {
  describe(`Repository Contract Suite (${adapterName})`, () => {
    let repos: Repositories;

    beforeEach(async () => {
      repos = await factory();
      await repos.clear();
    });

    describe("PatientRepository", () => {
      it("creates, finds, and prevents duplicate patient numbers", async () => {
        const patient = {
          id: "pat-1",
          patientNumber: "KC-001",
          firstName: "Wanjiku",
          lastName: "Kariuki",
          phoneNumber: "+254711000111",
          preferredLanguage: "sw" as const,
          consentToContact: true,
          createdAt: new Date(),
        };

        const created = await repos.patient.create(patient);
        expect(created.id).toBe("pat-1");

        const byId = await repos.patient.findById("pat-1");
        expect(byId).not.toBeNull();
        expect(byId?.firstName).toBe("Wanjiku");

        const byNum = await repos.patient.findByPatientNumber("KC-001");
        expect(byNum).not.toBeNull();
        expect(byNum?.phoneNumber).toBe("+254711000111");

        await expect(
          repos.patient.create({
            ...patient,
            id: "pat-2",
          })
        ).rejects.toThrow(ConflictError);
      });

      it("searches patients by name, phone, or number", async () => {
        await repos.patient.create({
          id: "pat-1",
          patientNumber: "KC-101",
          firstName: "Fatuma",
          lastName: "Ali",
          phoneNumber: "+254722111222",
          preferredLanguage: "sw" as const,
          consentToContact: true,
          createdAt: new Date(),
        });
        await repos.patient.create({
          id: "pat-2",
          patientNumber: "KC-102",
          firstName: "David",
          lastName: "Otieno",
          phoneNumber: "+254733333444",
          preferredLanguage: "en" as const,
          consentToContact: true,
          createdAt: new Date(),
        });

        const res1 = await repos.patient.search("Fatuma");
        expect(res1).toHaveLength(1);
        expect(res1[0].lastName).toBe("Ali");

        const res2 = await repos.patient.search("333444");
        expect(res2).toHaveLength(1);
        expect(res2[0].firstName).toBe("David");
      });
    });

    describe("CampRepository & ScreeningRepository", () => {
      it("creates camps, visits, and screening records", async () => {
        await repos.patient.create({
          id: "pat-1",
          patientNumber: "KC-PAT-1",
          firstName: "Mary",
          lastName: "Wambui",
          phoneNumber: "+254700111222",
          preferredLanguage: "en",
          consentToContact: true,
          createdAt: new Date(),
        });

        const camp = await repos.camp.create({
          id: "camp-1",
          name: "Kibera Health Outreach",
          location: "Olympic Community Hall",
          serviceLines: ["DIABETES", "HYPERTENSION"],
          startDate: new Date("2026-11-28"),
          endDate: new Date("2026-11-29"),
          status: "ACTIVE",
          createdAt: new Date(),
        });
        expect(camp.id).toBe("camp-1");

        const visit = await repos.camp.createVisit({
          id: "visit-1",
          campId: "camp-1",
          patientId: "pat-1",
          attendedAt: new Date(),
          notes: "Routine visit",
        });
        expect(visit.campId).toBe("camp-1");

        const screening = await repos.screening.create({
          id: "scr-1",
          campVisitId: "visit-1",
          patientId: "pat-1",
          serviceLine: "HYPERTENSION",
          systolicBP: 155,
          diastolicBP: 95,
          performedBy: "usr-clinician-1",
          createdAt: new Date(),
        });
        expect(screening.systolicBP).toBe(155);

        const list = await repos.screening.findByVisitId("visit-1");
        expect(list).toHaveLength(1);
      });
    });

    describe("ReferralRepository", () => {
      beforeEach(async () => {
        await repos.patient.create({
          id: "pat-ref-1",
          patientNumber: "KC-REF-01",
          firstName: "John",
          lastName: "Doe",
          phoneNumber: "+254700000001",
          preferredLanguage: "en",
          consentToContact: true,
          createdAt: new Date(),
        });
        await repos.camp.create({
          id: "camp-ref-1",
          name: "Eastlands Camp",
          location: "Buru Buru",
          serviceLines: ["DIABETES"],
          startDate: new Date("2026-11-01"),
          endDate: new Date("2026-11-02"),
          status: "COMPLETED",
          createdAt: new Date(),
        });
      });

      it("creates, retrieves, and updates referral status", async () => {
        const referral = new Referral({
          id: "ref-1",
          patientId: "pat-ref-1",
          campId: "camp-ref-1",
          serviceLine: "DIABETES",
          reason: "Fasting blood sugar 12.4 mmol/L",
          priority: ReferralPriority.URGENT,
          status: ReferralStatus.NEW,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        await repos.referral.create(referral);

        const retrieved = await repos.referral.findById("ref-1");
        expect(retrieved).not.toBeNull();
        expect(retrieved?.priority).toBe(ReferralPriority.URGENT);

        retrieved!.assignTo("officer-01");
        await repos.referral.update(retrieved!);

        const updated = await repos.referral.findById("ref-1");
        expect(updated?.assignedOfficerId).toBe("officer-01");
      });

      it("records contact attempts and updates referral queue status", async () => {
        const referral = new Referral({
          id: "ref-2",
          patientId: "pat-ref-1",
          campId: "camp-ref-1",
          serviceLine: "DIABETES",
          reason: "Elevated sugar",
          priority: ReferralPriority.ROUTINE,
          status: ReferralStatus.NEW,
          assignedOfficerId: "officer-01",
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        await repos.referral.create(referral);

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        await repos.referral.createContactAttempt({
          id: "att-1",
          referralId: "ref-2",
          actorId: "officer-01",
          channel: ContactChannel.CALL,
          outcome: ContactOutcome.NO_ANSWER,
          nextActionDueOn: tomorrow,
          createdAt: new Date(),
        });

        const attempts = await repos.referral.getContactAttempts("ref-2");
        expect(attempts).toHaveLength(1);
        expect(attempts[0].channel).toBe(ContactChannel.CALL);
      });

      it("retrieves today's follow-up queue ordered by priority", async () => {
        const now = new Date();

        // Overdue urgent referral
        const past = new Date(now.getTime() - 86400000);
        await repos.referral.create(
          new Referral({
            id: "ref-urgent",
            patientId: "pat-ref-1",
            campId: "camp-ref-1",
            serviceLine: "DIABETES",
            reason: "High sugar",
            priority: ReferralPriority.URGENT,
            status: ReferralStatus.CONTACT_ATTEMPTED,
            nextActionDueOn: past,
          })
        );

        // New emergency referral
        await repos.referral.create(
          new Referral({
            id: "ref-emergency",
            patientId: "pat-ref-1",
            campId: "camp-ref-1",
            serviceLine: "DIABETES",
            reason: "Extreme crisis",
            priority: ReferralPriority.EMERGENCY,
            status: ReferralStatus.NEW,
          })
        );

        // Completed booked referral (should not be in queue)
        await repos.referral.create(
          new Referral({
            id: "ref-booked",
            patientId: "pat-ref-1",
            campId: "camp-ref-1",
            serviceLine: "DIABETES",
            reason: "Booked clinic",
            status: ReferralStatus.BOOKED,
          })
        );

        const queue = await repos.referral.getTodayQueue(now);
        expect(queue).toHaveLength(2);
        expect(queue[0].id).toBe("ref-emergency"); // EMERGENCY comes first
        expect(queue[1].id).toBe("ref-urgent");
      });
    });

    describe("AppointmentSlotRepository", () => {
      it("creates slot, lists available, and prevents double-booking", async () => {
        const start = new Date("2026-12-01T09:00:00Z");
        const end = new Date("2026-12-01T09:30:00Z");

        await repos.slot.create({
          id: "slot-1",
          facilityId: "fac-1",
          facilityName: "Outreach Clinic",
          serviceLine: "DIABETES",
          startTime: start,
          endTime: end,
          isBooked: false,
          createdAt: new Date(),
        });

        const available = await repos.slot.listAvailable({ serviceLine: "DIABETES" });
        expect(available).toHaveLength(1);

        const booked = await repos.slot.book("slot-1", "ref-100");
        expect(booked.isBooked).toBe(true);

        const afterBooking = await repos.slot.listAvailable({ serviceLine: "DIABETES" });
        expect(afterBooking).toHaveLength(0);

        await expect(repos.slot.book("slot-1", "ref-200")).rejects.toThrow(ConflictError);

        // Releasing slot makes it available again
        const released = await repos.slot.release("slot-1");
        expect(released.isBooked).toBe(false);
        const afterRelease = await repos.slot.listAvailable({ serviceLine: "DIABETES" });
        expect(afterRelease).toHaveLength(1);
      });
    });

    describe("UserRepository", () => {
      it("creates user and enforces unique email", async () => {
        await repos.user.create({
          id: "usr-1",
          name: "Alice",
          email: "alice@kambicare.org",
          passwordHash: "hash123",
          role: Role.CLINICIAN,
          isActive: true,
          createdAt: new Date(),
        });

        const byEmail = await repos.user.findByEmail("ALICE@KAMBICARE.ORG");
        expect(byEmail).not.toBeNull();
        expect(byEmail?.name).toBe("Alice");

        await expect(
          repos.user.create({
            id: "usr-2",
            name: "Alice Clone",
            email: "alice@kambicare.org",
            passwordHash: "hash456",
            role: Role.SUPERVISOR,
            isActive: true,
            createdAt: new Date(),
          })
        ).rejects.toThrow(ConflictError);
      });
    });

    describe("AuditLogRepository", () => {
      it("records and filters audit events", async () => {
        await repos.audit.create({
          id: "aud-1",
          actorId: "actor-1",
          actorRole: Role.CLINICIAN,
          action: AuditAction.CREATE_REFERRAL,
          entityType: "REFERRAL",
          entityId: "ref-99",
          details: { reason: "Urgent check" },
          timestamp: new Date("2026-11-28T10:00:00Z"),
        });

        await repos.audit.create({
          id: "aud-2",
          actorId: "actor-2",
          actorRole: Role.FOLLOW_UP_OFFICER,
          action: AuditAction.RECORD_CONTACT_ATTEMPT,
          entityType: "REFERRAL",
          entityId: "ref-99",
          timestamp: new Date("2026-11-28T11:00:00Z"),
        });

        const logs = await repos.audit.list({ entityId: "ref-99" });
        expect(logs).toHaveLength(2);
        expect(logs[0].id).toBe("aud-2"); // Newest first
      });
    });

    describe("CommunicationRepository", () => {
      it("creates communication logs and updates delivery status", async () => {
        if (!repos.communication) return;

        // Seed patient and referral first for relational constraints in PostgreSQL
        await repos.patient.create({
          id: "pat-comm-1",
          patientNumber: "KC-COMM-1",
          firstName: "Fatuma",
          lastName: "Ali",
          phoneNumber: "+254711223344",
          preferredLanguage: "sw",
          consentToContact: true,
          createdAt: new Date(),
        });

        await repos.camp.create({
          id: "camp-comm-1",
          name: "Outreach Camp",
          location: "Location A",
          serviceLines: ["DIABETES"],
          startDate: new Date(),
          endDate: new Date(),
          status: "PLANNED",
          createdAt: new Date(),
        });

        await repos.referral.create(
          new Referral({
            id: "ref-comm-1",
            patientId: "pat-comm-1",
            campId: "camp-comm-1",
            serviceLine: "DIABETES",
            reason: "Blood sugar test",
          })
        );

        const log = new CommunicationLog({
          id: "comm-1",
          referralId: "ref-comm-1",
          patientId: "pat-comm-1",
          channel: "sms",
          direction: "outbound",
          recipientPhone: "+254711223344",
          message: "Habari, tunakukumbusha kuhusu miadi yako.",
          status: CommunicationStatus.SENT,
          sentAt: new Date(),
        });

        await repos.communication.create(log);
        const list = await repos.communication.listByReferralId("ref-comm-1");
        expect(list).toHaveLength(1);
        expect(list[0].status).toBe(CommunicationStatus.SENT);

        const delivered = await repos.communication.updateStatus("comm-1", CommunicationStatus.DELIVERED);
        expect(delivered.status).toBe(CommunicationStatus.DELIVERED);
        expect(delivered.deliveredAt).toBeDefined();
      });
    });

    describe("LabOrderRepository", () => {
      it("tracks laboratory workflow: order, sample collection, result ready, patient notified", async () => {
        if (!repos.lab) return;

        await repos.patient.create({
          id: "pat-lab-1",
          patientNumber: "KC-LAB-1",
          firstName: "Jane",
          lastName: "Muthoni",
          phoneNumber: "+254722334455",
          preferredLanguage: "en",
          consentToContact: true,
          createdAt: new Date(),
        });

        await repos.camp.create({
          id: "camp-lab-1",
          name: "Diabetes Camp",
          location: "Clinic 2",
          serviceLines: ["DIABETES"],
          startDate: new Date(),
          endDate: new Date(),
          status: "PLANNED",
          createdAt: new Date(),
        });

        await repos.referral.create(
          new Referral({
            id: "ref-lab-1",
            patientId: "pat-lab-1",
            campId: "camp-lab-1",
            serviceLine: "DIABETES",
            reason: "HbA1c test required",
          })
        );

        const order = new LabOrder({
          id: "lab-1",
          referralId: "ref-lab-1",
          patientId: "pat-lab-1",
          testType: "HbA1c",
          orderedBy: "usr-clinician-1",
        });

        await repos.lab.create(order);
        const found = await repos.lab.findById("lab-1");
        expect(found).not.toBeNull();
        expect(found?.status).toBe(LabOrderStatus.ORDERED);

        found!.recordSampleCollected();
        await repos.lab.update(found!);
        expect((await repos.lab.findById("lab-1"))?.status).toBe(LabOrderStatus.SAMPLE_COLLECTED);

        found!.recordResult({ resultValue: "7.1%", interpretation: LabInterpretation.ABNORMAL });
        await repos.lab.update(found!);
        const withResult = await repos.lab.findById("lab-1");
        expect(withResult?.status).toBe(LabOrderStatus.RESULT_READY);
        expect(withResult?.resultValue).toBe("7.1%");
        expect(withResult?.resultInterpretation).toBe(LabInterpretation.ABNORMAL);

        found!.recordPatientNotified();
        await repos.lab.update(found!);
        expect((await repos.lab.findById("lab-1"))?.status).toBe(LabOrderStatus.PATIENT_NOTIFIED);
      });
    });
  });
}
