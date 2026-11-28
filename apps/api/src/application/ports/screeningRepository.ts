import { Screening } from "../../domain/screening.js";

export interface IScreeningRepository {
  create(screening: Screening): Promise<Screening>;
  findById(id: string): Promise<Screening | null>;
  findByVisitId(campVisitId: string): Promise<Screening[]>;
  findByPatientId(patientId: string): Promise<Screening[]>;
  clear?(): Promise<void>;
}
