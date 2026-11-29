import type { ReferralFilters } from "./contract";

/** All TanStack Query keys in one place, so invalidation after a change is consistent. */
export const queryKeys = {
  session: ["auth", "me"] as const,
  queue: ["queue", "today"] as const,
  referrals: {
    all: ["referrals"] as const,
    list: (filters: ReferralFilters) => ["referrals", "list", filters] as const,
    detail: (id: string) => ["referrals", "detail", id] as const,
  },
  slots: (serviceLine: string) => ["slots", serviceLine] as const,
  audit: (entityId: string) => ["audit", "REFERRAL", entityId] as const,
  patients: {
    all: ["patients"] as const,
    search: (q: string) => ["patients", "search", q] as const,
    detail: (id: string) => ["patients", "detail", id] as const,
  },
  camps: ["camps"] as const,
  insights: ["claude", "operational-insights"] as const,
};
