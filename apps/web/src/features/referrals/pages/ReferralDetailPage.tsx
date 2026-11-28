import { Link } from "react-router";
import { PageHeader } from "../../../components/layout/PageHeader";
import { PendingContract } from "../../../components/feedback/PendingContract";

export function ReferralDetailPage() {
  return (
    <>
      <Link to="/" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-900">
        <span aria-hidden="true">←</span> Back to queue
      </Link>
      <PageHeader title="Referral" description="Referral reason, status, contact attempts and history." />
      <PendingContract
        feature="Referral detail and contact attempts"
        endpoints={[
          { method: "GET", path: "/referrals/:id", status: "Proposed" },
          { method: "POST", path: "/referrals/:id/contact-attempts", status: "Proposed" },
        ]}
        needs={[
          "The fields in the referral response, including the contact attempt and audit history shapes.",
          "The allowed contact attempt `outcome` values, and which ones mean 'patient not reached'.",
          "Whether nextActionDueOn is the only 'next action' field, and when the API requires it.",
          "The validation error codes the API returns.",
        ]}
      />
    </>
  );
}
