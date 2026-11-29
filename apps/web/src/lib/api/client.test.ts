import { describe, expect, it, vi } from "vitest";
import { jsonResponse } from "../../test/utils";
import { buildUrl, createApiClient } from "./client";
import { ApiError } from "./errors";

function setup(fetchImpl: (url: string, init?: RequestInit) => Promise<Response>, extra: { timeoutMs?: number } = {}) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => fetchImpl(String(input), init));
  const client = createApiClient({
    baseUrl: "/api/",
    timeoutMs: extra.timeoutMs ?? 5_000,
    getHeaders: () => ({ "X-Test-Header": "1" }),
    fetchImpl: fetchMock,
  });
  return { client, fetchMock };
}

async function caught(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected promise to reject");
}

describe("buildUrl", () => {
  it("joins base URL and path and drops empty query values", () => {
    expect(buildUrl("/api/", "/referrals", { status: "NEW", camp: "", page: 2, owner: undefined })).toBe(
      "/api/referrals?status=NEW&page=2",
    );
  });

  it("rejects paths without a leading slash", () => {
    expect(() => buildUrl("/api", "referrals")).toThrow();
  });
});

describe("createApiClient", () => {
  it("GETs JSON with the shared headers", async () => {
    const { client, fetchMock } = setup(async () => jsonResponse({ status: "ok" }));

    await expect(client.get("/health")).resolves.toEqual({ status: "ok" });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/health");
    expect(init?.method).toBe("GET");
    expect(init?.headers).toMatchObject({ Accept: "application/json", "X-Test-Header": "1" });
    expect(init?.headers).not.toHaveProperty("Content-Type");
    expect(init?.body).toBeUndefined();
  });

  it("POSTs a JSON-serialised body", async () => {
    const { client, fetchMock } = setup(async () => jsonResponse({ id: "r-1" }, { status: 201 }));

    await client.post("/things", { channel: "call" });

    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(init?.body).toBe(JSON.stringify({ channel: "call" }));
  });

  it("PATCHes a JSON body", async () => {
    const { client, fetchMock } = setup(async () => jsonResponse({ id: "r-1" }));
    await client.patch("/things/1/status", { status: "CLOSED" });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.method).toBe("PATCH");
    expect(init?.body).toBe(JSON.stringify({ status: "CLOSED" }));
  });

  it("calls onUnauthorized for 401 responses only", async () => {
    const onUnauthorized = vi.fn();
    let status = 401;
    const client = createApiClient({
      baseUrl: "/api",
      timeoutMs: 5_000,
      fetchImpl: async () => jsonResponse({ error: { code: status === 401 ? "UNAUTHORIZED" : "FORBIDDEN" } }, { status }),
      onUnauthorized,
    });
    await expect(client.get("/queue/today")).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 401 });
    expect(onUnauthorized).toHaveBeenCalledWith("/queue/today");
    status = 403;
    await expect(client.get("/audit-logs")).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("returns undefined for 204 No Content", async () => {
    const { client } = setup(async () => new Response(null, { status: 204 }));
    await expect(client.post("/things")).resolves.toBeUndefined();
  });

  it("uses error.code from the documented error envelope and never keeps the server message", async () => {
    const { client } = setup(async () =>
      jsonResponse(
        { error: { code: "REFERRAL_NOT_FOUND", message: "Referral for Jane Example (+254000000000) not found" } },
        { status: 404 },
      ),
    );

    const error = await caught(client.get("/referrals/x"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "REFERRAL_NOT_FOUND", status: 404, message: "REFERRAL_NOT_FOUND" });
    expect(JSON.stringify(error)).not.toContain("Jane");
    expect(String(error)).not.toContain("Jane");
  });

  it("falls back to HTTP_<status> for a non-JSON error page", async () => {
    const { client } = setup(
      async () => new Response("<html>Internal Server Error</html>", { status: 500, headers: { "Content-Type": "text/html" } }),
    );
    await expect(client.get("/x")).rejects.toMatchObject({ code: "HTTP_500", status: 500 });
  });

  it("ignores an error code that is not a code (e.g. free text)", async () => {
    const { client } = setup(async () => jsonResponse({ error: { code: "Something failed for patient X" } }, { status: 400 }));
    await expect(client.get("/x")).rejects.toMatchObject({ code: "HTTP_400" });
  });

  it("reports INVALID_RESPONSE when a success response is not JSON", async () => {
    const { client } = setup(async () => new Response("<html></html>", { status: 200, headers: { "Content-Type": "text/html" } }));
    await expect(client.get("/x")).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("reports INVALID_RESPONSE when JSON is malformed", async () => {
    const { client } = setup(async () => new Response("{not json", { status: 200, headers: { "Content-Type": "application/json" } }));
    await expect(client.get("/x")).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("reports NETWORK_ERROR when fetch fails", async () => {
    const { client } = setup(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(client.get("/x")).rejects.toMatchObject({ code: "NETWORK_ERROR", status: 0 });
  });

  it("reports REQUEST_TIMEOUT when the server does not answer in time", async () => {
    const { client } = setup(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
      { timeoutMs: 20 },
    );
    await expect(client.get("/x")).rejects.toMatchObject({ code: "REQUEST_TIMEOUT", status: 0 });
  });

  it("passes caller cancellation through as an AbortError, not an ApiError", async () => {
    const { client } = setup(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
    );
    const controller = new AbortController();
    const pending = client.get("/x", { signal: controller.signal });
    controller.abort();

    const error = await caught(pending);
    expect(error).not.toBeInstanceOf(ApiError);
    expect((error as DOMException).name).toBe("AbortError");
  });
});
