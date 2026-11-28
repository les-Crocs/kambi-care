import { IPatientRepository } from "../../../application/ports/patientRepository.js";
import { Patient } from "../../../domain/patient.js";
import { ConflictError } from "../../../domain/errors.js";

export class InMemoryPatientRepository implements IPatientRepository {
  private patients: Map<string, Patient> = new Map();

  public async create(patient: Patient): Promise<Patient> {
    if (this.patients.has(patient.id)) {
      throw new ConflictError(`Patient with id ${patient.id} already exists`);
    }
    for (const existing of this.patients.values()) {
      if (existing.patientNumber === patient.patientNumber) {
        throw new ConflictError(`Patient with number ${patient.patientNumber} already exists`);
      }
    }
    const cloned: Patient = { ...patient, createdAt: new Date(patient.createdAt) };
    this.patients.set(cloned.id, cloned);
    return { ...cloned };
  }

  public async findById(id: string): Promise<Patient | null> {
    const patient = this.patients.get(id);
    return patient ? { ...patient } : null;
  }

  public async findByPatientNumber(patientNumber: string): Promise<Patient | null> {
    for (const patient of this.patients.values()) {
      if (patient.patientNumber === patientNumber) {
        return { ...patient };
      }
    }
    return null;
  }

  public async search(query: string): Promise<Patient[]> {
    const q = query.toLowerCase().trim();
    if (!q) return Array.from(this.patients.values()).map((p) => ({ ...p }));

    return Array.from(this.patients.values())
      .filter((p) => {
        return (
          p.patientNumber.toLowerCase().includes(q) ||
          p.firstName.toLowerCase().includes(q) ||
          p.lastName.toLowerCase().includes(q) ||
          p.phoneNumber.includes(q)
        );
      })
      .map((p) => ({ ...p }));
  }

  public async clear(): Promise<void> {
    this.patients.clear();
  }
}
