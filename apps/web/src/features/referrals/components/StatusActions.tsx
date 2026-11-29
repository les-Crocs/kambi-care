import { useState, type FormEvent } from "react";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { useToast } from "../../../components/feedback/Toast";
import { Button } from "../../../components/ui/Button";
import { TextareaField } from "../../../components/ui/Field";
import { Section } from "../../../components/ui/Section";
import type { Referral, ReferralStatus, SessionUser } from "../../../lib/api/contract";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { canUpdateStatus } from "../../../lib/auth/permissions";
import { statusLabel } from "../../../lib/format/labels";
import { useUpdateReferralStatus } from "../hooks/useReferrals";

type Pending = { status: Extract<ReferralStatus, "ATTENDED" | "CLOSED"> } | null;

/**
 * Progress actions via PATCH /referrals/:id/status. Only the two transitions the
 * workflow needs are offered: mark attended (backend: only from BOOKED) and
 * close, which needs a reason.
 */
export function StatusActions({ referral, user }: { referral: Referral; user: SessionUser }) {
  const permission = canUpdateStatus(user, referral);
  const mutation = useUpdateReferralStatus(referral.id);
  const toast = useToast();
  const [pending, setPending] = useState<Pending>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  const canMarkAttended = referral.status === "BOOKED";
  const canClose = referral.status !== "CLOSED";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!pending || mutation.isPending) return;
    if (pending.status === "CLOSED" && !reason.trim()) {
      setReasonError("Give a reason for closing this referral.");
      return;
    }
    try {
      await mutation.mutateAsync({ status: pending.status, reason: reason.trim() || undefined });
      toast.success(pending.status === "ATTENDED" ? "Marked as attended." : "Referral closed.");
      setPending(null);
      setReason("");
    } catch {
      // Shown from mutation.error.
    }
  }

  const errorCode = mutation.isError ? toApiError(mutation.error).code : null;

  return (
    <Section title="Referral progress" id="status">
      <p className="mb-3 text-sm text-slate-600">
        Current status: <strong className="text-slate-900">{statusLabel(referral.status)}</strong>
      </p>

      {!permission.allowed ? (
        <InlineAlert tone="info">{permission.reason}</InlineAlert>
      ) : !canMarkAttended && !canClose ? (
        <p className="text-sm text-slate-500">This referral is closed. No further actions.</p>
      ) : pending ? (
        <form onSubmit={submit} noValidate className="space-y-3" aria-label={pending.status === "CLOSED" ? "Close referral" : "Mark attended"}>
          {errorCode && (
            <InlineAlert tone="danger" role="alert">
              <p>{describeErrorCode(errorCode)}</p>
              <p className="mt-1 text-xs">
                Error code: <code className="font-mono font-semibold">{errorCode}</code>
              </p>
            </InlineAlert>
          )}
          {pending.status === "CLOSED" ? (
            <TextareaField
              label="Reason for closing"
              required
              value={reason}
              error={reasonError ?? undefined}
              maxLength={300}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError(null);
              }}
            />
          ) : (
            <p className="text-sm text-slate-700">Confirm that the patient attended their appointment.</p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" variant={pending.status === "CLOSED" ? "danger" : "primary"} loading={mutation.isPending}>
              {pending.status === "CLOSED" ? "Close referral" : "Confirm attended"}
            </Button>
            <Button
              variant="secondary"
              disabled={mutation.isPending}
              onClick={() => {
                setPending(null);
                setReasonError(null);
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
