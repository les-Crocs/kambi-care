import { useMemo, useState } from "react";
import { Link } from "react-router";
import { EmptyState } from "../../../components/feedback/EmptyState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { PageHeader } from "../../../components/layout/PageHeader";
import { Button } from "../../../components/ui/Button";
import { SelectField, TextField } from "../../../components/ui/Field";
import { REFERRAL_STATUSES, type Referral, type ReferralFilters, type ReferralStatus } from "../../../lib/api/contract";
import { canCreateReferral } from "../../../lib/auth/permissions";
import { formatDate } from "../../../lib/format/dates";
import { ownerLabel, serviceLineLabel, statusLabel } from "../../../lib/format/labels";
import { shortId } from "../../../lib/format/patient";
import { useSessionUser } from "../../auth/AuthProvider";
import { ReferralBadges } from "../components/ReferralBadges";
import { useReferralList } from "../hooks/useReferrals";

const PAGE_SIZE = 50;

function ReferralRow({ referral, currentUserId }: { referral: Referral; currentUserId: string }) {
  const owner = ownerLabel(referral.assignedOfficerId, currentUserId);
  return (
    <li>
      <Link
        to={`/referrals/${encodeURIComponent(referral.id)}`}
        className="block rounded-lg border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-slate-400"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-medium text-navy-950">
              {serviceLineLabel(referral.serviceLine)} <span className="text-xs font-normal text-slate-500">Ref {shortId(referral.id)}</span>
            </p>
            <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{referral.reason}</p>
          </div>
          <ReferralBadges referral={referral} hideRoutine />
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span>
            Owner: <span className={owner === "Unowned" ? "font-medium text-amber-700" : "text-slate-700"}>{owner}</span>
          </span>
          <span>Next action: {referral.nextActionDueOn ? formatDate(referral.nextActionDueOn) : "not set"}</span>
          <span>Referred {formatDate(referral.createdAt)}</span>
        </p>
      </Link>
    </li>
  );
}

/** All referrals, filtered server-side by status, service line and owner (GET /referrals). */
export function ReferralsPage() {
  const user = useSessionUser();
  const [status, setStatus] = useState<ReferralStatus | "">("");
  const [serviceLine, setServiceLine] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filters: ReferralFilters = {
    status: status || undefined,
    serviceLine: serviceLine || undefined,
    assignedOfficerId: mineOnly ? user.userId : undefined,
  };
  const { data, isPending, isError, error, refetch, isFetching } = useReferralList(filters);
  // Unfiltered list, only used to offer the service lines that actually exist.
  const all = useReferralList({});
  const serviceLines = useMemo(
    () => [...new Set((all.data ?? []).map((r) => r.serviceLine))].sort(),
    [all.data],
  );

  const term = search.trim().toLowerCase();
  const visible = useMemo(() => {
    const rows = [...(data ?? [])].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return term ? rows.filter((r) => `${r.reason} ${r.id} ${r.serviceLine}`.toLowerCase().includes(term)) : rows;
  }, [data, term]);

  const resetPaging = () => setLimit(PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Referrals"
        description="Every camp referral, whatever its status. Use filters to track progress."
        actions={
          canCreateReferral(user.role) ? (
            <Link
              to="/patients"
              className="inline-flex h-8 items-center rounded-md bg-teal-700 px-3 text-sm font-medium text-white hover:bg-teal-800"
            >
              New referral
            </Link>
          ) : undefined
        }
      />

      <section aria-label="Filter referrals" className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ReferralStatus | "");
            resetPaging();
          }}
        >
          <option value="">All statuses</option>
          {REFERRAL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Service line"
          value={serviceLine}
          onChange={(e) => {
            setServiceLine(e.target.value);
            resetPaging();
          }}
        >
          <option value="">All service lines</option>
          {serviceLines.map((line) => (
            <option key={line} value={line}>
              {serviceLineLabel(line)}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Search results"
          type="search"
          placeholder="Reason or reference"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            resetPaging();
          }}
          autoComplete="off"
        />
        {user.role === "FOLLOW_UP_OFFICER" && (
          <label className="flex min-h-10 items-center gap-2 self-end text-sm text-slate-700">
            <input
              type="checkbox"
              checked={mineOnly}
              onChange={(e) => {
                setMineOnly(e.target.checked);
                resetPaging();
              }}
              className="size-4 accent-teal-700"
            />
            Only referrals assigned to me
          </label>
        )}
      </section>

      {isPending && <LoadingState label="Loading referrals…" />}
      {isError && <ErrorState error={error} title="Could not load referrals" onRetry={() => refetch()} retrying={isFetching} />}

      {data &&
        (visible.length === 0 ? (
          <EmptyState
            title={data.length === 0 && !status && !serviceLine && !mineOnly ? "No referrals yet" : "No referrals match these filters"}
            description={
              data.length === 0 && !status && !serviceLine && !mineOnly
                ? "Referrals created at health camps will appear here."
                : undefined
            }
          />
        ) : (
          <>
            <p className="mb-2 text-xs text-slate-500" aria-live="polite">
              {visible.length} referral{visible.length === 1 ? "" : "s"}, newest first
            </p>
            <ul className="space-y-3">
              {visible.slice(0, limit).map((r) => (
                <ReferralRow key={r.id} referral={r} currentUserId={user.userId} />
              ))}
            </ul>
            {visible.length > limit && (
              <div className="mt-4 flex justify-center">
                <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                  Show more ({visible.length - limit} remaining)
                </Button>
              </div>
            )}
          </>
        ))}
    </>
  );
}
