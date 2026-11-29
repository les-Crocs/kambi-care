import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { auditEntries, camp, coordinator, makeDetail, makeReferral, officer, queueItems, slots } from "../../../test/fixtures";
import { apiError, mockApi, renderApp, sessionHandlers } from "../../../test/utils";

const PATH = "/referrals/ref-0001";

function detailApi(user = officer, detail = makeDetail(), extra: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    ...sessionHandlers(user),
    "GET /camps": () => [camp],
    "GET /referrals/:id": () => detail,
    "GET /audit-logs": () => auditEntries,
    "GET /queue/today": () => ({ count: queueItems.length, items: queueItems }),
    ...extra,
  });
}

describe("Referral detail", () => {
  it("shows the referral overview: patient, reason, service line, camp, owner and next action", async () => {
    detailApi();
    renderApp(PATH, { user: officer });

    const overview = await screen.findByRole("region", { name: "Referral overview" });
    expect(within(overview).getByText("Amani Fictional")).toBeInTheDocument();
    expect(within(overview).getByText("+254700000001")).toHaveAttribute("href", "tel:+254700000001");
    expect(within(overview).getByText("Elevated reading at camp screening; refer to clinic")).toBeInTheDocument();
    expect(within(overview).getByText("Diabetes")).toBeInTheDocument();
    expect(await within(overview).findByText("Test Outreach Camp (Test Ward)")).toBeInTheDocument();
    expect(within(overview).getByText("You")).toBeInTheDocument();
    expect(within(overview).getByText(/Due tomorrow/)).toBeInTheDocument();
    // "What happened last": the most recent attempt is BUSY.
    expect(within(overview).getByText("Line busy")).toBeInTheDocument();
  });

  it("keeps the patient's name out of the document title", async () => {
    detailApi();
    renderApp(PATH, { user: officer });
    await screen.findByRole("region", { name: "Referral overview" });
    expect(document.title).toBe("Referral details · Kambi Care");
  });

  it("lists contact attempts oldest first and marks the latest", async () => {
    detailApi();
    renderApp(PATH, { user: officer });
    const items = await screen.findAllByTestId("contact-attempt");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("No answer");
    expect(items[0]).toHaveTextContent("First try");
    expect(items[1]).toHaveTextContent("Line busy");
    expect(within(items[1]!).getByText("Latest")).toBeInTheDocument();
  });

  it("shows the audit history, oldest first, to coordinators", async () => {
    const api = detailApi(coordinator);
    renderApp(PATH, { user: coordinator });
    const entries = await screen.findAllByTestId("audit-entry");
    expect(entries[0]).toHaveTextContent("Create referral");
    expect(entries[1]).toHaveTextContent("Record contact attempt");
    expect(entries[1]).toHaveTextContent("Status → Contact attempted");
    // Only whitelisted details are shown, never the patient ID.
    expect(entries[0]).not.toHaveTextContent("pat-0001");
    const call = api.callsTo("GET", "/audit-logs")[0]!;
    expect(call.query.get("entityType")).toBe("REFERRAL");
    expect(call.query.get("entityId")).toBe("ref-0001");
  });

  it("doesn't request audit logs for roles that can't see them", async () => {
    const api = detailApi(officer);
    renderApp(PATH, { user: officer });
    expect(await screen.findByText("The audit history is available to camp coordinators and supervisors.")).toBeInTheDocument();
    expect(api.callsTo("GET", "/audit-logs")).toHaveLength(0);
  });

  it("handles missing optional data: no patient record, no attempts, no due date", async () => {
    detailApi(officer, makeDetail({ patient: null, contactAttempts: [], referral: makeReferral() }));
    renderApp(PATH, { user: officer });
    expect(await screen.findByText("Patient record not found")).toBeInTheDocument();
    expect(screen.getByText("No contact attempts yet.")).toBeInTheDocument();
    expect(screen.getByText("No contact yet")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Referral overview" })).getByText("Unowned")).toBeInTheDocument();
  });

  it("shows a not-found state for an unknown referral", async () => {
    detailApi(officer, makeDetail(), { "GET /referrals/:id": () => apiError(404, "NOT_FOUND") });
    renderApp(PATH, { user: officer });
    expect(await screen.findByText("Referral not found")).toBeInTheDocument();
  });

  it("shows the error code when loading fails", async () => {
    detailApi(officer, makeDetail(), { "GET /referrals/:id": () => apiError(500, "INTERNAL_SERVER_ERROR") });
    renderApp(PATH, { user: officer });
    expect(await screen.findByRole("alert")).toHaveTextContent("INTERNAL_SERVER_ERROR");
  });

  it("navigates back to the queue", async () => {
    detailApi();
    renderApp(PATH, { user: officer });
    await userEvent.click(await screen.findByRole("link", { name: /Back to today's queue/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "Today's follow-up queue" })).toBeInTheDocument();
  });

  it("warns when the patient has not consented to contact", async () => {
    const detail = makeDetail();
    detailApi(officer, { ...detail, patient: { ...detail.patient!, consentToContact: false } });
    renderApp(PATH, { user: officer });
    expect(await screen.findByText(/has not consented to follow-up contact/)).toBeInTheDocument();
  });
});

describe("Booking", () => {
  it("loads open slots for the referral's service line, then books the confirmed slot", async () => {
    const api = detailApi(officer, makeDetail(), {
      "GET /slots": () => slots,
      "POST /referrals/:id/booking": () => ({ referral: makeReferral({ status: "BOOKED" }), slot: slots[0] }),
    });
    renderApp(PATH, { user: officer });

    await userEvent.click(await screen.findByRole("button", { name: "Find available slots" }));
    const radios = await screen.findAllByRole("radio", { name: /Test Referral Clinic/ });
    expect(radios).toHaveLength(2);
    expect(api.callsTo("GET", "/slots")[0]!.query.get("serviceLine")).toBe("DIABETES");

    expect(screen.getByRole("button", { name: "Book selected slot" })).toBeDisabled();
    await userEvent.click(radios[0]!);
    await userEvent.click(screen.getByRole("button", { name: "Book selected slot" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm booking" }));

    expect(await screen.findByText("Appointment booked.")).toBeInTheDocument();
    expect(api.callsTo("POST", "/referrals/ref-0001/booking")[0]!.body).toEqual({ slotId: "slot-a" });
    // The referral is reloaded after booking.
    expect(api.callsTo("GET", "/referrals/ref-0001").length).toBeGreaterThanOrEqual(2);
  });

  it("explains when there are no open slots", async () => {
    detailApi(officer, makeDetail(), { "GET /slots": () => [] });
    renderApp(PATH, { user: officer });
    await userEvent.click(await screen.findByRole("button", { name: "Find available slots" }));
    expect(await screen.findByText("No open slots")).toBeInTheDocument();
  });

  it("shows SLOT_UNAVAILABLE when the slot was just taken", async () => {
    detailApi(officer, makeDetail(), {
      "GET /slots": () => slots,
      "POST /referrals/:id/booking": () => apiError(409, "SLOT_UNAVAILABLE"),
    });
    renderApp(PATH, { user: officer });
    await userEvent.click(await screen.findByRole("button", { name: "Find available slots" }));
    await userEvent.click((await screen.findAllByRole("radio", { name: /Test Referral Clinic/ }))[0]!);
    await userEvent.click(screen.getByRole("button", { name: "Book selected slot" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm booking" }));
    expect(await screen.findByText("SLOT_UNAVAILABLE")).toBeInTheDocument();
  });

  it("shows the existing appointment instead of the booking flow", async () => {
    detailApi(officer, makeDetail({ booking: slots[0]!, referral: makeReferral({ status: "BOOKED", assignedOfficerId: officer.userId }) }));
    renderApp(PATH, { user: officer });
    const panel = await screen.findByRole("region", { name: "Appointment" });
    expect(within(panel).getByText("Booked")).toBeInTheDocument();
    expect(within(panel).getByText("Test Referral Clinic")).toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: "Find available slots" })).not.toBeInTheDocument();
  });
});

describe("Referral progress", () => {
  it("requires a reason to close, then sends PATCH /status", async () => {
    const api = detailApi(officer, makeDetail(), {
      "PATCH /referrals/:id/status": () => makeReferral({ status: "CLOSED" }),
    });
    renderApp(PATH, { user: officer });

    await userEvent.click(await screen.findByRole("button", { name: "Close referral…" }));
    await userEvent.click(screen.getByRole("button", { name: "Close referral" }));
    expect(screen.getByText("Give a reason for closing this referral.")).toBeInTheDocument();
    expect(api.callsTo("PATCH", "/referrals/ref-0001/status")).toHaveLength(0);

    await userEvent.type(screen.getByLabelText(/Reason for closing/), "Patient moved away");
    await userEvent.click(screen.getByRole("button", { name: "Close referral" }));
    expect(await screen.findByText("Referral closed.")).toBeInTheDocument();
    expect(api.callsTo("PATCH", "/referrals/ref-0001/status")[0]!.body).toEqual({ status: "CLOSED", reason: "Patient moved away" });
  });

  it("offers 'Mark attended' only for booked referrals", async () => {
    detailApi(officer, makeDetail({ booking: slots[0]!, referral: makeReferral({ status: "BOOKED", assignedOfficerId: officer.userId }) }));
    renderApp(PATH, { user: officer });
    expect(await screen.findByRole("button", { name: "Mark attended" })).toBeInTheDocument();
  });

  it("renders available clinic slots and confirms booking", async () => {
    const mockSlots = [
      {
        id: "slot-01",
        facilityId: "fac-01",
        facilityName: "Coast General Hospital",
        serviceLine: "OPHTHALMOLOGY",
        startTime: "2026-12-01T09:00:00.000Z",
        endTime: "2026-12-01T10:00:00.000Z",
        isBooked: false,
      },
    ];

    let bookingCalledWith: any = null;

    stubFetch((url, init) => {
      if (url.includes("/health")) return jsonResponse({ status: "ok" });
      if (url.includes("/slots")) return jsonResponse(mockSlots);
      if (url.includes("/referrals/ref-test-01/booking") && init?.method === "POST") {
        bookingCalledWith = JSON.parse(init.body as string);
        return jsonResponse({
          referral: { ...mockReferralDetail.referral, status: "BOOKED" },
          slot: mockSlots[0],
        });
      }
      if (url.includes("/referrals/ref-test-01")) return jsonResponse(mockReferralDetail);
      return jsonResponse({});
    });

    renderApp("/referrals/ref-test-01");
    await screen.findByText("Fatuma Ali");

    expect(await screen.findByText(/Available Clinic Slot/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText(/Available Clinic Slot/), "slot-01");

    const bookButton = screen.getByRole("button", { name: /Confirm Booking/i });
    expect(bookButton).not.toBeDisabled();
    await userEvent.click(bookButton);

    expect(bookingCalledWith).toEqual({ slotId: "slot-01" });
  });
});
