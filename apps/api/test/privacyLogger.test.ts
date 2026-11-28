import { describe, expect, it, vi } from "vitest";
import { PrivacyLogger } from "../src/infrastructure/logging/privacyLogger.js";

describe("Privacy & PII Protection in Logging", () => {
  it("sanitizes patient names, phone numbers, and clinical measurements", () => {
    const rawPayload = {
      firstName: "Wanjiku",
      lastName: "Kimani",
      phoneNumber: "+254712345678",
      systolicBP: 170,
      diastolicBP: 110,
      bloodGlucoseMmolL: 14.5,
      serviceLine: "HYPERTENSION",
      status: "NEW",
    };

    const sanitized = PrivacyLogger.sanitize(rawPayload) as Record<string, unknown>;

    // Sensitive clinical & identifying data must be redacted
    expect(sanitized.firstName).toBe("[REDACTED]");
    expect(sanitized.lastName).toBe("[REDACTED]");
    expect(sanitized.phoneNumber).toBe("[REDACTED]");
    expect(sanitized.systolicBP).toBe("[REDACTED]");
    expect(sanitized.diastolicBP).toBe("[REDACTED]");
    expect(sanitized.bloodGlucoseMmolL).toBe("[REDACTED]");

    // Operational fields remain intact
    expect(sanitized.serviceLine).toBe("HYPERTENSION");
    expect(sanitized.status).toBe("NEW");
  });

  it("redacts nested objects and sensitive parameters during logger calls", () => {
    const logger = new PrivacyLogger();
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    logger.info("New screening intake", {
      patientId: "pat-123",
      patientName: "John Doe",
      glucose: 11.2,
      priority: "URGENT",
    });

    expect(consoleSpy).toHaveBeenCalled();
    const loggedOutput = consoleSpy.mock.calls[0].join(" ");
    expect(loggedOutput).not.toContain("John Doe");
    expect(loggedOutput).not.toContain("11.2");
    expect(loggedOutput).toContain("[REDACTED]");
    expect(loggedOutput).toContain("URGENT");

    consoleSpy.mockRestore();
  });
});
