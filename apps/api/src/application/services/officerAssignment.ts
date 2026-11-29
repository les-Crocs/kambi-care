import { Referral } from "../../domain/referral.js";
import { ReferralStatus, ReferralPriority } from "../../domain/types.js";

// Statuses that still need a follow-up officer's action.
const OPEN: ReferralStatus[] = [
  ReferralStatus.NEW,
  ReferralStatus.CONTACT_ATTEMPTED,
  ReferralStatus.UNREACHABLE,
];

/**
 * Returns the officer with the fewest open referrals. Ties go to the officer
 * listed first, so the choice is deterministic. Returns undefined when there
 * are no officers, so the referral stays unowned rather than failing.
 */
export function chooseLeastLoadedOfficer(
  officerIds: string[],
  existing: Referral[]
): string | undefined {
  if (officerIds.length === 0) return undefined;
  const load = new Map<string, number>(officerIds.map((id) => [id, 0]));
  for (const r of existing) {
    if (r.assignedOfficerId && load.has(r.assignedOfficerId) && OPEN.includes(r.status)) {
      load.set(r.assignedOfficerId, (load.get(r.assignedOfficerId) ?? 0) + 1);
    }
  }
  let best = officerIds[0]!;
  for (const id of officerIds) {
    if ((load.get(id) ?? 0) < (load.get(best) ?? 0)) best = id;
  }
  return best;
}

/** Due date for the first follow-up: 7 days for urgent referrals, 14 otherwise. */
export function firstActionDueOn(priority: ReferralPriority, from: Date): Date {
  const days = priority === ReferralPriority.ROUTINE ? 14 : 7;
  return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
}
