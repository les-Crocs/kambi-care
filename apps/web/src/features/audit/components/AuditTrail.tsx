import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { LoadingState } from "../../../components/feedback/LoadingState";
import { Section } from "../../../components/ui/Section";
import type { AuditLogEntry, SessionUser } from "../../../lib/api/contract";
import { queryKeys } from "../../../lib/api/queryKeys";
import { canViewAudit } from "../../../lib/auth/permissions";
import { formatDateTime } from "../../../lib/format/dates";
import { humanize, outcomeLabel, roleLabel, statusLabel } from "../../../lib/format/labels";
import { listAuditLogs } from "../services/auditService";

/**
 * Only these detail keys are shown. They're workflow facts, not patient data.
 * Anything else in `details` is ignored.
 */
const DETAIL_FORMATTERS: Record<string, (v: string) => string> = {
  newStatus: (v) => `Status → ${statusLabel(v)}`,
  status: (v) => `Status → ${statusLabel(v)}`,
  outcome: (v) => `Outcome: ${outcomeLabel(v)}`,
  channel: (v) => `Channel: ${v.toUpperCase()}`,
  priority: (v) => `Priority: ${humanize(v)}`,
  assignedOfficerId: (v) => `Assigned to ${v}`,
  reason: (v) => `Reason: ${v}`,
};

function describeDetails(entry: AuditLogEntry): string[] {
  if (!entry.details) return [];
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const [key, format] of Object.entries(DETAIL_FORMATTERS)) {
    const value = entry.details[key];
    if (typeof value !== "string" || !value) continue;
    const line = format(value);
    if (!seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  }
  return lines;
}

/** Immutable audit trail for one referral (GET /audit-logs), oldest first. */
export function AuditTrail({ referralId, user }: { referralId: string; user: SessionUser }) {
  const allowed = canViewAudit(user.role);
  const audit = useQuery({
    queryKey: queryKeys.audit(referralId),
    queryFn: ({ signal }) => listAuditLogs({ entityType: "REFERRAL", entityId: referralId }, signal),
    enabled: allowed,
  });

  if (!allowed) {
    return (
      <Section title="Audit history" id="audit">
        <p className="text-sm text-slate-500">The audit history is available to camp coordinators and supervisors.</p>
      </Section>
    );
  }

  const entries = [...(audit.data ?? [])].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

  return (
    <Section title="Audit history" description="Every recorded change to this referral, oldest first." id="audit">
      {audit.isPending && <LoadingState label="Loading audit history…" />}
      {audit.isError && <ErrorState error={audit.error} title="Could not load audit history" onRetry={() => audit.refetch()} />}
      {audit.data && entries.length === 0 && <p className="text-sm text-slate-500">No audit entries yet.</p>}
      {entries.length > 0 && (
        <ol className="divide-y divide-slate-100">
          {entries.map((entry) => (
            <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0" data-testid="audit-entry">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-sm font-medium text-slate-900">{humanize(entry.action)}</p>
                <time className="text-xs text-slate-500" dateTime={entry.timestamp}>
                  {formatDateTime(entry.timestamp)}
                </time>
              </div>
              <p className="text-xs text-slate-500">
                {entry.actorId === user.userId ? "You" : entry.actorId} · {roleLabel(entry.actorRole)}
              </p>
              {describeDetails(entry).map((line) => (
                <p key={line} className="text-xs text-slate-700">
                  {line}
                </p>
              ))}
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
