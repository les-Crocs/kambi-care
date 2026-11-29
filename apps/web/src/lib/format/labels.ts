import type { BadgeTone } from "../../components/ui/Badge";
import type { ContactChannel, ContactOutcome, PreferredLanguage, ReferralPriority, ReferralStatus, Role } from "../api/contract";

/**
 * Staff-facing wording for backend enums. Unknown values (e.g. a status the
 * hospital adds later) fall back to a readable version of the raw value.
 */

export function humanize(value: string): string {
  const text = value.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const STATUS_LABELS: Record<ReferralStatus, string> = {
  NEW: "New",
  CONTACT_ATTEMPTED: "Contact attempted",
  BOOKED: "Booked",
  ATTENDED: "Attended",
  NO_SHOW: "No-show",
  ESCALATED: "Escalated",
  UNREACHABLE: "Unreachable",
  DECLINED: "Declined",
  CLOSED: "Closed",
};

const STATUS_TONES: Record<ReferralStatus, BadgeTone> = {
  NEW: "info",
  CONTACT_ATTEMPTED: "warning",
  BOOKED: "success",
  ATTENDED: "success",
  NO_SHOW: "danger",
  ESCALATED: "danger",
  UNREACHABLE: "danger",
  DECLINED: "neutral",
  CLOSED: "neutral",
};

export const statusLabel = (s: string) => STATUS_LABELS[s as ReferralStatus] ?? humanize(s);
export const statusTone = (s: string): BadgeTone => STATUS_TONES[s as ReferralStatus] ?? "neutral";

const PRIORITY_TONES: Record<ReferralPriority, BadgeTone> = {
  EMERGENCY: "danger",
  URGENT: "warning",
  ROUTINE: "neutral",
};

export const priorityLabel = (p: string) => humanize(p);
export const priorityTone = (p: string): BadgeTone => PRIORITY_TONES[p as ReferralPriority] ?? "neutral";

const OUTCOME_LABELS: Record<ContactOutcome, string> = {
  REACHED: "Reached",
  NO_ANSWER: "No answer",
  BUSY: "Line busy",
  WRONG_NUMBER: "Wrong number",
  DECLINED: "Declined follow-up",
  CALLBACK_REQUESTED: "Callback requested",
};

const OUTCOME_TONES: Record<ContactOutcome, BadgeTone> = {
  REACHED: "success",
  NO_ANSWER: "warning",
  BUSY: "warning",
  WRONG_NUMBER: "danger",
  DECLINED: "neutral",
  CALLBACK_REQUESTED: "info",
};

export const outcomeLabel = (o: string) => OUTCOME_LABELS[o as ContactOutcome] ?? humanize(o);
export const outcomeTone = (o: string): BadgeTone => OUTCOME_TONES[o as ContactOutcome] ?? "neutral";

const CHANNEL_LABELS: Record<ContactChannel, string> = { call: "Phone call", sms: "SMS" };
export const channelLabel = (c: string) => CHANNEL_LABELS[c as ContactChannel] ?? humanize(c);

const ROLE_LABELS: Record<Role, string> = {
  CAMP_COORDINATOR: "Camp coordinator",
  CLINICIAN: "Clinician",
  FRONT_DESK: "Front desk",
  FOLLOW_UP_OFFICER: "Follow-up officer",
  SUPERVISOR: "Supervisor",
};
export const roleLabel = (r: string) => ROLE_LABELS[r as Role] ?? humanize(r);

const LANGUAGE_LABELS: Record<PreferredLanguage, string> = { en: "English", sw: "Kiswahili" };
export const languageLabel = (l: string) => LANGUAGE_LABELS[l as PreferredLanguage] ?? l.toUpperCase();

/** Service lines are configuration: show them readably without hard-coding a list. */
export const serviceLineLabel = (s: string) => humanize(s);

/**
 * A suggested next step based on the referral's status. It's a prompt, not a
 * decision: staff decide (README). The API has no free-text "next action"
 * field; the due date is `nextActionDueOn`.
 */
const NEXT_STEPS: Partial<Record<ReferralStatus, string>> = {
  NEW: "Make first contact",
  CONTACT_ATTEMPTED: "Follow up and book an appointment",
  UNREACHABLE: "Retry contact or check the number",
  DECLINED: "Review and close if confirmed",
  BOOKED: "Confirm attendance after the appointment",
};
export const suggestedNextStep = (s: string): string | null => NEXT_STEPS[s as ReferralStatus] ?? null;

/** Owner display. Officer names need a user directory endpoint, which doesn't exist yet. */
export function ownerLabel(assignedOfficerId: string | undefined, currentUserId: string | undefined): string {
  if (!assignedOfficerId) return "Unowned";
  if (assignedOfficerId === currentUserId) return "You";
  return assignedOfficerId;
}
