import { describe, expect, it } from "vitest";
import { ContactChannel, ContactOutcome, ReferralPriority, ReferralStatus } from "../src/domain/types.js";
import { generateSeed } from "../src/seed/generate.js";
import { LINE_PROFILE, SERVICE_LINES, STAFF } from "../src/seed/reference.js";

const TODAY = "2026-11-29";
const data = generateSeed({ seed: 2026, today: TODAY, referralCount: 3000 });
const staffIds = new Set(STAFF.map((s) => s.id));

describe("seed data matches the backend domain", () => {
  it("generates the requested number of referrals and patients", () => {
    expect(data.referrals).toHaveLength(3000);
    expect(data.patients).toHaveLength(3000);
  });

  it("is reproducible for the same seed", () => {
    const again = generateSeed({ seed: 2026, today: TODAY, referralCount: 3000 });
    expect(JSON.stringify(again)).toBe(JSON.stringify(data));
  });

  it("uses only backend enum values", () => {
    const statuses = new Set<string>(Object.values(ReferralStatus));
    const priorities = new Set<string>(Object.values(ReferralPriority));
    const outcomes = new Set<string>(Object.values(ContactOutcome));
    const channels = new Set<string>(Object.values(ContactChannel));
    for (const r of data.referrals) {
      expect(statuses.has(r.status)).toBe(true);
      expect(priorities.has(r.priority)).toBe(true);
    }
    for (const a of data.contactAttempts) {
      expect(outcomes.has(a.outcome)).toBe(true);
      expect(channels.has(a.channel)).toBe(true);
    }
  });

  it("uses fictional phone numbers from the unallocated +254 000 block", () => {
    for (const p of data.patients) expect(p.phoneNumber).toMatch(/^\+254 000 \d{6}$/);
    expect(new Set(data.patients.map((p) => p.phoneNumber)).size).toBe(data.patients.length);
  });

  it("keeps ids unique", () => {
    expect(new Set(data.referrals.map((r) => r.id)).size).toBe(data.referrals.length);
    expect(new Set(data.slots.map((s) => s.id)).size).toBe(data.slots.length);
  });

  it("only assigns real backend follow-up officers", () => {
    const officers = new Set(STAFF.filter((s) => s.role === "FOLLOW_UP_OFFICER").map((s) => s.id));
    for (const r of data.referrals) {
      if (r.assignedOfficerId !== null) expect(officers.has(r.assignedOfficerId)).toBe(true);
    }
    for (const a of data.contactAttempts) expect(staffIds.has(a.actorId)).toBe(true);
  });

  it("keeps status consistent with booking and the next-action date", () => {
    const slots = new Map(data.slots.map((s) => [s.id, s]));
    for (const r of data.referrals) {
      if (r.status === ReferralStatus.NEW) {
        expect(r.appointmentId).toBeNull();
        expect(data.contactAttempts.some((a) => a.referralId === r.id)).toBe(false);
      }
      if (r.status === ReferralStatus.BOOKED) {
        expect(r.appointmentId).not.toBeNull();
        expect(slots.get(r.appointmentId!)!.startTime > `${TODAY}T23`).toBe(true);
        expect(r.nextActionDueOn).toBeNull();
      }
      if (r.status === ReferralStatus.ATTENDED || r.status === ReferralStatus.CLOSED) {
        if (r.appointmentId) expect(slots.get(r.appointmentId)!.startTime < TODAY).toBe(true);
      }
      if (r.status === ReferralStatus.ATTENDED) expect(r.appointmentId).not.toBeNull();
      if (r.appointmentId) expect(slots.get(r.appointmentId)!.isBooked).toBe(true);
    }
  });

  it("never dates anything after today or before the camp", () => {
    const camps = new Map(data.camps.map((c) => [c.id, c]));
    for (const r of data.referrals) {
      const camp = camps.get(r.campId)!;
      expect(r.createdAt.slice(0, 10)).toBe(camp.startDate);
      if (r.nextActionDueOn) expect(r.nextActionDueOn >= camp.startDate).toBe(true);
    }
    for (const a of data.contactAttempts) {
      expect(a.createdAt.slice(0, 10) <= TODAY).toBe(true);
    }
  });

  it("gives every referral its camp's single service line", () => {
    const camps = new Map(data.camps.map((c) => [c.id, c]));
    for (const r of data.referrals) expect(r.serviceLine).toBe(camps.get(r.campId)!.serviceLines[0]);
  });

  it("covers every service line, both languages, unowned and overdue-able referrals", () => {
    expect(new Set(data.referrals.map((r) => r.serviceLine))).toEqual(new Set(SERVICE_LINES));
    expect(data.patients.some((p) => p.preferredLanguage === "sw")).toBe(true);
    expect(data.referrals.some((r) => r.assignedOfficerId === null)).toBe(true);
    expect(data.referrals.some((r) => r.nextActionDueOn !== null)).toBe(true);
  });

  it("respects each service line's gender and age profile", () => {
    const byId = new Map(data.patients.map((p) => [p.id, p]));
    for (const r of data.referrals) {
      const p = byId.get(r.patientId)!;
      const profile = LINE_PROFILE[r.serviceLine as keyof typeof LINE_PROFILE];
      if (profile.sex !== "ANY") expect(p.gender).toBe(profile.sex);
      expect(p.age).toBeGreaterThanOrEqual(profile.minAge);
      expect(p.age).toBeLessThanOrEqual(profile.maxAge);
    }
  });
});
