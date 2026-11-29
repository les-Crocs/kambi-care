import { Link } from "react-router";
import type { QueueItem } from "../../../lib/api/contract";
import { describeDue, formatDate } from "../../../lib/format/dates";
import { ownerLabel, serviceLineLabel, suggestedNextStep } from "../../../lib/format/labels";
import { patientName } from "../../../lib/format/patient";
import { cn } from "../../../lib/utils/cn";
import { ReferralBadges } from "../../referrals/components/ReferralBadges";

/**
 * One queue row. The whole card links to the referral. On phones it stacks,
 * so priority, owner, due date and next step stay readable without sideways
 * scrolling.
 */
export function QueueCard({ item, currentUserId }: { item: QueueItem; currentUserId: string }) {
  const { referral, patient, isOverdue } = item;
  const owner = ownerLabel(referral.assignedOfficerId, currentUserId);
  const due = describeDue(referral.nextActionDueOn);
  const nextStep = suggestedNextStep(referral.status);
  const urgent = referral.priority === "EMERGENCY";

  return (
    <li>
      <Link
        to={`/referrals/${encodeURIComponent(referral.id)}`}
        data-testid="queue-card"
        data-overdue={isOverdue || undefined}
        className={cn(
          "group block rounded-lg border bg-white p-4 shadow-xs transition-colors hover:border-slate-400 focus-visible:outline-2",
          isOverdue ? "border-red-300 border-l-4 border-l-red-600" : urgent ? "border-l-4 border-slate-200 border-l-amber-500" : "border-slate-200",
        )}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-semibold text-navy-950 group-hover:underline">{patientName(patient)}</span>
              {patient?.patientNumber && <span className="text-xs text-slate-500">{patient.patientNumber}</span>}
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              <span className="font-medium text-slate-700">{serviceLineLabel(referral.serviceLine)}</span>
              <span aria-hidden="true"> · </span>
              <span className="line-clamp-2 inline">{referral.reason}</span>
            </p>
          </div>
          <ReferralBadges referral={referral} isOverdue={isOverdue} hideRoutine />
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-slate-500">Owner</dt>
            <dd className={cn("font-medium", owner === "Unowned" ? "text-amber-700" : "text-slate-800")}>{owner}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Next action due</dt>
            <dd className={cn("font-medium", isOverdue ? "text-red-700" : "text-slate-800")}>
              {referral.nextActionDueOn ? (
                <>
                  {formatDate(referral.nextActionDueOn)}
                  {due && <span className="block font-normal text-slate-500">{due}</span>}
                </>
              ) : (
                "Not set"
              )}
            </dd>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-slate-500">Next step</dt>
            <dd className="font-medium text-slate-800">{nextStep ?? "Review referral"}</dd>
          </div>
        </dl>
      </Link>
    </li>
  );
}
