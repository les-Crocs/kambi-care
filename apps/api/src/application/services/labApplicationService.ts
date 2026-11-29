import crypto from "node:crypto";
import { ILabOrderRepository, LabOrderFilter } from "../ports/labOrderRepository.js";
import { IReferralRepository } from "../ports/referralRepository.js";
import { IPatientRepository } from "../ports/patientRepository.js";
import { IAuditLogRepository } from "../ports/auditLogRepository.js";
import { LabOrder } from "../../domain/labOrder.js";
import { AuditAction, LabInterpretation, Role } from "../../domain/types.js";
import { NotFoundError, ValidationError } from "../../domain/errors.js";

export class LabApplicationService {
  constructor(
    private labRepo: ILabOrderRepository,
    private referralRepo: IReferralRepository,
    private patientRepo: IPatientRepository,
    private auditRepo: IAuditLogRepository
  ) {}

  public async createLabOrder(params: {
    referralId: string;
    testType: string;
    notes?: string;
    actorId: string;
    actorRole: Role;
  }): Promise<LabOrder> {
    const referral = await this.referralRepo.findById(params.referralId);
    if (!referral) {
      throw new NotFoundError(`Referral with id ${params.referralId} not found`);
    }

    const patient = await this.patientRepo.findById(referral.patientId);
    if (!patient) {
      throw new NotFoundError(`Patient with id ${referral.patientId} not found`);
    }

    const order = new LabOrder({
      id: crypto.randomUUID(),
      referralId: params.referralId,
      patientId: referral.patientId,
      testType: params.testType,
      orderedBy: params.actorId,
      notes: params.notes,
      orderedAt: new Date(),
    });

    const created = await this.labRepo.create(order);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: AuditAction.CREATE_LAB_ORDER,
      entityType: "LAB_ORDER",
      entityId: created.id,
      details: {
        referralId: params.referralId,
        testType: params.testType,
      },
      timestamp: new Date(),
    });

    return created;
  }

  public async getLabOrderById(id: string): Promise<LabOrder> {
    const order = await this.labRepo.findById(id);
    if (!order) {
      throw new NotFoundError(`Lab order with id ${id} not found`);
    }
    return order;
  }

  public async listLabOrders(filter?: LabOrderFilter): Promise<LabOrder[]> {
    return this.labRepo.list(filter);
  }

  public async recordSampleCollected(
    id: string,
    actorId: string,
    actorRole: Role
  ): Promise<LabOrder> {
    const order = await this.getLabOrderById(id);
    order.recordSampleCollected(new Date());
    const updated = await this.labRepo.update(order);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.UPDATE_LAB_ORDER,
      entityType: "LAB_ORDER",
      entityId: id,
      details: { status: updated.status, action: "SAMPLE_COLLECTED" },
      timestamp: new Date(),
    });

    return updated;
  }

  public async recordResult(
    id: string,
    params: {
      resultValue: string;
      interpretation?: LabInterpretation;
    },
    actorId: string,
    actorRole: Role
  ): Promise<LabOrder> {
    const order = await this.getLabOrderById(id);
    order.recordResult({
      resultValue: params.resultValue,
      interpretation: params.interpretation,
      resultReadyAt: new Date(),
    });
    const updated = await this.labRepo.update(order);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.UPDATE_LAB_ORDER,
      entityType: "LAB_ORDER",
      entityId: id,
      details: {
        status: updated.status,
        resultInterpretation: params.interpretation,
        action: "RESULT_READY",
      },
      timestamp: new Date(),
    });

    return updated;
  }

  public async recordPatientNotified(
    id: string,
    actorId: string,
    actorRole: Role
  ): Promise<LabOrder> {
    const order = await this.getLabOrderById(id);
    order.recordPatientNotified(new Date());
    const updated = await this.labRepo.update(order);

    await this.auditRepo.create({
      id: crypto.randomUUID(),
      actorId,
      actorRole,
      action: AuditAction.UPDATE_LAB_ORDER,
      entityType: "LAB_ORDER",
      entityId: id,
      details: { status: updated.status, action: "PATIENT_NOTIFIED" },
      timestamp: new Date(),
    });

    return updated;
  }
}
