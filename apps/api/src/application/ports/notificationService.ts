import { PreferredLanguage } from "../../domain/types.js";

export interface SendMessageOptions {
  toPhoneNumber: string;
  recipientName: string;
  language: PreferredLanguage;
  templateType: "REFERRAL_FOLLOW_UP" | "APPOINTMENT_REMINDER";
  variables: Record<string, string>;
}

export interface SentNotificationRecord {
  id: string;
  toPhoneNumber: string;
  messageText: string;
  sentAt: Date;
  status: "RECORDED_ONLY_STUB";
}

export interface INotificationService {
  recordSmsAttempt(options: SendMessageOptions): Promise<SentNotificationRecord>;
  recordCallAttempt(options: SendMessageOptions): Promise<SentNotificationRecord>;
}
