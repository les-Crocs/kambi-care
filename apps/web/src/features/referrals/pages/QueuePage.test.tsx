import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { jsonResponse, renderApp, stubFetch } from "../../../test/utils";

const mockQueueResponse = {
  count: 2,
  items: [
    {
      referral: {
        id: "ref-101",
        patientId: "pat-101",
        campId: "camp-01",
        serviceLine: "OPHTHALMOLOGY",
        priority: "EMERGENCY",
        status: "NEW",
        reason: "Cataracts needing surgical review",
        nextActionDueOn: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      patient: {
        id: "pat-101",
        patientNumber: "KC-2026-0001",
        firstName: "Amina",
        lastName: "Mohamed",
        phoneNumber: "+254711000111",
        county: "Mombasa",
      },
      isOverdue: true,
    },
    {
      referral: {
        id: "ref-102",
        patientId: "pat-102",
        campId: "camp-01",
        serviceLine: "DENTAL",
        priority: "ROUTINE",
        status: "CONTACT_ATTEMPTED",
        reason: "Dental extraction follow-up",
        assignedOfficerId: "usr-officer-1",
        nextActionDueOn: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      patient: {
        id: "pat-102",
        patientNumber: "KC-2026-0002",
        firstName: "John",
        lastName: "Otieno",
        phoneNumber: "+254722000222",
        county: "Kilifi",
      },
      isOverdue: false,
    },
  ],
};

describe("QueuePage", () => {
  it("renders today's follow-up queue with priority badges and overdue flags", async () => {
    stubFetch((url) => {
      if (url.includes("/health")) return jsonResponse({ status: "ok" });
      if (url.includes("/queue/today")) return jsonResponse(mockQueueResponse);
      return jsonResponse({});
    });

    renderApp("/");

    // Checks header count
    expect(await screen.findByText("2 referrals require action today.")).toBeInTheDocument();

    // Checks patient names
    expect(screen.getByText("Amina Mohamed")).toBeInTheDocument();
    expect(screen.getByText("John Otieno")).toBeInTheDocument();

    // Checks priority & overdue badge
    expect(screen.getByText("EMERGENCY")).toBeInTheDocument();
    expect(screen.getByText("OVERDUE")).toBeInTheDocument();

    // Checks unowned indicator
    expect(screen.getByText("Unowned")).toBeInTheDocument();
    expect(screen.getByText("usr-officer-1")).toBeInTheDocument();
  });

  it("filters items when clicking filter tabs", async () => {
    stubFetch((url) => {
      if (url.includes("/health")) return jsonResponse({ status: "ok" });
      if (url.includes("/queue/today")) return jsonResponse(mockQueueResponse);
      return jsonResponse({});
    });

    renderApp("/");
    await screen.findByText("Amina Mohamed");

    // Click Overdue tab
    await userEvent.click(screen.getByRole("button", { name: /Overdue \(1\)/ }));

    // Amina Mohamed (overdue) should remain; John Otieno (not overdue) should disappear
    expect(screen.getByText("Amina Mohamed")).toBeInTheDocument();
    expect(screen.queryByText("John Otieno")).not.toBeInTheDocument();
  });
});
