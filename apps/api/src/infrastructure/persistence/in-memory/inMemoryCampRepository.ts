import { ICampRepository } from "../../../application/ports/campRepository.js";
import { Camp, CampVisit } from "../../../domain/camp.js";
import { ConflictError } from "../../../domain/errors.js";

export class InMemoryCampRepository implements ICampRepository {
  private camps: Map<string, Camp> = new Map();
  private visits: Map<string, CampVisit> = new Map();

  public async create(camp: Camp): Promise<Camp> {
    if (this.camps.has(camp.id)) {
      throw new ConflictError(`Camp with id ${camp.id} already exists`);
    }
    const cloned: Camp = {
      ...camp,
      startDate: new Date(camp.startDate),
      endDate: new Date(camp.endDate),
      createdAt: new Date(camp.createdAt),
      serviceLines: [...camp.serviceLines],
    };
    this.camps.set(cloned.id, cloned);
    return { ...cloned, serviceLines: [...cloned.serviceLines] };
  }

  public async findById(id: string): Promise<Camp | null> {
    const c = this.camps.get(id);
    return c ? { ...c, serviceLines: [...c.serviceLines] } : null;
  }

  public async list(): Promise<Camp[]> {
    return Array.from(this.camps.values()).map((c) => ({
      ...c,
      serviceLines: [...c.serviceLines],
    }));
  }

  public async createVisit(visit: CampVisit): Promise<CampVisit> {
    if (this.visits.has(visit.id)) {
      throw new ConflictError(`Visit with id ${visit.id} already exists`);
    }
    const cloned: CampVisit = {
      ...visit,
      attendedAt: new Date(visit.attendedAt),
    };
    this.visits.set(cloned.id, cloned);
    return { ...cloned };
  }

  public async findVisitsByCamp(campId: string): Promise<CampVisit[]> {
    return Array.from(this.visits.values())
      .filter((v) => v.campId === campId)
      .map((v) => ({ ...v }));
  }

  public async findVisitsByPatient(patientId: string): Promise<CampVisit[]> {
    return Array.from(this.visits.values())
      .filter((v) => v.patientId === patientId)
      .map((v) => ({ ...v }));
  }

  public async clear(): Promise<void> {
    this.camps.clear();
    this.visits.clear();
  }
}
