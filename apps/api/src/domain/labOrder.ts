import { LabInterpretation, LabOrderStatus } from "./types.js";
import { ValidationError } from "./errors.js";

export interface LabOrderProps {
  id: string;
  referralId: string;
  patientId: string;
  testType: string;
  status?: LabOrderStatus;
  orderedBy: string;
  orderedAt?: Date;
  sampleCollectedAt?: Date;
  resultReadyAt?: Date;
  resultValue?: string;
  resultInterpretation?: LabInterpretation;
  patientNotifiedAt?: Date;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class LabOrder {
  public readonly id: string;
  public readonly referralId: string;
  public readonly patientId: string;
  public readonly testType: string;
  public status: LabOrderStatus;
  public readonly orderedBy: string;
  public readonly orderedAt: Date;
  public sampleCollectedAt?: Date;
  public resultReadyAt?: Date;
  public resultValue?: string;
  public resultInterpretation?: LabInterpretation;
  public patientNotifiedAt?: Date;
  public notes?: string;
  public readonly createdAt: Date;
  public updatedAt: Date;

  constructor(props: LabOrderProps) {
    if (!props.id) throw new ValidationError("Lab order ID is required");
    if (!props.referralId) throw new ValidationError("Referral ID is required");
    if (!props.patientId) throw new ValidationError("Patient ID is required");
    if (!props.testType) throw new ValidationError("Test type is required");

    this.id = props.id;
    this.referralId = props.referralId;
    this.patientId = props.patientId;
    this.testType = props.testType;
    this.status = props.status ?? LabOrderStatus.ORDERED;
    this.orderedBy = props.orderedBy;
    this.orderedAt = props.orderedAt ?? new Date();
    this.sampleCollectedAt = props.sampleCollectedAt;
    this.resultReadyAt = props.resultReadyAt;
    this.resultValue = props.resultValue;
    this.resultInterpretation = props.resultInterpretation;
    this.patientNotifiedAt = props.patientNotifiedAt;
    this.notes = props.notes;
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? new Date();
  }

  public recordSampleCollected(collectedAt: Date = new Date()): void {
    this.status = LabOrderStatus.SAMPLE_COLLECTED;
    this.sampleCollectedAt = collectedAt;
    this.updatedAt = new Date();
  }

  public recordResult(params: {
    resultValue: string;
    interpretation?: LabInterpretation;
    resultReadyAt?: Date;
  }): void {
    if (!params.resultValue) {
      throw new ValidationError("Result value is required");
    }
    this.status = LabOrderStatus.RESULT_READY;
    this.resultValue = params.resultValue;
    this.resultInterpretation = params.interpretation;
    this.resultReadyAt = params.resultReadyAt ?? new Date();
    this.updatedAt = new Date();
  }

  public recordPatientNotified(notifiedAt: Date = new Date()): void {
    this.status = LabOrderStatus.PATIENT_NOTIFIED;
    this.patientNotifiedAt = notifiedAt;
    this.updatedAt = new Date();
  }
}
