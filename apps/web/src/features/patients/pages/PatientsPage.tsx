import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { EmptyState } from "../../../components/feedback/EmptyState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { useToast } from "../../../components/feedback/Toast";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import { canCreateReferral } from "../../../lib/auth/permissions";
import { languageLabel } from "../../../lib/format/labels";
import { maskPhone, patientName } from "../../../lib/format/patient";
import { useDebouncedValue } from "../../../lib/hooks/useDebouncedValue";
import { useSessionUser } from "../../auth/AuthProvider";
import { RegisterPatientForm } from "../components/RegisterPatientForm";
import { MIN_SEARCH_LENGTH, usePatientSearch } from "../hooks/usePatients";

/**
 * Find a patient, or register one if they aren't in the directory, then open
 * their record to see or create referrals. Search terms stay in memory only:
 * not in the page URL and not in storage.
 */
export function PatientsPage() {
  const user = useSessionUser();
  const navigate = useNavigate();
  const toast = useToast();
  const [term, setTerm] = useState("");
  const [registering, setRegistering] = useState(false);
  const debounced = useDebouncedValue(term, 300);
  const search = usePatientSearch(debounced);
  const tooShort = debounced.trim().length < MIN_SEARCH_LENGTH;

  return (
    <>
      <PageHeader
        title="Patients"
        description={
          canCreateReferral(user.role)
            ? "Find or register a patient, then create their referral from the patient record."
            : "Look up and register patients referred at health camps."
        }
        actions={
          !registering ? (
            <Button size="sm" onClick={() => setRegistering(true)}>
              Register patient
            </Button>
          ) : undefined
        }
      />

      {registering && (
        <div className="mb-6">
          <RegisterPatientForm
            onCancel={() => setRegistering(false)}
            onRegistered={(patient) => {
              toast.success(`Patient registered (${patient.patientNumber}).`);
              navigate(`/patients/${encodeURIComponent(patient.id)}`);
            }}
          />
        </div>
      )}

      <section aria-label="Patient search" className="space-y-4">
        <TextField
          label="Search patients"
          type="search"
          placeholder="Name, patient number or phone"
          hint={`Type at least ${MIN_SEARCH_LENGTH} characters.`}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          autoComplete="off"
        />

        {tooShort ? null : search.isPending ? (
          <LoadingState label="Searching…" />
        ) : search.isError ? (
          <ErrorState error={search.error} title="Search failed" onRetry={() => search.refetch()} />
        ) : search.data.length === 0 ? (
          <EmptyState
            title="No matching patients"
            description="Check the spelling or number, or register the patient if they are new."
            action={
              !registering ? (
                <Button variant="secondary" size="sm" onClick={() => setRegistering(true)}>
                  Register a new patient
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <p className="text-xs text-slate-500" aria-live="polite">
              {search.data.length} match{search.data.length === 1 ? "" : "es"}
            </p>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
              {search.data.slice(0, 50).map((patient) => (
                <li key={patient.id}>
                  <Link
                    to={`/patients/${encodeURIComponent(patient.id)}`}
                    className="flex min-h-14 flex-col gap-1 px-4 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span>
                      <span className="font-medium text-navy-950">{patientName(patient)}</span>
                      <span className="ml-2 text-xs text-slate-500">{patient.patientNumber}</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">{maskPhone(patient.phoneNumber)}</span>
                      <span>{languageLabel(patient.preferredLanguage)}</span>
                      {!patient.consentToContact && <Badge tone="danger">No consent</Badge>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {search.data.length > 50 && (
              <p className="text-xs text-slate-500">Showing the first 50. Refine your search to narrow the results.</p>
            )}
          </>
        )}
      </section>
    </>
  );
}
