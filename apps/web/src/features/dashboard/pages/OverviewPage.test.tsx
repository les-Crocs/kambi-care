import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { coordinator, officer } from "../../../test/fixtures";
import { mockApi, renderApp, sessionHandlers } from "../../../test/utils";

const insights = {
  insights: "Most referrals are awaiting first contact.",
  recommendations: ["Assign unowned referrals", "Call emergency referrals first"],
  metrics: { totalReferrals: 40, contacted: 12, awaitingContact: 20, overdue: 5, booked: 8, unassigned: 9 },
  model: "test-model",
};

describe("Outreach overview", () => {
  it("shows backend counts and labelled AI insights to coordinators", async () => {
    mockApi({ ...sessionHandlers(coordinator), "GET /claude/operational-insights": () => insights });
    renderApp("/overview", { user: coordinator });

    expect(await screen.findByText("40")).toBeInTheDocument();
    expect(screen.getByText("Awaiting first contact").nextSibling).toHaveTextContent("20");
    expect(screen.getByText("Overdue").nextSibling).toHaveTextContent("5");
    expect(screen.getByText(/AI-generated/)).toBeInTheDocument();
    expect(screen.getByText("Assign unowned referrals")).toBeInTheDocument();
  });

  it("doesn't call the insights endpoint for other roles", async () => {
    const api = mockApi({ ...sessionHandlers(officer), "GET /claude/operational-insights": () => insights });
    renderApp("/overview", { user: officer });
    expect(await screen.findByText(/available to camp coordinators and supervisors/)).toBeInTheDocument();
    expect(api.callsTo("GET", "/claude/operational-insights")).toHaveLength(0);
  });
});
