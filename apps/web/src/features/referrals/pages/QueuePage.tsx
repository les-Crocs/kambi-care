import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Card } from "../../../components/ui/Card";
import { Badge, type BadgeTone } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { EmptyState } from "../../../components/feedback/EmptyState";
import { fetchTodayQueue, type QueueReferralItem } from "../services/referralService";

function getPriorityTone(priority: string): BadgeTone {
  switch (priority.toUpperCase()) {
    case "EMERGENCY":
      return "danger";
    case "URGENT":
      return "warning";
    default:
      return "info";
  }
}

function getStatusTone(status: string): BadgeTone {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "BOOKED":
      return "success";
    case "CANCELLED":
    case "LOST_TO_FOLLOWUP":
      return "danger";
    case "CONTACT_ATTEMPTED":
    case "IN_PROGRESS":
      return "warning";
    default:
      return "neutral";
  }
}

export function QueuePage() {
  const [filter, setFilter] = useState<"ALL" | "OVERDUE" | "EMERGENCY">("ALL");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["queue", "today"],
    queryFn: ({ signal }) => fetchTodayQueue(signal),
  });

  const count = data?.count ?? 0;
  const items = data?.items ?? [];

  const filteredItems = items.filter((item: QueueReferralItem) => {
    if (filter === "OVERDUE") return item.isOverdue;
    if (filter === "EMERGENCY") return item.referral.priority === "EMERGENCY";
    return true;
  });

  const description = isLoading
    ? "Fetching referrals requiring follow-up today..."
    : `${count} referrals require action today.`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Follow-up queue"
        description={description}
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
              /queue/today
            </span>
            <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isLoading}>
              Refresh
            </Button>
          </div>
        }
      />

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            filter === "ALL"
              ? "bg-navy-900 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          All ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("OVERDUE")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            filter === "OVERDUE"
              ? "bg-red-700 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Overdue ({items.filter((i) => i.isOverdue).length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("EMERGENCY")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            filter === "EMERGENCY"
              ? "bg-amber-700 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Emergency ({items.filter((i) => i.referral.priority === "EMERGENCY").length})
        </button>
      </div>

      {isLoading && <LoadingState label="Loading today's follow-up queue…" />}

      {error && <ErrorState error={error} onRetry={() => refetch()} />}

      {!isLoading && !error && filteredItems.length === 0 && (
        <EmptyState
          title="Queue is clear"
          description={
            filter === "ALL"
              ? "No referrals require action today. All camp referrals are up to date."
              : "No referrals match the selected filter."
          }
          action={
            filter !== "ALL" ? (
              <Button variant="secondary" size="sm" onClick={() => setFilter("ALL")}>
                View all items
              </Button>
            ) : undefined
          }
        />
      )}

      {!isLoading && !error && filteredItems.length > 0 && (
        <div className="space-y-3">
          {filteredItems.map((item: QueueReferralItem) => {
            const patientName = item.patient
              ? `${item.patient.firstName} ${item.patient.lastName}`.trim()
              : `Patient #${item.referral.patientId.slice(0, 8)}`;

            return (
              <Card
                key={item.referral.id}
                className={`p-4 transition-all hover:border-slate-400 ${
                  item.isOverdue ? "border-l-4 border-l-red-600 bg-red-50/20" : ""
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-navy-950">{patientName}</span>
                      {item.patient?.patientNumber && (
                        <span className="text-xs text-slate-500">({item.patient.patientNumber})</span>
                      )}
                      <Badge tone={getPriorityTone(item.referral.priority)}>
                        {item.referral.priority}
                      </Badge>
                      <Badge tone={getStatusTone(item.referral.status)}>
                        {item.referral.status}
                      </Badge>
                      {item.isOverdue && (
                        <Badge tone="danger">OVERDUE</Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      <span className="font-medium text-slate-700">Service Line:</span> {item.referral.serviceLine}
                      {" • "}
                      <span className="font-medium text-slate-700">Reason:</span> {item.referral.reason}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                      <span>
                        <strong className="text-slate-600">Assigned:</strong>{" "}
                        {item.referral.assignedOfficerId ? (
                          item.referral.assignedOfficerId
                        ) : (
                          <span className="italic text-amber-700 font-medium">Unowned</span>
                        )}
                      </span>
                      {item.referral.nextActionDueOn && (
                        <span>
                          <strong className="text-slate-600">Next Action:</strong>{" "}
                          {new Date(item.referral.nextActionDueOn).toLocaleDateString()}
                        </span>
                      )}
                      {item.patient?.county && (
                        <span>
                          <strong className="text-slate-600">County:</strong> {item.patient.county}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 pt-2 sm:pt-0">
                    <Link
                      to={`/referrals/${item.referral.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-900"
                    >
                      View referral <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
