import { describe, expect, it } from "vitest";
import { officer, queueItems } from "../../test/fixtures";
import { countByView, filterQueue, serviceLinesIn } from "./queueFilters";

const base = { view: "ALL" as const, serviceLine: "", search: "" };

describe("queue filters", () => {
  it("keeps the backend order", () => {
    expect(filterQueue(queueItems, base, officer.userId).map((i) => i.referral.id)).toEqual(["ref-emerg", "ref-urgent", "ref-routine"]);
  });

  it("counts by view", () => {
    expect(countByView(queueItems, "OVERDUE", officer.userId)).toBe(1);
    expect(countByView(queueItems, "EMERGENCY", officer.userId)).toBe(1);
    expect(countByView(queueItems, "UNOWNED", officer.userId)).toBe(1);
    expect(countByView(queueItems, "MINE", officer.userId)).toBe(1);
  });

  it("searches case-insensitively across name, number and reason", () => {
    expect(filterQueue(queueItems, { ...base, search: "baraka" }, officer.userId)).toHaveLength(1);
    expect(filterQueue(queueItems, { ...base, search: "cataract" }, officer.userId)).toHaveLength(1);
  });

  it("lists distinct service lines, sorted", () => {
    expect(serviceLinesIn(queueItems)).toEqual(["EYE", "FISTULA", "HYPERTENSION"]);
  });
});

import { sortCallList } from "./queueFilters";
import { makeQueueItem } from "../../test/fixtures";

describe("sortCallList", () => {
  it("puts overdue first, then earliest due date, then priority", () => {
    const items = [
      makeQueueItem({ id: "due-later", priority: "ROUTINE", nextActionDueOn: "2026-12-10T00:00:00Z" } as never),
      makeQueueItem({ id: "overdue", priority: "ROUTINE", nextActionDueOn: "2026-12-20T00:00:00Z" } as never, { isOverdue: true }),
      makeQueueItem({ id: "due-soon-urgent", priority: "URGENT", nextActionDueOn: "2026-12-01T00:00:00Z" } as never),
      makeQueueItem({ id: "due-soon-emergency", priority: "EMERGENCY", nextActionDueOn: "2026-12-01T00:00:00Z" } as never),
    ];
    const order = sortCallList(items).map((i) => i.referral.id);
    expect(order).toEqual(["overdue", "due-soon-emergency", "due-soon-urgent", "due-later"]);
  });

  it("does not mutate the input", () => {
    const items = [makeQueueItem({ id: "a" } as never), makeQueueItem({ id: "b" } as never)];
    const copy = [...items];
    sortCallList(items);
    expect(items).toEqual(copy);
  });
});
