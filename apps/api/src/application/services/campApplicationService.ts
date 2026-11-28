import crypto from "node:crypto";
import { ICampRepository } from "../ports/campRepository.js";
import { IScreeningRepository } from "../ports/screeningRepository.js";
import { IAuditLogRepository } from "../ports/auditLogRepository.js";
import { Camp, CampStatus, CampVisit } from "../../domain/camp.js";
import { Screening } from "../../domain/screening.js";
import { AuditAction, Role, ServiceLine } from "../../domain/types.js";
import { NotFoundError, ValidationError } from "../../domain/errors.js";

export class CampApplicationService {
  constructor(
    private campRepo: ICampRepository,
    private screeningRepo: IScreeningRepository,
    private auditRepo?: IAuditLogRepository
  ) {}

  public async createCamp(params: {
    id?: string;
    name: string;
    location: string;
    serviceLines: ServiceLine[];
    startDate: string | Date;
    endDate: string | Date;
    status?: CampStatus;
    actorId?: string;
    actorRole?: Role;
  }): Promise<Camp> {
    if (!params.name || !params.location || !params.serviceLines?.length) {
      throw new ValidationError("Name, location, and at least one service line are required");
    }

    const camp: Camp = {
      id: params.id || crypto.randomUUID(),
      name: params.name.trim(),
      location: params.location.trim(),
      serviceLines: params.serviceLines,
      startDate: new Date(params.startDate),
      endDate: new Date(params.endDate),
      status: params.status || "PLANNED",
      createdAt: new Date(),
    };

    const created = await this.campRepo.create(camp);

    if (this.auditRepo && params.actorId && params.actorRole) {
      await this.auditRepo.create({
        id: crypto.randomUUID(),
        actorId: params.actorId,
        actorRole: params.actorRole,
        action: AuditAction.CREATE_CAMP,
        entityType: "CAMP",
        entityId: created.id,
        details: { name: created.name, serviceLines: created.serviceLines },
        timestamp: new Date(),
      });
    }

    return created;
  }

  public async listCamps(): Promise<Camp[]> {
    return this.campRepo.list();
  }

  public async getCampById(id: string): Promise<Camp> {
    const camp = await this.campRepo.findById(id);
    if (!camp) {
      throw new NotFoundError(`Camp with id ${id} not found`);
    }
    return camp;
  }

  public async recordVisit(params: {
    id?: string;
    campId: string;
    patientId: string;
    attendedAt?: string | Date;
    notes?: string;
    actorId?: string;
    actorRole?: Role;
  }): Promise<CampVisit> {
    const camp = await this.campRepo.findById(params.campId);
    if (!camp) {
      throw new NotFoundError(`Camp with id ${params.campId} not found`);
    }

    const visit: CampVisit = {
      id: params.id || crypto.randomUUID(),
      campId: params.campId,
      patientId: params.patientId,
      attendedAt: params.attendedAt ? new Date(params.attendedAt) : new Date(),
      notes: params.notes,
    };

    const created = await this.campRepo.createVisit(visit);

    if (this.auditRepo && params.actorId && params.actorRole) {
      await this.auditRepo.create({
        id: crypto.randomUUID(),
        actorId: params.actorId,
        actorRole: params.actorRole,
        action: AuditAction.RECORD_VISIT,
        entityType: "CAMP_VISIT",
        entityId: created.id,
        timestamp: new Date(),
      });
    }

    return created;
  }

  public async recordScreening(params: {
    id?: string;
    campVisitId: string;
    patientId: string;
    serviceLine: ServiceLine;
    systolicBP?: number;
    diastolicBP?: number;
    bloodGlucoseMmolL?: number;
    notes?: string;
    performedBy: string; // Clinician actorId
    actorRole?: Role;
  }): Promise<Screening> {
    if (!params.campVisitId || !params.patientId || !params.serviceLine) {
      throw new ValidationError("campVisitId, patientId, and serviceLine are required");
    }

    const screening: Screening = {
      id: params.id || crypto.randomUUID(),
      campVisitId: params.campVisitId,
      patientId: params.patientId,
      serviceLine: params.serviceLine,
      systolicBP: params.systolicBP,
      diastolicBP: params.diastolicBP,
      bloodGlucoseMmolL: params.bloodGlucoseMmolL,
      notes: params.notes,
      performedBy: params.performedBy,
      createdAt: new Date(),
    };

    const created = await this.screeningRepo.create(screening);

    if (this.auditRepo && params.actorRole) {
      await this.auditRepo.create({
        id: crypto.randomUUID(),
        actorId: params.performedBy,
        actorRole: params.actorRole,
        action: AuditAction.RECORD_SCREENING,
        entityType: "SCREENING",
        entityId: created.id,
        details: { serviceLine: params.serviceLine },
        timestamp: new Date(),
      });
    }

    return created;
  }
}
