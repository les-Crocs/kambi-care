import crypto from "node:crypto";
import {
  INotificationService,
  SendMessageOptions,
  SentNotificationRecord,
  buildNotificationTemplate,
} from "../../application/ports/notificationService.js";
import { ICommunicationRepository } from "../../application/ports/communicationRepository.js";
import { CommunicationLog } from "../../domain/communicationLog.js";
import { CommunicationStatus } from "../../domain/types.js";

export interface TwilioNotificationConfig {
  accountSid: string;
  authToken: string;
  fromNumber: string;
  verifiedNumbers?: string[] | string;
  demoRecipientPhone?: string;
  communicationRepo?: ICommunicationRepository;
  apiUrl?: string;
}

export class TwilioNotificationService implements INotificationService {
  private readonly accountSid: string;
  private readonly authToken: string;
  private readonly fromNumber: string;
  private readonly verifiedNumbers: string[];
  private readonly demoRecipientPhone?: string;
  private readonly communicationRepo?: ICommunicationRepository;
  private readonly apiUrl?: string;

  constructor(config: TwilioNotificationConfig) {
    this.accountSid = config.accountSid;
    this.authToken = config.authToken;
    this.fromNumber = config.fromNumber;
    this.demoRecipientPhone = config.demoRecipientPhone
      ? this.normalizePhone(config.demoRecipientPhone)
      : undefined;

    if (Array.isArray(config.verifiedNumbers)) {
      this.verifiedNumbers = config.verifiedNumbers.map((p) => this.normalizePhone(p));
    } else if (typeof config.verifiedNumbers === "string" && config.verifiedNumbers.trim().length > 0) {
      this.verifiedNumbers = config.verifiedNumbers
        .split(",")
        .map((p) => this.normalizePhone(p))
        .filter((p) => p.length > 0);
    } else {
      this.verifiedNumbers = [];
    }

    this.communicationRepo = config.communicationRepo;
    this.apiUrl = config.apiUrl;
  }

  public async recordSmsAttempt(options: SendMessageOptions): Promise<SentNotificationRecord> {
    // Controlled bilingual templates only (never send free text)
    const messageText = buildNotificationTemplate(options);

    // Resolve target phone against trial account verification constraints
    const targetResolution = this.resolveRecipientPhone(options.toPhoneNumber);

    if (!targetResolution.allowed) {
      // Do not log recipient phone number
      console.warn(`[TwilioNotification] dispatch_skipped=unverified_number status=FAILED`);

      if (options.referralId && this.communicationRepo) {
        await this.communicationRepo.create(
          new CommunicationLog({
            id: crypto.randomUUID(),
            referralId: options.referralId,
            patientId: options.patientId ?? "",
            channel: "sms",
            direction: "outbound",
            recipientPhone: targetResolution.phone,
            message: messageText,
            status: CommunicationStatus.FAILED,
            providerRef: undefined,
            sentAt: new Date(),
          })
        );
      }

      return {
        id: crypto.randomUUID(),
        toPhoneNumber: targetResolution.phone,
        messageText,
        sentAt: new Date(),
        status: "FAILED",
        providerRef: undefined,
      };
    }

    const targetPhone = targetResolution.phone;
    const url =
      this.apiUrl ||
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(this.accountSid)}/Messages.json`;

    const credentials = Buffer.from(`${this.accountSid}:${this.authToken}`).toString("base64");
    const bodyParams = new URLSearchParams();
    bodyParams.append("To", targetPhone);
    bodyParams.append("From", this.fromNumber);
    bodyParams.append("Body", messageText);

    let providerSid: string | undefined;
    let twilioStatus: string = "FAILED";
    let commStatus: CommunicationStatus = CommunicationStatus.FAILED;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: bodyParams.toString(),
      });

      const responseBody = (await response.json().catch(() => ({}))) as Record<string, any>;
      providerSid = responseBody.sid;
      twilioStatus = (responseBody.status as string) || (response.ok ? "queued" : "failed");

      // Strictly log message ID and status only (no phone numbers or message bodies)
      console.log(
        `[TwilioNotification] message_id=${providerSid || "none"} status=${twilioStatus}`
      );

      if (response.ok) {
        commStatus = this.mapTwilioStatus(twilioStatus);
      } else {
        commStatus = CommunicationStatus.FAILED;
      }
    } catch {
      console.warn(`[TwilioNotification] message_id=none status=error_network`);
      commStatus = CommunicationStatus.FAILED;
      twilioStatus = "FAILED";
    }

    // Record send in referral communication history with delivery status returned by Twilio
    if (options.referralId && this.communicationRepo) {
      await this.communicationRepo.create(
        new CommunicationLog({
          id: crypto.randomUUID(),
          referralId: options.referralId,
          patientId: options.patientId ?? "",
          channel: "sms",
          direction: "outbound",
          recipientPhone: targetPhone,
          message: messageText,
          status: commStatus,
          providerRef: providerSid,
          sentAt: new Date(),
        })
      );
    }

    return {
      id: crypto.randomUUID(),
      toPhoneNumber: targetPhone,
      messageText,
      sentAt: new Date(),
      status: twilioStatus.toUpperCase(),
      providerRef: providerSid,
    };
  }

  public async recordCallAttempt(options: SendMessageOptions): Promise<SentNotificationRecord> {
    const message = buildNotificationTemplate(options);
    return {
      id: crypto.randomUUID(),
      toPhoneNumber: options.toPhoneNumber,
      messageText: message,
      sentAt: new Date(),
      status: "RECORDED_ONLY_STUB",
    };
  }

  private resolveRecipientPhone(phone: string): { phone: string; allowed: boolean } {
    const normalized = this.normalizePhone(phone);

    // If verified numbers are explicitly set, check if target phone is in list
    if (this.verifiedNumbers.length > 0) {
      if (this.verifiedNumbers.includes(normalized)) {
        return { phone: normalized, allowed: true };
      }
      // If fictional or unverified, route to configured demo recipient phone if available
      if (this.demoRecipientPhone) {
        return { phone: this.demoRecipientPhone, allowed: true };
      }
      return { phone: normalized, allowed: false };
    }

    // If demo recipient phone is set and target looks fictional, route to demo verified phone
    if (this.demoRecipientPhone) {
      return { phone: this.demoRecipientPhone, allowed: true };
    }

    return { phone: normalized, allowed: true };
  }

  private normalizePhone(phone: string): string {
    return phone.replace(/[\s\-()]/g, "");
  }

  private mapTwilioStatus(status: string): CommunicationStatus {
    const s = status.toLowerCase();
    if (s === "delivered") return CommunicationStatus.DELIVERED;
    if (s === "sent") return CommunicationStatus.SENT;
    if (s === "failed" || s === "undelivered") return CommunicationStatus.FAILED;
    return CommunicationStatus.QUEUED;
  }
}
