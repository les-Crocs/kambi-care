import { Patient } from "../../domain/patient.js";

export interface IPatientRepository {
  create(patient: Patient): Promise<Patient>;
  findById(id: string): Promise<Patient | null>;
  findByPatientNumber(patientNumber: string): Promise<Patient | null>;
  search(query: string): Promise<Patient[]>;
  clear?(): Promise<void>;
}
