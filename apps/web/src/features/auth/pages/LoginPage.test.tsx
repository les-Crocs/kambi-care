import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tokenStorage } from "../../../lib/auth/tokenStorage";
import { officer } from "../../../test/fixtures";
import { apiError, mockApi, renderApp, sessionHandlers } from "../../../test/utils";

describe("LoginPage", () => {
  it("renders the sign-in form and the demo accounts in development", async () => {
    mockApi({ "GET /health": () => ({ status: "ok" }) });
    renderApp("/login");

    expect(await screen.findByLabelText(/Work email/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByText("Demo accounts (development only)")).toBeInTheDocument();
    expect(screen.getByText("officer1@kambicare.org")).toBeInTheDocument();
  });

  it("fills the email and password when a demo account is chosen", async () => {
    mockApi({ "GET /health": () => ({ status: "ok" }) });
    renderApp("/login");

    await userEvent.click(await screen.findByText("Demo accounts (development only)"));
    await userEvent.click(screen.getByRole("button", { name: /officer1@kambicare.org/ }));

    expect(screen.getByLabelText(/Work email/)).toHaveValue("officer1@kambicare.org");
    expect(screen.getByLabelText(/Password/)).toHaveValue("Password123!");
  });

  it("stores only the token on success and opens the queue", async () => {
    mockApi({
      ...sessionHandlers(officer),
      "POST /auth/login": () => ({
        token: "fake-jwt-token-xyz",
        user: { id: officer.userId, name: officer.name, email: officer.email, role: officer.role },
      }),
      "GET /queue/today": () => ({ count: 0, items: [] }),
    });
    renderApp("/login");

    await userEvent.type(await screen.findByLabelText(/Work email/), officer.email);
    await userEvent.type(screen.getByLabelText(/Password/), "a-test-password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Today's follow-up queue" })).toBeInTheDocument();
    expect(tokenStorage.get()).toBe("fake-jwt-token-xyz");
    // The staff profile stays in memory; only the token is persisted.
    expect(Object.keys(window.localStorage)).toEqual(["kambi_token"]);
  });

  it("shows the error code on invalid credentials", async () => {
    mockApi({
      "GET /health": () => ({ status: "ok" }),
      "POST /auth/login": () => apiError(401, "UNAUTHORIZED", "Invalid email or password"),
    });
    renderApp("/login");

    await userEvent.type(await screen.findByLabelText(/Work email/), "officer1@kambicare.org");
    await userEvent.type(screen.getByLabelText(/Password/), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("UNAUTHORIZED")).toBeInTheDocument();
    expect(alert).toHaveTextContent("The email or password is incorrect.");
  });
});
