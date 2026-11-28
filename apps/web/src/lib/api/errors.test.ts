import { describe, expect, it } from "vitest";
import { ApiError, describeErrorCode, extractErrorCode, toApiError } from "./errors";

describe("extractErrorCode", () => {
  it("reads error.code from the documented envelope", () => {
    expect(extractErrorCode({ error: { code: "VALIDATION_FAILED", message: "x" } })).toBe("VALIDATION_FAILED");
  });

  it.each([null, "text", {}, { error: "x" }, { error: { code: 42 } }, { error: { code: "lower_case" } }, { error: { code: "<b>X</b>" } }])(
    "returns null for %j",
    (body) => {
      expect(extractErrorCode(body)).toBeNull();
    },
  );
});

describe("toApiError", () => {
  it("keeps ApiErrors and wraps anything else as UNKNOWN_ERROR", () => {
    const apiError = new ApiError("X_CODE", 400);
    expect(toApiError(apiError)).toBe(apiError);
    expect(toApiError(new Error("boom with details"))).toMatchObject({ code: "UNKNOWN_ERROR", message: "UNKNOWN_ERROR" });
  });
});

describe("describeErrorCode", () => {
  it("gives a specific hint for client codes and a generic one otherwise", () => {
    expect(describeErrorCode("NETWORK_ERROR")).toMatch(/network/i);
    expect(describeErrorCode("SOME_SERVER_CODE")).toMatch(/report this code/i);
  });
});
