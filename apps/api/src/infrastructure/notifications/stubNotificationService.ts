import crypto from "node:crypto";
import {
  INotificationService,
  SendMessageOptions,
  SentNotificationRecord,
  buildNotificationTemplate,
} from "../../application/ports/notificationService.js";

export class StubNotificationService implements INotificationService {
  private sentRecords: SentNotificationRecord[] = [];

  public async recordSmsAttempt(options: SendMessageOptions): Promise<SentNotificationRecord> {
    const message = buildNotificationTemplate(options);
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
    const message = buildNotificationTemplate(options);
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

  public getHistory(): SentNotificationRecord[] {
    return [...this.sentRecords];
  }

  public clear(): void {
    this.sentRecords = [];
  }
}
