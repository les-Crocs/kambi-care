import { describe, expect, it } from "vitest";
import { createAppInstance } from "../src/app.js";
import { loadDemoData } from "../src/seed/loadDemoData.js";

describe("demo data loader (in-memory)", () => {
  it("loads referrals, patients, camps, attempts and slots through the repository ports", async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();

    const summary = await loadDemoData(instance.repositories, { referralCount: 300, campCount: 12 });
    expect(summary).toEqual({ camps: 12, patients: 300, referrals: 300, contactAttempts: expect.any(Number), slots: expect.any(Number) });

    const referrals = await instance.repositories.referral.list();
    expect(referrals).toHaveLength(300);

    const queue = await instance.repositories.referral.getTodayQueue(new Date("2026-11-29T12:00:00+03:00"));
    expect(queue.length).toBeGreaterThan(0);
  });
});
