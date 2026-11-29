import { Link } from "react-router";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { Badge } from "../../../components/ui/Badge";
import { DetailItem, DetailList } from "../../../components/ui/DetailList";
import { Section } from "../../../components/ui/Section";
import type { ReferralDetail } from "../../../lib/api/contract";
import { describeDue, formatDate, formatDateTime } from "../../../lib/format/dates";
import {
  channelLabel,
  languageLabel,
  outcomeLabel,
  outcomeTone,
  ownerLabel,
  serviceLineLabel,
  suggestedNextStep,
} from "../../../lib/format/labels";
import { patientName } from "../../../lib/format/patient";
import { useCamps } from "../../camps/hooks/useCamps";

/** Who the patient is, why they were referred, who owns it, what happened last and what's next. */
export function ReferralOverview({ detail, currentUserId }: { detail: ReferralDetail; currentUserId: string }) {
  const { referral, patient, contactAttempts } = detail;
  const { data: camps } = useCamps();
  const camp = camps?.find((c) => c.id === referral.campId);
  const last = contactAttempts.length
    ? [...contactAttempts].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0]
    : undefined;
  const owner = ownerLabel(referral.assignedOfficerId, currentUserId);
  const due = describeDue(referral.nextActionDueOn);
  const nextStep = suggestedNextStep(referral.status);

  return (
    <Section title="Referral overview" id="overview">
      <div className="space-y-5">
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">Patient</p>
              {patient ? (
                <Link
                  to={`/patients/${encodeURIComponent(patient.id)}`}
                  className="font-semibold text-navy-950 hover:underline"
                >
                  {patientName(patient)}
                </Link>
              ) : (
                <p className="font-semibold text-slate-700">Patient record not found</p>
              )}
              {patient && <p className="text-xs text-slate-500">{patient.patientNumber}</p>}
            </div>
            {patient && (
              <Badge tone={patient.consentToContact ? "success" : "danger"}>
                {patient.consentToContact ? "Consent to contact" : "No consent to contact"}
              </Badge>
            )}
          </div>
          {patient && (
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Phone</dt>
                <dd>
                  <a href={`tel:${patient.phoneNumber}`} className="font-mono text-teal-800 hover:underline">
                    {patient.phoneNumber}
                  </a>
                </dd>
              </div>
              {patient.alternativePhone && (
                <div>
                  <dt className="text-xs text-slate-500">Alternative phone</dt>
                  <dd>
                    <a href={`tel:${patient.alternativePhone}`} className="font-mono text-teal-800 hover:underline">
                      {patient.alternativePhone}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-slate-500">Preferred language</dt>
                <dd>{languageLabel(patient.preferredLanguage)}</dd>
              </div>
            </dl>
          )}
          {patient && !patient.consentToContact && (
            <InlineAlert tone="danger" className="mt-3">
              This patient has not consented to follow-up contact. Check with a supervisor before calling or sending SMS.
            </InlineAlert>
          )}
        </div>

        <DetailList>
          <DetailItem label="Referral reason" wide>
            {referral.reason}
          </DetailItem>
          <DetailItem label="Service line">{serviceLineLabel(referral.serviceLine)}</DetailItem>
          <DetailItem label="Camp">{camp ? `${camp.name} (${camp.location})` : referral.campId}</DetailItem>
          <DetailItem label="Owner">
            <span className={owner === "Unowned" ? "font-medium text-amber-700" : undefined}>{owner}</span>
          </DetailItem>
          <DetailItem label="Referred on">{formatDate(referral.createdAt)}</DetailItem>
          <DetailItem label="Last contact">
            {last ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <Badge tone={outcomeTone(last.outcome)}>{outcomeLabel(last.outcome)}</Badge>
                <span className="text-slate-600">
                  {channelLabel(last.channel)} · {formatDateTime(last.createdAt)}
                </span>
              </span>
            ) : (
              <span className="text-slate-500">No contact yet</span>
            )}
          </DetailItem>
          <DetailItem label="Next action due">
            {referral.nextActionDueOn ? (
              <>
                {formatDate(referral.nextActionDueOn)}
                {due && <span className="ml-1 text-slate-500">({due})</span>}
              </>
            ) : (
              <span className="text-slate-500">Not set</span>
            )}
          </DetailItem>
          {nextStep && (
            <DetailItem label="Suggested next step" wide>
              {nextStep}
            </DetailItem>
          )}
        </DetailList>
      </div>
    </Section>
  );
}
