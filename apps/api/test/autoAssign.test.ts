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

describe("today's queue shows the owner's name", () => {
  it("includes the owner name for owned referrals and null for unowned ones", async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    await instance.repositories.patient.create({
      id: "P-Q", patientNumber: "PN-Q", firstName: "Queue", lastName: "Test",
      phoneNumber: "+254 000 999002", gender: "M", age: 50, preferredLanguage: "en",
      consentToContact: true, createdAt: new Date(),
    });
    const base = { patientId: "P-Q", campId: "C-Q", serviceLine: "HYPERTENSION", reason: "BP 180/110 mmHg", actorId: "usr-clinician-01", actorRole: Role.CLINICIAN };
    await instance.services.referral.createReferral({ ...base, id: "R-Q1" });
    await instance.services.referral.createReferral({ ...base, id: "R-Q2", assignedOfficerId: undefined });
    const queue = await instance.services.referral.getTodayQueue(new Date(Date.now() + 365 * DAY));
    const owned = queue.items.find((i) => i.referral.id === "R-Q1");
    expect(owned?.owner?.name).toBe("Grace Achieng");
    expect(queue.items.every((i) => i.owner === null || typeof i.owner.name === "string")).toBe(true);
  });
});

describe("contact attempts must leave a next step", () => {
  async function withReferral() {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    await instance.repositories.patient.create({
      id: "P-N", patientNumber: "PN-N", firstName: "Next", lastName: "Step",
      phoneNumber: "+254 000 999003", gender: "F", age: 60, preferredLanguage: "sw",
      consentToContact: true, createdAt: new Date(),
    });
    await instance.services.referral.createReferral({
      id: "R-N", patientId: "P-N", campId: "C-N", serviceLine: "EYE", reason: "Reduced vision",
      actorId: "usr-clinician-01", actorRole: Role.CLINICIAN,
    });
    return instance;
  }

  it("rejects an open outcome without a next call date", async () => {
    const instance = await withReferral();
    await expect(
      instance.services.referral.recordContactAttempt("R-N", "usr-supervisor-01", Role.SUPERVISOR, {
        channel: "call" as never,
        outcome: "NO_ANSWER" as never,
      })
    ).rejects.toThrow(/next call date is required/);
  });

  it("accepts an open outcome with a next call date", async () => {
    const instance = await withReferral();
    const { referral } = await instance.services.referral.recordContactAttempt("R-N", "usr-supervisor-01", Role.SUPERVISOR, {
      channel: "call" as never,
      outcome: "CALLBACK_REQUESTED" as never,
      nextActionDueOn: "2026-12-05",
    });
    expect(referral.nextActionDueOn).toBeDefined();
  });

  it("allows a declined referral without a next date", async () => {
    const instance = await withReferral();
    const { referral } = await instance.services.referral.recordContactAttempt("R-N", "usr-supervisor-01", Role.SUPERVISOR, {
      channel: "call" as never,
      outcome: "DECLINED" as never,
    });
    expect(referral.status).toBe("DECLINED");
  });
});

describe("outreach summary", () => {
  it("counts uncalled referrals, overdue ones and unowned open ones", async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();
    await instance.repositories.patient.create({
      id: "P-S", patientNumber: "PN-S", firstName: "Sum", lastName: "Mary",
      phoneNumber: "+254 000 999004", gender: "F", age: 45, preferredLanguage: "en",
      consentToContact: true, createdAt: new Date(),
    });
    const base = { patientId: "P-S", campId: "C-S", serviceLine: "DIABETES", reason: "glucose 16", actorId: "usr-clinician-01", actorRole: Role.CLINICIAN };
    await instance.services.referral.createReferral({ ...base, id: "R-S1" });
    await instance.services.referral.createReferral({ ...base, id: "R-S2", assignedOfficerId: undefined });
    await instance.services.referral.recordContactAttempt("R-S2", "usr-supervisor-01", Role.SUPERVISOR, {
      channel: "call" as never, outcome: "CALLBACK_REQUESTED" as never, nextActionDueOn: "2026-12-05",
    });
    const summary = await instance.services.referral.getOutreachSummary(new Date(Date.now() + 30 * DAY));
    expect(summary.openReferrals).toBe(2);
    expect(summary.uncalled).toBe(1);
    expect(summary.uncalledOverdue).toBe(1);
    expect(summary.unownedOpen).toBe(0);
  });
});
