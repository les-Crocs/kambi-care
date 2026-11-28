import { createRng, type Rng } from "./random.js";
import {
  CLINIC_HOURS,
  COUNTIES,
  FIRST_NAMES,
  LAST_NAMES,
  LINE_PROFILE,
  LINE_REASONS,
  SERVICE_LINE_LABEL,
  SERVICE_LINES,
  STAFF,
  type ServiceLine,
} from "./reference.js";

export type Priority = "HIGH" | "MEDIUM" | "LOW";
export type ReferralStatus =
  | "NEW" | "ASSIGNED" | "CONTACT_ATTEMPTED" | "CONTACTED" | "BOOKED" | "ATTENDED"
  | "COMPLETED" | "NO_SHOW" | "CANCELLED" | "UNREACHABLE" | "DECLINED" | "ESCALATED";
export type AttemptOutcome = "REACHED" | "NO_ANSWER" | "WRONG_NUMBER" | "SWITCHED_OFF" | "CALLBACK_REQUESTED";

export interface Patient {
  id: string;
  fullName: string;
  sex: "F" | "M";
  ageYears: number;
  county: string;
  phone: string; // fictional: unallocated +254 000 block
  language: "en" | "sw";
}

export interface Camp {
  id: string;
  name: string;
  county: string;
  facility: string;
  focus: ServiceLine;
  heldOn: string; // YYYY-MM-DD
}

export interface ContactAttempt {
  id: string;
  channel: "CALL" | "SMS";
  outcome: AttemptOutcome;
  at: string; // YYYY-MM-DDTHH:00, Nairobi local time
  staffId: string;
  note: string;
}

export interface Booking {
  slotId: string;
  facility: string;
  at: string;
  attended: boolean | null;
}

export interface Referral {
  id: string;
  patientId: string;
  campId: string;
  serviceLine: ServiceLine;
  reason: string;
  priority: Priority;
  status: ReferralStatus;
  referredOn: string;
  dueOn: string;
  ownerId: string | null;
  nextAction: string | null;
  contactAttempts: ContactAttempt[];
  booking: Booking | null;
}

export interface Slot {
  id: string;
  facility: string;
  at: string;
  booked: boolean;
}

export interface SeedData {
  seed: number;
  generatedOn: string;
  staff: typeof STAFF;
  camps: Camp[];
  patients: Patient[];
  referrals: Referral[];
  slots: Slot[];
}

export interface GenerateOptions {
  seed?: number;
  today?: string; // YYYY-MM-DD, fixed so output is reproducible
  referralCount?: number;
  campCount?: number;
}

// Share of referrals at each stage. Sums to 1.
const STAGES: readonly [ReferralStatus, number][] = [
  ["NEW", 0.12], ["ASSIGNED", 0.10], ["CONTACT_ATTEMPTED", 0.10], ["CONTACTED", 0.12],
  ["BOOKED", 0.14], ["ATTENDED", 0.08], ["COMPLETED", 0.10], ["NO_SHOW", 0.05],
  ["CANCELLED", 0.03], ["UNREACHABLE", 0.08], ["DECLINED", 0.04], ["ESCALATED", 0.04],
];

const NEXT_ACTION: Record<ReferralStatus, string | null> = {
  NEW: "Assign an owner",
  ASSIGNED: "Call patient",
  CONTACT_ATTEMPTED: "Retry contact",
  CONTACTED: "Offer a clinic slot",
  BOOKED: "Remind patient of appointment",
  ATTENDED: "Record clinic outcome",
  COMPLETED: null,
  NO_SHOW: "Call to rebook",
  CANCELLED: null,
  UNREACHABLE: "Escalate to supervisor",
  DECLINED: null,
  ESCALATED: "Supervisor review",
};

const pad = (n: number, width: number) => String(n).padStart(width, "0");

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const earlier = (a: string, b: string) => (a < b ? a : b);

function pickWeighted<T>(rng: Rng, weighted: readonly [T, number][]): T {
  let roll = rng.next();
  for (const [value, weight] of weighted) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return weighted[weighted.length - 1]![0];
}

function makeReading(line: ServiceLine, rng: Rng): { reason: string; priority: Priority } {
  switch (line) {
    case "DIABETES": {
      const glucose = Math.round((8 + rng.next() * 12) * 10) / 10;
      return {
        reason: `Random blood glucose ${glucose.toFixed(1)} mmol/L`,
        priority: glucose >= 15 ? "HIGH" : "MEDIUM",
      };
    }
    case "HYPERTENSION": {
      const systolic = rng.int(150, 200);
      const diastolic = rng.int(92, 120);
      return {
        reason: `Blood pressure ${systolic}/${diastolic} mmHg`,
        priority: systolic >= 180 ? "HIGH" : "MEDIUM",
      };
    }
    case "EYE": {
      const acuity = rng.pick(["6/12", "6/18", "6/24", "6/36", "6/60"]);
      return {
        reason: `Reduced vision, best corrected acuity ${acuity}`,
        priority: acuity === "6/36" || acuity === "6/60" ? "HIGH" : "MEDIUM",
      };
    }
    case "FISTULA": {
      const urgent = rng.chance(0.4);
      return {
        reason: urgent
          ? "Continuous leakage; referred for urgent surgical review"
          : "Leakage on examination; referred for surgical review",
        priority: urgent ? "HIGH" : "MEDIUM",
      };
    }
    default: {
      const option = rng.pick(LINE_REASONS[line] ?? []);
      return { reason: option.text, priority: option.priority };
    }
  }
}

// Outcome sequence per stage. Used to build contact attempts that match the stage.
function outcomesFor(stage: ReferralStatus, rng: Rng): AttemptOutcome[] {
  switch (stage) {
    case "NEW":
    case "ASSIGNED":
      return [];
    case "CONTACT_ATTEMPTED":
      return Array.from({ length: rng.int(1, 2) }, () => rng.pick(["NO_ANSWER", "CALLBACK_REQUESTED"] as const));
    case "UNREACHABLE":
    case "ESCALATED":
      return Array.from({ length: 3 }, () => rng.pick(["NO_ANSWER", "SWITCHED_OFF", "WRONG_NUMBER"] as const));
    default: {
      // Reached on the final attempt, after one or two misses.
      const misses = Array.from({ length: rng.int(0, 2) }, () => rng.pick(["NO_ANSWER", "CALLBACK_REQUESTED"] as const));
      return [...misses, "REACHED"];
    }
  }
}

const NOTES: Record<AttemptOutcome, readonly string[]> = {
  REACHED: ["Patient answered, confirmed details", "Spoke to patient, agreed to visit", "Patient reached in Kiswahili"],
  NO_ANSWER: ["No answer, will retry", "Phone rang out", "Voicemail not set up"],
  WRONG_NUMBER: ["Number belongs to someone else", "Wrong number recorded at camp"],
  SWITCHED_OFF: ["Phone switched off", "Line not reachable"],
  CALLBACK_REQUESTED: ["Patient asked for a callback this afternoon", "Patient busy, asked to call later"],
};

export function generateSeed(options: GenerateOptions = {}): SeedData {
  const seed = options.seed ?? 2026;
  const today = options.today ?? "2026-11-29";
  const referralCount = options.referralCount ?? 3000;
  const campCount = options.campCount ?? 40;
  const rng = createRng(seed);

  const followUpStaff = STAFF.filter((s) => s.role === "FOLLOW_UP_OFFICER" || s.role === "FRONT_DESK");

  const camps: Camp[] = Array.from({ length: campCount }, (_, i) => {
    const county = rng.pick(COUNTIES);
    const place = rng.pick(county.places);
    const focus = rng.pick(SERVICE_LINES);
    return {
      id: `C-${pad(i + 1, 3)}`,
      name: `${place} ${SERVICE_LINE_LABEL[focus]} Camp`,
      county: county.name,
      facility: `${place} Demo Health Centre`,
      focus,
      heldOn: addDays(today, -rng.int(10, 150)),
    };
  });

  const slots = new Map<string, Slot>();
  const slotFor = (facility: string, date: string, hour: number): Slot => {
    const at = `${date}T${pad(hour, 2)}:00`;
    const key = `${facility}|${at}`;
    let slot = slots.get(key);
    if (!slot) {
      slot = { id: `SL-${pad(slots.size + 1, 5)}`, facility, at, booked: false };
      slots.set(key, slot);
    }
    return slot;
  };

  const patients: Patient[] = [];
  const referrals: Referral[] = [];
  const usedPhones = new Set<string>();

  for (let i = 0; i < referralCount; i++) {
    const camp = rng.pick(camps);
    // A camp runs one service on one day, so every referral from it takes the camp's focus.
    const serviceLine: ServiceLine = camp.focus;

    // Patient
    const profile = LINE_PROFILE[serviceLine];
    const sex: "F" | "M" = profile.sex === "ANY" ? (rng.chance(0.55) ? "F" : "M") : profile.sex;
    const ageYears = rng.int(profile.minAge, profile.maxAge);
    const phone = `+254 000 ${pad(100000 + i, 6)}`; // unallocated block: not a real number
    if (usedPhones.has(phone)) throw new Error(`duplicate phone ${phone}`);
    usedPhones.add(phone);
    const patient: Patient = {
      id: `P-${pad(i + 1, 6)}`,
      fullName: `${rng.pick(FIRST_NAMES[sex])} ${rng.pick(LAST_NAMES)}`,
      sex,
      ageYears,
      county: camp.county,
      phone,
      language: rng.chance(0.4) ? "sw" : "en",
    };
    patients.push(patient);

    // Clinical reason and priority
    const reading = makeReading(serviceLine, rng);
    const priority: Priority =
      reading.priority === "MEDIUM" && rng.chance(0.15) ? "LOW" : reading.priority;

    const referredOn = camp.heldOn;
    const dueOn = addDays(referredOn, priority === "HIGH" ? 7 : 14);

    // Stage drives status, attempts and booking, so the record is internally consistent.
    const stage = pickWeighted(rng, STAGES);
    const outcomes = outcomesFor(stage, rng);
    const isDeclined = stage === "DECLINED";
    const status: ReferralStatus = stage;

    // Owner: new referrals are unowned; a few owned ones are left unowned on purpose.
    const ownerId =
      stage === "NEW" || rng.chance(0.06) ? null : rng.pick(followUpStaff).id;

    // Contact attempts
    let lastDay = referredOn;
    const contactAttempts: ContactAttempt[] = outcomes.map((outcome, n) => {
      lastDay = earlier(addDays(lastDay, rng.int(1, 3)), today);
      const hour = rng.int(8, 17);
      const channel: "CALL" | "SMS" = outcome === "REACHED" ? "CALL" : rng.pick(["CALL", "SMS"] as const);
      return {
        id: `A-${pad(i + 1, 6)}-${n + 1}`,
        channel,
        outcome,
        at: `${lastDay}T${pad(hour, 2)}:00`,
        staffId: ownerId ?? rng.pick(followUpStaff).id,
        note: rng.pick(NOTES[outcome]),
      };
    });
    if (isDeclined && contactAttempts.length) {
      contactAttempts[contactAttempts.length - 1]!.note = "Patient reached, declined referral";
    }

    // Booking
    let booking: Booking | null = null;
    const bookedStages = ["BOOKED", "ATTENDED", "COMPLETED", "NO_SHOW"] as const;
    if ((bookedStages as readonly string[]).includes(stage)) {
      const day =
        stage === "BOOKED"
          ? addDays(today, rng.int(1, 14))
          : earlier(addDays(lastDay, rng.int(1, 5)), addDays(today, -1));
      const slot = slotFor(camp.facility, day, rng.pick(CLINIC_HOURS));
      slot.booked = true;
      booking = {
        slotId: slot.id,
        facility: camp.facility,
        at: slot.at,
        attended: stage === "BOOKED" ? null : stage !== "NO_SHOW",
      };
    }

    referrals.push({
      id: `R-${pad(i + 1, 6)}`,
      patientId: patient.id,
      campId: camp.id,
      serviceLine,
      reason: reading.reason,
      priority,
      status,
      referredOn,
      dueOn,
      ownerId,
      nextAction: NEXT_ACTION[status],
      contactAttempts,
      booking,
    });
  }

  // Free future slots at every camp facility, so booking requests have something to pick.
  for (const camp of camps) {
    for (let d = 1; d <= 14; d++) {
      for (const hour of CLINIC_HOURS) slotFor(camp.facility, addDays(today, d), hour);
    }
  }

  return {
    seed,
    generatedOn: today,
    staff: STAFF,
    camps,
    patients,
    referrals,
    slots: [...slots.values()].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)),
  };
}
