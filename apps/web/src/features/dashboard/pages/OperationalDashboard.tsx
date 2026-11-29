import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useState, useEffect } from "react";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Button } from "../../../components/ui/Button";
import { StatTile } from "../../../components/ui/StatTile";
import { Section } from "../../../components/ui/Section";
import { aggregateDashboardData } from "../dashboardAggregation";
import { fetchTodayQueue, listReferrals, fetchFollowUpMetrics } from "../../referrals/services/referralService";
import { fetchAvailableSlots } from "../../referrals/services/slotService";

export function OperationalDashboard() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const queueQuery = useQuery({
    queryKey: ["queue", "today"],
    queryFn: ({ signal }) => fetchTodayQueue(signal),
  });

  const referralsQuery = useQuery({
    queryKey: ["referrals", "all"],
    queryFn: ({ signal }) => listReferrals({}, signal),
  });

  const slotsQuery = useQuery({
    queryKey: ["slots", "all"],
    queryFn: ({ signal }) => fetchAvailableSlots(undefined, signal),
  });

  const metricsQuery = useQuery({
    queryKey: ["metrics", "follow-up"],
    queryFn: ({ signal }) => fetchFollowUpMetrics(signal),
  });

  const isLoading = queueQuery.isPending || referralsQuery.isPending || slotsQuery.isPending;
  const isError = queueQuery.isError || referralsQuery.isError || slotsQuery.isError;
  const error = queueQuery.error || referralsQuery.error || slotsQuery.error;

  const data = aggregateDashboardData(
    queueQuery.data,
    referralsQuery.data,
    slotsQuery.data
  );

  const refetchAll = () => {
    queueQuery.refetch();
    referralsQuery.refetch();
    slotsQuery.refetch();
    metricsQuery.refetch();
  };

  const statusEntries = Object.entries(data.statusBreakdown);
  const totalStatusCount = statusEntries.reduce((sum, [, count]) => sum + count, 0) || 1;

  const serviceLineEntries = Object.entries(data.serviceLineBreakdown);
  const totalServiceLineCount = serviceLineEntries.reduce((sum, [, count]) => sum + count, 0) || 1;

  return (
    <div className="space-y-6">
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <span className="font-semibold">Offline Mode:</span> The server is currently unreachable.
          Cached information is shown. Reconnect to sync outreach actions.
        </div>
      )}

      <PageHeader
        title="Action Required Today"
        description="Comprehensive outreach status across health camps and clinics."
        actions={
          <Button variant="secondary" size="sm" onClick={refetchAll}>
            Refresh
          </Button>
        }
      />

      {isLoading && <LoadingState label="Loading operational dashboard…" />}
      {isError && (
        <ErrorState
          error={error}
          title="Could not load operational dashboard"
          onRetry={refetchAll}
        />
      )}

      {!isLoading && !isError && (
        <>
          {/* Five Count Tiles */}
          <section aria-label="Key count metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            <StatTile
              label="Needs action today"
              value={data.needsActionToday}
              tone={data.needsActionToday > 0 ? "warning" : "neutral"}
            />
            <StatTile
              label="Overdue"
              value={data.overdue}
              tone={data.overdue > 0 ? "danger" : "neutral"}
            />
            <StatTile
              label="Unowned"
              value={data.unowned}
              tone={data.unowned > 0 ? "warning" : "neutral"}
            />
            <StatTile
              label="Booked in 14 days"
              value={data.bookedIn14Days}
              tone="success"
            />
            <StatTile
              label="Attended"
              value={data.attended}
              tone="success"
            />
          </section>

          {/* Backend Success Metrics View (Track 2) */}
          {metricsQuery.data && (
            <Section title="Success Metrics" description="Performance indicators for the outreach and booking pipeline.">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-medium text-slate-500 uppercase">Contact Rate</div>
                  <div className="text-xl font-bold text-slate-900">{Math.round(metricsQuery.data.contactRate * 100)}%</div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-medium text-slate-500 uppercase">Booking Rate</div>
                  <div className="text-xl font-bold text-slate-900">{Math.round(metricsQuery.data.bookingRate * 100)}%</div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-medium text-slate-500 uppercase">Attendance Rate</div>
                  <div className="text-xl font-bold text-slate-900">{Math.round(metricsQuery.data.attendanceRate * 100)}%</div>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-medium text-slate-500 uppercase">Escalated Cases</div>
                  <div className="text-xl font-bold text-amber-700">{metricsQuery.data.escalatedCount}</div>
                </div>
              </div>
            </Section>
          )}

          {/* Plain CSS Bar Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Section title="Status Breakdown" description="Distribution of referrals across lifecycle states.">
              <div className="space-y-3">
                {statusEntries.length === 0 ? (
                  <p className="text-sm text-slate-500">No status data available.</p>
                ) : (
                  statusEntries.map(([status, count]) => {
                    const pct = Math.round((count / totalStatusCount) * 100);
                    return (
                      <div key={status} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{status.replace(/_/g, " ")}</span>
                          <span>{count} ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-teal-600 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Section>

            <Section title="Service Line Breakdown" description="Distribution by medical specialty.">
              <div className="space-y-3">
                {serviceLineEntries.length === 0 ? (
                  <p className="text-sm text-slate-500">No service line data available.</p>
                ) : (
                  serviceLineEntries.map(([line, count]) => {
                    const pct = Math.round((count / totalServiceLineCount) * 100);
                    return (
                      <div key={line} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{line}</span>
                          <span>{count} ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Section>
          </div>

          {/* Tables: Top 10 Overdue Referrals (No patient names or phones) */}
          <Section
            title="10 Most Overdue Referrals"
            description="Referrals exceeding scheduled outreach window. Direct actions required."
          >
            {data.top10Overdue.length === 0 ? (
              <p className="text-sm text-slate-500">No overdue referrals today.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-800">
                  <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Referral ID</th>
                      <th className="py-2 pr-4">Service Line</th>
                      <th className="py-2 pr-4">Priority</th>
                      <th className="py-2 pr-4">Due Date</th>
                      <th className="py-2 pr-4">Overdue By</th>
                      <th className="py-2 pr-4">Owner</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.top10Overdue.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-4 font-mono text-xs font-medium text-teal-800">{row.id}</td>
                        <td className="py-2.5 pr-4">{row.serviceLine}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              row.priority === "EMERGENCY"
                                ? "bg-rose-100 text-rose-800"
                                : row.priority === "URGENT"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {row.priority}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">{row.dueDate}</td>
                        <td className="py-2.5 pr-4 font-semibold text-rose-700">{row.daysOverdue} days</td>
                        <td className="py-2.5 pr-4 text-slate-600">{row.ownerName}</td>
                        <td className="py-2.5">
                          <Link
                            to={`/referrals/${encodeURIComponent(row.id)}`}
                            className="font-medium text-teal-700 hover:text-teal-900 underline"
                          >
                            View details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {/* Table: Next 10 Appointments */}
          <Section
            title="Next 10 Appointments"
            description="Upcoming booked clinic visits across outreach partner facilities."
          >
            {data.next10Appointments.length === 0 ? (
              <p className="text-sm text-slate-500">No appointments scheduled.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-800">
                  <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Appointment Time</th>
                      <th className="py-2 pr-4">Facility</th>
                      <th className="py-2 pr-4">Service Line</th>
                      <th className="py-2 pr-4">Referral</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.next10Appointments.map((slot) => (
                      <tr key={slot.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-4 font-medium text-slate-900">{slot.startTime}</td>
                        <td className="py-2.5 pr-4 text-slate-700">{slot.facilityName}</td>
                        <td className="py-2.5 pr-4">{slot.serviceLine}</td>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                          {slot.referralId ? slot.referralId : "—"}
                        </td>
                        <td className="py-2.5">
                          {slot.referralId ? (
                            <Link
                              to={`/referrals/${encodeURIComponent(slot.referralId)}`}
                              className="font-medium text-teal-700 hover:text-teal-900 underline"
                            >
                              Referral
                            </Link>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
