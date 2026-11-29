import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { jsonResponse, renderApp, stubFetch } from "../test/utils";

describe("app shell and routing", () => {
  it("opens on the follow-up queue", async () => {
    stubFetch(() => jsonResponse({ status: "ok" }));
    renderApp("/");

    expect(screen.getByRole("heading", { level: 1, name: "Follow-up queue" })).toBeInTheDocument();
    expect(screen.getByText("/queue/today")).toBeInTheDocument();
    expect(document.title).toBe("Follow-up queue · Kambi Care");
  });

  it("navigates to Patients from the main navigation", async () => {
    stubFetch(() => jsonResponse({ status: "ok" }));
    renderApp("/");

    const [desktopNav] = screen.getAllByRole("navigation", { name: "Main" });
    await userEvent.click(within(desktopNav!).getByRole("link", { name: "Patients" }));

    expect(screen.getByRole("heading", { level: 1, name: "Patients" })).toBeInTheDocument();
  });

  it("routes /referrals/:id to the referral page with a link back to the queue", async () => {
    stubFetch(() => jsonResponse({ status: "ok" }));
    renderApp("/referrals/ref-demo-001");

    expect(screen.getByRole("heading", { level: 1, name: "Referral" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: /Back to queue/ }));
    expect(screen.getByRole("heading", { level: 1, name: "Follow-up queue" })).toBeInTheDocument();
  });

  it("shows a not-found page for unknown routes", () => {
    stubFetch(() => jsonResponse({ status: "ok" }));
    renderApp("/does-not-exist");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
  });
});

describe("server status indicator (GET /health)", () => {
  it("calls /health through the API client and reports connected", async () => {
    const fetchMock = stubFetch(() => jsonResponse({ status: "ok" }));
    renderApp("/");

    expect((await screen.findAllByText("Server connected")).length).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledWith("/api/health", expect.objectContaining({ method: "GET" }));
  });

  it("shows the error code when the server is unreachable", async () => {
    stubFetch(() => {
      throw new TypeError("Failed to fetch");
    });
    renderApp("/");

    expect((await screen.findAllByText("Server unreachable (NETWORK_ERROR)")).length).toBeGreaterThan(0);
  });
});
