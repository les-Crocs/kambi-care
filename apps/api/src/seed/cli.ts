// Prints fictional seed data as JSON (default) or one row per referral as CSV.
// Usage:
//   npm run seed:print --workspace apps/api -- --count 3000 --seed 2026 > seed.json
//   npx tsx apps/api/src/seed/cli.ts --format csv --count 3000 > seed-data.csv
import { generateSeed, type SeedData } from "./generate.js";

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(data: SeedData): string {
  const patients = new Map(data.patients.map((p) => [p.id, p]));
  const camps = new Map(data.camps.map((c) => [c.id, c]));
  const slots = new Map(data.slots.map((s) => [s.id, s]));
  const staffName = new Map(data.staff.map((s) => [s.id, s.name]));
  const attempts = new Map<string, typeof data.contactAttempts>();
  for (const a of data.contactAttempts) {
    attempts.set(a.referralId, [...(attempts.get(a.referralId) ?? []), a]);
  }

  const header = [
    "referral_id", "service_line", "reason", "priority", "status", "next_action_due_on",
    "created_at", "assigned_officer", "patient_id", "patient_number", "patient_name", "gender",
    "age", "phone", "preferred_language", "consent_to_contact", "camp_id", "camp_name",
    "location", "facility", "attempt_count", "last_attempt_at", "last_outcome", "appointment_start",
  ];

  const rows = data.referrals.map((r) => {
    const p = patients.get(r.patientId)!;
    const c = camps.get(r.campId)!;
    const history = attempts.get(r.id) ?? [];
    const last = history[history.length - 1];
    const slot = r.appointmentId ? slots.get(r.appointmentId) : undefined;
    return [
      r.id, r.serviceLine, r.reason, r.priority, r.status, r.nextActionDueOn ?? "",
      r.createdAt, r.assignedOfficerId ? staffName.get(r.assignedOfficerId) ?? "" : "Unassigned",
      p.id, p.patientNumber, `${p.firstName} ${p.lastName}`, p.gender,
      p.age, p.phoneNumber, p.preferredLanguage, p.consentToContact,
      c.id, c.name, c.location, c.facilityName,
      history.length, last?.createdAt ?? "", last?.outcome ?? "", slot?.startTime ?? "",
    ].map(csvCell).join(",");
  });

  return [header.join(","), ...rows].join("\n") + "\n";
}

const data = generateSeed({
  seed: Number(argValue("--seed") ?? 2026),
  referralCount: Number(argValue("--count") ?? 3000),
});

if (argValue("--format") === "csv") {
  process.stdout.write(toCsv(data));
} else {
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
}
