import { PreferredLanguage } from "../../domain/types.js";

export interface SendMessageOptions {
  toPhoneNumber: string;
  recipientName: string;
  language: PreferredLanguage;
  templateType: "REFERRAL_FOLLOW_UP" | "APPOINTMENT_REMINDER";
  variables: Record<string, string>;
  referralId?: string;
  patientId?: string;
}

export interface SentNotificationRecord {
  id: string;
  toPhoneNumber: string;
  messageText: string;
  sentAt: Date;
  status: "RECORDED_ONLY_STUB" | "QUEUED" | "SENT" | "DELIVERED" | "FAILED" | string;
  providerRef?: string;
}

export interface INotificationService {
  recordSmsAttempt(options: SendMessageOptions): Promise<SentNotificationRecord>;
  recordCallAttempt(options: SendMessageOptions): Promise<SentNotificationRecord>;
}

export function buildNotificationTemplate(options: SendMessageOptions): string {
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
