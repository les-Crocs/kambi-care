import { ServiceLine } from "./types.js";

export interface Screening {
  id: string;
  campVisitId: string;
  patientId: string;
  serviceLine: ServiceLine;
  systolicBP?: number;
  diastolicBP?: number;
  bloodGlucoseMmolL?: number;
  notes?: string;
  performedBy: string; // Clinician actorId
  createdAt: Date;
}
