import type { QueueItem } from "../../lib/api/contract";

export type QueueView = "ALL" | "OVERDUE" | "EMERGENCY" | "URGENT" | "UNOWNED" | "MINE";

export interface QueueFilterState {
  view: QueueView;
  serviceLine: string; // "" = all
  search: string;
}

const VIEW_PREDICATES: Record<QueueView, (item: QueueItem, userId: string) => boolean> = {
  ALL: () => true,
  OVERDUE: (i) => i.isOverdue,
  EMERGENCY: (i) => i.referral.priority === "EMERGENCY",
  URGENT: (i) => i.referral.priority === "URGENT",
  UNOWNED: (i) => !i.referral.assignedOfficerId,
  MINE: (i, userId) => i.referral.assignedOfficerId === userId,
};

export function countByView(items: QueueItem[], view: QueueView, userId: string): number {
  return items.filter((i) => VIEW_PREDICATES[view](i, userId)).length;
}

/** Service lines in the current queue. Built from the data, never hard-coded. */
export function serviceLinesIn(items: QueueItem[]): string[] {
  return [...new Set(items.map((i) => i.referral.serviceLine))].sort();
}

/**
 * Filters in memory, keeping the backend's order (priority first, then oldest).
 * The search term only lives in component state: never in the URL or storage.
 */
export function filterQueue(items: QueueItem[], filters: QueueFilterState, userId: string): QueueItem[] {
  const term = filters.search.trim().toLowerCase();
  return items.filter((item) => {
    if (!VIEW_PREDICATES[filters.view](item, userId)) return false;
    if (filters.serviceLine && item.referral.serviceLine !== filters.serviceLine) return false;
    if (!term) return true;
    const p = item.patient;
    return [p?.firstName, p?.lastName, p?.patientNumber, item.referral.reason, item.referral.serviceLine]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(term));
  });
}

/**
 * The call list order: overdue first, then the earliest next-action date,
 * then emergency before urgent before routine. Returns a new array.
 */
const PRIORITY_RANK: Record<string, number> = { EMERGENCY: 0, URGENT: 1, ROUTINE: 2 };

export function sortCallList(items: QueueItem[]): QueueItem[] {
  return [...items].sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    const dueA = a.referral.nextActionDueOn ?? "9999";
    const dueB = b.referral.nextActionDueOn ?? "9999";
    if (dueA !== dueB) return dueA < dueB ? -1 : 1;
    return (PRIORITY_RANK[a.referral.priority] ?? 3) - (PRIORITY_RANK[b.referral.priority] ?? 3);
  });
}
