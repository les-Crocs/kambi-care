import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Button } from "../../../components/ui/Button";
import { Section } from "../../../components/ui/Section";
import { StatTile } from "../../../components/ui/StatTile";
import { queryKeys } from "../../../lib/api/queryKeys";
import { canViewInsights } from "../../../lib/auth/permissions";
import { useSessionUser } from "../../auth/AuthProvider";
import { fetchOperationalInsights } from "../../claude/services/claudeService";

/**
 * Outreach overview for camp coordinators and supervisors
 * (GET /claude/operational-insights). The counts come straight from the
 * backend. The narrative is AI-generated and labelled as such.
 */
export function OverviewPage() {
  const user = useSessionUser();
  const allowed = canViewInsights(user.role);
  const insights = useQuery({
    queryKey: queryKeys.insights,
    queryFn: ({ signal }) => fetchOperationalInsights(signal),
    enabled: allowed,
    staleTime: 60_000,
  });

  if (!allowed) {
    return (
      <>
        <PageHeader title="Outreach overview" />
        <InlineAlert tone="info">
          The outreach overview is available to camp coordinators and supervisors.{" "}
          <Link to="/" className="font-medium underline">
            Go to today's queue
          </Link>
        </InlineAlert>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Outreach overview"
        description="Workload across all camp referrals."
        actions={
          <Button variant="secondary" size="sm" onClick={() => insights.refetch()} loading={insights.isFetching && !insights.isPending}>
            Refresh
          </Button>
        }
      />

      {insights.isPending && <LoadingState label="Loading overview…" />}
      {insights.isError && <ErrorState error={insights.error} title="Could not load the overview" onRetry={() => insights.refetch()} />}

      {insights.data && (
        <div className="space-y-5">
          <section aria-label="Referral counts" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatTile label="Total referrals" value={insights.data.metrics.totalReferrals} />
            <StatTile label="Awaiting first contact" value={insights.data.metrics.awaitingContact} tone="warning" />
            <StatTile label="Overdue" value={insights.data.metrics.overdue} tone="danger" />
            <StatTile label="Unassigned" value={insights.data.metrics.unassigned} tone="warning" />
            <StatTile label="Contacted" value={insights.data.metrics.contacted} tone="success" hint="Includes booked and attended" />
            <StatTile label="Booked or attended" value={insights.data.metrics.booked} tone="success" />
          </section>

          <Section
            title="Assistant insights"
            description="AI-generated from the counts above. Review it before acting: staff decide."
          >
            <p className="text-sm whitespace-pre-line text-slate-800">{insights.data.insights}</p>
            {insights.data.recommendations.length > 0 && (
              <>
                <h3 className="mt-4 text-xs font-semibold tracking-wide text-slate-500 uppercase">Suggested actions</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800">
                  {insights.data.recommendations.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </>
            )}
          </Section>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to="/" className="inline-flex h-10 items-center justify-center rounded-md bg-teal-700 px-4 text-sm font-medium text-white hover:bg-teal-800">
              Open today's queue
            </Link>
            <Link
              to="/referrals"
              className="inline-flex h-10 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Browse all referrals
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
