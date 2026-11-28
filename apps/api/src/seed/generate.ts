import { ContactChannel, ContactOutcome, ReferralPriority, ReferralStatus } from "../domain/types.js";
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

// Shapes mirror the backend domain (apps/api/src/domain). Enum values come from domain/types.ts.

export interface Patient {
  id: string;
  patientNumber: string;
  firstName: string;
  lastName: string;
  phoneNumber: string; // fictional: unallocated +254 000 block
  age: number;
  gender: "M" | "F";
  preferredLanguage: "en" | "sw";
  consentToContact: boolean;
  createdAt: string;
}

export interface Camp {
  id: string;
  name: string;
  location: string;
  serviceLines: ServiceLine[];
  startDate: string; // YYYY-MM-DD, a one-day camp
  endDate: string;
  status: "COMPLETED";
  createdAt: string;
  county: string;
  facilityId: string;
  facilityName: string;
}

export interface Referral {
  id: string;
  patientId: string;
  campId: string;
  serviceLine: ServiceLine;
  reason: string;
  priority: ReferralPriority;
  status: ReferralStatus;
  assignedOfficerId: string | null;
  appointmentId: string | null;
  nextActionDueOn: string | null;
  createdAt: string;
}

export interface ContactAttempt {
  id: string;
  referralId: string;
  actorId: string;
  channel: ContactChannel;
  outcome: ContactOutcome;
  note: string;
  templateLanguage: "en" | "sw";
  nextActionDueOn: string | null;
  createdAt: string;
}

export interface AppointmentSlot {
  id: string;
  facilityId: string;
  facilityName: string;
  serviceLine: ServiceLine;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  bookedReferralId: string | null;
}

export interface SeedData {
  seed: number;
  generatedOn: string;
  staff: typeof STAFF;
  camps: Camp[];
  patients: Patient[];
  referrals: Referral[];
  contactAttempts: ContactAttempt[];
  slots: AppointmentSlot[];
}

export interface GenerateOptions {
  seed?: number;
  today?: string; // YYYY-MM-DD, fixed so output is reproducible
  referralCount?: number;
  campCount?: number;
}

// Internal journey stage. Each stage produces a contact history and booking that the
// backend's own rules turn into a status (see statusFor).
type Stage =
  | "UNOWNED" | "ASSIGNED" | "CALLBACK" | "CONTACTED" | "BOOKED" | "ATTENDED"
  | "CLOSED" | "NO_SHOW" | "CANCELLED" | "UNREACHABLE" | "DECLINED";

const STAGES: readonly [Stage, number][] = [
  ["UNOWNED", 0.12], ["ASSIGNED", 0.10], ["CALLBACK", 0.08], ["CONTACTED", 0.16],
  ["BOOKED", 0.14], ["ATTENDED", 0.08], ["CLOSED", 0.10], ["NO_SHOW", 0.05],
  ["CANCELLED", 0.03], ["UNREACHABLE", 0.10], ["DECLINED", 0.04],
];

const OPEN_STATUSES = new Set<ReferralStatus>([
  ReferralStatus.NEW,
  ReferralStatus.CONTACT_ATTEMPTED,
  ReferralStatus.UNREACHABLE,
]);

const MISS_OUTCOMES = [ContactOutcome.NO_ANSWER, ContactOutcome.BUSY, ContactOutcome.CALLBACK_REQUESTED] as const;

const NOTES: Record<ContactOutcome, readonly string[]> = {
  [ContactOutcome.REACHED]: ["Patient answered and confirmed details", "Spoke to patient, agreed to visit"],
  [ContactOutcome.NO_ANSWER]: ["No answer, will retry", "Phone rang out"],
  [ContactOutcome.BUSY]: ["Line busy, will retry later"],
  [ContactOutcome.WRONG_NUMBER]: ["Number belongs to someone else", "Wrong number recorded at camp"],
  [ContactOutcome.DECLINED]: ["Patient declined the referral"],
  [ContactOutcome.CALLBACK_REQUESTED]: ["Patient asked for a callback this afternoon", "Patient asked to be called later"],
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

// Mirrors the backend: a booked referral is BOOKED, attended ones ATTENDED or CLOSED,
// and contact outcomes move the referral the same way Referral.applyContactAttempt does.
function statusFor(stage: Stage, booked: boolean): ReferralStatus {
  switch (stage) {
    case "UNOWNED":
    case "ASSIGNED":
      return ReferralStatus.NEW;
    case "CALLBACK":
    case "CONTACTED":
    case "NO_SHOW":
      return ReferralStatus.CONTACT_ATTEMPTED;
    case "BOOKED":
      return booked ? ReferralStatus.BOOKED : ReferralStatus.CONTACT_ATTEMPTED;
    case "ATTENDED":
      return booked ? ReferralStatus.ATTENDED : ReferralStatus.CONTACT_ATTEMPTED;
    case "CLOSED":
      return booked ? ReferralStatus.CLOSED : ReferralStatus.CONTACT_ATTEMPTED;
    case "CANCELLED":
      return ReferralStatus.CLOSED;
    case "UNREACHABLE":
      return ReferralStatus.UNREACHABLE;
    case "DECLINED":
      return ReferralStatus.DECLINED;
  }
}

function outcomesFor(stage: Stage, rng: Rng): ContactOutcome[] {
  const misses = () => Array.from({ length: rng.int(0, 2) }, () => rng.pick(MISS_OUTCOMES));
  switch (stage) {
    case "UNOWNED":
    case "ASSIGNED":
      return [];
    case "CALLBACK":
      return [rng.pick([ContactOutcome.CALLBACK_REQUESTED, ContactOutcome.BUSY] as const)];
    case "UNREACHABLE":
      return Array.from({ length: 3 }, () =>
        rng.pick([ContactOutcome.NO_ANSWER, ContactOutcome.WRONG_NUMBER] as const)
      );
    case "DECLINED":
      return [...Array.from({ length: rng.int(0, 1) }, () => rng.pick(MISS_OUTCOMES)), ContactOutcome.DECLINED];
    default:
      return [...misses(), ContactOutcome.REACHED];
  }
}

type Level = "HIGH" | "MEDIUM" | "LOW";

function makeReading(line: ServiceLine, rng: Rng): { reason: string; level: Level } {
  switch (line) {
    case "DIABETES": {
      const glucose = Math.round((8 + rng.next() * 12) * 10) / 10;
      return { reason: `Random blood glucose ${glucose.toFixed(1)} mmol/L`, level: glucose >= 15 ? "HIGH" : "MEDIUM" };
    }
    case "HYPERTENSION": {
      const systolic = rng.int(150, 200);
      const diastolic = rng.int(92, 120);
      return { reason: `Blood pressure ${systolic}/${diastolic} mmHg`, level: systolic >= 180 ? "HIGH" : "MEDIUM" };
    }
    case "EYE": {
      const acuity = rng.pick(["6/12", "6/18", "6/24", "6/36", "6/60"]);
      return {
        reason: `Reduced vision, best corrected acuity ${acuity}`,
        level: acuity === "6/36" || acuity === "6/60" ? "HIGH" : "MEDIUM",
      };
    }
    case "FISTULA": {
      const urgent = rng.chance(0.4);
      return {
        reason: urgent
          ? "Continuous leakage; referred for urgent surgical review"
          : "Leakage on examination; referred for surgical review",
        level: urgent ? "HIGH" : "MEDIUM",
      };
    }
    default: {
      const option = rng.pick(LINE_REASONS[line] ?? []);
      return { reason: option.text, level: option.priority };
    }
  }
}

export function generateSeed(options: GenerateOptions = {}): SeedData {
  const seed = options.seed ?? 2026;
  const today = options.today ?? "2026-11-29";
  const referralCount = options.referralCount ?? 3000;
  const campCount = options.campCount ?? 40;
  const rng = createRng(seed);

  const officers = STAFF.filter((s) => s.role === "FOLLOW_UP_OFFICER");

  const camps: Camp[] = Array.from({ length: campCount }, (_, i) => {
    const county = rng.pick(COUNTIES);
    const place = rng.pick(county.places);
    const focus = rng.pick(SERVICE_LINES);
    const day = addDays(today, -rng.int(10, 150));
    return {
      id: `C-${pad(i + 1, 3)}`,
      name: `${place} ${SERVICE_LINE_LABEL[focus]} Camp`,
      location: `${place}, ${county.name}`,
      serviceLines: [focus],
      startDate: day,
      endDate: day,
      status: "COMPLETED",
      createdAt: `${day}T09:00:00+03:00`,
      county: county.name,
      facilityId: `fac-${place.toLowerCase().replace(/\s+/g, "-")}`,
      facilityName: `${place} Demo Health Centre`,
    };
  });

  const slots = new Map<string, AppointmentSlot>();
  const slotAt = (camp: Camp, line: ServiceLine, date: string, hour: number): AppointmentSlot => {
    const startTime = `${date}T${pad(hour, 2)}:00:00+03:00`;
    const key = `${camp.facilityId}|${line}|${startTime}`;
    let slot = slots.get(key);
    if (!slot) {
      slot = {
        id: `SL-${pad(slots.size + 1, 5)}`,
        facilityId: camp.facilityId,
        facilityName: camp.facilityName,
        serviceLine: line,
        startTime,
        endTime: `${date}T${pad(hour + 1, 2)}:00:00+03:00`,
        isBooked: false,
        bookedReferralId: null,
      };
      slots.set(key, slot);
    }
    return slot;
  };
  const findFreeSlot = (camp: Camp, line: ServiceLine, date: string): AppointmentSlot | null => {
    const start = rng.int(0, CLINIC_HOURS.length - 1);
    for (let k = 0; k < CLINIC_HOURS.length; k++) {
      const slot = slotAt(camp, line, date, CLINIC_HOURS[(start + k) % CLINIC_HOURS.length]!);
      if (!slot.isBooked) return slot;
    }
    return null;
  };

  const patients: Patient[] = [];
  const referrals: Referral[] = [];
  const contactAttempts: ContactAttempt[] = [];
  const usedPhones = new Set<string>();

  for (let i = 0; i < referralCount; i++) {
    const camp = rng.pick(camps);
    const serviceLine = camp.serviceLines[0]!;
    const profile = LINE_PROFILE[serviceLine];
    const gender: "M" | "F" = profile.sex === "ANY" ? (rng.chance(0.55) ? "F" : "M") : profile.sex;
    const phone = `+254 000 ${pad(100000 + i, 6)}`;
    if (usedPhones.has(phone)) throw new Error(`duplicate phone ${phone}`);
    usedPhones.add(phone);

    const patient: Patient = {
      id: `P-${pad(i + 1, 6)}`,
      patientNumber: `PN-${pad(i + 1, 6)}`,
      firstName: rng.pick(FIRST_NAMES[gender]),
      lastName: rng.pick(LAST_NAMES),
      phoneNumber: phone,
      age: rng.int(profile.minAge, profile.maxAge),
      gender,
      preferredLanguage: rng.chance(0.4) ? "sw" : "en",
      consentToContact: rng.chance(0.92),
      createdAt: camp.createdAt,
    };
    patients.push(patient);

    const referralId = `R-${pad(i + 1, 6)}`;
    const reading = makeReading(serviceLine, rng);
    const priority = reading.level === "HIGH" ? ReferralPriority.URGENT : ReferralPriority.ROUTINE;
    const dueOn = addDays(camp.startDate, priority === ReferralPriority.URGENT ? 7 : 14);

    const stage = pickWeighted(rng, STAGES);
    const owned = stage === "ASSIGNED" || (stage !== "UNOWNED" && rng.chance(0.94));
    const assignedOfficerId = owned ? rng.pick(officers).id : null;

    let lastDay = camp.startDate;
    outcomesFor(stage, rng).forEach((outcome, n) => {
      lastDay = earlier(addDays(lastDay, rng.int(1, 3)), today);
      const channel =
        outcome === ContactOutcome.REACHED || outcome === ContactOutcome.DECLINED
          ? ContactChannel.CALL
          : rng.pick([ContactChannel.CALL, ContactChannel.SMS] as const);
      contactAttempts.push({
        id: `A-${pad(i + 1, 6)}-${n + 1}`,
        referralId,
        actorId: assignedOfficerId ?? rng.pick(officers).id,
        channel,
        outcome,
        note: rng.pick(NOTES[outcome]),
        templateLanguage: patient.preferredLanguage,
        nextActionDueOn: null,
        createdAt: `${lastDay}T${pad(rng.int(8, 17), 2)}:00:00+03:00`,
      });
    });

    let appointmentId: string | null = null;
    if (stage === "BOOKED" || stage === "ATTENDED" || stage === "CLOSED") {
      const date =
        stage === "BOOKED"
          ? addDays(today, rng.int(1, 14))
          : earlier(addDays(lastDay, rng.int(1, 5)), addDays(today, -1));
      const slot = findFreeSlot(camp, serviceLine, date);
      if (slot) {
        slot.isBooked = true;
        slot.bookedReferralId = referralId;
        appointmentId = slot.id;
      }
    }

    const status = statusFor(stage, appointmentId !== null);
    referrals.push({
      id: referralId,
      patientId: patient.id,
      campId: camp.id,
      serviceLine,
      reason: reading.reason,
      priority,
      status,
      assignedOfficerId,
      appointmentId,
      nextActionDueOn: OPEN_STATUSES.has(status) ? dueOn : null,
      createdAt: camp.createdAt,
    });
  }

  // Free future slots at every camp facility, so booking has something to pick.
  for (const camp of camps) {
    for (let d = 1; d <= 14; d++) {
      for (const hour of CLINIC_HOURS) slotAt(camp, camp.serviceLines[0]!, addDays(today, d), hour);
    }
  }

  return {
    seed,
    generatedOn: today,
    staff: STAFF,
    camps,
    patients,
    referrals,
    contactAttempts,
    slots: [...slots.values()].sort((a, b) => (a.startTime < b.startTime ? -1 : a.startTime > b.startTime ? 1 : 0)),
  };
}
