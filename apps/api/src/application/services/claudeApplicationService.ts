import { IClaudeService } from "../ports/claudeService.js";
import { IReferralRepository } from "../ports/referralRepository.js";
import { IPatientRepository } from "../ports/patientRepository.js";
import { IAppointmentSlotRepository } from "../ports/appointmentSlotRepository.js";
import { IUserRepository } from "../ports/userRepository.js";
import { NotFoundError } from "../../domain/errors.js";
import { AppointmentSlot } from "../../domain/appointmentSlot.js";
import { ReferralStatus } from "../../domain/types.js";

export class ClaudeApplicationService {
  constructor(
    private claudeService: IClaudeService,
    private referralRepo: IReferralRepository,
    private patientRepo: IPatientRepository,
    private slotRepo: IAppointmentSlotRepository,
    private userRepo: IUserRepository
  ) {}

  public async draftMessageForReferral(params: {
    referralId: string;
    templateType?: "REFERRAL_FOLLOW_UP" | "APPOINTMENT_REMINDER";
    language?: "en" | "sw";
  }): Promise<{ draft: string; language: string; model: string; recipientPhone: string }> {
    const referral = await this.referralRepo.findById(params.referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${params.referralId} not found`);
    }

    const patient = await this.patientRepo.findById(referral.patientId);
    if (!patient) {
      throw new NotFoundError(`Patient with id ${referral.patientId} not found`);
    }

    let bookingDetails: AppointmentSlot | null = null;
    if (referral.appointmentId) {
      bookingDetails = await this.slotRepo.findById(referral.appointmentId);
    }

    const language = params.language || patient.preferredLanguage || "en";
    const templateType =
      params.templateType ||
      (referral.status === ReferralStatus.BOOKED
        ? "APPOINTMENT_REMINDER"
        : "REFERRAL_FOLLOW_UP");

    const result = await this.claudeService.draftMessage({
      patientName: `${patient.firstName} ${patient.lastName}`,
      language,
      serviceLine: referral.serviceLine,
      facilityName: bookingDetails?.facilityName || "Kambi Outreach Referral Center",
      appointmentDate: bookingDetails?.startTime?.toISOString()?.slice(0, 10),
      templateType,
    });

    return {
      ...result,
      recipientPhone: patient.phoneNumber,
    };
  }

  public async summarizeReferral(referralId: string): Promise<{
    referralId: string;
    summary: string;
    recommendedAction: string;
    model: string;
  }> {
    const referral = await this.referralRepo.findById(referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${referralId} not found`);
    }

    const patient = await this.patientRepo.findById(referral.patientId);
    const attempts = await this.referralRepo.getContactAttempts(referralId);

    let booking: AppointmentSlot | null = null;
    if (referral.appointmentId) {
      booking = await this.slotRepo.findById(referral.appointmentId);
    }

    let assignedOfficerName: string | undefined = undefined;
    if (referral.assignedOfficerId) {
      const officer = await this.userRepo.findById(referral.assignedOfficerId);
      assignedOfficerName = officer?.name;
    }

    const result = await this.claudeService.summarizeReferral({
      referralId,
      patientName: patient ? `${patient.firstName} ${patient.lastName}` : "Unknown Patient",
      serviceLine: referral.serviceLine,
      status: referral.status,
      priority: referral.priority,
      assignedOfficerName,
      contactAttempts: attempts.map((a) => ({
        channel: a.channel,
        outcome: a.outcome,
        createdAt: a.createdAt,
        note: a.note,
      })),
      booking: booking
        ? {
            facilityName: booking.facilityName,
            startTime: booking.startTime,
          }
        : null,
    });

    return {
      referralId,
      ...result,
    };
  }

  public async getOperationalInsights(): Promise<{
    insights: string;
    recommendations: string[];
    metrics: {
      totalReferrals: number;
      contacted: number;
      awaitingContact: number;
      overdue: number;
      booked: number;
      unassigned: number;
    };
    model: string;
  }> {
    const all = await this.referralRepo.list();
    const now = new Date();

    const totalReferrals = all.length;
    const contactedCount = all.filter(
      (r) =>
        r.status === ReferralStatus.CONTACT_ATTEMPTED ||
        r.status === ReferralStatus.BOOKED ||
        r.status === ReferralStatus.ATTENDED
    ).length;
    const awaitingContactCount = all.filter(
      (r) => r.status === ReferralStatus.NEW
    ).length;
    const overdueCount = all.filter((r) => r.isOverdue(now)).length;
    const bookedCount = all.filter(
      (r) => r.status === ReferralStatus.BOOKED || r.status === ReferralStatus.ATTENDED
    ).length;
    const unassignedCount = all.filter((r) => !r.assignedOfficerId).length;

    const metrics = {
      totalReferrals,
      contacted: contactedCount,
      awaitingContact: awaitingContactCount,
      overdue: overdueCount,
      booked: bookedCount,
      unassigned: unassignedCount,
    };

    const insightsResult = await this.claudeService.generateOperationalInsights({
      totalReferrals,
      contactedCount,
      awaitingContactCount,
      overdueCount,
      bookedCount,
      unassignedCount,
    });

    return {
      ...insightsResult,
      metrics,
    };
  }
}
