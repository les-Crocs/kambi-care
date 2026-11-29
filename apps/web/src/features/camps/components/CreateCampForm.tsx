import { useState, type FormEvent } from "react";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { useToast } from "../../../components/feedback/Toast";
import { Button } from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import type { Camp } from "../../../lib/api/contract";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { toDateInputValue } from "../../../lib/format/dates";
import { useCreateCamp } from "../hooks/useCamps";

type Values = { name: string; location: string; serviceLines: string; startDate: string; endDate: string };
type Errors = Partial<Record<keyof Values, string>>;

/** Turns "diabetes, Eye screening" into ["DIABETES", "EYE_SCREENING"]. Service lines are configuration. */
export function parseServiceLines(input: string): string[] {
  return [
    ...new Set(
      input
        .split(",")
        .map((s) => s.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, ""))
        .filter(Boolean),
    ),
  ];
}

/** Minimal camp record (POST /camps), so referrals have a camp to belong to. */
export function CreateCampForm({ onCreated, onCancel }: { onCreated: (camp: Camp) => void; onCancel: () => void }) {
  const mutation = useCreateCamp();
  const toast = useToast();
  const today = toDateInputValue();
  const [values, setValues] = useState<Values>({ name: "", location: "", serviceLines: "", startDate: today, endDate: today });
  const [errors, setErrors] = useState<Errors>({});

  const update = (key: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (mutation.isPending) return;
    const found: Errors = {};
    if (!values.name.trim()) found.name = "Enter the camp name.";
    if (!values.location.trim()) found.location = "Enter the camp location.";
    if (parseServiceLines(values.serviceLines).length === 0) found.serviceLines = "Enter at least one service line.";
    if (!values.startDate) found.startDate = "Enter the start date.";
    if (!values.endDate) found.endDate = "Enter the end date.";
    else if (values.startDate && values.endDate < values.startDate) found.endDate = "The end date must be on or after the start date.";
    setErrors(found);
    if (Object.keys(found).length) return;
    try {
      const camp = await mutation.mutateAsync({
        name: values.name.trim(),
        location: values.location.trim(),
        serviceLines: parseServiceLines(values.serviceLines),
        startDate: values.startDate,
        endDate: values.endDate,
      });
      toast.success("Camp created.");
      onCreated(camp);
    } catch {
      // Shown below.
    }
  }

  const errorCode = mutation.isError ? toApiError(mutation.error).code : null;

  return (
    <form onSubmit={submit} noValidate aria-label="Create camp" className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
      <p className="text-sm font-semibold text-slate-900">New health camp</p>
      {errorCode && (
        <InlineAlert tone="danger" role="alert">
          {describeErrorCode(errorCode)} <code className="font-mono text-xs font-semibold">{errorCode}</code>
        </InlineAlert>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label="Camp name" required value={values.name} error={errors.name} onChange={(e) => update("name", e.target.value)} />
        <TextField label="Location" required value={values.location} error={errors.location} onChange={(e) => update("location", e.target.value)} />
        <TextField
          label="Service lines"
          required
          hint="Comma-separated, e.g. Diabetes, Hypertension, Eye"
          value={values.serviceLines}
          error={errors.serviceLines}
          onChange={(e) => update("serviceLines", e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Start" type="date" required value={values.startDate} error={errors.startDate} onChange={(e) => update("startDate", e.target.value)} />
          <TextField label="End" type="date" required value={values.endDate} error={errors.endDate} onChange={(e) => update("endDate", e.target.value)} />
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" size="sm" onClick={onCancel} disabled={mutation.isPending}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={mutation.isPending}>
          Create camp
        </Button>
      </div>
    </form>
  );
}
