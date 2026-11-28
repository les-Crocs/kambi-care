import { PageHeader } from "../../../components/layout/PageHeader";
import { PendingContract } from "../../../components/feedback/PendingContract";

export function PatientsPage() {
  return (
    <>
      <PageHeader title="Patients" description="Look up and register patients referred at health camps." />
      <PendingContract
        feature="Patient lookup and registration"
        endpoints={[{ method: "GET / POST", path: "/patients", status: "Not in contract" }]}
        needs={[
          "Whether /patients is in scope. It isn't in docs/api/endpoints.md.",
          "The lookup method and query parameters, chosen to keep patient details out of URLs where possible.",
          "The registration fields, validation rules and response shape.",
        ]}
      />
    </>
  );
}
