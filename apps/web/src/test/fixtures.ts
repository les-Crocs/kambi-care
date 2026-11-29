/**
 * FICTIONAL test data only. Names, numbers and IDs are invented and match no
 * real person. Don't replace them with real data.
 */
import type {
  AppointmentSlot,
  AuditLogEntry,
  Camp,
  ContactAttempt,
  Patient,
  QueueItem,
  Referral,
  ReferralDetail,
  SessionUser,
} from "../lib/api/contract";

export const officer: SessionUser = { userId: "usr-officer-01", email: "officer1@example.test", role: "FOLLOW_UP_OFFICER", name: "Test Officer One" };
export const otherOfficerId = "usr-officer-02";
export const coordinator: SessionUser = { userId: "usr-coord-01", email: "coord@example.test", role: "CAMP_COORDINATOR", name: "Test Coordinator" };
export const clinician: SessionUser = { userId: "usr-clin-01", email: "clin@example.test", role: "CLINICIAN", name: "Test Clinician" };
export const frontDesk: SessionUser = { userId: "usr-fd-01", email: "fd@example.test", role: "FRONT_DESK", name: "Test Front Desk" };

const iso = (daysFromNow: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
};
/** A calendar date as the API stores it: the local date chosen by staff, at midnight UTC. */
const dateOnly = (daysFromNow: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return `${local}T00:00:00.000Z`;
};

export function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: "pat-0001",
    patientNumber: "KC-TEST-0001",
    firstName: "Amani",
    lastName: "Fictional",
    phoneNumber: "+254700000001",
    preferredLanguage: "sw",
    consentToContact: true,
    createdAt: iso(-10),
    ...overrides,
  };
}

export function makeReferral(overrides: Partial<Referral> = {}): Referral {
  return {
    id: "ref-0001",
    patientId: "pat-0001",
    campId: "camp-0001",
    serviceLine: "DIABETES",
    reason: "Elevated reading at camp screening; refer to clinic",
    priority: "ROUTINE",
    status: "NEW",
    createdAt: iso(-5),
    updatedAt: iso(-5),
    ...overrides,
  };
}

export function makeQueueItem(referral: Partial<Referral> = {}, extra: Partial<Omit<QueueItem, "referral">> = {}): QueueItem {
  return { owner: null, referral: makeReferral(referral), patient: makePatient({ id: referral.patientId ?? "pat-0001" }), isOverdue: false, ...extra };
}

export const queueItems: QueueItem[] = [
  makeQueueItem(
    { id: "ref-emerg", priority: "EMERGENCY", status: "UNREACHABLE", serviceLine: "FISTULA", reason: "Post-camp fistula repair review", assignedOfficerId: officer.userId, nextActionDueOn: dateOnly(-2), patientId: "pat-0002" },
    { isOverdue: true, patient: makePatient({ id: "pat-0002", firstName: "Baraka", lastName: "Sample", patientNumber: "KC-TEST-0002" }) },
  ),
  makeQueueItem(
    { id: "ref-urgent", priority: "URGENT", status: "CONTACT_ATTEMPTED", serviceLine: "HYPERTENSION", reason: "High blood pressure at screening", assignedOfficerId: otherOfficerId, nextActionDueOn: dateOnly(0), patientId: "pat-0003" },
    { patient: makePatient({ id: "pat-0003", firstName: "Chausiku", lastName: "Example", patientNumber: "KC-TEST-0003" }) },
  ),
  makeQueueItem(
    { id: "ref-routine", priority: "ROUTINE", status: "NEW", serviceLine: "EYE", reason: "Cataract suspected" },
    { patient: makePatient() },
  ),
];

export const camp: Camp = {
  id: "camp-0001",
  name: "Test Outreach Camp",
  location: "Test Ward",
  serviceLines: ["DIABETES", "EYE"],
  startDate: iso(-7),
  endDate: iso(-6),
  status: "COMPLETED",
  createdAt: iso(-20),
};

export function makeAttempt(overrides: Partial<ContactAttempt> = {}): ContactAttempt {
  return { id: "att-1", referralId: "ref-0001", actorId: officer.userId, channel: "call", outcome: "NO_ANSWER", createdAt: iso(-3), ...overrides };
}

export function makeDetail(overrides: Partial<ReferralDetail> = {}): ReferralDetail {
  return {
    referral: makeReferral({ assignedOfficerId: officer.userId, status: "CONTACT_ATTEMPTED", nextActionDueOn: dateOnly(1) }),
    patient: makePatient(),
    contactAttempts: [
      makeAttempt({ id: "att-2", outcome: "BUSY", createdAt: iso(-1), note: "Second try" }),
      makeAttempt({ id: "att-1", outcome: "NO_ANSWER", createdAt: iso(-3), note: "First try" }),
    ],
    booking: null,
    ...overrides,
  };
}

export const slots: AppointmentSlot[] = [
  { id: "slot-a", facilityId: "fac-1", facilityName: "Test Referral Clinic", serviceLine: "DIABETES", startTime: iso(2), endTime: iso(2), isBooked: false, createdAt: iso(-1) },
  { id: "slot-b", facilityId: "fac-1", facilityName: "Test Referral Clinic", serviceLine: "DIABETES", startTime: iso(3), endTime: iso(3), isBooked: false, createdAt: iso(-1) },
];

export const auditEntries: AuditLogEntry[] = [
  { id: "aud-2", actorId: officer.userId, actorRole: "FOLLOW_UP_OFFICER", action: "RECORD_CONTACT_ATTEMPT", entityType: "REFERRAL", entityId: "ref-0001", details: { channel: "call", outcome: "BUSY", newStatus: "CONTACT_ATTEMPTED" }, timestamp: iso(-1) },
  { id: "aud-1", actorId: clinician.userId, actorRole: "CLINICIAN", action: "CREATE_REFERRAL", entityType: "REFERRAL", entityId: "ref-0001", details: { patientId: "pat-0001", priority: "ROUTINE" }, timestamp: iso(-5) },
];
