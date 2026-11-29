import { describe, expect, it } from "vitest";
import { createAppInstance } from "../src/app.js";
import { loadDemoData } from "../src/seed/loadDemoData.js";

describe("Queue verification with demo data (Issue #14)", () => {
  it("verifies count, priority sorting (EMERGENCY > URGENT > ROUTINE) and overdue indicators", async () => {
    const instance = createAppInstance({ storageMode: "in-memory" });
    await instance.init();

    // Load full demo dataset as loaded when DEMO_DATA=1
    await loadDemoData(instance.repositories);

    const targetDate = new Date("2026-11-29T12:00:00+03:00");
    const queueResult = await instance.services.referral.getTodayQueue(targetDate);

    // 1. Verify count
    expect(queueResult.count).toBeGreaterThan(0);
    expect(queueResult.items).toHaveLength(queueResult.count);

    // 2. Verify priority sorting: EMERGENCY comes before URGENT, which comes before ROUTINE
    const priorityWeight: Record<string, number> = {
      EMERGENCY: 1,
      URGENT: 2,
      ROUTINE: 3,
    };

    for (let i = 0; i < queueResult.items.length - 1; i++) {
      const current = queueResult.items[i];
      const next = queueResult.items[i + 1];
      const currentWeight = priorityWeight[current.referral.priority] ?? 99;
      const nextWeight = priorityWeight[next.referral.priority] ?? 99;

      expect(currentWeight).toBeLessThanOrEqual(nextWeight);
    }

    // 3. Verify overdue indicators
    const overdueItems = queueResult.items.filter((item) => item.isOverdue);
    expect(overdueItems.length).toBeGreaterThan(0);

    for (const item of overdueItems) {
      // Overdue items must either have nextActionDueOn before targetDate or exceeded priority SLA
      const isPastDue = item.referral.nextActionDueOn
        ? new Date(item.referral.nextActionDueOn).getTime() < targetDate.getTime()
        : true;
      expect(isPastDue || item.referral.isOverdue(targetDate)).toBe(true);
    }
  });
});
