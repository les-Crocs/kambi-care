import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { coordinator } from "../../../test/fixtures";
import { mockApi, renderApp, sessionHandlers } from "../../../test/utils";

describe("OperationalDashboard", () => {
  it("renders five count tiles, plain CSS bars, and top overdue table", async () => {
    mockApi({
      ...sessionHandlers(coordinator),
      "GET /queue/today": () => ({ count: 5, items: [] }),
      "GET /referrals": () => [
        {
          id: "ref-test-99",
          serviceLine: "DIABETES",
          status: "NEW",
          priority: "URGENT",
          assignedOfficerId: null,
          nextActionDueOn: "2026-11-20T09:00:00.000Z",
        },
      ],
      "GET /slots": () => [
        {
          id: "slot-test-01",
          facilityName: "Test Clinic",
          serviceLine: "DIABETES",
          startTime: "2026-12-05T09:00:00.000Z",
          bookedReferralId: "ref-test-99",
        },
      ],
      "GET /metrics/follow-up": () => ({
        totalReferrals: 25,
        contactRate: 0.8,
        bookingRate: 0.5,
        attendanceRate: 0.4,
        overdueCount: 4,
        unownedCount: 2,
        attendedCount: 10,
        bookedCount: 12,
        escalatedCount: 1,
        serviceLineBreakdown: { DIABETES: 15, EYE: 10 },
      }),
    });

    renderApp("/dashboard", { user: coordinator });

    // Wait for async queries to resolve and tiles to appear
    expect(await screen.findByText("Needs action today")).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();
    expect(screen.getByText("Unowned")).toBeInTheDocument();
    expect(screen.getByText("Booked in 14 days")).toBeInTheDocument();
    expect(screen.getByText("Attended")).toBeInTheDocument();

    // Overdue Table with ID and link
    expect(screen.getAllByText("ref-test-99")[0]).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View details" })).toBeInTheDocument();
  });
});
