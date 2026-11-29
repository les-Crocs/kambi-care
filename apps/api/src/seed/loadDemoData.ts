import type { IAppointmentSlotRepository } from "../application/ports/appointmentSlotRepository.js";
import type { ICampRepository } from "../application/ports/campRepository.js";
import type { IPatientRepository } from "../application/ports/patientRepository.js";
import type { IReferralRepository } from "../application/ports/referralRepository.js";
import { Referral } from "../domain/referral.js";
import { generateSeed, type GenerateOptions } from "./generate.js";

export interface DemoRepositories {
  patient: IPatientRepository;
  camp: ICampRepository;
  referral: IReferralRepository;
  slot: IAppointmentSlotRepository;
}

export interface DemoLoadSummary {
  camps: number;
  patients: number;
  referrals: number;
  contactAttempts: number;
  slots: number;
}

// Loads the fictional seed into the repositories through their ports, so the same
// code works for in-memory and PostgreSQL storage. Skips if data already exists.
export async function loadDemoData(
  repos: DemoRepositories,
  options: GenerateOptions = {}
): Promise<DemoLoadSummary | { skipped: true; reason: string }> {
  // Idempotent: a restarted server with PostgreSQL already holds the demo data.
  const existing = await repos.referral.list();
  if (existing.length > 0) {
    return { skipped: true, reason: `${existing.length} referrals already stored` };
  }

  const data = generateSeed(options);
  const day = (iso: string) => new Date(`${iso}T00:00:00+03:00`);

  for (const c of data.camps) {
    await repos.camp.create({
      id: c.id,
      name: c.name,
      location: c.location,
      serviceLines: c.serviceLines,
      startDate: day(c.startDate),
      endDate: day(c.endDate),
      status: c.status,
      createdAt: new Date(c.createdAt),
    });
  }

  for (const p of data.patients) {
    await repos.patient.create({
      id: p.id,
      patientNumber: p.patientNumber,
      firstName: p.firstName,
      lastName: p.lastName,
      phoneNumber: p.phoneNumber,
      age: p.age,
      gender: p.gender,
      preferredLanguage: p.preferredLanguage,
      consentToContact: p.consentToContact,
      createdAt: new Date(p.createdAt),
    });
  }

  for (const s of data.slots) {
    await repos.slot.create({
      id: s.id,
      facilityId: s.facilityId,
      facilityName: s.facilityName,
      serviceLine: s.serviceLine,
      startTime: new Date(s.startTime),
      endTime: new Date(s.endTime),
      isBooked: s.isBooked,
      bookedReferralId: s.bookedReferralId ?? undefined,
      createdAt: new Date(),
    });
  }

  for (const r of data.referrals) {
    await repos.referral.create(
      new Referral({
        id: r.id,
        patientId: r.patientId,
        campId: r.campId,
        serviceLine: r.serviceLine,
        reason: r.reason,
        priority: r.priority,
        status: r.status,
        assignedOfficerId: r.assignedOfficerId ?? undefined,
        appointmentId: r.appointmentId ?? undefined,
        nextActionDueOn: r.nextActionDueOn ? day(r.nextActionDueOn) : undefined,
        createdAt: new Date(r.createdAt),
      })
    );
  }

  for (const a of data.contactAttempts) {
    await repos.referral.createContactAttempt({
      id: a.id,
      referralId: a.referralId,
      actorId: a.actorId,
      channel: a.channel,
      outcome: a.outcome,
      note: a.note,
      templateLanguage: a.templateLanguage,
      nextActionDueOn: undefined,
      createdAt: new Date(a.createdAt),
    });
  }

  return {
    camps: data.camps.length,
    patients: data.patients.length,
    referrals: data.referrals.length,
    contactAttempts: data.contactAttempts.length,
    slots: data.slots.length,
  };
}
