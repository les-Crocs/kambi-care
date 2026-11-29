import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { useToast } from "../../../components/feedback/Toast";
import { Button } from "../../../components/ui/Button";
import { SelectField, TextareaField } from "../../../components/ui/Field";
import { Section } from "../../../components/ui/Section";
import { REFERRAL_PRIORITIES, type ReferralPriority } from "../../../lib/api/contract";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { canCreateCamp } from "../../../lib/auth/permissions";
import { priorityLabel, serviceLineLabel } from "../../../lib/format/labels";
import { useSessionUser } from "../../auth/AuthProvider";
import { CreateCampForm } from "../../camps/components/CreateCampForm";
import { useCamps } from "../../camps/hooks/useCamps";
import { invalidateReferralData } from "../hooks/useReferrals";
import { createReferral } from "../services/referralService";

type Errors = Partial<Record<"campId" | "serviceLine" | "reason", string>>;

/**
 * Health camp → referral (POST /referrals). The service-line options come from
 * the chosen camp's configuration. A new referral goes straight into the follow-up queue.
 */
export function CreateReferralForm({ patientId, onCancel }: { patientId: string; onCancel: () => void }) {
  const user = useSessionUser();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const camps = useCamps();
  const [campId, setCampId] = useState("");
  const [serviceLine, setServiceLine] = useState("");
  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState<ReferralPriority>("ROUTINE");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [addingCamp, setAddingCamp] = useState(false);

  const camp = camps.data?.find((c) => c.id === campId);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const found: Errors = {};
    if (!campId) found.campId = "Choose the camp where the patient was referred.";
    if (!serviceLine) found.serviceLine = "Choose a service line.";
    if (!reason.trim()) found.reason = "Enter the referral reason.";
    else if (reason.trim().length > 500) found.reason = "Keep the reason under 500 characters.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setErrorCode(null);
    try {
      const referral = await createReferral({ patientId, campId, serviceLine, reason: reason.trim(), priority });
      invalidateReferralData(queryClient);
      toast.success("Referral created and added to the follow-up queue.");
      navigate(`/referrals/${encodeURIComponent(referral.id)}`);
    } catch (error) {
      setErrorCode(toApiError(error).code);
      setSubmitting(false);
    }
  }

  return (
    <Section title="Create referral" description="Record why this patient needs follow-up after the camp." id="create-referral">
      {camps.isPending ? (
        <LoadingState label="Loading camps…" />
      ) : camps.isError ? (
        <ErrorState error={camps.error} title="Could not load camps" onRetry={() => camps.refetch()} />
      ) : addingCamp ? (
        <CreateCampForm
          onCancel={() => setAddingCamp(false)}
          onCreated={(created) => {
            setAddingCamp(false);
            setCampId(created.id);
            setServiceLine(created.serviceLines.length === 1 ? (created.serviceLines[0] ?? "") : "");
          }}
        />
      ) : camps.data.length === 0 && !canCreateCamp(user.role) ? (
        <InlineAlert tone="warning" title="No camps recorded">
          A camp coordinator or supervisor needs to record the health camp before referrals can be created.
        </InlineAlert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4" aria-label="Create referral">
          {errorCode && (
            <InlineAlert tone="danger" role="alert" title="The referral was not created">
              <p>{describeErrorCode(errorCode)}</p>
              <p className="mt-1 text-xs">
                Error code: <code className="font-mono font-semibold">{errorCode}</code>
              </p>
            </InlineAlert>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <SelectField
                label="Health camp"
                required
                value={campId}
                error={errors.campId}
                onChange={(e) => {
                  setCampId(e.target.value);
                  setServiceLine("");
                  setErrors((x) => ({ ...x, campId: undefined }));
                }}
              >
                <option value="">{camps.data.length ? "Select camp…" : "No camps yet"}</option>
                {camps.data.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.location})
                  </option>
                ))}
              </SelectField>
              {canCreateCamp(user.role) && (
                <button type="button" className="text-xs font-medium text-teal-700 hover:text-teal-900" onClick={() => setAddingCamp(true)}>
                  + Record a new camp
                </button>
              )}
            </div>

            <SelectField
              label="Service line"
              required
              disabled={!camp}
              value={serviceLine}
              error={errors.serviceLine}
              hint={camp ? undefined : "Choose a camp first."}
              onChange={(e) => {
                setServiceLine(e.target.value);
                setErrors((x) => ({ ...x, serviceLine: undefined }));
              }}
            >
              <option value="">Select service line…</option>
              {camp?.serviceLines.map((line) => (
                <option key={line} value={line}>
                  {serviceLineLabel(line)}
                </option>
              ))}
            </SelectField>

            <SelectField label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as ReferralPriority)}>
              {[...REFERRAL_PRIORITIES].reverse().map((p) => (
                <option key={p} value={p}>
                  {priorityLabel(p)}
                </option>
              ))}
            </SelectField>
          </div>

          <TextareaField
            label="Referral reason"
            required
            maxLength={500}
            value={reason}
            error={errors.reason}
            hint="The clinical reason for referral, as recorded at the camp."
            onChange={(e) => {
              setReason(e.target.value);
              setErrors((x) => ({ ...x, reason: undefined }));
            }}
          />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onCancel} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Create referral
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}
