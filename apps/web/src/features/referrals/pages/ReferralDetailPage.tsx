import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Card } from "../../../components/ui/Card";
import { Badge, type BadgeTone } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { TextField, SelectField, TextareaField } from "../../../components/ui/Field";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import {
  fetchReferralDetails,
  recordContactAttempt,
  type ContactAttemptRecord,
  type RecordContactAttemptPayload,
} from "../services/referralService";
import {
  fetchAvailableSlots,
  bookReferralSlot,
  type AvailableSlot,
} from "../services/slotService";
import { draftClaudeMessage } from "../../claude/services/claudeService";

const UNREACHED_OUTCOMES = new Set([
  "NO_ANSWER",
  "BUSY",
  "WRONG_NUMBER",
  "CALL_LATER",
  "LEFT_MESSAGE",
]);

function getOutcomeTone(outcome: string): BadgeTone {
  if (outcome.startsWith("REACHED_CONFIRMED")) return "success";
  if (outcome.startsWith("REACHED")) return "info";
  if (outcome === "WRONG_NUMBER") return "danger";
  return "warning";
}

export function ReferralDetailPage() {
  const { referralId } = useParams<{ referralId: string }>();
  const queryClient = useQueryClient();

  // Contact attempt form state
  const [channel, setChannel] = useState<RecordContactAttemptPayload["channel"]>("PHONE_CALL");
  const [outcome, setOutcome] = useState<RecordContactAttemptPayload["outcome"]>("REACHED_CONFIRMED");
  const [note, setNote] = useState("");
  const [nextActionDueOn, setNextActionDueOn] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Booking state
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Claude assistant state
  const [claudeLang, setClaudeLang] = useState<"EN" | "SW">("SW");
  const [claudeDraft, setClaudeDraft] = useState<string | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [claudeError, setClaudeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["referrals", referralId],
    queryFn: ({ signal }) => fetchReferralDetails(referralId ?? "", signal),
    enabled: Boolean(referralId),
  });

  const serviceLine = data?.referral?.serviceLine;

  const {
    data: slots,
    isLoading: slotsLoading,
    error: slotsError,
  } = useQuery({
    queryKey: ["slots", serviceLine],
    queryFn: ({ signal }) => fetchAvailableSlots(serviceLine, signal),
    enabled: Boolean(serviceLine) && !data?.booking,
  });

  const attemptMutation = useMutation({
    mutationFn: (payload: RecordContactAttemptPayload) =>
      recordContactAttempt(referralId ?? "", payload),
    onSuccess: () => {
      setNote("");
      setNextActionDueOn("");
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ["referrals", referralId] });
      queryClient.invalidateQueries({ queryKey: ["queue", "today"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : "Failed to record contact attempt");
    },
  });

  const bookingMutation = useMutation({
    mutationFn: (slotId: string) => bookReferralSlot(referralId ?? "", slotId),
    onSuccess: () => {
      setSelectedSlotId("");
      setBookingError(null);
      queryClient.invalidateQueries({ queryKey: ["referrals", referralId] });
      queryClient.invalidateQueries({ queryKey: ["slots"] });
      queryClient.invalidateQueries({ queryKey: ["queue", "today"] });
    },
    onError: (err: unknown) => {
      setBookingError(err instanceof Error ? err.message : "Failed to book appointment slot");
    },
  });

  const handleRecordAttempt = (e: React.FormEvent) => {
    e.preventDefault();
    if (UNREACHED_OUTCOMES.has(outcome) && !nextActionDueOn) {
      setFormError("A next action due date is required when the patient was not reached.");
      return;
    }

    setFormError(null);
    attemptMutation.mutate({
      channel,
      outcome,
      note: note.trim() || undefined,
      nextActionDueOn: nextActionDueOn ? new Date(nextActionDueOn).toISOString() : undefined,
    });
  };

  const handleDraftClaudeSms = async () => {
    if (!referralId) return;
    setIsDrafting(true);
    setClaudeError(null);
    try {
      const res = await draftClaudeMessage({
        referralId,
        channel: "SMS",
        language: claudeLang,
      });
      setClaudeDraft(res.draft);
    } catch {
      setClaudeError("Unable to draft message. Please check server connectivity.");
    } finally {
      setIsDrafting(false);
    }
  };

  const { referral, patient, contactAttempts = [], booking } = data ?? {};
  const isUnreached = UNREACHED_OUTCOMES.has(outcome);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-900"
        >
          <span aria-hidden="true">←</span> Back to queue
        </Link>
        <PageHeader
          title="Referral"
          description={
            referral
              ? `ID: ${referral.id.slice(0, 12)} • Referred for ${referral.serviceLine} follow-up.`
              : "Referral clinical follow-up details and contact history."
          }
          actions={
            referral ? (
              <div className="flex items-center gap-2">
                <Badge tone={referral.priority === "EMERGENCY" ? "danger" : "info"}>
                  {referral.priority}
                </Badge>
                <Badge tone="neutral">{referral.status}</Badge>
              </div>
            ) : undefined
          }
        />
      </div>

      {isLoading && <LoadingState label="Loading referral details…" />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}

      {data && referral && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column: Details & Contact Form */}
          <div className="space-y-6 lg:col-span-2">
            {/* Clinical & Patient Overview */}
            <Card className="p-5 space-y-4">
              <h2 className="text-base font-semibold text-navy-950">Referral Overview</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="block text-xs font-medium text-slate-500">Patient</span>
                  <span className="font-semibold text-slate-800">
                    {patient ? `${patient.firstName} ${patient.lastName}` : "Unknown Patient"}
                  </span>
                  {patient?.patientNumber && (
                    <span className="block text-xs text-slate-500">ID: {patient.patientNumber}</span>
                  )}
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-500">Contact Number</span>
                  <span className="text-slate-800 font-mono">{patient?.phoneNumber ?? "No phone recorded"}</span>
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-500">Service Line</span>
                  <span className="text-slate-800">{referral.serviceLine}</span>
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-500">Assigned Officer</span>
                  <span className="text-slate-800">{referral.assignedOfficerId || "Unassigned"}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-xs font-medium text-slate-500">Referral Reason</span>
                  <p className="mt-0.5 text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                    {referral.reason}
                  </p>
                </div>
                {booking && (
                  <div className="sm:col-span-2 bg-teal-50 border border-teal-200 p-3 rounded text-teal-900">
                    <span className="text-xs font-semibold uppercase tracking-wider block">Confirmed Appointment</span>
                    <p className="font-medium text-sm mt-0.5">
                      {booking.facilityName} • {new Date(booking.startTime).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* Contact Attempts History */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-navy-950">Contact Attempts History</h2>
                <span className="text-xs font-medium text-slate-500">
                  {contactAttempts.length} attempt{contactAttempts.length === 1 ? "" : "s"}
                </span>
              </div>

              {contactAttempts.length === 0 ? (
                <p className="text-sm text-slate-500 italic py-2">
                  No contact attempts recorded yet. Use the form below to log outreach.
                </p>
              ) : (
                <div className="space-y-3">
                  {contactAttempts.map((attempt: ContactAttemptRecord) => (
                    <div
                      key={attempt.id}
                      className="border border-slate-200 rounded-md p-3 text-sm bg-slate-50/50 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">{attempt.channel}</span>
                          <Badge tone={getOutcomeTone(attempt.outcome)}>{attempt.outcome}</Badge>
                        </div>
                        <span className="text-xs text-slate-500 font-mono">
                          {new Date(attempt.attemptedAt).toLocaleString()}
                        </span>
                      </div>
                      {attempt.note && <p className="text-xs text-slate-600 mt-1">{attempt.note}</p>}
                      {attempt.nextActionDueOn && (
                        <p className="text-xs text-amber-800 font-medium">
                          Next action due: {new Date(attempt.nextActionDueOn).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Log New Contact Attempt Form */}
            <Card className="p-5 space-y-4">
              <h2 className="text-base font-semibold text-navy-950">Record Contact Attempt</h2>
              <form onSubmit={handleRecordAttempt} noValidate className="space-y-4">
                {formError && (
                  <div role="alert" className="p-3 bg-red-50 text-red-800 text-xs rounded border border-red-200">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SelectField
                    label="Outreach Channel"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as RecordContactAttemptPayload["channel"])}
                    required
                  >
                    <option value="PHONE_CALL">Phone Call</option>
                    <option value="SMS">SMS Text</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="HOME_VISIT">Community Home Visit</option>
                  </SelectField>

                  <SelectField
                    label="Contact Outcome"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as RecordContactAttemptPayload["outcome"])}
                    required
                  >
                    <optgroup label="Patient Reached">
                      <option value="REACHED_CONFIRMED">Reached - Confirmed Appointment</option>
                      <option value="REACHED_RESCHEDULED">Reached - Needs Rescheduling</option>
                      <option value="REACHED_DECLINED">Reached - Declined Follow-up</option>
                    </optgroup>
                    <optgroup label="Patient Not Reached (Requires Next Action)">
                      <option value="NO_ANSWER">No Answer / Ringing</option>
                      <option value="BUSY">Phone Busy</option>
                      <option value="WRONG_NUMBER">Wrong / Inactive Number</option>
                      <option value="CALL_LATER">Call Back Later</option>
                      <option value="LEFT_MESSAGE">Left SMS / Voice Message</option>
                    </optgroup>
                  </SelectField>
                </div>

                {isUnreached && (
                  <TextField
                    label="Next Action Due Date"
                    type="date"
                    value={nextActionDueOn}
                    onChange={(e) => setNextActionDueOn(e.target.value)}
                    hint="Mandatory because the patient was not reached today."
                    required
                  />
                )}

                <TextareaField
                  label="Notes"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Details of call, patient response, transport concerns, or barriers..."
                />

                <Button
                  type="submit"
                  variant="primary"
                  loading={attemptMutation.isPending}
                >
                  Save Contact Attempt
                </Button>
              </form>
            </Card>
          </div>

          {/* Right Column: Slot Booking & Claude Assistant */}
          <div className="space-y-6">
            {/* Clinic Slot Booking */}
            <Card className="p-5 space-y-4 border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-navy-950">Clinic Booking</h2>
                {booking && <Badge tone="success">Booked</Badge>}
              </div>

              {booking ? (
                <div className="space-y-2 bg-teal-50 border border-teal-200 rounded-md p-3 text-sm text-teal-950">
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-800 block">
                    Confirmed Appointment
                  </span>
                  <div className="font-semibold text-navy-950">{booking.facilityName}</div>
                  <div className="text-xs text-slate-600">
                    {new Date(booking.startTime).toLocaleDateString(undefined, {
                      weekday: "short",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    at{" "}
                    {new Date(booking.startTime).toLocaleTimeString(undefined, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <div className="text-[11px] text-teal-700 font-mono">Slot ID: {booking.id}</div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Select an available clinic slot to confirm appointment for {referral.serviceLine}.
                  </p>

                  {slotsLoading && <p className="text-xs text-slate-500">Loading available slots…</p>}
                  {slotsError && (
                    <p className="text-xs text-red-600 bg-red-50 p-2 rounded">
                      Unable to load slots. Please retry.
                    </p>
                  )}

                  {slots && slots.length === 0 && (
                    <p className="text-xs text-slate-500 italic">No available slots found for this service line.</p>
                  )}

                  {slots && slots.length > 0 && (
                    <div className="space-y-3">
                      <SelectField
                        label="Available Clinic Slot"
                        value={selectedSlotId}
                        onChange={(e) => setSelectedSlotId(e.target.value)}
                      >
                        <option value="">-- Choose an appointment slot --</option>
                        {slots.map((s: AvailableSlot) => (
                          <option key={s.id} value={s.id}>
                            {s.facilityName} — {new Date(s.startTime).toLocaleDateString(undefined, { month: "short", day: "numeric" })} at {new Date(s.startTime).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                          </option>
                        ))}
                      </SelectField>

                      {bookingError && (
                        <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{bookingError}</p>
                      )}

                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full font-semibold"
                        disabled={!selectedSlotId}
                        loading={bookingMutation.isPending}
                        onClick={() => {
                          if (selectedSlotId) {
                            bookingMutation.mutate(selectedSlotId);
                          }
                        }}
                      >
                        Confirm Booking
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4 border-teal-200 bg-teal-50/20">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-teal-700 text-white text-xs font-bold">
                  SMS
                </span>
                <h2 className="text-base font-semibold text-navy-950">Claude Assistant</h2>
              </div>
              <p className="text-xs text-slate-600">
                Draft culturally respectful, bilingual SMS reminders for this referral while protecting PII.
              </p>

              <div className="space-y-3">
                <SelectField
                  label="Message Language"
                  value={claudeLang}
                  onChange={(e) => setClaudeLang(e.target.value as "EN" | "SW")}
                >
                  <option value="SW">Kiswahili (Kenyan Coastal Context)</option>
                  <option value="EN">English</option>
                </SelectField>

                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={handleDraftClaudeSms}
                  loading={isDrafting}
                >
                  Generate Tailored SMS
                </Button>

                {claudeError && (
                  <p className="text-xs text-red-700 bg-red-50 p-2 rounded">{claudeError}</p>
                )}

                {claudeDraft && (
                  <div className="space-y-2 pt-2 border-t border-teal-100">
                    <span className="text-xs font-semibold text-slate-700">Generated SMS Draft:</span>
                    <div className="p-3 bg-white rounded border border-teal-200 text-xs text-slate-800 whitespace-pre-wrap font-sans">
                      {claudeDraft}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs w-full text-teal-700 font-medium"
                      onClick={() => {
                        navigator.clipboard?.writeText(claudeDraft);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                    >
                      {copied ? "Copied to Clipboard!" : "Copy to Clipboard"}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
