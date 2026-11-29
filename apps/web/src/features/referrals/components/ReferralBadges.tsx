import { Badge } from "../../../components/ui/Badge";
import type { Referral } from "../../../lib/api/contract";
import { priorityLabel, priorityTone, statusLabel, statusTone } from "../../../lib/format/labels";

/** Priority, status and (backend-computed) overdue flag, used everywhere a referral is shown. */
export function ReferralBadges({
  referral,
  isOverdue,
  hideRoutine = false,
}: {
  referral: Pick<Referral, "priority" | "status">;
  isOverdue?: boolean;
  /** Skip the "Routine" badge in dense lists so higher priorities stand out. */
  hideRoutine?: boolean;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {isOverdue && <Badge tone="danger">Overdue</Badge>}
      {!(hideRoutine && referral.priority === "ROUTINE") && (
        <Badge tone={priorityTone(referral.priority)}>
          <span className="sr-only">Priority: </span>
          {priorityLabel(referral.priority)}
        </Badge>
      )}
      <Badge tone={statusTone(referral.status)}>
        <span className="sr-only">Status: </span>
        {statusLabel(referral.status)}
      </Badge>
    </span>
  );
}
