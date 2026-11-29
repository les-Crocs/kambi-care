import { useState } from "react";
import { Link, useParams } from "react-router";
import { EmptyState } from "../../../components/feedback/EmptyState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { DetailItem, DetailList } from "../../../components/ui/DetailList";
import { Section } from "../../../components/ui/Section";
import { isApiError } from "../../../lib/api/errors";
import { canCreateReferral } from "../../../lib/auth/permissions";
import { formatDate } from "../../../lib/format/dates";
import { languageLabel, serviceLineLabel } from "../../../lib/format/labels";
import { patientName, shortId } from "../../../lib/format/patient";
import { useSessionUser } from "../../auth/AuthProvider";
import { ReferralBadges } from "../../referrals/components/ReferralBadges";
import { CreateReferralForm } from "../../referrals/components/CreateReferralForm";
import { usePatient, usePatientReferrals } from "../hooks/usePatients";

const GENDER_LABELS: Record<string, string> = { F: "Female", M: "Male", OTHER: "Other" };

export function PatientDetailPage() {
  const { patientId = "" } = useParams<{ patientId: string }>();
  const user = useSessionUser();
  const patient = usePatient(patientId);
  const referrals = usePatientReferrals(patientId);
  const [creating, setCreating] = useState(false);

  const back = (
    <Link to="/patients" className="mb-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-900">
      <span aria-hidden="true">←</span> Back to patients
    </Link>
  );

  if (patient.isPending) return <>{back}<LoadingState label="Loading patient…" /></>;
  if (patient.isError) {
    return (
      <>
        {back}
        {isApiError(patient.error) && patient.error.status === 404 ? (
          <EmptyState title="Patient not found" description="The record may have been removed." />
        ) : (
          <ErrorState error={patient.error} title="Could not load this patient" onRetry={() => patient.refetch()} />
        )}
      </>
    );
  }

  const p = patient.data;
  const mayRefer = canCreateReferral(user.role);

  return (
    <>
      {back}
      {/* Generic title on purpose: patient names stay out of the document title. */}
      <PageHeader title="Patient record" description={`Patient number ${p.patientNumber}`} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Section title={patientName(p)}>
            <DetailList className="sm:grid-cols-1">
              <DetailItem label="Phone">
                <a href={`tel:${p.phoneNumber}`} className="font-mono text-teal-800 hover:underline">
                  {p.phoneNumber}
                </a>
              </DetailItem>
              {p.alternativePhone && <DetailItem label="Alternative phone">{p.alternativePhone}</DetailItem>}
              <DetailItem label="Preferred language">{languageLabel(p.preferredLanguage)}</DetailItem>
              {p.gender && <DetailItem label="Gender">{GENDER_LABELS[p.gender] ?? p.gender}</DetailItem>}
              {p.age !== undefined && p.age !== null && <DetailItem label="Age">{p.age}</DetailItem>}
              <DetailItem label="Consent to contact">
                <Badge tone={p.consentToContact ? "success" : "danger"}>{p.consentToContact ? "Given" : "Not given"}</Badge>
              </DetailItem>
              <DetailItem label="Registered">{formatDate(p.createdAt)}</DetailItem>
            </DetailList>
          </Section>
        </div>

        <div className="space-y-5 lg:col-span-2">
          {creating ? (
            <CreateReferralForm patientId={p.id} onCancel={() => setCreating(false)} />
          ) : (
            <Section
              title="Referrals"
              actions={
                mayRefer ? (
                  <Button size="sm" onClick={() => setCreating(true)}>
                    Create referral
                  </Button>
                ) : undefined
              }
            >
              {referrals.isPending && <LoadingState label="Loading referrals…" />}
              {referrals.isError && <ErrorState error={referrals.error} title="Could not load referrals" onRetry={() => referrals.refetch()} />}
              {referrals.data && referrals.data.length === 0 && (
                <p className="text-sm text-slate-500">
                  No referrals for this patient yet.
                  {!mayRefer && " Referrals are created by clinicians, camp coordinators and supervisors."}
                </p>
              )}
              {referrals.data && referrals.data.length > 0 && (
                <ul className="space-y-2">
                  {referrals.data.map((r) => (
                    <li key={r.id}>
                      <Link
                        to={`/referrals/${encodeURIComponent(r.id)}`}
                        className="flex flex-col gap-2 rounded-md border border-slate-200 p-3 hover:border-slate-400 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="min-w-0">
                          <span className="font-medium text-navy-950">{serviceLineLabel(r.serviceLine)}</span>
                          <span className="ml-2 text-xs text-slate-500">
                            Ref {shortId(r.id)} · {formatDate(r.createdAt)}
                          </span>
                          <span className="block truncate text-sm text-slate-600">{r.reason}</span>
                        </span>
                        <ReferralBadges referral={r} hideRoutine />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
