import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { officer, queueItems } from "../../../test/fixtures";
import { mockApi, renderApp, sessionHandlers } from "../../../test/utils";

const queue = { count: queueItems.length, items: queueItems };

describe("LoginPage", () => {
  it("renders the login form and quick demo accounts", async () => {
    mockApi({ "GET /health": () => ({ status: "ok" }) });
    renderApp("/login");

    expect(await screen.findByLabelText(/Work email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByText(/officer1@kambicare.org/i)).toBeInTheDocument();
  });

  it("populates demo credentials when clicking quick account buttons", async () => {
    mockApi({ "GET /health": () => ({ status: "ok" }) });
    renderApp("/login");

    const officerButton = await screen.findByText(/officer1@kambicare.org/i);
    await userEvent.click(officerButton);

    expect(screen.getByLabelText(/Work email/i)).toHaveValue("officer1@kambicare.org");
    expect(screen.getByLabelText(/Password/i)).toHaveValue("Password123!");
  });

  it("signs in and redirects on success", async () => {
    mockApi({
      ...sessionHandlers(officer),
      "POST /auth/login": () => ({
        token: "jwt-test",
        user: { id: officer.userId, name: officer.name, email: officer.email, role: officer.role },
      }),
      "GET /queue/today": () => queue,
      "GET /referrals": () => [],
    });
    renderApp("/login");

    await userEvent.type(await screen.findByLabelText(/Work email/i), officer.email);
    await userEvent.type(screen.getByLabelText(/Password/i), "Password123!");
    await userEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByText(/referrals require action today/i)).toBeInTheDocument();
  });
});
