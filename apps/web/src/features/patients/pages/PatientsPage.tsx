import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Card } from "../../../components/ui/Card";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { TextField, SelectField } from "../../../components/ui/Field";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { EmptyState } from "../../../components/feedback/EmptyState";
import {
  searchPatients,
  registerPatient,
  type PatientRecord,
  type RegisterPatientPayload,
} from "../services/patientService";

export function PatientsPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Registration state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [patientNumber, setPatientNumber] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("FEMALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [county, setCounty] = useState("Mombasa");
  const [preferredLanguage, setPreferredLanguage] = useState<"EN" | "SW">("SW");
  const [consentToContact, setConsentToContact] = useState(true);

  const { data: patients = [], isLoading, error, refetch } = useQuery({
    queryKey: ["patients", searchQuery],
    queryFn: ({ signal }) => searchPatients(searchQuery, signal),
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPatientPayload) => registerPatient(payload),
    onSuccess: () => {
      setShowRegisterForm(false);
      setRegError(null);
      setFirstName("");
      setLastName("");
      setPatientNumber("");
      setPhoneNumber("");
      queryClient.invalidateQueries({ queryKey: ["patients"] });
    },
    onError: (err: unknown) => {
      setRegError(err instanceof Error ? err.message : "Failed to register patient");
    },
  });

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !phoneNumber.trim()) {
      setRegError("First name, last name, and phone number are required.");
      return;
    }

    setRegError(null);
    registerMutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      patientNumber: patientNumber.trim() || undefined,
      phoneNumber: phoneNumber.trim(),
      gender,
      dateOfBirth: dateOfBirth || undefined,
      county: county.trim() || undefined,
      preferredLanguage,
      consentToContact,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patients"
        description="Look up and register patients referred at community health camps."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowRegisterForm((prev) => !prev)}
          >
            {showRegisterForm ? "Cancel Registration" : "+ Register New Patient"}
          </Button>
        }
      />

      {/* Registration Form Drawer / Card */}
      {showRegisterForm && (
        <Card className="p-5 border-teal-300 bg-teal-50/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-950">Register New Patient</h2>
            <span className="text-xs text-slate-500">KDPA Consent & Data Minimization Enforced</span>
          </div>

          {regError && (
            <div role="alert" className="p-3 bg-red-50 text-red-800 text-xs rounded border border-red-200">
              {regError}
            </div>
          )}

          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <TextField
                label="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
              <TextField
                label="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
              <TextField
                label="Patient Number"
                placeholder="e.g. KC-2026-0042"
                value={patientNumber}
                onChange={(e) => setPatientNumber(e.target.value)}
                hint="Auto-generated if left empty"
              />
              <TextField
                label="Phone Number"
                placeholder="+254712345678"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
              />
              <SelectField
                label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE" | "OTHER")}
                required
              >
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="OTHER">Other / Unspecified</option>
              </SelectField>
              <TextField
                label="Date of Birth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
              <TextField
                label="County"
                value={county}
                onChange={(e) => setCounty(e.target.value)}
              />
              <SelectField
                label="Preferred Language"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as "EN" | "SW")}
              >
                <option value="SW">Kiswahili</option>
                <option value="EN">English</option>
              </SelectField>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                id="consent-checkbox"
                type="checkbox"
                checked={consentToContact}
                onChange={(e) => setConsentToContact(e.target.checked)}
                className="size-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <label htmlFor="consent-checkbox" className="text-xs text-slate-700">
                Patient has provided documented consent for follow-up communications per Kenya Data Protection Act.
              </label>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setShowRegisterForm(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={registerMutation.isPending}>
                Complete Registration
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <TextField
            label="Search Patients"
            placeholder="Search by full name, phone number, or patient ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="secondary" size="md" className="mt-5" onClick={() => refetch()}>
          Search
        </Button>
      </div>

      {isLoading && <LoadingState label="Searching patients…" />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}

      {!isLoading && !error && patients.length === 0 && (
        <EmptyState
          title="No patients found"
          description={
            searchQuery
              ? `No patient records match "${searchQuery}". Check the spelling or register them as a new patient.`
              : "No patient records registered yet."
          }
          action={
            <Button variant="primary" size="sm" onClick={() => setShowRegisterForm(true)}>
              Register Patient
            </Button>
          }
        />
      )}

      {!isLoading && !error && patients.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {patients.map((patient: PatientRecord) => (
            <Card key={patient.id} className="p-4 space-y-2 hover:border-slate-400 transition-colors">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-navy-950 text-sm">
                  {patient.firstName} {patient.lastName}
                </span>
                <Badge tone="info">{patient.patientNumber}</Badge>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  <strong className="text-slate-700">Phone:</strong> {patient.phoneNumber}
                </p>
                {patient.county && (
                  <p>
                    <strong className="text-slate-700">County:</strong> {patient.county}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <Badge tone={patient.consentToContact ? "success" : "warning"}>
                    {patient.consentToContact ? "KDPA Consent Active" : "No Consent"}
                  </Badge>
                  {patient.preferredLanguage && (
                    <span className="text-slate-500 text-xs">Lang: {patient.preferredLanguage}</span>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
