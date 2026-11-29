import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { useToast } from "../../../components/feedback/Toast";
import { Button } from "../../../components/ui/Button";
import { TextareaField } from "../../../components/ui/Field";
import { Section } from "../../../components/ui/Section";
import type { AppointmentSlot, Referral, SessionUser } from "../../../lib/api/contract";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { queryKeys } from "../../../lib/api/queryKeys";
import { canBook } from "../../../lib/auth/permissions";
import { formatDate, formatTime } from "../../../lib/format/dates";
import { serviceLineLabel } from "../../../lib/format/labels";
import { cn } from "../../../lib/utils/cn";
import { useBookSlot } from "../../referrals/hooks/useReferrals";
import { listAvailableSlots } from "../services/slotService";
import { cancelBooking, rescheduleBooking } from "../../referrals/services/referralService";

function slotLabel(slot: AppointmentSlot) {
  return `${formatDate(slot.startTime)}, ${formatTime(slot.startTime)}–${formatTime(slot.endTime)}`;
}

function groupByDay(slots: AppointmentSlot[]): Array<[string, AppointmentSlot[]]> {
  const groups = new Map<string, AppointmentSlot[]>();
  for (const slot of [...slots].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))) {
    const day = formatDate(slot.startTime);
    groups.set(day, [...(groups.get(day) ?? []), slot]);
  }
  return [...groups.entries()];
}

/**
 * Booking flow: find open slots for this referral's service line → select →
 * confirm → booked. Supports cancel and reschedule.
 */
export function BookingPanel({
  referral,
  booking,
  user,
}: {
  referral: Referral;
  booking: AppointmentSlot | null;
  user: SessionUser;
}) {
  const permission = canBook(user, referral);
  const toast = useToast();
  const queryClient = useQueryClient();
  const mutation = useBookSlot(referral.id);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Cancellation state
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  // Rescheduling state
  const [rescheduling, setRescheduling] = useState(false);
  const [isRescheduling, setIsRescheduling] = useState(false);

  const slots = useQuery({
    queryKey: queryKeys.slots(referral.serviceLine),
    queryFn: ({ signal }) =>
      listAvailableSlots({ serviceLine: referral.serviceLine, from: new Date().toISOString() }, signal),
    enabled: (open || rescheduling) && permission.allowed,
  });

  const groups = useMemo(() => groupByDay(slots.data ?? []), [slots.data]);
  const selected = slots.data?.find((s) => s.id === selectedId) ?? null;

  async function confirmBooking() {
    if (!selected || mutation.isPending) return;
    try {
      await mutation.mutateAsync(selected.id);
      toast.success("Appointment booked.");
      setOpen(false);
      setConfirming(false);
      setSelectedId(null);
    } catch (error) {
      setConfirming(false);
      if (toApiError(error).code === "SLOT_UNAVAILABLE") {
        setSelectedId(null);
        void slots.refetch();
      }
    }
  }

  async function handleCancel() {
    setIsCancelling(true);
    try {
      await cancelBooking(referral.id, cancelReason.trim() || undefined);
      await queryClient.invalidateQueries({ queryKey: queryKeys.referrals.detail(referral.id) });
      toast.success("Appointment cancelled and slot released.");
      setCancelling(false);
      setCancelReason("");
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setIsCancelling(false);
    }
  }

  async function handleReschedule() {
    if (!selected) return;
    setIsRescheduling(true);
    try {
      await rescheduleBooking(referral.id, selected.id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.referrals.detail(referral.id) });
      toast.success("Appointment rescheduled.");
      setRescheduling(false);
      setSelectedId(null);
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setIsRescheduling(false);
    }
  }

  const errorCode = mutation.isError ? toApiError(mutation.error).code : null;

  return (
    <Section title="Appointment" id="booking">
      {booking && !rescheduling ? (
        <div className="space-y-3">
          <div className="rounded-md border border-teal-200 bg-teal-50 p-3 text-sm text-teal-950">
            <p className="text-xs font-semibold tracking-wide text-teal-800 uppercase">Booked</p>
            <p className="mt-1 font-semibold">{booking.facilityName}</p>
            <p>{slotLabel(booking)}</p>
            <p className="mt-1 text-xs text-teal-800">{serviceLineLabel(booking.serviceLine)} clinic</p>
          </div>

          {cancelling ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-950">
              <p className="font-semibold">Cancel this appointment?</p>
              <p className="mt-1 text-xs text-rose-800">
                This will release the clinic slot so another patient can use it, and return the referral to active follow-up.
              </p>
              <div className="mt-2">
                <TextareaField
                  label="Cancellation reason (optional)"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  maxLength={200}
                />
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button variant="danger" size="sm" onClick={handleCancel} loading={isCancelling}>
                  Confirm cancellation
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setCancelling(false)} disabled={isCancelling}>
                  Back
                </Button>
              </div>
            </div>
          ) : permission.allowed && referral.status === "BOOKED" ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="secondary" size="sm" onClick={() => setRescheduling(true)}>
                Reschedule appointment
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setCancelling(true)} className="text-rose-700 hover:text-rose-900">
                Cancel appointment
              </Button>
            </div>
          ) : null}
        </div>
      ) : rescheduling ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">Choose a new clinic slot</h4>
            <Button variant="ghost" size="sm" onClick={() => setRescheduling(false)}>
              Back to current booking
            </Button>
          </div>

          {slots.isPending && <LoadingState label="Loading open slots…" />}
          {slots.isError && <ErrorState error={slots.error} title="Could not load slots" onRetry={() => slots.refetch()} />}

          {groups.length > 0 && (
            <fieldset>
              <legend className="text-sm font-medium text-slate-800">
                Available {serviceLineLabel(referral.serviceLine)} slots
              </legend>
              <div className="mt-2 max-h-80 space-y-3 overflow-y-auto pr-1">
                {groups.map(([day, daySlots]) => (
                  <div key={day}>
                    <p className="text-xs font-semibold text-slate-500">{day}</p>
                    <div className="mt-1 space-y-1.5">
                      {daySlots.map((slot) => (
                        <label
                          key={slot.id}
                          className={cn(
                            "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm",
                            selectedId === slot.id ? "border-teal-700 bg-teal-50" : "border-slate-200 hover:bg-slate-50",
                          )}
                        >
                          <input
                            type="radio"
                            name="rescheduleSlot"
                            value={slot.id}
                            checked={selectedId === slot.id}
                            onChange={() => setSelectedId(slot.id)}
                            className="size-4 accent-teal-700"
                          />
                          <span>
                            <span className="font-medium text-slate-900">
                              {formatTime(slot.startTime)}–{formatTime(slot.endTime)}
                            </span>
                            <span className="block text-xs text-slate-500">{slot.facilityName}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleReschedule} disabled={!selected} loading={isRescheduling}>
              Confirm reschedule
            </Button>
            <Button variant="secondary" onClick={() => setRescheduling(false)} disabled={isRescheduling}>
              Cancel
            </Button>
          </div>
        </div>
      ) : referral.status === "ATTENDED" || referral.status === "CLOSED" ? (
        <p className="text-sm text-slate-500">No appointment on record.</p>
      ) : !permission.allowed ? (
        <InlineAlert tone="info">{permission.reason}</InlineAlert>
      ) : !open ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">No appointment booked yet.</p>
          <Button variant="secondary" onClick={() => setOpen(true)} className="w-full sm:w-auto">
            Find available slots
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {errorCode && (
            <InlineAlert tone="danger" role="alert" title="Booking failed">
              <p>{describeErrorCode(errorCode)}</p>
              <p className="mt-1 text-xs">
                Error code: <code className="font-mono font-semibold">{errorCode}</code>
              </p>
            </InlineAlert>
          )}

          {slots.isPending && <LoadingState label="Loading open slots…" />}
          {slots.isError && <ErrorState error={slots.error} title="Could not load slots" onRetry={() => slots.refetch()} />}

          {slots.data && slots.data.length === 0 && (
            <InlineAlert tone="warning" title="No open slots">
              There are no upcoming {serviceLineLabel(referral.serviceLine)} clinic slots. A camp coordinator or supervisor
              needs to add slots before this referral can be booked.
            </InlineAlert>
          )}

          {groups.length > 0 && !confirming && (
            <fieldset>
              <legend className="text-sm font-medium text-slate-800">
                Open {serviceLineLabel(referral.serviceLine)} slots
              </legend>
              <div className="mt-2 max-h-80 space-y-3 overflow-y-auto pr-1">
                {groups.map(([day, daySlots]) => (
                  <div key={day}>
                    <p className="text-xs font-semibold text-slate-500">{day}</p>
                    <div className="mt-1 space-y-1.5">
                      {daySlots.map((slot) => (
                        <label
                          key={slot.id}
                          className={cn(
                            "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm",
                            selectedId === slot.id ? "border-teal-700 bg-teal-50" : "border-slate-200 hover:bg-slate-50",
                          )}
                        >
                          <input
                            type="radio"
                            name="slot"
                            value={slot.id}
                            checked={selectedId === slot.id}
                            onChange={() => setSelectedId(slot.id)}
                            className="size-4 accent-teal-700"
                          />
                          <span>
                            <span className="font-medium text-slate-900">
                              {formatTime(slot.startTime)}–{formatTime(slot.endTime)}
                            </span>
                            <span className="block text-xs text-slate-500">{slot.facilityName}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          {confirming && selected ? (
            <div className="rounded-md border border-navy-200 bg-navy-50 p-3 text-sm" role="group" aria-label="Confirm booking">
              <p className="font-semibold text-navy-950">Confirm this appointment?</p>
              <p className="mt-1 text-navy-900">
                {selected.facilityName}
                <br />
                {slotLabel(selected)}
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button onClick={confirmBooking} loading={mutation.isPending}>
                  Confirm booking
                </Button>
                <Button variant="secondary" onClick={() => setConfirming(false)} disabled={mutation.isPending}>
                  Back
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => setConfirming(true)} disabled={!selected}>
                Book selected slot
              </Button>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}
    </Section>
  );
}
