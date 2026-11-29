/**
 * Types and enums for the Kambi Care API, as the backend actually sends them.
 *
 * Source of truth: docs/api/endpoints.md and the backend domain in
 * apps/api/src/domain/*. Check it against those files when the API changes.
 * Dates arrive as ISO-8601 strings (JSON-serialised `Date`).
 */

// ---------- Enums (apps/api/src/domain/types.ts) ----------

export const ROLES = ["CAMP_COORDINATOR", "CLINICIAN", "FRONT_DESK", "FOLLOW_UP_OFFICER", "SUPERVISOR"] as const;
export type Role = (typeof ROLES)[number];

export const REFERRAL_STATUSES = [
  "NEW",
  "CONTACT_ATTEMPTED",
  "BOOKED",
  "ATTENDED",
  "NO_SHOW",
  "ESCALATED",
  "UNREACHABLE",
  "DECLINED",
  "CLOSED",
] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const REFERRAL_PRIORITIES = ["EMERGENCY", "URGENT", "ROUTINE"] as const;
export type ReferralPriority = (typeof REFERRAL_PRIORITIES)[number];

export const CONTACT_CHANNELS = ["call", "sms"] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

export const CONTACT_OUTCOMES = ["REACHED", "NO_ANSWER", "BUSY", "WRONG_NUMBER", "DECLINED", "CALLBACK_REQUESTED"] as const;
export type ContactOutcome = (typeof CONTACT_OUTCOMES)[number];

export const PREFERRED_LANGUAGES = ["en", "sw"] as const;
export type PreferredLanguage = (typeof PREFERRED_LANGUAGES)[number];

export const GENDERS = ["F", "M", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

/** Service lines are configuration, not code: any string is valid. */
export type ServiceLine = string;

// ---------- Auth ----------

/** `GET /auth/me` → `{ user }` (the token payload). */
export interface SessionUser {
  userId: string;
  email: string;
  role: Role;
  name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

/** `POST /auth/login` → `{ token, user }`. */
export interface LoginResponse {
  token: string;
  user: { id: string; name: string; email: string; role: Role };
}

// ---------- Patients ----------

export interface Patient {
  id: string;
  patientNumber: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  alternativePhone?: string;
  gender?: Gender;
  age?: number;
  dateOfBirth?: string;
  preferredLanguage: PreferredLanguage;
  consentToContact: boolean;
  createdAt: string;
}

export interface RegisterPatientRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  patientNumber?: string;
  alternativePhone?: string;
  gender?: Gender;
  age?: number;
  preferredLanguage?: PreferredLanguage;
  consentToContact?: boolean;
}

// ---------- Camps ----------

export type CampStatus = "PLANNED" | "ACTIVE" | "COMPLETED";

export interface Camp {
  id: string;
  name: string;
  location: string;
  serviceLines: ServiceLine[];
  startDate: string;
  endDate: string;
  status: CampStatus;
  createdAt: string;
}

export interface CreateCampRequest {
  name: string;
  location: string;
  serviceLines: ServiceLine[];
  startDate: string;
  endDate: string;
}

// ---------- Referrals ----------

export interface Referral {
  id: string;
  patientId: string;
  campId: string;
  campVisitId?: string;
  serviceLine: ServiceLine;
  reason: string;
  priority: ReferralPriority;
  status: ReferralStatus;
  assignedOfficerId?: string;
  appointmentId?: string;
  nextActionDueOn?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReferralRequest {
  patientId: string;
  campId: string;
  serviceLine: ServiceLine;
  reason: string;
  priority?: ReferralPriority;
}

export interface ContactAttempt {
  id: string;
  referralId: string;
  actorId: string;
  channel: ContactChannel;
  outcome: ContactOutcome;
  note?: string;
  templateLanguage?: PreferredLanguage;
  nextActionDueOn?: string;
  createdAt: string;
}

export interface RecordContactAttemptRequest {
  channel: ContactChannel;
  outcome: ContactOutcome;
  note?: string;
  nextActionDueOn?: string;
  /**
   * Language used for the SMS or call (A-26, A-28). Implemented by the backend
   * (RecordContactAttemptInput), which defaults to "en" when omitted. Not yet
   * listed in docs/api/endpoints.md.
   */
  templateLanguage?: PreferredLanguage;
}

export interface AppointmentSlot {
  id: string;
  facilityId: string;
  facilityName: string;
  serviceLine: ServiceLine;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  bookedReferralId?: string;
  createdAt: string;
}

/** `GET /queue/today` */
export interface QueueItem {
  referral: Referral;
  patient: Patient | null;
  isOverdue: boolean;
  owner: { id: string; name: string } | null;
}

export interface TodayQueueResponse {
  count: number;
  items: QueueItem[];
}

/** `GET /referrals/:id` */
export interface ReferralDetail {
  referral: Referral;
  patient: Patient | null;
  contactAttempts: ContactAttempt[];
  booking: AppointmentSlot | null;
}

export interface ReferralFilters {
  status?: ReferralStatus;
  serviceLine?: string;
  assignedOfficerId?: string;
  camp?: string;
  /** Implemented by the backend but not yet listed in docs/api/endpoints.md. */
  patientId?: string;
}

// ---------- Audit ----------

export type AuditAction =
  | "LOGIN"
  | "CREATE_PATIENT"
  | "CREATE_CAMP"
  | "RECORD_VISIT"
  | "RECORD_SCREENING"
  | "CREATE_REFERRAL"
  | "ASSIGN_REFERRAL"
  | "RECORD_CONTACT_ATTEMPT"
  | "BOOK_SLOT"
  | "UPDATE_STATUS";

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: Role;
  action: AuditAction | string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
  timestamp: string;
}

// ---------- Claude assistant ----------

export interface DraftMessageRequest {
  referralId: string;
  language?: PreferredLanguage;
  templateType?: "REFERRAL_FOLLOW_UP" | "APPOINTMENT_REMINDER";
}

export interface DraftMessageResponse {
  draft: string;
  language: string;
  model: string;
  recipientPhone: string;
}

export interface OperationalInsightsResponse {
  insights: string;
  recommendations: string[];
  metrics: {
    totalReferrals: number;
    contacted: number;
    awaitingContact: number;
    overdue: number;
    booked: number;
    unassigned: number;
  };
  model: string;
}
