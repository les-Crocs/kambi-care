import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Card } from "../../../components/ui/Card";
import { Badge, type BadgeTone } from "../../../components/ui/Badge";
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <ReferralOverview detail={data} currentUserId={user.userId} />
          <ContactAttemptForm referral={referral} user={user} patientLanguage={patient?.preferredLanguage} />
          <BookingPanel referral={referral} booking={booking} user={user} />
          <ContactHistory attempts={contactAttempts} currentUserId={user.userId} />
        </div>
      </div>
    </div>
  );
}
