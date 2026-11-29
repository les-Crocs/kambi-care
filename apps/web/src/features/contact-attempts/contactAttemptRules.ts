import type { ContactChannel, ContactOutcome, PreferredLanguage, RecordContactAttemptRequest } from "../../lib/api/contract";
import { CONTACT_CHANNELS, CONTACT_OUTCOMES, PREFERRED_LANGUAGES } from "../../lib/api/contract";
import { toDateInputValue } from "../../lib/format/dates";

/**
 * Outcomes where the patient was NOT reached. Business rule (Track 2 brief):
 * a next action is required. CALLBACK_REQUESTED is included because a callback
 * with no date would be lost. REACHED is included because the backend requires
 * a next call date for every open contact attempt unless the patient declined.
 * The backend enforces this rule (NEXT_ACTION_REQUIRED).
 */
export const OUTCOMES_REQUIRING_NEXT_ACTION: ReadonlySet<ContactOutcome> = new Set<ContactOutcome>([
  "NO_ANSWER",
  "BUSY",
  "WRONG_NUMBER",
  "CALLBACK_REQUESTED",
  "REACHED",
]);

export const NOTE_MAX_LENGTH = 500;

export interface ContactAttemptFormValues {
  channel: ContactChannel | "";
  outcome: ContactOutcome | "";
  nextActionDueOn: string; // YYYY-MM-DD or ""
  note: string;
  /** Language of the SMS or call. Defaults to the patient's preferred language (A-26). */
  templateLanguage: PreferredLanguage;
}

export type ContactAttemptErrors = Partial<Record<keyof ContactAttemptFormValues, string>>;

export function emptyContactAttempt(language: PreferredLanguage = "en"): ContactAttemptFormValues {
  return { channel: "call", outcome: "", nextActionDueOn: "", note: "", templateLanguage: language };
}

export function requiresNextAction(outcome: ContactAttemptFormValues["outcome"]): boolean {
  return outcome !== "" && OUTCOMES_REQUIRING_NEXT_ACTION.has(outcome);
}

export function validateContactAttempt(values: ContactAttemptFormValues, today: Date = new Date()): ContactAttemptErrors {
  const errors: ContactAttemptErrors = {};

  if (!values.channel || !CONTACT_CHANNELS.includes(values.channel)) errors.channel = "Choose how you contacted the patient.";
  if (!values.outcome || !CONTACT_OUTCOMES.includes(values.outcome)) errors.outcome = "Choose the outcome of this attempt.";

  if (requiresNextAction(values.outcome) && !values.nextActionDueOn) {
    errors.nextActionDueOn = "Set when the next action is due.";
  } else if (values.nextActionDueOn) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.nextActionDueOn) || Number.isNaN(Date.parse(values.nextActionDueOn))) {
      errors.nextActionDueOn = "Enter a valid date.";
    } else if (values.nextActionDueOn < toDateInputValue(today)) {
      errors.nextActionDueOn = "The next action can't be due in the past.";
    }
  }

  if (!PREFERRED_LANGUAGES.includes(values.templateLanguage)) errors.templateLanguage = "Choose the language used.";

  if (values.note.length > NOTE_MAX_LENGTH) errors.note = `Keep the note under ${NOTE_MAX_LENGTH} characters.`;

  return errors;
}

/** Turns valid form values into the request body (only call after validation passes). */
export function toContactAttemptRequest(values: ContactAttemptFormValues): RecordContactAttemptRequest {
  return {
    channel: values.channel as ContactChannel,
    outcome: values.outcome as ContactOutcome,
    note: values.note.trim() || undefined,
    nextActionDueOn: values.nextActionDueOn || undefined,
    templateLanguage: values.templateLanguage,
  };
}
