import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { jsonResponse, renderApp, stubFetch } from "../../../test/utils";

const mockReferralDetail = {
  referral: {
    id: "ref-test-01",
    patientId: "pat-test-01",
    campId: "camp-01",
    serviceLine: "OPHTHALMOLOGY",
    priority: "EMERGENCY",
    reason: "Severe glaucoma suspected",
    status: "NEW",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  patient: {
    id: "pat-test-01",
    patientNumber: "KC-2026-0099",
    firstName: "Fatuma",
    lastName: "Ali",
    phoneNumber: "+254733000333",
    county: "Mombasa",
  },
  contactAttempts: [
    {
      id: "att-01",
      referralId: "ref-test-01",
      officerId: "usr-officer-1",
      attemptedAt: new Date().toISOString(),
      channel: "PHONE_CALL",
      outcome: "NO_ANSWER",
      note: "Phone rang with no response",
      nextActionDueOn: new Date().toISOString(),
    },
  ],
  booking: null,
};

describe("ReferralDetailPage", () => {
  it("renders referral overview and past contact attempts", async () => {
    stubFetch((url) => {
      if (url.includes("/health")) return jsonResponse({ status: "ok" });
      if (url.includes("/referrals/ref-test-01")) return jsonResponse(mockReferralDetail);
      return jsonResponse({});
    });

    renderApp("/referrals/ref-test-01");

    expect(await screen.findByText("Fatuma Ali")).toBeInTheDocument();
    expect(screen.getByText("Severe glaucoma suspected")).toBeInTheDocument();
    expect(screen.getByText("Phone rang with no response")).toBeInTheDocument();
    expect(screen.getByText("NO_ANSWER")).toBeInTheDocument();
  });

  it("validates that unreached outcome requires nextActionDueOn date", async () => {
    stubFetch((url) => {
      if (url.includes("/health")) return jsonResponse({ status: "ok" });
      if (url.includes("/referrals/ref-test-01")) return jsonResponse(mockReferralDetail);
      return jsonResponse({});
    });

    renderApp("/referrals/ref-test-01");
    await screen.findByText("Fatuma Ali");

    // Select NO_ANSWER outcome
    await userEvent.selectOptions(screen.getByLabelText(/Contact Outcome/), "NO_ANSWER");

    // The next action due date field appears
    expect(screen.getByLabelText(/Next Action Due Date/)).toBeInTheDocument();

    // Click submit without entering date
    await userEvent.click(screen.getByRole("button", { name: "Save Contact Attempt" }));

    expect(
      screen.getByText("A next action due date is required when the patient was not reached.")
    ).toBeInTheDocument();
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
