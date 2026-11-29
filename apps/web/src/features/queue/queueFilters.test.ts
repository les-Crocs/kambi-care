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
