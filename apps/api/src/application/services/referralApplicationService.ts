import crypto from "node:crypto";
import type { IUserRepository } from "../ports/userRepository.js";
import { chooseLeastLoadedOfficer, firstActionDueOn } from "./officerAssignment.js";
import {
  IReferralRepository,
  ReferralFilter,
} from "../ports/referralRepository.js";
import { IPatientRepository } from "../ports/patientRepository.js";
import { IAppointmentSlotRepository } from "../ports/appointmentSlotRepository.js";
import { IAuditLogRepository } from "../ports/auditLogRepository.js";
import { INotificationService } from "../ports/notificationService.js";
import { ICommunicationRepository } from "../ports/communicationRepository.js";
import { CommunicationLog } from "../../domain/communicationLog.js";
import { Referral } from "../../domain/referral.js";
import { ContactAttempt } from "../../domain/contactAttempt.js";
import {
  AuditAction,
  CommunicationStatus,
  ContactChannel,
  ContactOutcome,
  PreferredLanguage,
  ReferralPriority,
  ReferralStatus,
  Role,
  ServiceLine,
} from "../../domain/types.js";
import {
  NotFoundError,
  NotCurrentOwnerError,
  ValidationError,
} from "../../domain/errors.js";

export interface RecordContactAttemptInput {
  channel: ContactChannel;
  outcome: ContactOutcome;
  note?: string;
  templateLanguage?: PreferredLanguage;
  nextActionDueOn?: string | Date;
}

export class ReferralApplicationService {
  constructor(
    private referralRepo: IReferralRepository,
    private patientRepo: IPatientRepository,
    private slotRepo: IAppointmentSlotRepository,
    private auditRepo: IAuditLogRepository,
    private notificationService?: INotificationService,
    private communicationRepo?: ICommunicationRepository,
    private userRepo?: IUserRepository
  ) {}

  public async createReferral(params: {
    id?: string;
    patientId: string;
    campId: string;
    campVisitId?: string;
    serviceLine: ServiceLine;
    reason: string;
    priority?: ReferralPriority;
    assignedOfficerId?: string;
    actorId: string;
    actorRole: Role;
  }): Promise<Referral> {
    const patient = await this.patientRepo.findById(params.patientId);
    if (!patient) {
      throw new NotFoundError(`Patient with id ${params.patientId} not found`);
    }

    const now = new Date();
    const priority = params.priority || ReferralPriority.ROUTINE;

    // Auto-assign: unowned camp referrals go to the least-loaded active follow-up officer.
    let assignedOfficerId = params.assignedOfficerId;
    if (!assignedOfficerId && this.userRepo) {
      const officers = (await this.userRepo.list())
        .filter((u) => u.role === Role.FOLLOW_UP_OFFICER && u.isActive)
        .map((u) => u.id);
      const open = await this.referralRepo.list();
      assignedOfficerId = chooseLeastLoadedOfficer(officers, open);
    }

    const referral = new Referral({
      id: params.id || crypto.randomUUID(),
      patientId: params.patientId,
      campId: params.campId,
      campVisitId: params.campVisitId,
      serviceLine: params.serviceLine,
      reason: params.reason,
      priority,
      status: ReferralStatus.NEW,
      assignedOfficerId,
      nextActionDueOn: firstActionDueOn(priority, now),
      createdAt: now,
      updatedAt: now,
    });

    const created = await this.referralRepo.create(referral);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: AuditAction.CREATE_REFERRAL,
      entityType: "REFERRAL",
      entityId: created.id,
      details: {
        patientId: created.patientId,
        serviceLine: created.serviceLine,
        priority: created.priority,
        assignedOfficerId: created.assignedOfficerId ?? null,
      },
      timestamp: new Date(),
    });

    return created;
  }

  public async getReferralById(id: string): Promise<{
    referral: Referral;
    patient: any | null;
    contactAttempts: ContactAttempt[];
    booking: any | null;
  }> {
    const referral = await this.referralRepo.findById(id);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${id} not found`);
    }

    const patient = await this.patientRepo.findById(referral.patientId);
    const contactAttempts = await this.referralRepo.getContactAttempts(id);
    let booking = null;
    if (referral.appointmentId) {
      booking = await this.slotRepo.findById(referral.appointmentId);
    }

    return {
      referral,
      patient,
      contactAttempts,
      booking,
    };
  }

  public async listReferrals(filter?: ReferralFilter): Promise<Referral[]> {
    return this.referralRepo.list(filter);
  }

  public async getTodayQueue(targetDate: Date = new Date()): Promise<{
    count: number;
    items: Array<{
      referral: Referral;
      patient: any | null;
      isOverdue: boolean;
      owner: { id: string; name: string } | null;
    }>;
  }> {
    const rawItems = await this.referralRepo.getTodayQueue(targetDate);
    const users = this.userRepo ? await this.userRepo.list() : [];
    const ownerNames = new Map(users.map((u) => [u.id, u.name]));
    const items = await Promise.all(
      rawItems.map(async (r) => {
        const patient = await this.patientRepo.findById(r.patientId);
        const ownerId = r.assignedOfficerId;
        return {
          referral: r,
          patient,
          isOverdue: r.isOverdue(targetDate),
          owner: ownerId ? { id: ownerId, name: ownerNames.get(ownerId) ?? ownerId } : null,
        };
      })
    );

    return {
      count: items.length,
      items,
    };
  }

  /**
   * Outreach summary for the demo dashboard. A referral is uncalled while it is
   * still NEW: any contact attempt moves it out of NEW (see Referral.applyContactAttempt).
   */
  public async getOutreachSummary(now: Date = new Date()): Promise<{
    openReferrals: number;
    uncalled: number;
    uncalledOverdue: number;
    unownedOpen: number;
  }> {
    const all = await this.referralRepo.list();
    const open = all.filter((r) =>
      r.status !== ReferralStatus.BOOKED &&
      r.status !== ReferralStatus.ATTENDED &&
      r.status !== ReferralStatus.CLOSED
    );
    const uncalledList = open.filter((r) => r.status === ReferralStatus.NEW);
    return {
      openReferrals: open.length,
      uncalled: uncalledList.length,
      uncalledOverdue: uncalledList.filter((r) => r.isOverdue(now)).length,
      unownedOpen: open.filter((r) => !r.assignedOfficerId).length,
    };
  }

  public async recordContactAttempt(
    referralId: string,
    actorId: string,
    actorRole: Role,
    input: RecordContactAttemptInput
  ): Promise<{ referral: Referral; attempt: ContactAttempt }> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    // Role & Ownership Rule (A-22): Follow-up Officer can only update their assigned referrals
    this.assertCanActOnReferral(referral, actorId, actorRole);

    if (!input.channel || !input.outcome) {
      throw new ValidationError("Channel and outcome are required");
    }

    // Next-step rule: every referral that is still open must have a next call date.
    if (input.outcome !== ContactOutcome.DECLINED && !input.nextActionDueOn) {
      throw new ValidationError(
        "A next call date is required unless the patient declined",
        "NEXT_ACTION_REQUIRED"
      );
    }

    const nextActionDate = input.nextActionDueOn
      ? new Date(input.nextActionDueOn)
      : undefined;

    const attempt: ContactAttempt = {
      id: crypto.randomUUID(),
      referralId,
      actorId,
      channel: input.channel,
      outcome: input.outcome,
      note: input.note,
      templateLanguage: input.templateLanguage || "en",
      nextActionDueOn: nextActionDate,
      createdAt: new Date(),
    };

    referral.applyContactAttempt({
      outcome: input.outcome,
      nextActionDueOn: nextActionDate,
    });

    const savedAttempt = await this.referralRepo.createContactAttempt(attempt);
    const updatedReferral = await this.referralRepo.update(referral);

    // If stub notifications enabled, record template stub
    if (this.notificationService) {
      const patient = await this.patientRepo.findById(referral.patientId);
      if (patient) {
        const channel = String(input.channel).toLowerCase();
        if (channel === ContactChannel.SMS) {
          await this.notificationService.recordSmsAttempt({
            toPhoneNumber: patient.phoneNumber,
            recipientName: `${patient.firstName} ${patient.lastName}`,
            language: input.templateLanguage || patient.preferredLanguage,
            templateType: "REFERRAL_FOLLOW_UP",
            variables: { clinicName: "Kambi Care Outreach" },
            referralId: referral.id,
            patientId: referral.patientId,
          });
        }
      }
    }

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.RECORD_CONTACT_ATTEMPT,
      entityType: "REFERRAL",
      entityId: referralId,
      details: {
        channel: input.channel,
        outcome: input.outcome,
        newStatus: updatedReferral.status,
      },
      timestamp: new Date(),
    });

    return { referral: updatedReferral, attempt: savedAttempt };
  }

  public async bookAppointment(
    referralId: string,
    slotId: string,
    actorId: string,
    actorRole: Role
  ): Promise<{ referral: Referral; slot: any }> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    this.assertCanActOnReferral(referral, actorId, actorRole);

    const bookedSlot = await this.slotRepo.book(slotId, referralId);
    referral.bookSlot(slotId);
    const updatedReferral = await this.referralRepo.update(referral);

    if (this.notificationService) {
      const patient = await this.patientRepo.findById(referral.patientId);
      if (patient) {
        await this.notificationService.recordSmsAttempt({
          toPhoneNumber: patient.phoneNumber,
          recipientName: `${patient.firstName} ${patient.lastName}`,
          language: patient.preferredLanguage,
          templateType: "APPOINTMENT_REMINDER",
          variables: {
            clinicName: bookedSlot.facilityName,
            appointmentDate: bookedSlot.startTime.toISOString().slice(0, 10),
          },
          referralId: referral.id,
          patientId: referral.patientId,
        });
      }
    }

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.BOOK_SLOT,
      entityType: "REFERRAL",
      entityId: referralId,
      details: {
        slotId,
        facilityId: bookedSlot.facilityId,
        status: updatedReferral.status,
      },
      timestamp: new Date(),
    });

    return { referral: updatedReferral, slot: bookedSlot };
  }

  public async assignOfficer(
    referralId: string,
    officerId: string,
    actorId: string,
    actorRole: Role
  ): Promise<Referral> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    referral.assignTo(officerId);
    const updated = await this.referralRepo.update(referral);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.ASSIGN_REFERRAL,
      entityType: "REFERRAL",
      entityId: referralId,
      details: { assignedOfficerId: officerId },
      timestamp: new Date(),
    });

    return updated;
  }

  public async updateStatus(
    referralId: string,
    newStatus: ReferralStatus,
    reason: string,
    actorId: string,
    actorRole: Role
  ): Promise<Referral> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    this.assertCanActOnReferral(referral, actorId, actorRole);

    if (newStatus === ReferralStatus.ATTENDED) {
      referral.markAttended();
    } else if (newStatus === ReferralStatus.CLOSED) {
      referral.close(reason);
    } else {
      referral.status = newStatus;
      referral.updatedAt = new Date();
    }

    const updated = await this.referralRepo.update(referral);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.UPDATE_STATUS,
      entityType: "REFERRAL",
      entityId: referralId,
      details: { newStatus, reason },
      timestamp: new Date(),
    });

    return updated;
  }

  public async cancelAppointment(
    referralId: string,
    reason: string | undefined,
    actorId: string,
    actorRole: Role
  ): Promise<Referral> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    this.assertCanActOnReferral(referral, actorId, actorRole);

    const oldSlotId = referral.appointmentId;
    if (oldSlotId) {
      await this.slotRepo.release(oldSlotId);
    }

    referral.cancelBooking();
    const updated = await this.referralRepo.update(referral);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.CANCEL_BOOKING,
      entityType: "REFERRAL",
      entityId: referralId,
      details: { oldSlotId, reason: reason || "Appointment cancelled by staff" },
      timestamp: new Date(),
    });

    return updated;
  }

  public async rescheduleAppointment(
    referralId: string,
    newSlotId: string,
    reason: string | undefined,
    actorId: string,
    actorRole: Role
  ): Promise<{ referral: Referral; slot: any }> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    this.assertCanActOnReferral(referral, actorId, actorRole);

    const oldSlotId = referral.appointmentId;
    if (oldSlotId) {
      await this.slotRepo.release(oldSlotId);
    }

    const bookedSlot = await this.slotRepo.book(newSlotId, referralId);
    referral.rescheduleBooking(newSlotId);
    const updated = await this.referralRepo.update(referral);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.RESCHEDULE_BOOKING,
      entityType: "REFERRAL",
      entityId: referralId,
      details: { oldSlotId, newSlotId, reason },
      timestamp: new Date(),
    });

    return { referral: updated, slot: bookedSlot };
  }

  public async recordNoShow(
    referralId: string,
    reason: string | undefined,
    actorId: string,
    actorRole: Role
  ): Promise<Referral> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    this.assertCanActOnReferral(referral, actorId, actorRole);

    const bookedSlotId = referral.appointmentId;
    if (bookedSlotId) {
      await this.slotRepo.release(bookedSlotId);
    }

    referral.markNoShow();
    const updated = await this.referralRepo.update(referral);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.RECORD_NO_SHOW,
      entityType: "REFERRAL",
      entityId: referralId,
      details: { bookedSlotId, reason: reason || "Patient did not attend appointment" },
      timestamp: new Date(),
    });

    return updated;
  }

  public async escalateReferral(
    referralId: string,
    reason: string,
    actorId: string,
    actorRole: Role
  ): Promise<Referral> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    this.assertCanActOnReferral(referral, actorId, actorRole);

    referral.escalate(reason);
    const updated = await this.referralRepo.update(referral);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.ESCALATE_REFERRAL,
      entityType: "REFERRAL",
      entityId: referralId,
      details: { reason },
      timestamp: new Date(),
    });

    return updated;
  }

  public async getCommunications(referralId: string): Promise<CommunicationLog[]> {
    if (!this.communicationRepo) return [];
    return this.communicationRepo.listByReferralId(referralId);
  }

  public async sendCommunication(
    referralId: string,
    params: { channel?: "sms" | "whatsapp"; message: string; recipientPhone?: string },
    actorId: string,
    actorRole: Role
  ): Promise<CommunicationLog> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    const patient = await this.patientRepo.findById(referral.patientId);
    const phone = params.recipientPhone || patient?.phoneNumber;
    if (!phone) {
      throw new ValidationError("Recipient phone number is required to send communication");
    }

    const commLog = new CommunicationLog({
      id: crypto.randomUUID(),
      referralId,
      patientId: referral.patientId,
      channel: params.channel || "sms",
      direction: "outbound",
      recipientPhone: phone,
      message: params.message,
      status: CommunicationStatus.SENT,
      sentAt: new Date(),
    });

    let saved = commLog;
    if (this.communicationRepo) {
      saved = await this.communicationRepo.create(commLog);
    }

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.SEND_SMS,
      entityType: "REFERRAL",
      entityId: referralId,
      details: { channel: commLog.channel, status: commLog.status },
      timestamp: new Date(),
    });

    return saved;
  }

  public async evaluateOverdueReferrals(asOf: Date = new Date()): Promise<{
    evaluatedAt: Date;
    overdueCount: number;
    flaggedReferrals: string[];
  }> {
    const all = await this.referralRepo.list();
    const overdueIds: string[] = [];

    for (const ref of all) {
      if (ref.isOverdue(asOf)) {
        overdueIds.push(ref.id);
      }
    }

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId: "system-job",
      actorRole: Role.SUPERVISOR,
      action: AuditAction.EVALUATE_OVERDUE,
      entityType: "REFERRAL_JOB",
      entityId: "scheduled-overdue-evaluation",
      details: { overdueCount: overdueIds.length, totalChecked: all.length },
      timestamp: new Date(),
    });

    return {
      evaluatedAt: asOf,
      overdueCount: overdueIds.length,
      flaggedReferrals: overdueIds,
    };
  }

  public async getSuccessMetrics(asOf: Date = new Date()): Promise<{
    totalReferrals: number;
    contactRate: number;
    bookingRate: number;
    attendanceRate: number;
    overdueCount: number;
    unownedCount: number;
    attendedCount: number;
    bookedCount: number;
    escalatedCount: number;
    serviceLineBreakdown: Record<string, number>;
  }> {
    const all = await this.referralRepo.list();
    const total = all.length;

    if (total === 0) {
      return {
        totalReferrals: 0,
        contactRate: 0,
        bookingRate: 0,
        attendanceRate: 0,
        overdueCount: 0,
        unownedCount: 0,
        attendedCount: 0,
        bookedCount: 0,
        escalatedCount: 0,
        serviceLineBreakdown: {},
      };
    }

    let contactedCount = 0;
    let bookedCount = 0;
    let attendedCount = 0;
    let overdueCount = 0;
    let unownedCount = 0;
    let escalatedCount = 0;
    const serviceLines: Record<string, number> = {};

    for (const ref of all) {
      serviceLines[ref.serviceLine] = (serviceLines[ref.serviceLine] || 0) + 1;

      if (!ref.assignedOfficerId) {
        unownedCount++;
      }

      if (ref.status === ReferralStatus.ATTENDED) {
        attendedCount++;
        contactedCount++;
        bookedCount++;
      } else if (ref.status === ReferralStatus.BOOKED) {
        bookedCount++;
        contactedCount++;
      } else if (
        ref.status === ReferralStatus.CONTACT_ATTEMPTED ||
        ref.status === ReferralStatus.UNREACHABLE ||
        ref.status === ReferralStatus.DECLINED
      ) {
        contactedCount++;
      }

      if (ref.status === ReferralStatus.ESCALATED) {
        escalatedCount++;
      }

      if (ref.isOverdue(asOf)) {
        overdueCount++;
      }
    }

    const scheduledOrAttended = attendedCount + bookedCount;
    const attendanceRate = scheduledOrAttended > 0 ? Number((attendedCount / scheduledOrAttended).toFixed(2)) : 0;
    const contactRate = Number((contactedCount / total).toFixed(2));
    const bookingRate = Number((bookedCount / total).toFixed(2));

    return {
      totalReferrals: total,
      contactRate,
      bookingRate,
      attendanceRate,
      overdueCount,
      unownedCount,
      attendedCount,
      bookedCount,
      escalatedCount,
      serviceLineBreakdown: serviceLines,
    };
  }

  private assertCanActOnReferral(
    referral: Referral,
    actorId: string,
    actorRole: Role
  ): void {
    // Supervisors and Camp Coordinators can act on or override any referral
    if (
      actorRole === Role.SUPERVISOR ||
      actorRole === Role.CAMP_COORDINATOR ||
      actorRole === Role.CLINICIAN ||
      actorRole === Role.FRONT_DESK
    ) {
      return;
    }

    // Follow-up Officer ownership rule (A-22)
    if (actorRole === Role.FOLLOW_UP_OFFICER) {
      if (referral.assignedOfficerId && referral.assignedOfficerId !== actorId) {
        throw new NotCurrentOwnerError(
          `Referral ${referral.id} is assigned to officer ${referral.assignedOfficerId}, not ${actorId}`
        );
      }
    }
  }
}
