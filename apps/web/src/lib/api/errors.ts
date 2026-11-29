/**
 * Error model for the staff UI.
 *
 * The API reports errors as `{ "error": { "code": "...", "message": "..." } }`.
 * Staff see the `code` only. The server `message` is deliberately never stored
 * on ApiError, so it can't reach the screen, the console or an error reporter.
 */

/** Codes the frontend raises itself when there is no usable API error code. */
export const ClientErrorCode = {
  NETWORK_ERROR: "NETWORK_ERROR",
  REQUEST_TIMEOUT: "REQUEST_TIMEOUT",
  INVALID_RESPONSE: "INVALID_RESPONSE",
  UNKNOWN_ERROR: "UNKNOWN_ERROR",
} as const;

export class ApiError extends Error {
  readonly code: string;
  /** HTTP status, or 0 when no response was received. */
  readonly status: number;

  constructor(code: string, status: number) {
    // The message is the code itself, so nothing server-provided leaks via `.message`.
    super(code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

/** Converts anything thrown into an ApiError, so the UI always has a code to show. */
export function toApiError(value: unknown): ApiError {
  return isApiError(value) ? value : new ApiError(ClientErrorCode.UNKNOWN_ERROR, 0);
}

// Codes look like SOME_CODE. Anything else (free text, HTML) is ignored so a
// server message can't pass itself off as a code.
const ERROR_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,63}$/;

/** Pulls `error.code` out of an API error body, or returns null if it doesn't match the documented shape. */
export function extractErrorCode(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const error = (body as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" && ERROR_CODE_PATTERN.test(code) ? code : null;
}

/**
 * Plain-language hints for staff, chosen by the frontend from the code.
 * Backend codes come from apps/api/src/domain/errors.ts and the repositories.
 */
const ERROR_HINTS: Record<string, string> = {
  [ClientErrorCode.NETWORK_ERROR]: "Could not reach the server. Check the network connection and try again.",
  [ClientErrorCode.REQUEST_TIMEOUT]: "The server took too long to respond. Try again.",
  [ClientErrorCode.INVALID_RESPONSE]: "The server sent a response the app could not read.",
  UNAUTHORIZED: "Your session has ended or the sign-in details were not accepted. Sign in again.",
  FORBIDDEN: "Your role does not allow this action.",
  NOT_CURRENT_OWNER: "This referral is assigned to another officer. Ask a supervisor to reassign it.",
  NOT_FOUND: "This record could not be found. It may have been removed.",
  CONFLICT: "This action conflicts with the referral's current state. Refresh and try again.",
  SLOT_UNAVAILABLE: "That slot has just been booked by someone else. Choose another slot.",
  INVALID_REQUEST: "Some of the information was not accepted. Check the form and try again.",
  INTERNAL_SERVER_ERROR: "The server hit an unexpected problem. Try again shortly.",
};

const GENERIC_HINT = "Something went wrong. Try again, or report this code to the support team.";

export function describeErrorCode(code: string): string {
  return ERROR_HINTS[code] ?? GENERIC_HINT;
}
