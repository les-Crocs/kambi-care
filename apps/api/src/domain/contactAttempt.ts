import { ContactChannel, ContactOutcome, PreferredLanguage } from "./types.js";

export interface ContactAttempt {
  id: string;
  referralId: string;
  actorId: string;
  channel: ContactChannel;
  outcome: ContactOutcome;
  note?: string;
  templateLanguage?: PreferredLanguage;
  nextActionDueOn?: Date;
  createdAt: Date;
}
