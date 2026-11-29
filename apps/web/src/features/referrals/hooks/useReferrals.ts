import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { RecordContactAttemptRequest, ReferralFilters, ReferralStatus } from "../../../lib/api/contract";
import { queryKeys } from "../../../lib/api/queryKeys";
import {
  bookSlot,
  fetchReferralDetail,
  fetchTodayQueue,
  listReferrals,
  recordContactAttempt,
  updateReferralStatus,
} from "../services/referralService";

/** After any referral change, refresh everything that shows referral state. */
export function invalidateReferralData(queryClient: QueryClient, referralId?: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.queue });
  void queryClient.invalidateQueries({ queryKey: queryKeys.referrals.all });
  if (referralId) void queryClient.invalidateQueries({ queryKey: queryKeys.audit(referralId) });
}

export function useTodayQueue() {
  return useQuery({
    queryKey: queryKeys.queue,
    queryFn: ({ signal }) => fetchTodayQueue(signal),
  });
}

export function useReferralList(filters: ReferralFilters) {
  return useQuery({
    queryKey: queryKeys.referrals.list(filters),
    queryFn: ({ signal }) => listReferrals(filters, signal),
  });
}

export function useReferralDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.referrals.detail(id),
    queryFn: ({ signal }) => fetchReferralDetail(id, signal),
    enabled: id.length > 0,
  });
}

export function useRecordContactAttempt(referralId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RecordContactAttemptRequest) => recordContactAttempt(referralId, payload),
    onSuccess: () => invalidateReferralData(queryClient, referralId),
  });
}

export function useBookSlot(referralId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slotId: string) => bookSlot(referralId, slotId),
    onSuccess: () => {
      invalidateReferralData(queryClient, referralId);
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
    },
  });
}

export function useUpdateReferralStatus(referralId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ status, reason }: { status: ReferralStatus; reason?: string }) =>
      updateReferralStatus(referralId, status, reason),
    onSuccess: () => invalidateReferralData(queryClient, referralId),
  });
}
