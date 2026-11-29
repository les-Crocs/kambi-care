import type { Referral, ReferralStatus, Role, SessionUser } from "../api/contract";

/**
 * Role rules from docs/architecture/security.md §2–3, used to show or hide
 * actions. The backend enforces them too; this only stops staff being offered
 * an action that would be refused.
 */

const CAN_RECORD_CONTACT: Role[] = ["CAMP_COORDINATOR", "FOLLOW_UP_OFFICER", "SUPERVISOR"];
const CAN_BOOK: Role[] = ["CAMP_COORDINATOR", "FRONT_DESK", "FOLLOW_UP_OFFICER", "SUPERVISOR"];
const CAN_UPDATE_STATUS: Role[] = ["CAMP_COORDINATOR", "CLINICIAN", "FRONT_DESK", "FOLLOW_UP_OFFICER", "SUPERVISOR"];
const CAN_CREATE_REFERRAL: Role[] = ["CAMP_COORDINATOR", "CLINICIAN", "SUPERVISOR"];
const CAN_CREATE_CAMP: Role[] = ["CAMP_COORDINATOR", "SUPERVISOR"];
const CAN_VIEW_AUDIT: Role[] = ["CAMP_COORDINATOR", "SUPERVISOR"];
const CAN_VIEW_INSIGHTS: Role[] = ["CAMP_COORDINATOR", "SUPERVISOR"];

/** Statuses after which the backend refuses new contact attempts. */
const CONTACT_LOCKED: ReferralStatus[] = ["CLOSED", "ATTENDED"];

export type Permission = { allowed: true } | { allowed: false; reason: string };

const ok: Permission = { allowed: true };
const deny = (reason: string): Permission => ({ allowed: false, reason });

/** Follow-up officers may only act on referrals that are theirs or unassigned (§3). */
function ownershipCheck(user: SessionUser, referral: Referral): Permission {
  if (user.role === "FOLLOW_UP_OFFICER" && referral.assignedOfficerId && referral.assignedOfficerId !== user.userId) {
    return deny("This referral is assigned to another officer. Only the assigned officer or a supervisor can act on it.");
  }
  return ok;
}

export function canRecordContact(user: SessionUser, referral: Referral): Permission {
  if (!CAN_RECORD_CONTACT.includes(user.role)) {
    return deny("Your role can view this referral but cannot record contact attempts.");
  }
  if (CONTACT_LOCKED.includes(referral.status)) {
    return deny(`Contact attempts can't be recorded for a referral that is ${referral.status.toLowerCase()}.`);
  }
  return ownershipCheck(user, referral);
}

export function canBook(user: SessionUser, referral: Referral): Permission {
  if (!CAN_BOOK.includes(user.role)) return deny("Your role cannot book appointments.");
  if (referral.status === "CLOSED") return deny("Closed referrals can't be booked.");
  return ownershipCheck(user, referral);
}

export function canUpdateStatus(user: SessionUser, referral: Referral): Permission {
  if (!CAN_UPDATE_STATUS.includes(user.role)) return deny("Your role cannot change referral status.");
  return ownershipCheck(user, referral);
}

export const canCreateReferral = (role: Role) => CAN_CREATE_REFERRAL.includes(role);
export const canCreateCamp = (role: Role) => CAN_CREATE_CAMP.includes(role);
export const canViewAudit = (role: Role) => CAN_VIEW_AUDIT.includes(role);
export const canViewInsights = (role: Role) => CAN_VIEW_INSIGHTS.includes(role);
