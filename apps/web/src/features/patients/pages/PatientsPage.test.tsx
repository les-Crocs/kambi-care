import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { camp, clinician, frontDesk, makePatient, makeReferral } from "../../../test/fixtures";
import { apiError, mockApi, renderApp, sessionHandlers } from "../../../test/utils";

const patients = [
  makePatient(),
  makePatient({ id: "pat-0002", firstName: "Baraka", lastName: "Sample", patientNumber: "KC-TEST-0002", phoneNumber: "+254000000222", consentToContact: false }),
];

describe("Patient lookup", () => {
  it("doesn't list the directory until a search term is typed", async () => {
    const api = mockApi({ ...sessionHandlers(frontDesk), "GET /patients": () => patients });
    renderApp("/patients", { user: frontDesk });
    await screen.findByRole("heading", { level: 1, name: "Patients" });
    await userEvent.type(screen.getByLabelText("Search patients"), "a");
    await new Promise((r) => setTimeout(r, 400));
    expect(api.callsTo("GET", "/patients")).toHaveLength(0);
  });

  it("searches with ?q= and shows results with masked phone numbers", async () => {
    const api = mockApi({ ...sessionHandlers(frontDesk), "GET /patients": () => patients });
    renderApp("/patients", { user: frontDesk });
    await userEvent.type(await screen.findByLabelText("Search patients"), "KC-TEST");

    expect(await screen.findByText("Amani Fictional")).toBeInTheDocument();
    expect(screen.getByText("2 matches")).toBeInTheDocument();
    expect(screen.getByText("••• ••• 222")).toBeInTheDocument();
    expect(screen.queryByText("+254000000222")).not.toBeInTheDocument();
    expect(screen.getByText("No consent")).toBeInTheDocument();
    expect(api.callsTo("GET", "/patients").at(-1)!.query.get("q")).toBe("KC-TEST");
  });

  it("shows a no-results state with a way to register", async () => {
    mockApi({ ...sessionHandlers(frontDesk), "GET /patients": () => [] });
    renderApp("/patients", { user: frontDesk });
    await userEvent.type(await screen.findByLabelText("Search patients"), "nobody");
    expect(await screen.findByText("No matching patients")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Register a new patient" }));
    expect(screen.getByRole("form", { name: "Register a patient" })).toBeInTheDocument();
  });

  it("shows the error code when search fails", async () => {
    mockApi({ ...sessionHandlers(frontDesk), "GET /patients": () => apiError(500, "INTERNAL_SERVER_ERROR") });
    renderApp("/patients", { user: frontDesk });
    await userEvent.type(await screen.findByLabelText("Search patients"), "amani");
    expect(await screen.findByRole("alert")).toHaveTextContent("INTERNAL_SERVER_ERROR");
  });
});

describe("Patient registration", () => {
  async function openForm(user = frontDesk, extra: Parameters<typeof mockApi>[0] = {}) {
    const api = mockApi({ ...sessionHandlers(user), ...extra });
    renderApp("/patients", { user });
    await userEvent.click(await screen.findByRole("button", { name: "Register patient" }));
    return { api, form: screen.getByRole("form", { name: "Register a patient" }) };
  }

  it("validates required fields and phone format before calling the API", async () => {
    const { api, form } = await openForm();
    await userEvent.click(within(form).getByRole("button", { name: "Register patient" }));
    expect(within(form).getByText("Enter the first name.")).toBeInTheDocument();
    expect(within(form).getByText("Enter the last name.")).toBeInTheDocument();
    expect(within(form).getByText("Enter a phone number for follow-up.")).toBeInTheDocument();

    await userEvent.type(within(form).getByLabelText(/Phone number/), "abc");
    await userEvent.click(within(form).getByRole("button", { name: "Register patient" }));
    expect(within(form).getByText(/Enter a valid phone number/)).toBeInTheDocument();
    expect(api.callsTo("POST", "/patients")).toHaveLength(0);
  });

  it("doesn't pre-tick consent", async () => {
    const { form } = await openForm();
    expect(within(form).getByRole("checkbox", { name: /consented to follow-up/ })).not.toBeChecked();
  });

  it("registers with only the API's fields and opens the new patient record", async () => {
    const created = makePatient({ id: "pat-new", firstName: "Zawadi", lastName: "Testperson", patientNumber: "KC-TEST-9999" });
    const { api, form } = await openForm(frontDesk, {
      "POST /patients": () => created,
      "GET /patients/:id": () => created,
      "GET /referrals": () => [],
    });

    await userEvent.type(within(form).getByLabelText(/First name/), "Zawadi");
    await userEvent.type(within(form).getByLabelText(/Last name/), "Testperson");
    await userEvent.type(within(form).getByLabelText(/Phone number/), "+254000009999");
    await userEvent.selectOptions(within(form).getByLabelText("Gender"), "F");
    await userEvent.type(within(form).getByLabelText("Age"), "34");
    await userEvent.click(within(form).getByRole("checkbox", { name: /consented/ }));
    await userEvent.click(within(form).getByRole("button", { name: "Register patient" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Patient record" })).toBeInTheDocument();
    expect(screen.getByText("Patient registered (KC-TEST-9999).")).toBeInTheDocument();
    expect(api.callsTo("POST", "/patients")[0]!.body).toEqual({
      firstName: "Zawadi",
      lastName: "Testperson",
      phoneNumber: "+254000009999",
      gender: "F",
      age: 34,
      preferredLanguage: "sw",
      consentToContact: true,
    });
  });

  it("shows the API error code when registration fails", async () => {
    const { form } = await openForm(frontDesk, { "POST /patients": () => apiError(400, "INVALID_REQUEST", "First name required") });
    await userEvent.type(within(form).getByLabelText(/First name/), "Zawadi");
    await userEvent.type(within(form).getByLabelText(/Last name/), "Testperson");
    await userEvent.type(within(form).getByLabelText(/Phone number/), "+254000009999");
    await userEvent.click(within(form).getByRole("button", { name: "Register patient" }));
    const alert = await within(form).findByRole("alert");
    expect(alert).toHaveTextContent("INVALID_REQUEST");
    expect(alert).not.toHaveTextContent("First name required");
  });
});

describe("Patient record → referral", () => {
  it("lists the patient's referrals using the patientId filter", async () => {
    const api = mockApi({
      ...sessionHandlers(frontDesk),
      "GET /patients/:id": () => makePatient(),
      "GET /referrals": () => [makeReferral()],
    });
    renderApp("/patients/pat-0001", { user: frontDesk });
    expect(await screen.findByText("Elevated reading at camp screening; refer to clinic")).toBeInTheDocument();
    expect(api.callsTo("GET", "/referrals")[0]!.query.get("patientId")).toBe("pat-0001");
    // Front desk can't create referrals.
    expect(screen.queryByRole("button", { name: "Create referral" })).not.toBeInTheDocument();
  });

  it("lets a clinician create a referral using the camp's service lines", async () => {
    const created = makeReferral({ id: "ref-new" });
    const api = mockApi({
      ...sessionHandlers(clinician),
      "GET /camps": () => [camp],
      "GET /patients/:id": () => makePatient(),
      "GET /referrals": () => [],
      "POST /referrals": () => created,
      "GET /referrals/:id": () => ({ referral: created, patient: makePatient(), contactAttempts: [], booking: null }),
    });
    renderApp("/patients/pat-0001", { user: clinician });

    await userEvent.click(await screen.findByRole("button", { name: "Create referral" }));
    const form = await screen.findByRole("form", { name: "Create referral" });
    await userEvent.click(within(form).getByRole("button", { name: "Create referral" }));
    expect(within(form).getByText("Choose the camp where the patient was referred.")).toBeInTheDocument();

    await userEvent.selectOptions(within(form).getByLabelText(/Health camp/), "camp-0001");
    const lineOptions = within(within(form).getByLabelText(/Service line/)).getAllByRole("option").map((o) => (o as HTMLOptionElement).value);
    expect(lineOptions).toEqual(["", "DIABETES", "EYE"]);
    await userEvent.selectOptions(within(form).getByLabelText(/Service line/), "EYE");
    await userEvent.selectOptions(within(form).getByLabelText("Priority"), "URGENT");
    await userEvent.type(within(form).getByLabelText(/Referral reason/), "Suspected cataract");
    await userEvent.click(within(form).getByRole("button", { name: "Create referral" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Referral details" })).toBeInTheDocument();
    expect(api.callsTo("POST", "/referrals")[0]!.body).toEqual({
      patientId: "pat-0001",
      campId: "camp-0001",
      serviceLine: "EYE",
      reason: "Suspected cataract",
      priority: "URGENT",
    });
  });
});
