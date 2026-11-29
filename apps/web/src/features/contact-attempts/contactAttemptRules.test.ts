import { describe, expect, it } from "vitest";
import { emptyContactAttempt, requiresNextAction, toContactAttemptRequest, validateContactAttempt } from "./contactAttemptRules";

const today = new Date(2026, 10, 29); // 29 Nov 2026, local

describe("contact attempt rules", () => {
  it("requires a next action for not-reached outcomes and for REACHED", () => {
    expect(requiresNextAction("NO_ANSWER")).toBe(true);
    expect(requiresNextAction("BUSY")).toBe(true);
    expect(requiresNextAction("WRONG_NUMBER")).toBe(true);
    expect(requiresNextAction("CALLBACK_REQUESTED")).toBe(true);
    expect(requiresNextAction("REACHED")).toBe(true);
    expect(requiresNextAction("DECLINED")).toBe(false);
    expect(requiresNextAction("")).toBe(false);
  });

  it("accepts today as a due date and rejects yesterday", () => {
    const base = { ...emptyContactAttempt(), outcome: "NO_ANSWER" as const };
    expect(validateContactAttempt({ ...base, nextActionDueOn: "2026-11-29" }, today)).toEqual({});
    expect(validateContactAttempt({ ...base, nextActionDueOn: "2026-11-28" }, today).nextActionDueOn).toBeDefined();
  });

  it("rejects values outside the API enums", () => {
    const errors = validateContactAttempt({ ...emptyContactAttempt(), channel: "PHONE_CALL" as never, outcome: "REACHED_CONFIRMED" as never }, today);
    expect(errors.channel).toBeDefined();
    expect(errors.outcome).toBeDefined();
  });

  it("leaves empty optional fields out of the request", () => {
    expect(toContactAttemptRequest({ channel: "call", outcome: "REACHED", note: "   ", nextActionDueOn: "", templateLanguage: "sw" })).toEqual({
      channel: "call",
      outcome: "REACHED",
      templateLanguage: "sw",
    });
  });

  it("defaults the language to the patient's preferred language", () => {
    expect(emptyContactAttempt("sw").templateLanguage).toBe("sw");
    expect(emptyContactAttempt().templateLanguage).toBe("en");
  });
});
