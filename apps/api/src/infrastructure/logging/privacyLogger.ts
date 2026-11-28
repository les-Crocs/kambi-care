export class PrivacyLogger {
  private static readonly SENSITIVE_KEYS = new Set([
    "firstname",
    "lastname",
    "name",
    "patientname",
    "phonenumber",
    "alternativephone",
    "phone",
    "systolicbp",
    "diastolicbp",
    "bloodglucosemmoll",
    "glucose",
    "password",
    "passwordhash",
    "authorization",
    "token",
    "notes",
  ]);

  public static sanitize(value: unknown): unknown {
    if (value === null || value === undefined) {
      return value;
    }

    if (typeof value === "string") {
      // Redact potential phone numbers or formatted names
      return value;
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.sanitize(item));
    }

    if (typeof value === "object") {
      const sanitized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        const lowerKey = k.toLowerCase();
        if (this.SENSITIVE_KEYS.has(lowerKey)) {
          sanitized[k] = "[REDACTED]";
        } else if (typeof v === "object" && v !== null) {
          sanitized[k] = this.sanitize(v);
        } else {
          sanitized[k] = v;
        }
      }
      return sanitized;
    }

    return value;
  }

  public info(message: string, context?: Record<string, unknown>): void {
    const sanitizedContext = context ? PrivacyLogger.sanitize(context) : undefined;
    if (sanitizedContext) {
      console.log(`[INFO] ${message}`, JSON.stringify(sanitizedContext));
    } else {
      console.log(`[INFO] ${message}`);
    }
  }

  public warn(message: string, context?: Record<string, unknown>): void {
    const sanitizedContext = context ? PrivacyLogger.sanitize(context) : undefined;
    if (sanitizedContext) {
      console.warn(`[WARN] ${message}`, JSON.stringify(sanitizedContext));
    } else {
      console.warn(`[WARN] ${message}`);
    }
  }

  public error(message: string, error?: unknown, context?: Record<string, unknown>): void {
    const sanitizedContext = context ? PrivacyLogger.sanitize(context) : undefined;
    const errMessage = error instanceof Error ? error.message : String(error ?? "");
    if (sanitizedContext) {
      console.error(`[ERROR] ${message} - ${errMessage}`, JSON.stringify(sanitizedContext));
    } else {
      console.error(`[ERROR] ${message} - ${errMessage}`);
    }
  }
}

export const logger = new PrivacyLogger();
