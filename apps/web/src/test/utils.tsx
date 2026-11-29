import { QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { vi } from "vitest";
import { AppProviders } from "../app/providers";
import { routes } from "../app/routes";
import type { SessionUser } from "../lib/api/contract";
import { tokenStorage } from "../lib/auth/tokenStorage";

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
}

export function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  });
}

/** An error in the documented API envelope. */
export function apiError(status: number, code: string, message = "server detail that must never be shown") {
  return jsonResponse({ error: { code, message } }, { status });
}

/** Stubs global fetch with a single handler. Returns the mock so tests can inspect calls. */
export function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const mock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => Promise.resolve(handler(String(input), init)));
  vi.stubGlobal("fetch", mock);
  return mock;
}

export interface MockRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  body: unknown;
  params: Record<string, string>;
  headers: Record<string, string>;
}

/** Return a Response, or any value to send as 200 JSON. */
type Handler = (req: MockRequest) => unknown;

function matchRoute(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split("/");
  const b = path.split("/");
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    const seg = a[i]!;
    if (seg.startsWith(":")) params[seg.slice(1)] = decodeURIComponent(b[i]!);
    else if (seg !== b[i]) return null;
  }
  return params;
}

/**
 * Fake API, routed by "METHOD /path" (":param" segments allowed). Requests go
 * through the real apiClient (base URL "/api" is stripped). Unmatched routes
 * return 404 NOT_FOUND. `calls` records every request for assertions.
 */
export function mockApi(handlers: Record<string, Handler>) {
  const calls: MockRequest[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    const path = url.pathname.replace(/^\/api/, "");
    const method = (init?.method ?? "GET").toUpperCase();
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    const headers = (init?.headers ?? {}) as Record<string, string>;

    for (const [key, handler] of Object.entries(handlers)) {
      const [m, pattern] = key.split(" ");
      if (m !== method) continue;
      const params = matchRoute(pattern!, path);
      if (!params) continue;
      const req: MockRequest = { method, path, query: url.searchParams, body, params, headers };
      calls.push(req);
      const result = await handler(req);
      return result instanceof Response ? result : jsonResponse(result);
    }
    calls.push({ method, path, query: url.searchParams, body, params: {}, headers });
    return apiError(404, "NOT_FOUND");
  });
  vi.stubGlobal("fetch", fetchMock);
  const callsTo = (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path);
  return { calls, callsTo, fetchMock };
}

/** Standard handlers every authenticated screen needs. */
export function sessionHandlers(user: SessionUser): Record<string, Handler> {
  return {
    "GET /health": () => ({ status: "ok" }),
    "GET /auth/me": () => ({ user }),
    "GET /camps": () => [],
  };
}

/** Renders the full app (auth, shell, routes) at a URL, optionally signed in as `user`. */
export function renderApp(initialPath = "/", options: { user?: SessionUser } = {}) {
  if (options.user) tokenStorage.set("test-token");
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });
  const utils = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...utils, router, queryClient };
}
