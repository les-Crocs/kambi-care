import { ServiceLine } from "./types.js";

export type CampStatus = "PLANNED" | "ACTIVE" | "COMPLETED";

export interface Camp {
  id: string;
  name: string;
  location: string;
  serviceLines: ServiceLine[];
  startDate: Date;
  endDate: Date;
  status: CampStatus;
  createdAt: Date;
}

export interface CampVisit {
  id: string;
  campId: string;
  patientId: string;
  attendedAt: Date;
  notes?: string;
}
