import { Link, useParams } from "react-router";
import { EmptyState } from "../../../components/feedback/EmptyState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Button } from "../../../components/ui/Button";
import { isApiError } from "../../../lib/api/errors";
import { shortId } from "../../../lib/format/patient";
import { serviceLineLabel } from "../../../lib/format/labels";
import { AuditTrail } from "../../audit/components/AuditTrail";
import { useSessionUser } from "../../auth/AuthProvider";
import { BookingPanel } from "../../bookings/components/BookingPanel";
import { MessageDraftPanel } from "../../claude/components/MessageDraftPanel";
import { ContactAttemptForm } from "../../contact-attempts/components/ContactAttemptForm";
import { ContactHistory } from "../../contact-attempts/components/ContactHistory";
import { ReferralBadges } from "../components/ReferralBadges";
import { ReferralOverview } from "../components/ReferralOverview";
import { StatusActions } from "../components/StatusActions";
import { useReferralDetail } from "../hooks/useReferrals";

function BackLink() {
  return (
    <Link to="/" className="mb-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-900">
      <span aria-hidden="true">←</span> Back to today's queue
    </Link>
  );
}

/**
 * One referral: overview → record contact → book → history, with progress,
 * SMS draft and audit alongside. The page title is generic on purpose: the
 * patient's name stays out of the document title and browser history.
 */
export function ReferralDetailPage() {
  const { referralId = "" } = useParams<{ referralId: string }>();
  const user = useSessionUser();
  const { data, isPending, isError, error, refetch, isFetching } = useReferralDetail(referralId);

  if (isPending) {
    return (
      <>
        <BackLink />
        <LoadingState label="Loading referral…" />
      </>
    );
  }

  if (isError) {
    return (
      <>
        <BackLink />
        {isApiError(error) && error.status === 404 ? (
          <EmptyState
            title="Referral not found"
            description="It may have been removed, or the link is wrong."
            action={
              <Link to="/" className="text-sm font-medium text-teal-700 hover:text-teal-900">
                Go to today's queue
              </Link>
            }
          />
        ) : (
          <ErrorState error={error} title="Could not load this referral" onRetry={() => refetch()} retrying={isFetching} />
        )}
      </>
    );
  }

  const { referral, patient, contactAttempts, booking } = data;

  return (
    <>
      <BackLink />
      <PageHeader
        title="Referral details"
        description={`${serviceLineLabel(referral.serviceLine)} referral · Ref ${shortId(referral.id)}`}
        actions={
          <Button variant="ghost" size="sm" onClick={() => refetch()} loading={isFetching}>
            Refresh
          </Button>
        }
      />
      <div className="-mt-3 mb-5">
        <ReferralBadges referral={referral} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <ReferralOverview detail={data} currentUserId={user.userId} />
          <ContactAttemptForm referral={referral} user={user} patientLanguage={patient?.preferredLanguage} />
          <BookingPanel referral={referral} booking={booking} user={user} />
          <ContactHistory attempts={contactAttempts} currentUserId={user.userId} />
        </div>
        <div className="space-y-5">
          <StatusActions referral={referral} user={user} />
          {patient && <MessageDraftPanel referralId={referral.id} defaultLanguage={patient.preferredLanguage} />}
          <AuditTrail referralId={referral.id} user={user} />
        </div>
      </div>
    </>
  );
}
