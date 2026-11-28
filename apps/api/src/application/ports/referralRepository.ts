import { Referral } from "../../domain/referral.js";
import { ContactAttempt } from "../../domain/contactAttempt.js";
import { ReferralStatus, ServiceLine } from "../../domain/types.js";

export interface ReferralFilter {
  status?: ReferralStatus;
  campId?: string;
  serviceLine?: ServiceLine;
  assignedOfficerId?: string;
  patientId?: string;
}

export interface IReferralRepository {
  create(referral: Referral): Promise<Referral>;
  findById(id: string): Promise<Referral | null>;
  update(referral: Referral): Promise<Referral>;
  list(filter?: ReferralFilter): Promise<Referral[]>;
  getTodayQueue(targetDate?: Date): Promise<Referral[]>;
  createContactAttempt(attempt: ContactAttempt): Promise<ContactAttempt>;
  getContactAttempts(referralId: string): Promise<ContactAttempt[]>;
  clear?(): Promise<void>;
}
