import { IScreeningRepository } from "../../../application/ports/screeningRepository.js";
import { Screening } from "../../../domain/screening.js";
import { ConflictError } from "../../../domain/errors.js";

export class InMemoryScreeningRepository implements IScreeningRepository {
  private screenings: Map<string, Screening> = new Map();

  public async create(screening: Screening): Promise<Screening> {
    if (this.screenings.has(screening.id)) {
      throw new ConflictError(`Screening with id ${screening.id} already exists`);
    }
    const cloned: Screening = {
      ...screening,
      createdAt: new Date(screening.createdAt),
    };
    this.screenings.set(cloned.id, cloned);
    return { ...cloned };
  }

  public async findById(id: string): Promise<Screening | null> {
    const s = this.screenings.get(id);
    return s ? { ...s } : null;
  }

  public async findByVisitId(campVisitId: string): Promise<Screening[]> {
    return Array.from(this.screenings.values())
      .filter((s) => s.campVisitId === campVisitId)
      .map((s) => ({ ...s }));
  }

  public async findByPatientId(patientId: string): Promise<Screening[]> {
    return Array.from(this.screenings.values())
      .filter((s) => s.patientId === patientId)
      .map((s) => ({ ...s }));
  }

  public async clear(): Promise<void> {
    this.screenings.clear();
  }
}
