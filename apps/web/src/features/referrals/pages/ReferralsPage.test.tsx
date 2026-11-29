import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { makeReferral, officer } from "../../../test/fixtures";
import { mockApi, renderApp, sessionHandlers } from "../../../test/utils";

const referrals = [
  makeReferral({ id: "ref-a", serviceLine: "EYE", status: "BOOKED", reason: "Cataract review" }),
  makeReferral({ id: "ref-b", serviceLine: "DIABETES", status: "NEW", reason: "Glucose follow-up", assignedOfficerId: officer.userId }),
];

describe("Referral list", () => {
  it("lists referrals and sends status, service line and owner filters to the API", async () => {
    const api = mockApi({ ...sessionHandlers(officer), "GET /referrals": () => referrals });
    renderApp("/referrals", { user: officer });

    expect(await screen.findByText("Cataract review")).toBeInTheDocument();
    expect(screen.getByText("Glucose follow-up")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Status"), "BOOKED");
    await userEvent.selectOptions(screen.getByLabelText("Service line"), "EYE");
    await userEvent.click(screen.getByLabelText("Only referrals assigned to me"));

    const last = api.callsTo("GET", "/referrals").at(-1)!;
    expect(last.query.get("status")).toBe("BOOKED");
    expect(last.query.get("serviceLine")).toBe("EYE");
    expect(last.query.get("assignedOfficerId")).toBe(officer.userId);
  });

  it("shows an empty state when there are no referrals", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /referrals": () => [] });
    renderApp("/referrals", { user: officer });
    expect(await screen.findByText("No referrals yet")).toBeInTheDocument();
  });
});
