import { Camp, CampVisit } from "../../domain/camp.js";

export interface ICampRepository {
  create(camp: Camp): Promise<Camp>;
  findById(id: string): Promise<Camp | null>;
  list(): Promise<Camp[]>;
  createVisit(visit: CampVisit): Promise<CampVisit>;
  findVisitsByCamp(campId: string): Promise<CampVisit[]>;
  findVisitsByPatient(patientId: string): Promise<CampVisit[]>;
  clear?(): Promise<void>;
}
