import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateCampRequest } from "../../../lib/api/contract";
import { queryKeys } from "../../../lib/api/queryKeys";
import { createCamp, listCamps } from "../services/campService";

export function useCamps() {
  return useQuery({
    queryKey: queryKeys.camps,
    queryFn: ({ signal }) => listCamps(signal),
    staleTime: 5 * 60_000,
  });
}

export function useCreateCamp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCampRequest) => createCamp(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.camps }),
  });
}
