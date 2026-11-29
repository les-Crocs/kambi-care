import { apiConfig } from "./config";
import { ApiError, ClientErrorCode, extractErrorCode } from "./errors";
import { getAuthHeaders } from "./headers";

/**
 * The shared API client. Every request to the backend goes through here.
 *
 * It handles: base URL, common headers (and future auth), JSON in and out,
 * timeouts, and turning every failure into an ApiError that carries a code.
 *
 * PRIVACY: this module never logs requests or responses.
 */

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Caller cancellation, e.g. the signal TanStack Query passes in. */
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface ApiClientOptions {
  baseUrl: string;
  timeoutMs: number;
  getHeaders?: () => Record<string, string>;
  /** Injected in tests. Defaults to the global fetch, looked up on every call. */
  fetchImpl?: typeof fetch;
  /** Called when an authenticated request gets a 401 (missing, invalid or expired session). */
  onUnauthorized?: (path: string) => void;
}

export interface ApiClient {
  request<T>(path: string, options?: RequestOptions): Promise<T>;
  get<T>(path: string, options?: Omit<RequestOptions, "method" | "body">): Promise<T>;
  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">): Promise<T>;
  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">): Promise<T>;
}

export function buildUrl(baseUrl: string, path: string, query?: Record<string, QueryValue>): string {
  if (!path.startsWith("/")) {
    throw new Error(`API path must start with "/": ${path}`);
  }
  let url = `${baseUrl.replace(/\/+$/, "")}${path}`;
  if (query) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      params.append(key, String(value));
    }
    const search = params.toString();
    if (search) url += `?${search}`;
  }
  return url;
}

async function readJson(response: Response): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const text = await response.text();
  if (text.trim() === "") return { ok: true, value: undefined };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

function isJsonResponse(response: Response): boolean {
  return (response.headers.get("content-type") ?? "").toLowerCase().includes("json");
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const fetchImpl: typeof fetch = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));

  async function request<T>(path: string, requestOptions: RequestOptions = {}): Promise<T> {
    const { method = "GET", body, query, signal, timeoutMs = options.timeoutMs } = requestOptions;

    const headers: Record<string, string> = {
      Accept: "application/json",
      ...options.getHeaders?.(),
    };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    // Our own controller, so both the timeout and the caller can cancel.
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const onCallerAbort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    signal?.addEventListener("abort", onCallerAbort, { once: true });

    let response: Response;
    try {
      response = await fetchImpl(buildUrl(options.baseUrl, path, query), {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
        credentials: "same-origin",
      });
    } catch (cause) {
      if (timedOut) throw new ApiError(ClientErrorCode.REQUEST_TIMEOUT, 0);
      // Caller cancellation is passed through untouched so TanStack Query treats it as a cancel.
      if (signal?.aborted) throw cause;
      throw new ApiError(ClientErrorCode.NETWORK_ERROR, 0);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onCallerAbort);
    }

    if (!response.ok) {
      const parsed = isJsonResponse(response) ? await readJson(response) : { ok: false as const };
      const code = parsed.ok ? extractErrorCode(parsed.value) : null;
      if (response.status === 401) {
        options.onUnauthorized?.(path);
        if (typeof window !== "undefined") {
          try {
            window.localStorage?.removeItem("kambi_token");
            window.localStorage?.removeItem("kambi_user");
            if (window.location?.pathname && window.location.pathname !== "/login") {
              window.location.href = "/login";
            }
          } catch {
            // Ignore location redirect errors in mock test runners
          }
        }
      }
      throw new ApiError(code ?? `HTTP_${response.status}`, response.status);
    }

    if (response.status === 204) return undefined as T;

    if (!isJsonResponse(response)) {
      throw new ApiError(ClientErrorCode.INVALID_RESPONSE, response.status);
    }
    const parsed = await readJson(response);
    if (!parsed.ok) throw new ApiError(ClientErrorCode.INVALID_RESPONSE, response.status);
    return parsed.value as T;
  }

  return {
    request,
    get: (path, opts) => request(path, { ...opts, method: "GET" }),
    post: (path, body, opts) => request(path, { ...opts, method: "POST", body }),
    patch: (path, body, opts) => request(path, { ...opts, method: "PATCH", body }),
  };
}

// The session layer registers itself here, so the client doesn't import React code.
let unauthorizedHandler: ((path: string) => void) | null = null;

export function setUnauthorizedHandler(handler: ((path: string) => void) | null): void {
  unauthorizedHandler = handler;
}

export const apiClient = createApiClient({
  baseUrl: apiConfig.baseUrl,
  timeoutMs: apiConfig.timeoutMs,
  getHeaders: getAuthHeaders,
  onUnauthorized: (path) => unauthorizedHandler?.(path),
});
