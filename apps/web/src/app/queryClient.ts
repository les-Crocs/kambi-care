import { QueryClient } from "@tanstack/react-query";
import { isApiError } from "../lib/api/errors";

/**
 * Query defaults.
 *
 * PRIVACY: the cache lives in memory only. Don't add a persister: it would
 * write patient data to localStorage or IndexedDB.
 */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Retry once on network or server errors only. 4xx responses won't change on retry.
        retry: (failureCount, error) => failureCount < 1 && (!isApiError(error) || error.status === 0 || error.status >= 500),
      },
      mutations: { retry: false },
    },
  });
}
