import { useRef, useState, type FormEvent } from "react";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { useToast } from "../../../components/feedback/Toast";
import { Button } from "../../../components/ui/Button";
import { SelectField, TextareaField, TextField } from "../../../components/ui/Field";
import { Section } from "../../../components/ui/Section";
import { CONTACT_CHANNELS, CONTACT_OUTCOMES, PREFERRED_LANGUAGES, type PreferredLanguage, type Referral, type SessionUser } from "../../../lib/api/contract";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { canRecordContact } from "../../../lib/auth/permissions";
import { toDateInputValue } from "../../../lib/format/dates";
import { channelLabel, languageLabel, outcomeLabel, statusLabel } from "../../../lib/format/labels";
import { cn } from "../../../lib/utils/cn";
import { useRecordContactAttempt } from "../../referrals/hooks/useReferrals";
import {
  emptyContactAttempt,
  NOTE_MAX_LENGTH,
  requiresNextAction,
  toContactAttemptRequest,
  validateContactAttempt,
  type ContactAttemptErrors,
  type ContactAttemptFormValues,
} from "../contactAttemptRules";

export function ContactAttemptForm({
  referral,
  user,
  patientLanguage = "en",
}: {
  referral: Referral;
  user: SessionUser;
  /** The patient's preferred language, used as the default (A-26). */
  patientLanguage?: PreferredLanguage;
}) {
  const permission = canRecordContact(user, referral);
  const mutation = useRecordContactAttempt(referral.id);
  const toast = useToast();
  const [values, setValues] = useState<ContactAttemptFormValues>(() => emptyContactAttempt(patientLanguage));
  const [errors, setErrors] = useState<ContactAttemptErrors>({});
  const [resultStatus, setResultStatus] = useState<string | null>(null);
  // Synchronous guard: blocks a second submit even before React re-renders the disabled button.
  const inFlight = useRef(false);

  const nextActionRequired = requiresNextAction(values.outcome);

  function update<K extends keyof ContactAttemptFormValues>(key: K, value: ContactAttemptFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;

    const found = validateContactAttempt(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    inFlight.current = true;
    setResultStatus(null);
    try {
      const result = await mutation.mutateAsync(toContactAttemptRequest(values));
      setValues(emptyContactAttempt(patientLanguage));
      setResultStatus(result.referral.status);
      toast.success("Contact attempt recorded.");
    } catch (err) {
      console.error("Contact attempt submission failed", err);
    } finally {
      inFlight.current = false;
    }
  }

  const errorCode = mutation.isError ? toApiError(mutation.error).code : null;

  return (
    <Section
      title="Record contact attempt"
      description="Log each call or SMS, including unsuccessful ones."
      id="record-contact"
    >
      {!permission.allowed ? (
        <InlineAlert tone="info">{permission.reason}</InlineAlert>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label="Record contact attempt">
          {resultStatus && (
            <InlineAlert tone="success" role="status">
              Attempt saved. Referral status is now <strong>{statusLabel(resultStatus)}</strong>.
            </InlineAlert>
          )}

          {errorCode && (
            <InlineAlert tone="danger" role="alert" title="The attempt was not saved">
              <p>{describeErrorCode(errorCode)}</p>
              <p className="mt-1 text-xs">
                Error code: <code className="font-mono font-semibold">{errorCode}</code>
              </p>
            </InlineAlert>
          )}

          <fieldset>
            <legend className="text-sm font-medium text-slate-800">
              Channel<span className="ml-0.5 text-red-700" aria-hidden="true">*</span>
            </legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:max-w-xs">
              {CONTACT_CHANNELS.map((channel) => (
                <label
                  key={channel}
                  className={cn(
                    "flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium",
                    values.channel === channel
                      ? "border-teal-700 bg-teal-50 text-teal-900"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <input
                    type="radio"
                    name="channel"
                    value={channel}
                    checked={values.channel === channel}
                    onChange={() => update("channel", channel)}
                    className="sr-only"
                  />
                  {channelLabel(channel)}
                </label>
              ))}
            </div>
            {errors.channel && <p className="mt-1 text-xs font-medium text-red-700">{errors.channel}</p>}
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label={values.channel === "sms" ? "SMS language" : "Call language"}
              value={values.templateLanguage}
              error={errors.templateLanguage}
              hint={values.templateLanguage === patientLanguage ? "The patient's preferred language." : "Differs from the patient's preferred language."}
              onChange={(e) => update("templateLanguage", e.target.value as PreferredLanguage)}
            >
              {PREFERRED_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {languageLabel(l)}
                </option>
              ))}
            </SelectField>

            <SelectField
              label="Outcome"
              required
              value={values.outcome}
              error={errors.outcome}
              onChange={(e) => update("outcome", e.target.value as ContactAttemptFormValues["outcome"])}
            >
              <option value="">Select outcome…</option>
              {CONTACT_OUTCOMES.map((outcome) => (
                <option key={outcome} value={outcome}>
                  {outcomeLabel(outcome)}
                </option>
              ))}
            </SelectField>

            <TextField
              label="Next action due"
              type="date"
              required={nextActionRequired}
              min={toDateInputValue()}
              value={values.nextActionDueOn}
              error={errors.nextActionDueOn}
              hint={nextActionRequired ? "Required: set when the next action is due." : "Optional: set a date for the next follow-up action."}
              onChange={(e) => update("nextActionDueOn", e.target.value)}
            />
          </div>

          <TextareaField
            label="Note"
            value={values.note}
            maxLength={NOTE_MAX_LENGTH}
            error={errors.note}
            hint={`Optional. Brief and factual: staff on this referral will see it. ${values.note.length}/${NOTE_MAX_LENGTH}`}
            onChange={(e) => update("note", e.target.value)}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={mutation.isPending} className="w-full sm:w-auto">
              Save contact attempt
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}
