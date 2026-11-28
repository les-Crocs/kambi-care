import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "../services/health";

export const healthQueryKey = ["system", "health"] as const;

export function useApiHealth() {
  return useQuery({
    queryKey: healthQueryKey,
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: 30_000,
    retry: false,
  });
}
