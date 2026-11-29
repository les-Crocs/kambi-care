import { useMemo, useState } from "react";
import { EmptyState } from "../../../components/feedback/EmptyState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Button } from "../../../components/ui/Button";
import { SelectField, TextField } from "../../../components/ui/Field";
import { FilterChips, type FilterChip } from "../../../components/ui/FilterChips";
import { StatTile } from "../../../components/ui/StatTile";
import { formatTime } from "../../../lib/format/dates";
import { serviceLineLabel } from "../../../lib/format/labels";
import { useSessionUser } from "../../auth/AuthProvider";
import { useTodayQueue } from "../../referrals/hooks/useReferrals";
import { QueueCard } from "../components/QueueCard";
import { countByView, filterQueue, serviceLinesIn, sortCallList, type QueueFilterState, type QueueView } from "../queueFilters";

/** Cards rendered per page. A full demo queue has ~2,000 items, too many to draw at once on a phone. */
export const QUEUE_PAGE_SIZE = 50;

function headline(count: number): string {
  if (count === 0) return "No referrals require action today";
  return `${count} ${count === 1 ? "referral requires" : "referrals require"} action today`;
}

/** Answers the core question: who needs action today, who owns it, and what's next. */
export function QueuePage() {
  const user = useSessionUser();
  const { data, isPending, isError, error, refetch, isFetching, dataUpdatedAt } = useTodayQueue();
  const [filters, setFiltersState] = useState<QueueFilterState>({ view: "ALL", serviceLine: "", search: "" });
  const [limit, setLimit] = useState(QUEUE_PAGE_SIZE);
  // Any filter change starts again from the first page.
  const setFilters = (next: QueueFilterState | ((f: QueueFilterState) => QueueFilterState)) => {
    setFiltersState(next);
    setLimit(QUEUE_PAGE_SIZE);
  };

  const items = useMemo(() => data?.items ?? [], [data]);
  const visible = useMemo(() => sortCallList(filterQueue(items, filters, user.userId)), [items, filters, user.userId]);
  const serviceLines = useMemo(() => serviceLinesIn(items), [items]);

  const views: FilterChip<QueueView>[] = [
    { value: "ALL", label: "All", count: items.length },
    { value: "OVERDUE", label: "Overdue", count: countByView(items, "OVERDUE", user.userId) },
    { value: "EMERGENCY", label: "Emergency", count: countByView(items, "EMERGENCY", user.userId) },
    { value: "URGENT", label: "Urgent", count: countByView(items, "URGENT", user.userId) },
    { value: "UNOWNED", label: "Unowned", count: countByView(items, "UNOWNED", user.userId) },
  ];
  if (user.role === "FOLLOW_UP_OFFICER") {
    views.push({ value: "MINE", label: "Assigned to me", count: countByView(items, "MINE", user.userId) });
  }

  const filtersActive = filters.view !== "ALL" || filters.serviceLine !== "" || filters.search.trim() !== "";

  return (
    <>
      <PageHeader
        title="Today's follow-up queue"
        description={data ? headline(data.count) : "Referrals from all health camps that need action today."}
        actions={
          <Button variant="secondary" size="sm" onClick={() => refetch()} loading={isFetching && !isPending}>
            Refresh
          </Button>
        }
      />

      {isPending && <LoadingState label="Loading today's queue…" />}

      {isError && <ErrorState error={error} title="Could not load today's queue" onRetry={() => refetch()} retrying={isFetching} />}

      {data && (
        <div className="space-y-5">
          <section aria-label="Queue summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Need action today" value={data.count} />
            <StatTile label="Overdue" value={countByView(items, "OVERDUE", user.userId)} tone="danger" />
            <StatTile label="Emergency priority" value={countByView(items, "EMERGENCY", user.userId)} tone="danger" />
            <StatTile label="Unowned" value={countByView(items, "UNOWNED", user.userId)} tone="warning" />
          </section>

          {items.length > 0 && (
            <section aria-label="Filter the queue" className="space-y-3">
              <FilterChips label="Queue view" options={views} value={filters.view} onChange={(view) => setFilters((f) => ({ ...f, view }))} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_14rem]">
                <TextField
                  label="Search this queue"
                  type="search"
                  placeholder="Patient name, patient number or reason"
                  value={filters.search}
                  onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                  autoComplete="off"
                />
                <SelectField
                  label="Service line"
                  value={filters.serviceLine}
                  onChange={(e) => setFilters((f) => ({ ...f, serviceLine: e.target.value }))}
                >
                  <option value="">All service lines</option>
                  {serviceLines.map((line) => (
                    <option key={line} value={line}>
                      {serviceLineLabel(line)}
                    </option>
                  ))}
                </SelectField>
              </div>
            </section>
          )}

          {items.length === 0 ? (
            <EmptyState
              title="The queue is clear"
              description="No referrals need action today. New camp referrals and follow-ups that fall due will appear here."
            />
          ) : visible.length === 0 ? (
            <EmptyState
              title="No referrals match these filters"
              action={
                <Button variant="secondary" size="sm" onClick={() => setFilters({ view: "ALL", serviceLine: "", search: "" })}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <section aria-label="Referrals needing action">
              {(filtersActive || visible.length > limit) && (
                <p className="mb-2 text-xs text-slate-500" aria-live="polite">
                  Showing {Math.min(limit, visible.length)} of {visible.length}
                  {filtersActive && ` matching (${items.length} in the queue)`}
                </p>
              )}
              <ul className="space-y-3">
                {visible.slice(0, limit).map((item) => (
                  <QueueCard key={item.referral.id} item={item} currentUserId={user.userId} />
                ))}
              </ul>
              {visible.length > limit && (
                <div className="mt-4 flex justify-center">
                  <Button variant="secondary" onClick={() => setLimit((l) => l + QUEUE_PAGE_SIZE)}>
                    Show {Math.min(QUEUE_PAGE_SIZE, visible.length - limit)} more ({visible.length - limit} remaining)
                  </Button>
                </div>
              )}
            </section>
          )}

          <p className="text-xs text-slate-500">Last updated {formatTime(new Date(dataUpdatedAt).toISOString())}</p>
        </div>
      )}
    </>
  );
}
