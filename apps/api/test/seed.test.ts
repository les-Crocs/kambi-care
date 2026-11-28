import { describe, expect, it } from "vitest";
import { generateSeed } from "../src/seed/generate.js";
import { LINE_PROFILE, SERVICE_LINES } from "../src/seed/reference.js";

const TODAY = "2026-11-29";
const data = generateSeed({ seed: 2026, today: TODAY, referralCount: 3000 });

describe("seed data", () => {
  it("generates the requested number of referrals and matching patients", () => {
    expect(data.referrals).toHaveLength(3000);
    expect(data.patients).toHaveLength(3000);
  });

  it("is reproducible for the same seed", () => {
    const again = generateSeed({ seed: 2026, today: TODAY, referralCount: 3000 });
    expect(JSON.stringify(again)).toBe(JSON.stringify(data));
  });

  it("uses only fictional phone numbers from the unallocated +254 000 block", () => {
    for (const p of data.patients) {
      expect(p.phone).toMatch(/^\+254 000 \d{6}$/);
    }
    expect(new Set(data.patients.map((p) => p.phone)).size).toBe(data.patients.length);
  });

  it("keeps ids unique", () => {
    expect(new Set(data.referrals.map((r) => r.id)).size).toBe(data.referrals.length);
    expect(new Set(data.slots.map((s) => s.id)).size).toBe(data.slots.length);
  });

  it("keeps status consistent with booking and attendance", () => {
    for (const r of data.referrals) {
      if (r.status === "NEW") {
        expect(r.ownerId).toBeNull();
        expect(r.contactAttempts).toHaveLength(0);
      }
      if (r.status === "BOOKED") {
        expect(r.booking).not.toBeNull();
        expect(r.booking!.at > `${TODAY}T23`).toBe(true);
      }
      if (r.status === "ATTENDED" || r.status === "COMPLETED") {
        expect(r.booking?.attended).toBe(true);
      }
      if (r.status === "NO_SHOW") {
        expect(r.booking?.attended).toBe(false);
      }
    }
  });

  it("never dates anything after today or before the referral", () => {
    for (const r of data.referrals) {
      expect(r.dueOn >= r.referredOn).toBe(true);
      for (const a of r.contactAttempts) {
        expect(a.at.slice(0, 10) <= TODAY).toBe(true);
        expect(a.at.slice(0, 10) >= r.referredOn).toBe(true);
      }
    }
  });

  it("covers every service line, both languages and some unowned referrals", () => {
    const lines = new Set(data.referrals.map((r) => r.serviceLine));
    expect(lines).toEqual(new Set(SERVICE_LINES));
    expect(data.patients.some((p) => p.language === "sw")).toBe(true);
    expect(data.referrals.some((r) => r.ownerId === null && r.status !== "NEW")).toBe(true);
  });

  it("gives every referral its camp's focus service on the camp's single day", () => {
    const camps = new Map(data.camps.map((c) => [c.id, c]));
    for (const r of data.referrals) {
      const camp = camps.get(r.campId)!;
      expect(r.serviceLine).toBe(camp.focus);
      expect(r.referredOn).toBe(camp.heldOn);
    }
  });

  it("respects each service line's sex and age profile", () => {
    const byId = new Map(data.patients.map((p) => [p.id, p]));
    for (const r of data.referrals) {
      const p = byId.get(r.patientId)!;
      const profile = LINE_PROFILE[r.serviceLine];
      if (profile.sex !== "ANY") expect(p.sex).toBe(profile.sex);
      expect(p.ageYears).toBeGreaterThanOrEqual(profile.minAge);
      expect(p.ageYears).toBeLessThanOrEqual(profile.maxAge);
    }
  });
});
