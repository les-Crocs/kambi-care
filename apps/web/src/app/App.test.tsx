import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tokenStorage } from "../lib/auth/tokenStorage";
import { coordinator, officer, queueItems } from "../test/fixtures";
import { apiError, mockApi, renderApp, sessionHandlers } from "../test/utils";

const queue = { count: queueItems.length, items: queueItems };

describe("authentication", () => {
  it("sends signed-out staff to the login screen", async () => {
    mockApi({ "GET /health": () => ({ status: "ok" }) });
    renderApp("/referrals");
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("signs in, stores only the token and opens the page that was requested", async () => {
    const api = mockApi({
      ...sessionHandlers(officer),
      "POST /auth/login": () => ({ token: "jwt-abc", user: { id: officer.userId, name: officer.name, email: officer.email, role: officer.role } }),
      "GET /referrals": () => [],
    });
    renderApp("/referrals");

    await userEvent.type(await screen.findByLabelText(/Work email/), officer.email);
    await userEvent.type(screen.getByLabelText(/Password/), "a-test-password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Referrals" })).toBeInTheDocument();
    expect(api.callsTo("POST", "/auth/login")[0]?.body).toEqual({ email: officer.email, password: "a-test-password" });
    expect(tokenStorage.get()).toBe("jwt-abc");
    expect(Object.keys(window.localStorage)).toEqual(["kambi_token"]);
  });

  it("shows UNAUTHORIZED for wrong credentials without the server message", async () => {
    mockApi({ "GET /health": () => ({ status: "ok" }), "POST /auth/login": () => apiError(401, "UNAUTHORIZED", "Invalid email or password") });
    renderApp("/login");

    await userEvent.type(await screen.findByLabelText(/Work email/), "nobody@example.test");
    await userEvent.type(screen.getByLabelText(/Password/), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("UNAUTHORIZED");
    expect(alert).not.toHaveTextContent("Invalid email or password");
    expect(tokenStorage.get()).toBeNull();
  });

  it("validates required fields before calling the API", async () => {
    const api = mockApi({ "GET /health": () => ({ status: "ok" }) });
    renderApp("/login");
    await userEvent.click(await screen.findByRole("button", { name: "Sign in" }));
    expect(screen.getByText("Enter your work email.")).toBeInTheDocument();
    expect(api.callsTo("POST", "/auth/login")).toHaveLength(0);
  });

  it("returns to login with an explanation when the session expires", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => apiError(401, "UNAUTHORIZED", "Token has expired") });
    renderApp("/", { user: officer });

    expect(await screen.findByText("Your session ended. Sign in again to continue.")).toBeInTheDocument();
    expect(tokenStorage.get()).toBeNull();
  });

  it("signs out, clears the token and returns to login", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText(/referrals require action today/);

    await userEvent.click(screen.getAllByRole("button", { name: "Sign out" })[0]!);

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(tokenStorage.get()).toBeNull();
  });

  it("attaches the bearer token to API requests", async () => {
    const api = mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText(/referrals require action today/);
    expect(api.callsTo("GET", "/queue/today")[0]?.headers.Authorization).toBe("Bearer test-token");
  });
});

describe("navigation", () => {
  it("shows the main sections and navigates between them", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue, "GET /referrals": () => [] });
    renderApp("/", { user: officer });
    await screen.findByText(/referrals require action today/);

    const [desktopNav] = screen.getAllByRole("navigation", { name: "Main" });
    expect(within(desktopNav!).queryByRole("link", { name: "Overview" })).not.toBeInTheDocument();
    await userEvent.click(within(desktopNav!).getByRole("link", { name: "Referrals" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Referrals" })).toBeInTheDocument();
  });

  it("has a phone tab bar with the same destinations", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText(/referrals require action today/);

    const navs = screen.getAllByRole("navigation", { name: "Main" });
    const bottom = navs[navs.length - 1]!;
    expect(within(bottom).getAllByRole("link").map((l) => l.textContent)).toEqual(["Queue", "Referrals", "Patients"]);
  });

  it("offers the overview to coordinators", async () => {
    mockApi({ ...sessionHandlers(coordinator), "GET /queue/today": () => queue });
    renderApp("/", { user: coordinator });
    await screen.findByText(/referrals require action today/);
    expect(screen.getAllByRole("link", { name: "Overview" }).length).toBeGreaterThan(0);
  });

  it("shows a not-found page for unknown routes", async () => {
    mockApi(sessionHandlers(officer));
    renderApp("/does-not-exist", { user: officer });
    expect(await screen.findByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
  });

  it("shows the server status from GET /health", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await waitFor(() => expect(screen.getAllByText("Server connected").length).toBeGreaterThan(0));
  });
});
