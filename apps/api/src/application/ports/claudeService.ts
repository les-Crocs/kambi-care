export interface DraftMessageParams {
  patientName?: string;
  language: "en" | "sw";
  serviceLine: string;
  facilityName: string;
  appointmentDate?: string;
  templateType: "REFERRAL_FOLLOW_UP" | "APPOINTMENT_REMINDER";
}

export interface ReferralSummaryParams {
  referralId: string;
  patientName: string;
  serviceLine: string;
  status: string;
  priority: string;
  assignedOfficerName?: string;
  contactAttempts: Array<{
    channel: string;
    outcome: string;
    createdAt: Date;
    note?: string;
  }>;
  booking?: {
    facilityName: string;
    startTime: Date;
  } | null;
}

export interface OperationalInsightsParams {
  totalReferrals: number;
  contactedCount: number;
  awaitingContactCount: number;
  overdueCount: number;
  bookedCount: number;
  unassignedCount: number;
}

export interface IClaudeService {
  draftMessage(params: DraftMessageParams): Promise<{ draft: string; language: string; model: string }>;
  summarizeReferral(params: ReferralSummaryParams): Promise<{ summary: string; recommendedAction: string; model: string }>;
  generateOperationalInsights(params: OperationalInsightsParams): Promise<{ insights: string; recommendations: string[]; model: string }>;
}
