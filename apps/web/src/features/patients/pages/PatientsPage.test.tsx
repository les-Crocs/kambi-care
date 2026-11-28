import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { jsonResponse, renderApp, stubFetch } from "../../../test/utils";

const mockPatients = [
  {
    id: "pat-p01",
    patientNumber: "KC-2026-P01",
    firstName: "Baraka",
    lastName: "Mwangi",
    phoneNumber: "+254700112233",
    gender: "MALE",
    county: "Nairobi",
    preferredLanguage: "SW",
    consentToContact: true,
  },
];

describe("PatientsPage", () => {
  it("renders patient lookup results", async () => {
    stubFetch((url) => {
      if (url.includes("/health")) return jsonResponse({ status: "ok" });
      if (url.includes("/patients")) return jsonResponse(mockPatients);
      return jsonResponse({});
    });

    renderApp("/patients");

    expect(await screen.findByText("Baraka Mwangi")).toBeInTheDocument();
    expect(screen.getByText("KC-2026-P01")).toBeInTheDocument();
    expect(screen.getByText("KDPA Consent Active")).toBeInTheDocument();
  });

  it("toggles the patient registration form", async () => {
    stubFetch((url) => {
      if (url.includes("/health")) return jsonResponse({ status: "ok" });
      if (url.includes("/patients")) return jsonResponse(mockPatients);
      return jsonResponse({});
    });

    renderApp("/patients");
    await screen.findByText("Baraka Mwangi");

    const registerBtn = screen.getByRole("button", { name: /\+ Register New Patient/ });
    await userEvent.click(registerBtn);

    expect(screen.getByRole("heading", { level: 2, name: "Register New Patient" })).toBeInTheDocument();
    expect(screen.getByLabelText(/First Name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Last Name/)).toBeInTheDocument();
  });
});
