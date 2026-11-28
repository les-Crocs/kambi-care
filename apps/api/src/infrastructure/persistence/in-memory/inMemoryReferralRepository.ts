import {
  IReferralRepository,
  ReferralFilter,
} from "../../../application/ports/referralRepository.js";
import { Referral } from "../../../domain/referral.js";
import { ContactAttempt } from "../../../domain/contactAttempt.js";
import { ConflictError, NotFoundError } from "../../../domain/errors.js";

export class InMemoryReferralRepository implements IReferralRepository {
  private referrals: Map<string, Referral> = new Map();
  private contactAttempts: Map<string, ContactAttempt[]> = new Map();

  public async create(referral: Referral): Promise<Referral> {
    if (this.referrals.has(referral.id)) {
      throw new ConflictError(`Referral with id ${referral.id} already exists`);
    }
    const cloned = new Referral({
      id: referral.id,
      patientId: referral.patientId,
      campId: referral.campId,
      campVisitId: referral.campVisitId,
      serviceLine: referral.serviceLine,
      reason: referral.reason,
      priority: referral.priority,
      status: referral.status,
      assignedOfficerId: referral.assignedOfficerId,
      appointmentId: referral.appointmentId,
      nextActionDueOn: referral.nextActionDueOn ? new Date(referral.nextActionDueOn) : undefined,
      createdAt: new Date(referral.createdAt),
      updatedAt: new Date(referral.updatedAt),
    });
    this.referrals.set(cloned.id, cloned);
    return new Referral(cloned);
  }

  public async findById(id: string): Promise<Referral | null> {
    const r = this.referrals.get(id);
    return r ? new Referral(r) : null;
  }

  public async update(referral: Referral): Promise<Referral> {
    if (!this.referrals.has(referral.id)) {
      throw new NotFoundError(`Referral with id ${referral.id} not found`);
    }
    const cloned = new Referral({
      id: referral.id,
      patientId: referral.patientId,
      campId: referral.campId,
      campVisitId: referral.campVisitId,
      serviceLine: referral.serviceLine,
      reason: referral.reason,
      priority: referral.priority,
      status: referral.status,
      assignedOfficerId: referral.assignedOfficerId,
      appointmentId: referral.appointmentId,
      nextActionDueOn: referral.nextActionDueOn ? new Date(referral.nextActionDueOn) : undefined,
      createdAt: new Date(referral.createdAt),
      updatedAt: new Date(referral.updatedAt),
    });
    this.referrals.set(cloned.id, cloned);
    return new Referral(cloned);
  }

  public async list(filter?: ReferralFilter): Promise<Referral[]> {
    let items = Array.from(this.referrals.values());

    if (filter) {
      if (filter.status) {
        items = items.filter((r) => r.status === filter.status);
      }
      if (filter.campId) {
        items = items.filter((r) => r.campId === filter.campId);
      }
      if (filter.serviceLine) {
        items = items.filter((r) => r.serviceLine === filter.serviceLine);
      }
      if (filter.assignedOfficerId) {
        items = items.filter((r) => r.assignedOfficerId === filter.assignedOfficerId);
      }
      if (filter.patientId) {
        items = items.filter((r) => r.patientId === filter.patientId);
      }
    }

    return items.map((r) => new Referral(r));
  }

  public async getTodayQueue(targetDate: Date = new Date()): Promise<Referral[]> {
    const priorityWeight = (priority: string) => {
      if (priority === "EMERGENCY") return 1;
      if (priority === "URGENT") return 2;
      return 3;
    };

    const items = Array.from(this.referrals.values())
      .filter((r) => r.needsActionToday(targetDate))
      .sort((a, b) => {
        const weightDiff = priorityWeight(a.priority) - priorityWeight(b.priority);
        if (weightDiff !== 0) return weightDiff;
        return a.createdAt.getTime() - b.createdAt.getTime();
      });

    return items.map((r) => new Referral(r));
  }

  public async createContactAttempt(attempt: ContactAttempt): Promise<ContactAttempt> {
    const list = this.contactAttempts.get(attempt.referralId) || [];
    const cloned: ContactAttempt = {
      ...attempt,
      nextActionDueOn: attempt.nextActionDueOn ? new Date(attempt.nextActionDueOn) : undefined,
      createdAt: new Date(attempt.createdAt),
    };
    list.push(cloned);
    this.contactAttempts.set(attempt.referralId, list);
    return { ...cloned };
  }

  public async getContactAttempts(referralId: string): Promise<ContactAttempt[]> {
    const list = this.contactAttempts.get(referralId) || [];
    return list.map((a) => ({ ...a }));
  }

  public async clear(): Promise<void> {
    this.referrals.clear();
    this.contactAttempts.clear();
  }
}
