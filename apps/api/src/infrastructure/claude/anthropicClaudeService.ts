import {
  DraftMessageParams,
  IClaudeService,
  OperationalInsightsParams,
  ReferralSummaryParams,
} from "../../application/ports/claudeService.js";
import { logger } from "../logging/privacyLogger.js";

export class AnthropicClaudeService implements IClaudeService {
  private apiKey?: string;
  private model: string;

  constructor(
    apiKey: string | undefined = process.env.ANTHROPIC_API_KEY,
    model: string = process.env.CLAUDE_MODEL || "claude-3-5-sonnet-20241022"
  ) {
    this.apiKey = apiKey;
    this.model = model;
  }

  public async draftMessage(
    params: DraftMessageParams
  ): Promise<{ draft: string; language: string; model: string }> {
    if (this.apiKey) {
      try {
        const prompt = `You are a healthcare operations assistant for KambiCare, a health camp referral management system in Kenya.
Task: Draft a respectful, clear, and reassuring SMS/message for patient follow-up.
Language: ${params.language === "sw" ? "Kiswahili" : "English"}
Service Line: ${params.serviceLine}
Facility: ${params.facilityName}
Template Type: ${params.templateType}
${params.appointmentDate ? `Appointment Date: ${params.appointmentDate}` : ""}

Guidelines:
- Privacy & KDPA Compliance: Do NOT include patient names or specific diagnosis numbers to safeguard privacy on shared family phones.
- If language is Kiswahili, use natural Kenyan Kiswahili (Sanifu).
- Keep length suitable for standard SMS (under 160 characters if possible, or 2 segments max).
- Emphasize that staff are here to help them access needed care.
- Return ONLY the drafted message text with no conversational preamble or markdown quotes.`;

        const responseText = await this.callAnthropicApi(prompt, 200);
        if (responseText) {
          const trimmed = responseText.trim();
          const draft = params.patientName
            ? trimmed
                .replace(/^Habari\b/i, `Habari ${params.patientName}`)
                .replace(/^Hello\b/i, `Hello ${params.patientName}`)
            : trimmed;
          return {
            draft,
            language: params.language,
            model: this.model,
          };
        }
      } catch (err) {
        logger.warn("Anthropic API call failed, using intelligent fallback", {
          error: (err as Error).message,
        });
      }
    }

    // High quality culturally aligned Kenyan fallback
    const fallbackDraft = this.generateFallbackDraft(params);
    return {
      draft: fallbackDraft,
      language: params.language,
      model: this.apiKey ? this.model : "deterministic-rules-engine",
    };
  }

  public async summarizeReferral(
    params: ReferralSummaryParams
  ): Promise<{ summary: string; recommendedAction: string; model: string }> {
    const attemptsCount = params.contactAttempts.length;
    const lastAttempt = attemptsCount > 0 ? params.contactAttempts[0] : null;

    if (this.apiKey) {
      try {
        const prompt = `You are an operations assistant for KambiCare in Nairobi, Kenya.
Task: Provide a concise administrative summary (2-3 sentences) and recommended next operational action for staff.
Referral ID: ${params.referralId}
Service Line: ${params.serviceLine}
Priority: ${params.priority}
Current Status: ${params.status}
Assigned Owner: ${params.assignedOfficerName || "Unassigned"}
Contact Attempts: ${attemptsCount}
${lastAttempt ? `Last Attempt Channel: ${lastAttempt.channel}, Outcome: ${lastAttempt.outcome}, Note: ${lastAttempt.note || "None"}` : "No contact attempts recorded yet."}
${params.booking ? `Booked Slot: ${params.booking.facilityName} at ${params.booking.startTime}` : "No slot booked."}

Format your response as valid JSON with keys:
{
  "summary": "Administrative overview of what happened last and current state",
  "recommendedAction": "Concrete immediate next action for staff to take"
}`;

        const responseText = await this.callAnthropicApi(prompt, 300);
        if (responseText) {
          const parsed = JSON.parse(responseText.trim().replace(/^```json\s*|\s*```$/g, ""));
          return {
            summary: parsed.summary,
            recommendedAction: parsed.recommendedAction,
            model: this.model,
          };
        }
      } catch (err) {
        logger.warn("Anthropic API call failed for referral summary, using fallback", {
          error: (err as Error).message,
        });
      }
    }

    // Deterministic operational summary
    const fallback = this.generateFallbackSummary(params);
    return {
      summary: fallback.summary,
      recommendedAction: fallback.recommendedAction,
      model: this.apiKey ? this.model : "deterministic-rules-engine",
    };
  }

  public async generateOperationalInsights(
    params: OperationalInsightsParams
  ): Promise<{ insights: string; recommendations: string[]; model: string }> {
    if (this.apiKey) {
      try {
        const prompt = `You are an executive health operations analyst for KambiCare outreach camps.
Analyze these camp follow-up metrics:
- Total Referrals: ${params.totalReferrals}
- Contacted: ${params.contactedCount} (${params.totalReferrals > 0 ? Math.round((params.contactedCount / params.totalReferrals) * 100) : 0}%)
- Awaiting Contact: ${params.awaitingContactCount}
- Overdue Actions: ${params.overdueCount}
- Booked Appointments: ${params.bookedCount}
- Unassigned Referrals: ${params.unassignedCount}

Output valid JSON:
{
  "insights": "Executive operational breakdown of camp performance and bottlenecks",
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
}`;

        const responseText = await this.callAnthropicApi(prompt, 500);
        if (responseText) {
          const parsed = JSON.parse(responseText.trim().replace(/^```json\s*|\s*```$/g, ""));
          return {
            insights: parsed.insights,
            recommendations: parsed.recommendations,
            model: this.model,
          };
        }
      } catch (err) {
        logger.warn("Anthropic API call failed for operational insights, using fallback", {
          error: (err as Error).message,
        });
      }
    }

    const fallback = this.generateFallbackInsights(params);
    return {
      insights: fallback.insights,
      recommendations: fallback.recommendations,
      model: this.apiKey ? this.model : "deterministic-rules-engine",
    };
  }

  private async callAnthropicApi(prompt: string, maxTokens: number): Promise<string | null> {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey!,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!res.ok) {
      throw new Error(`Anthropic API responded with status ${res.status}`);
    }

    const data = (await res.json()) as {
      content?: Array<{ text?: string }>;
    };
    if (data.content && data.content[0] && data.content[0].text) {
      return data.content[0].text;
    }
    return null;
  }

  private generateFallbackDraft(params: DraftMessageParams): string {
    const isSwahili = params.language === "sw";
    const dateStr = params.appointmentDate || (isSwahili ? "tarehe uliyopangiwa" : "your scheduled date");
    const greetingSw = params.patientName ? `Habari ${params.patientName}` : "Habari";
    const greetingEn = params.patientName ? `Hello ${params.patientName}` : "Hello";

    if (params.templateType === "APPOINTMENT_REMINDER") {
      if (isSwahili) {
        return `${greetingSw}, tunakukumbusha kuhusu miadi yako ya kliniki ya ${params.serviceLine} tarehe ${dateStr} katika ${params.facilityName}. Tafadhali wasiliana nasi iwapo unahitaji kubadilisha muda.`;
      }
      return `${greetingEn}, this is a reminder for your upcoming ${params.serviceLine} appointment on ${dateStr} at ${params.facilityName}. Please contact us if you need to reschedule.`;
    }

    if (isSwahili) {
      return `${greetingSw}, kufuatia uchunguzi wako wa hivi karibuni kambini, tunakualika katika kituo cha ${params.facilityName} kwa ukaguzi wa ziada. Tuko hapa kukusaidia.`;
    }
    return `${greetingEn}, following your recent health camp screening, please visit ${params.facilityName} for your follow-up consultation. Our team is ready to assist you.`;
  }

  private generateFallbackSummary(params: ReferralSummaryParams): {
    summary: string;
    recommendedAction: string;
  } {
    const attempts = params.contactAttempts;
    if (params.status === "BOOKED" && params.booking) {
      return {
        summary: `Patient successfully contacted and booked at ${params.booking.facilityName} for ${new Date(params.booking.startTime).toLocaleDateString()}. Total contact attempts: ${attempts.length}.`,
        recommendedAction: "Send appointment SMS reminder 24 hours prior to scheduled visit.",
      };
    }

    if (attempts.length === 0) {
      return {
        summary: `Referral created in status ${params.status} with ${params.priority} priority for ${params.serviceLine}. No outreach contact has been logged yet. Owner: ${params.assignedOfficerName || "Unassigned"}.`,
        recommendedAction: params.assignedOfficerName
          ? "Assigned follow-up officer should initiate telephone outreach today."
          : "Assign a follow-up officer immediately to initiate first contact attempt.",
      };
    }

    const latest = attempts[0];
    return {
      summary: `Last contact attempted on ${new Date(latest.createdAt).toLocaleDateString()} via ${latest.channel.toUpperCase()} with outcome '${latest.outcome}'. Current status: ${params.status}.`,
      recommendedAction: latest.outcome === "NO_ANSWER" || latest.outcome === "BUSY"
        ? "Conduct secondary outreach attempt in alternative time slot or send Kiswahili/English follow-up SMS."
        : "Coordinate clinic slot booking based on patient availability.",
    };
  }

  private generateFallbackInsights(params: OperationalInsightsParams): {
    insights: string;
    recommendations: string[];
  } {
    const contactedPct = params.totalReferrals > 0 ? Math.round((params.contactedCount / params.totalReferrals) * 100) : 0;
    const summary = `Overall camp outreach conversion stands at ${contactedPct}% (${params.contactedCount}/${params.totalReferrals} referrals contacted). There are currently ${params.awaitingContactCount} patients awaiting first contact and ${params.overdueCount} cases requiring immediate attention.`;

    const recommendations: string[] = [];
    if (params.unassignedCount > 0) {
      recommendations.push(`Assign ${params.unassignedCount} unowned referrals to available follow-up officers.`);
    }
    if (params.overdueCount > 0) {
      recommendations.push(`Prioritize calling the ${params.overdueCount} overdue follow-up cases today.`);
    }
    if (params.bookedCount < params.contactedCount) {
      recommendations.push("Increase clinic slot availability to convert contacted patients into confirmed bookings.");
    }
    if (recommendations.length === 0) {
      recommendations.push("Outreach queue is operating at full capacity. Maintain current follow-up pacing.");
    }

    return { insights: summary, recommendations };
  }
}
