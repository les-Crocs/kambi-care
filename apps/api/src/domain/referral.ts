import { ReferralPriority, ReferralStatus, ServiceLine } from "./types.js";
import { ContactAttempt } from "./contactAttempt.js";
import { ConflictError, ValidationError } from "./errors.js";

export interface ReferralProps {
  id: string;
  patientId: string;
  campId: string;
  campVisitId?: string;
  serviceLine: ServiceLine;
  reason: string;
  priority?: ReferralPriority;
  status?: ReferralStatus;
  assignedOfficerId?: string;
  appointmentId?: string;
  nextActionDueOn?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Referral {
  public readonly id: string;
  public readonly patientId: string;
  public readonly campId: string;
  public readonly campVisitId?: string;
  public readonly serviceLine: ServiceLine;
  public readonly reason: string;
  public priority: ReferralPriority;
  public status: ReferralStatus;
  public assignedOfficerId?: string;
  public appointmentId?: string;
  public nextActionDueOn?: Date;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(props: ReferralProps) {
    if (!props.id) throw new ValidationError("Referral id is required");
    if (!props.patientId) throw new ValidationError("Patient id is required");
    if (!props.campId) throw new ValidationError("Camp id is required");
    if (!props.serviceLine) throw new ValidationError("Service line is required");
    if (!props.reason) throw new ValidationError("Referral reason is required");

    this.id = props.id;
    this.patientId = props.patientId;
    this.campId = props.campId;
    this.campVisitId = props.campVisitId;
    this.serviceLine = props.serviceLine;
    this.reason = props.reason;
    this.priority = props.priority ?? ReferralPriority.ROUTINE;
    this.status = props.status ?? ReferralStatus.NEW;
    this.assignedOfficerId = props.assignedOfficerId;
    this.appointmentId = props.appointmentId;
    this.nextActionDueOn = props.nextActionDueOn;
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? new Date();
  }

  public assignTo(officerId: string): void {
    if (!officerId) throw new ValidationError("Officer ID is required");
    this.assignedOfficerId = officerId;
    this.updatedAt = new Date();
  }

  public applyContactAttempt(attempt: {
    outcome: string;
    nextActionDueOn?: Date;
  }): void {
    if (this.status === ReferralStatus.CLOSED || this.status === ReferralStatus.ATTENDED) {
      throw new ConflictError(`Cannot record contact attempt for referral with status ${this.status}`);
    }

    if (attempt.outcome === "REACHED") {
      this.status = ReferralStatus.CONTACT_ATTEMPTED;
    } else if (attempt.outcome === "DECLINED") {
      this.status = ReferralStatus.DECLINED;
    } else if (attempt.outcome === "WRONG_NUMBER" || attempt.outcome === "NO_ANSWER") {
      this.status = ReferralStatus.UNREACHABLE;
    } else {
      this.status = ReferralStatus.CONTACT_ATTEMPTED;
    }

    this.nextActionDueOn = attempt.nextActionDueOn;
    this.updatedAt = new Date();
  }

  public bookSlot(slotId: string): void {
    if (this.status === ReferralStatus.CLOSED) {
      throw new ConflictError("Cannot book slot for closed referral");
    }
    this.appointmentId = slotId;
    this.status = ReferralStatus.BOOKED;
    this.nextActionDueOn = undefined;
    this.updatedAt = new Date();
  }

  public markAttended(): void {
    if (this.status !== ReferralStatus.BOOKED) {
      throw new ConflictError("Only booked referrals can be marked as attended");
    }
    this.status = ReferralStatus.ATTENDED;
    this.updatedAt = new Date();
  }

  public markNoShow(): void {
    if (this.status !== ReferralStatus.BOOKED) {
      throw new ConflictError("Only booked referrals can be marked as NO_SHOW");
    }
    this.status = ReferralStatus.NO_SHOW;
    this.appointmentId = undefined;
    this.nextActionDueOn = new Date(); // Re-flag for immediate follow-up outreach
    this.updatedAt = new Date();
  }

  public cancelBooking(): void {
    if (this.status !== ReferralStatus.BOOKED && !this.appointmentId) {
      throw new ConflictError("Referral has no active appointment booking to cancel");
    }
    this.appointmentId = undefined;
    this.status = ReferralStatus.CONTACT_ATTEMPTED;
    this.nextActionDueOn = new Date(); // Re-enters follow-up queue
    this.updatedAt = new Date();
  }

  public rescheduleBooking(newSlotId: string): void {
    if (!newSlotId) {
      throw new ValidationError("New appointment slot ID is required for rescheduling");
    }
    if (this.status === ReferralStatus.CLOSED) {
      throw new ConflictError("Cannot reschedule closed referral");
    }
    this.appointmentId = newSlotId;
    this.status = ReferralStatus.BOOKED;
    this.nextActionDueOn = undefined;
    this.updatedAt = new Date();
  }

  public escalate(reason: string): void {
    if (!reason || reason.trim().length === 0) {
      throw new ValidationError("Reason is required to escalate referral");
    }
    this.status = ReferralStatus.ESCALATED;
    this.priority = ReferralPriority.URGENT;
    this.nextActionDueOn = new Date(); // Demands prompt supervisory intervention
    this.updatedAt = new Date();
  }

  public close(reason?: string): void {
    this.status = ReferralStatus.CLOSED;
    this.updatedAt = new Date();
  }

  public isOverdue(now: Date = new Date()): boolean {
    if (!this.nextActionDueOn) return false;
    return this.nextActionDueOn.getTime() < now.getTime() &&
      this.status !== ReferralStatus.BOOKED &&
      this.status !== ReferralStatus.ATTENDED &&
      this.status !== ReferralStatus.CLOSED;
  }

  public needsActionToday(targetDate: Date = new Date()): boolean {
    if (this.status === ReferralStatus.BOOKED ||
        this.status === ReferralStatus.ATTENDED ||
        this.status === ReferralStatus.CLOSED) {
      return false;
    }

    // New referrals always need action
    if (this.status === ReferralStatus.NEW) {
      return true;
    }

    // If next action is set and is today or past due
    if (this.nextActionDueOn) {
      const endOfTargetDay = new Date(targetDate);
      endOfTargetDay.setHours(23, 59, 59, 999);
      return this.nextActionDueOn.getTime() <= endOfTargetDay.getTime();
    }

    // Unassigned or uncontacted needing follow-up
    return true;
  }
}
