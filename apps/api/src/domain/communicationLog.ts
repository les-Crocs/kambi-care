import { CommunicationStatus } from "./types.js";

export interface CommunicationLogProps {
  id: string;
  referralId: string;
  patientId: string;
  channel?: "sms" | "whatsapp";
  direction?: "outbound" | "inbound";
  recipientPhone: string;
  message: string;
  status?: CommunicationStatus;
  providerRef?: string;
  sentAt?: Date;
  deliveredAt?: Date;
  createdAt?: Date;
}

export class CommunicationLog {
  public readonly id: string;
  public readonly referralId: string;
  public readonly patientId: string;
  public readonly channel: "sms" | "whatsapp";
  public readonly direction: "outbound" | "inbound";
  public readonly recipientPhone: string;
  public readonly message: string;
  public status: CommunicationStatus;
  public providerRef?: string;
  public sentAt?: Date;
  public deliveredAt?: Date;
  public readonly createdAt: Date;

  constructor(props: CommunicationLogProps) {
    this.id = props.id;
    this.referralId = props.referralId;
    this.patientId = props.patientId;
    this.channel = props.channel ?? "sms";
    this.direction = props.direction ?? "outbound";
    this.recipientPhone = props.recipientPhone;
    this.message = props.message;
    this.status = props.status ?? CommunicationStatus.QUEUED;
    this.providerRef = props.providerRef;
    this.sentAt = props.sentAt;
    this.deliveredAt = props.deliveredAt;
    this.createdAt = props.createdAt ?? new Date();
  }
}
