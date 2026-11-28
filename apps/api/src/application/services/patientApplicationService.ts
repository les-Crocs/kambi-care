import crypto from "node:crypto";
import { IPatientRepository } from "../ports/patientRepository.js";
import { IAuditLogRepository } from "../ports/auditLogRepository.js";
import { Patient } from "../../domain/patient.js";
import { AuditAction, PreferredLanguage, Role } from "../../domain/types.js";
import { NotFoundError, ValidationError } from "../../domain/errors.js";

export class PatientApplicationService {
  constructor(
    private patientRepo: IPatientRepository,
    private auditRepo?: IAuditLogRepository
  ) {}

  public async registerPatient(params: {
    id?: string;
    patientNumber?: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    alternativePhone?: string;
    gender?: "M" | "F" | "OTHER";
    age?: number;
    dateOfBirth?: string;
    preferredLanguage?: PreferredLanguage;
    consentToContact?: boolean;
    actorId?: string;
    actorRole?: Role;
  }): Promise<Patient> {
    if (!params.firstName || !params.lastName || !params.phoneNumber) {
      throw new ValidationError("First name, last name, and phone number are required");
    }

    const patientNumber =
      params.patientNumber ||
      `KC-${Math.floor(100000 + Math.random() * 900000)}`;

    const patient: Patient = {
      id: params.id || crypto.randomUUID(),
      patientNumber,
      firstName: params.firstName.trim(),
      lastName: params.lastName.trim(),
      phoneNumber: params.phoneNumber.trim(),
      alternativePhone: params.alternativePhone?.trim(),
      gender: params.gender,
      age: params.age,
      dateOfBirth: params.dateOfBirth,
      preferredLanguage: params.preferredLanguage || "en",
      consentToContact: params.consentToContact !== undefined ? params.consentToContact : true,
      createdAt: new Date(),
    };

    const created = await this.patientRepo.create(patient);

    if (this.auditRepo && params.actorId && params.actorRole) {
      await this.auditRepo.create({
        id: crypto.randomUUID(),
        actorId: params.actorId,
        actorRole: params.actorRole,
        action: AuditAction.CREATE_PATIENT,
        entityType: "PATIENT",
        entityId: created.id,
        timestamp: new Date(),
      });
    }

    return created;
  }

  public async searchPatients(query: string): Promise<Patient[]> {
    return this.patientRepo.search(query);
  }

  public async getPatientById(id: string): Promise<Patient> {
    const patient = await this.patientRepo.findById(id);
    if (!patient) {
      throw new NotFoundError(`Patient with id ${id} not found`);
    }
    return patient;
  }
}
