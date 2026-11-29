import crypto from "node:crypto";
import {
  INotificationService,
  SendMessageOptions,
  SentNotificationRecord,
} from "../../application/ports/notificationService.js";

export class StubNotificationService implements INotificationService {
  private sentRecords: SentNotificationRecord[] = [];

  public async recordSmsAttempt(options: SendMessageOptions): Promise<SentNotificationRecord> {
    const message = this.buildMessage(options, "SMS");
    const record: SentNotificationRecord = {
      id: crypto.randomUUID(),
      toPhoneNumber: options.toPhoneNumber,
      messageText: message,
      sentAt: new Date(),
      status: "RECORDED_ONLY_STUB",
    };
    this.sentRecords.push(record);
    return record;
  }

  public async recordCallAttempt(options: SendMessageOptions): Promise<SentNotificationRecord> {
    const message = this.buildMessage(options, "CALL");
    const record: SentNotificationRecord = {
      id: crypto.randomUUID(),
      toPhoneNumber: options.toPhoneNumber,
      messageText: message,
      sentAt: new Date(),
      status: "RECORDED_ONLY_STUB",
    };
    this.sentRecords.push(record);
    return record;
  }

  private buildMessage(options: SendMessageOptions, _type: "SMS" | "CALL"): string {
    const isSwahili = options.language === "sw";
    const clinic = options.variables.clinicName ?? "Kambi Clinic";
    const date = options.variables.appointmentDate ?? "tarehe iliyopangwa";

    if (options.templateType === "APPOINTMENT_REMINDER") {
      if (isSwahili) {
        return `Habari ${options.recipientName}, tunakukumbusha kuhusu miadi yako ya huduma za afya tarehe ${date} katika ${clinic}. Tafadhali wasiliana nasi ikiwa unahitaji kubadilisha muda.`;
      }
      return `Hello ${options.recipientName}, this is a reminder for your upcoming clinic appointment on ${date} at ${clinic}. Please contact us if you need to reschedule.`;
    }

    if (isSwahili) {
      return `Habari ${options.recipientName}, kufuatia uchunguzi wako wa hivi karibuni kambini, tafadhali wasiliana na kituo cha afya cha ${clinic} kwa ukaguzi wa kina.`;
    }
    return `Hello ${options.recipientName}, following your recent health camp screening, please visit ${clinic} for your follow-up consultation.`;
  }

  public getHistory(): SentNotificationRecord[] {
    return [...this.sentRecords];
  }

  public clear(): void {
    this.sentRecords = [];
  }
}
