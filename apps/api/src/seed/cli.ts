// Prints fictional seed data as JSON (default) or one-row-per-referral CSV.
// Usage:
//   npm run seed:print --workspace apps/api -- --count 800 --seed 2026 > seed.json
//   npx tsx apps/api/src/seed/cli.ts --format csv --count 800 > seed-data.csv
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
  const staffName = new Map(data.staff.map((s) => [s.id, s.name]));

  const header = [
    "referral_id", "service_line", "reason", "priority", "status", "next_action",
    "referred_on", "due_on", "owner", "patient_id", "patient_name", "sex", "age_years",
    "county", "phone", "language", "camp_id", "camp_name", "facility",
    "attempt_count", "last_attempt_at", "last_outcome", "booking_at", "attended",
  ];

  const rows = data.referrals.map((r) => {
    const p = patients.get(r.patientId)!;
    const c = camps.get(r.campId)!;
    const last = r.contactAttempts[r.contactAttempts.length - 1];
    return [
      r.id, r.serviceLine, r.reason, r.priority, r.status, r.nextAction ?? "",
      r.referredOn, r.dueOn, r.ownerId ? staffName.get(r.ownerId) ?? "" : "Unowned",
      p.id, p.fullName, p.sex, p.ageYears, p.county, p.phone, p.language,
      c.id, c.name, c.facility,
      r.contactAttempts.length, last?.at ?? "", last?.outcome ?? "",
      r.booking?.at ?? "", r.booking?.attended ?? "",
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
