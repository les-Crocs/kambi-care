import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { useToast } from "../../../components/feedback/Toast";
import { Button } from "../../../components/ui/Button";
import { TextareaField } from "../../../components/ui/Field";
import { Section } from "../../../components/ui/Section";
import type { Referral, SessionUser } from "../../../lib/api/contract";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { queryKeys } from "../../../lib/api/queryKeys";
import { canUpdateStatus } from "../../../lib/auth/permissions";
import { statusLabel } from "../../../lib/format/labels";
import { useUpdateReferralStatus } from "../hooks/useReferrals";
import { recordNoShow, escalateReferral } from "../services/referralService";

type Pending = { status: "ATTENDED" | "CLOSED" | "NO_SHOW" | "ESCALATED" } | null;

/**
 * Progress actions: mark attended, mark no-show, escalate, or close with reason.
 */
export function StatusActions({ referral, user }: { referral: Referral; user: SessionUser }) {
  const permission = canUpdateStatus(user, referral);
  const mutation = useUpdateReferralStatus(referral.id);
  const queryClient = useQueryClient();
  const toast = useToast();
  const [pending, setPending] = useState<Pending>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submittingCustom, setSubmittingCustom] = useState(false);
  const [customError, setCustomError] = useState<unknown>(null);

  const canMarkAttended = referral.status === "BOOKED";
  const canMarkNoShow = referral.status === "BOOKED";
  const canClose = referral.status !== "CLOSED";
  const canEscalate = referral.status !== "CLOSED" && referral.status !== "ESCALATED";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pending) return;

    if ((pending.status === "CLOSED" || pending.status === "ESCALATED") && !reason.trim()) {
      setReasonError(`Give a reason for ${pending.status === "CLOSED" ? "closing" : "escalating"} this referral.`);
      return;
    }

    try {
      if (pending.status === "NO_SHOW") {
        setSubmittingCustom(true);
        await recordNoShow(referral.id, reason.trim() || undefined);
        await queryClient.invalidateQueries({ queryKey: queryKeys.referrals.detail(referral.id) });
        toast.success("Patient recorded as no-show. Follow-up re-flagged.");
      } else if (pending.status === "ESCALATED") {
        setSubmittingCustom(true);
        await escalateReferral(referral.id, reason.trim());
        await queryClient.invalidateQueries({ queryKey: queryKeys.referrals.detail(referral.id) });
        toast.success("Referral escalated to supervisor.");
      } else {
        await mutation.mutateAsync({ status: pending.status, reason: reason.trim() || undefined });
        toast.success(pending.status === "ATTENDED" ? "Marked as attended." : "Referral closed.");
      }

      setPending(null);
      setReason("");
      setCustomError(null);
    } catch (err) {
      setCustomError(err);
    } finally {
      setSubmittingCustom(false);
    }
  }

  const activeError = customError || (mutation.isError ? mutation.error : null);
  const errorCode = activeError ? toApiError(activeError).code : null;
  const isBusy = mutation.isPending || submittingCustom;

  return (
    <Section title="Referral progress" id="status">
      <p className="mb-3 text-sm text-slate-600">
        Current status: <strong className="text-slate-900">{statusLabel(referral.status)}</strong>
      </p>

      {!permission.allowed ? (
        <InlineAlert tone="info">{permission.reason}</InlineAlert>
      ) : !canMarkAttended && !canClose && !canEscalate ? (
        <p className="text-sm text-slate-500">This referral is closed. No further actions.</p>
      ) : pending ? (
        <form onSubmit={submit} noValidate className="space-y-3" aria-label={`Action: ${pending.status}`}>
          {errorCode && (
            <InlineAlert tone="danger" role="alert">
              <p>{describeErrorCode(errorCode)}</p>
              <p className="mt-1 text-xs">
                Error code: <code className="font-mono font-semibold">{errorCode}</code>
              </p>
            </InlineAlert>
          )}
          {pending.status === "CLOSED" || pending.status === "ESCALATED" ? (
            <TextareaField
              label={pending.status === "CLOSED" ? "Reason for closing" : "Reason for escalation"}
              required
              value={reason}
              error={reasonError ?? undefined}
              maxLength={300}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError(null);
              }}
            />
          ) : pending.status === "NO_SHOW" ? (
            <div className="space-y-2">
              <p className="text-sm text-slate-700">
                Confirm that the patient missed their scheduled appointment. This will release the clinic slot and re-flag the referral for follow-up outreach.
              </p>
              <TextareaField
                label="Notes / Reason (optional)"
                value={reason}
                maxLength={300}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          ) : (
            <p className="text-sm text-slate-700">Confirm that the patient attended their appointment.</p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              variant={pending.status === "CLOSED" || pending.status === "ESCALATED" ? "danger" : "primary"}
              loading={isBusy}
            >
              {pending.status === "CLOSED"
                ? "Close referral"
                : pending.status === "ESCALATED"
                ? "Confirm escalation"
                : pending.status === "NO_SHOW"
                ? "Confirm no-show"
                : "Confirm attended"}
            </Button>
            <Button
              variant="secondary"
              disabled={isBusy}
              onClick={() => {
                setPending(null);
                setReasonError(null);
                setCustomError(null);
                mutation.reset();
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {canMarkAttended && <Button onClick={() => setPending({ status: "ATTENDED" })}>Mark attended</Button>}
          {canMarkNoShow && (
            <Button variant="secondary" onClick={() => setPending({ status: "NO_SHOW" })}>
              Mark no-show
            </Button>
          )}
          {canEscalate && (
            <Button variant="secondary" onClick={() => setPending({ status: "ESCALATED" })}>
              Escalate referral…
            </Button>
          )}
          {canClose && (
            <Button variant="secondary" onClick={() => setPending({ status: "CLOSED" })}>
              Close referral…
            </Button>
          )}
        </div>
      )}
    </Section>
  );
}
