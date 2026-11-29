import { describe, expect, it } from "vitest";
import { createAppInstance } from "../src/app.js";
import { Referral } from "../src/domain/referral.js";
import { ReferralPriority, ReferralStatus, Role } from "../src/domain/types.js";
import { chooseLeastLoadedOfficer, firstActionDueOn } from "../src/application/services/officerAssignment.js";

const DAY = 24 * 60 * 60 * 1000;

function open(officerId: string, status = ReferralStatus.NEW): Referral {
  return new Referral({
    id: Math.random().toString(36),
    patientId: "p",
    campId: "c",
    serviceLine: "DIABETES",
    reason: "r",
    assignedOfficerId: officerId,
    status,
  });
}

describe("chooseLeastLoadedOfficer", () => {
  it("returns undefined when there are no officers", () => {
    expect(chooseLeastLoadedOfficer([], [])).toBeUndefined();
  });

  it("picks the officer with fewer open referrals", () => {
    const existing = [open("A"), open("A"), open("B")];
    expect(chooseLeastLoadedOfficer(["A", "B"], existing)).toBe("B");
  });

  it("ignores referrals that are already booked, attended or closed", () => {
    const existing = [open("A", ReferralStatus.BOOKED), open("A", ReferralStatus.CLOSED), open("B")];
    expect(chooseLeastLoadedOfficer(["A", "B"], existing)).toBe("A");
  });
});

describe("firstActionDueOn", () => {
  const from = new Date("2026-11-29T00:00:00Z");
  it("gives urgent referrals 7 days and routine referrals 14", () => {
    expect(firstActionDueOn(ReferralPriority.URGENT, from).getTime() - from.getTime()).toBe(7 * DAY);
    expect(firstActionDueOn(ReferralPriority.ROUTINE, from).getTime() - from.getTime()).toBe(14 * DAY);
  });
});

describe("auto-assign at referral creation", () => {
  async function setup() {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    await instance.repositories.patient.create({
      id: "P-1",
      patientNumber: "PN-1",
      firstName: "Test",
      lastName: "Patient",
      phoneNumber: "+254 000 999001",
      gender: "F",
      age: 40,
      preferredLanguage: "en",
      consentToContact: true,
      createdAt: new Date(),
    });
    let n = 0;
    const create = (extra: Record<string, unknown> = {}) =>
      instance.services.referral.createReferral({
        id: `R-${++n}`,
        patientId: "P-1",
        campId: "C-1",
        serviceLine: "DIABETES",
        reason: "Random blood glucose 14.0 mmol/L",
        actorId: "usr-clinician-01",
        actorRole: Role.CLINICIAN,
        ...extra,
      });
    return { instance, create };
  }

  it("assigns an unowned camp referral to an active follow-up officer with a due date", async () => {
    const { create } = await setup();
    const r = await create();
    expect(["usr-officer-01", "usr-officer-02"]).toContain(r.assignedOfficerId);
    expect(r.nextActionDueOn).toBeDefined();
  });

  it("spreads referrals evenly across officers", async () => {
    const { create } = await setup();
    const owners: string[] = [];
    for (let i = 0; i < 4; i++) owners.push((await create()).assignedOfficerId!);
    const counts = owners.reduce<Record<string, number>>((acc, id) => ({ ...acc, [id]: (acc[id] ?? 0) + 1 }), {});
    expect(counts["usr-officer-01"]).toBe(2);
    expect(counts["usr-officer-02"]).toBe(2);
  });

  it("respects an explicit owner", async () => {
    const { create } = await setup();
    const r = await create({ assignedOfficerId: "usr-officer-02" });
    expect(r.assignedOfficerId).toBe("usr-officer-02");
  });

  it("gives an urgent referral a 7-day first action", async () => {
    const { create } = await setup();
    const before = Date.now();
    const r = await create({ priority: ReferralPriority.URGENT });
    const days = (r.nextActionDueOn!.getTime() - before) / DAY;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThan(7.1);
  });
});
