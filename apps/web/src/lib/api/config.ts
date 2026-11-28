/**
 * API configuration. The only place the base URL and timeout are read.
 *
 * Defaults to "/api", which the Vite dev/preview server proxies to the API
 * (see vite.config.ts). Override with VITE_API_BASE_URL for other deployments.
 */
const DEFAULT_BASE_URL = "/api";
const DEFAULT_TIMEOUT_MS = 15_000;

function parseTimeout(raw: string | undefined): number {
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_TIMEOUT_MS;
}

export const apiConfig = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, ""),
  timeoutMs: parseTimeout(import.meta.env.VITE_API_TIMEOUT_MS),
} as const;
