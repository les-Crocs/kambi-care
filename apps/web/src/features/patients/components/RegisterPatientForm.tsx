import { useState, type FormEvent } from "react";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { Button } from "../../../components/ui/Button";
import { SelectField, TextField } from "../../../components/ui/Field";
import { Section } from "../../../components/ui/Section";
import { GENDERS, PREFERRED_LANGUAGES, type Patient } from "../../../lib/api/contract";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { languageLabel } from "../../../lib/format/labels";
import { useRegisterPatient } from "../hooks/usePatients";
import {
  emptyPatient,
  toRegisterPatientRequest,
  validatePatient,
  type RegisterPatientErrors,
  type RegisterPatientValues,
} from "../patientRules";

const GENDER_LABELS: Record<string, string> = { F: "Female", M: "Male", OTHER: "Other" };

export function RegisterPatientForm({ onRegistered, onCancel }: { onRegistered: (patient: Patient) => void; onCancel: () => void }) {
  const mutation = useRegisterPatient();
  const [values, setValues] = useState<RegisterPatientValues>(emptyPatient);
  const [errors, setErrors] = useState<RegisterPatientErrors>({});

  function update<K extends keyof RegisterPatientValues>(key: K, value: RegisterPatientValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (mutation.isPending) return;
    const found = validatePatient(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    try {
      const patient = await mutation.mutateAsync(toRegisterPatientRequest(values));
      onRegistered(patient);
    } catch {
      // Shown from mutation.error.
    }
  }

  const errorCode = mutation.isError ? toApiError(mutation.error).code : null;

  return (
    <Section
      title="Register a patient"
      description="Collect only what's needed for follow-up. Use fictional data in demos."
      id="register-patient"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label="Register a patient">
        {errorCode && (
          <InlineAlert tone="danger" role="alert" title="The patient was not registered">
            <p>{describeErrorCode(errorCode)}</p>
            <p className="mt-1 text-xs">
              Error code: <code className="font-mono font-semibold">{errorCode}</code>
            </p>
          </InlineAlert>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label="First name" required autoComplete="off" value={values.firstName} error={errors.firstName} onChange={(e) => update("firstName", e.target.value)} />
          <TextField label="Last name" required autoComplete="off" value={values.lastName} error={errors.lastName} onChange={(e) => update("lastName", e.target.value)} />
          <TextField
            label="Phone number"
            required
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="+254 7XX XXX XXX"
            value={values.phoneNumber}
            error={errors.phoneNumber}
            onChange={(e) => update("phoneNumber", e.target.value)}
          />
          <TextField
            label="Alternative phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={values.alternativePhone}
            error={errors.alternativePhone}
            onChange={(e) => update("alternativePhone", e.target.value)}
          />
          <SelectField label="Gender" value={values.gender} onChange={(e) => update("gender", e.target.value as RegisterPatientValues["gender"])}>
            <option value="">Not recorded</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {GENDER_LABELS[g]}
              </option>
            ))}
          </SelectField>
          <TextField label="Age" type="number" inputMode="numeric" min={0} max={120} value={values.age} error={errors.age} onChange={(e) => update("age", e.target.value)} />
          <SelectField
            label="Preferred language"
            value={values.preferredLanguage}
            onChange={(e) => update("preferredLanguage", e.target.value as RegisterPatientValues["preferredLanguage"])}
          >
            {PREFERRED_LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {languageLabel(l)}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Patient number"
            autoComplete="off"
            hint="Leave empty to generate one automatically."
            value={values.patientNumber}
            onChange={(e) => update("patientNumber", e.target.value)}
          />
        </div>

        <label className="flex items-start gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={values.consentToContact}
            onChange={(e) => update("consentToContact", e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-teal-700"
          />
          <span>
            The patient has consented to follow-up calls and SMS about this referral (Kenya Data Protection Act, 2019).
            <span className="block text-xs text-slate-500">Leave unticked if consent was not given.</span>
          </span>
        </label>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Register patient
          </Button>
        </div>
      </form>
    </Section>
  );
}
