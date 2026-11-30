import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { toDateInputValue } from "../../../lib/format/dates";
import { camp, clinician, makeAttempt, makeDetail, makeReferral, officer, otherOfficerId } from "../../../test/fixtures";
import { apiError, mockApi, renderApp, sessionHandlers } from "../../../test/utils";

const PATH = "/referrals/ref-0001";
const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toDateInputValue(d);
};

function setup(options: { user?: typeof officer; detail?: ReturnType<typeof makeDetail>; post?: () => unknown } = {}) {
  const user = options.user ?? officer;
  const api = mockApi({
    ...sessionHandlers(user),
    "GET /camps": () => [camp],
    "GET /referrals/:id": () => options.detail ?? makeDetail(),
    "POST /referrals/:id/contact-attempts":
      options.post ??
      (({ body }) => ({
        referral: makeReferral({ status: "UNREACHABLE" }),
        attempt: makeAttempt({ id: "att-new", ...(body as object) }),
      })),
  });
  renderApp(PATH, { user });
  return api;
}

const form = () => screen.findByRole("form", { name: "Record contact attempt" });

describe("Contact attempt form", () => {
  it("offers exactly the channels and outcomes the API accepts", async () => {
    setup();
    const f = await form();
    expect(within(f).getByRole("radio", { name: "Phone call" })).toBeChecked();
    expect(within(f).getByRole("radio", { name: "SMS" })).toBeInTheDocument();
    const outcomes = within(within(f).getByLabelText(/Outcome/)).getAllByRole("option").map((o) => (o as HTMLOptionElement).value);
    expect(outcomes).toEqual(["", "REACHED", "NO_ANSWER", "BUSY", "WRONG_NUMBER", "DECLINED", "CALLBACK_REQUESTED"]);
  });

  it("requires an outcome", async () => {
    const api = setup();
    const f = await form();
    await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));
    expect(within(f).getByText("Choose the outcome of this attempt.")).toBeInTheDocument();
    expect(api.callsTo("POST", "/referrals/ref-0001/contact-attempts")).toHaveLength(0);
  });

  it.each(["NO_ANSWER", "BUSY", "WRONG_NUMBER", "CALLBACK_REQUESTED"])(
    "requires a next action when the outcome is %s (patient not reached)",
    async (outcome) => {
      const api = setup();
      const f = await form();
      await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), outcome);
      expect(within(f).getByLabelText(/Next action due/)).toBeRequired();
      await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));
      expect(within(f).getByText("Set when the next action is due.")).toBeInTheDocument();
      expect(api.callsTo("POST", "/referrals/ref-0001/contact-attempts")).toHaveLength(0);
    },
  );

  it.each(["NO_ANSWER", "BUSY", "WRONG_NUMBER", "CALLBACK_REQUESTED", "REACHED"])(
    "requires a next action when the outcome is %s",
    async (outcome) => {
      const api = setup();
      const f = await form();
      await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), outcome);
      expect(within(f).getByLabelText(/Next action due/)).toBeRequired();
      await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));
      expect(within(f).getByText("Set when the next action is due.")).toBeInTheDocument();
      expect(api.callsTo("POST", "/referrals/ref-0001/contact-attempts")).toHaveLength(0);
    },
  );

  it("does not require a next action when the outcome is DECLINED", async () => {
    const api = setup();
    const f = await form();
    await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), "DECLINED");
    expect(within(f).getByLabelText(/Next action due/)).not.toBeRequired();
    await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));
    expect(await screen.findByText("Contact attempt recorded.")).toBeInTheDocument();
    expect(api.callsTo("POST", "/referrals/ref-0001/contact-attempts")[0]!.body).toEqual({ channel: "call", outcome: "DECLINED", templateLanguage: "sw" });
  });

  it("defaults the language to the patient's preferred language and sends the one chosen (A-26)", async () => {
    const api = setup();
    const f = await form();
    expect(within(f).getByLabelText("Call language")).toHaveValue("sw");
    await userEvent.click(within(f).getByRole("radio", { name: "SMS" }));
    const language = within(f).getByLabelText("SMS language");
    await userEvent.selectOptions(language, "en");
    expect(within(f).getByText("Differs from the patient's preferred language.")).toBeInTheDocument();
    await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), "REACHED");
    await userEvent.type(within(f).getByLabelText(/Next action due/), tomorrow());
    await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));
    expect(await screen.findByText("Contact attempt recorded.")).toBeInTheDocument();
    expect(api.callsTo("POST", "/referrals/ref-0001/contact-attempts")[0]!.body).toMatchObject({ channel: "sms", templateLanguage: "en" });
    // The form resets to the patient's language for the next attempt.
    expect(within(f).getByLabelText("Call language")).toHaveValue("sw");
  });

  it("shows the language of each attempt in the history (A-28)", async () => {
    setup({ detail: makeDetail({ contactAttempts: [makeAttempt({ id: "att-sms", channel: "sms", templateLanguage: "sw" })] }) });
    const [attempt] = await screen.findAllByTestId("contact-attempt");
    expect(attempt).toHaveTextContent("SMS · Kiswahili");
  });

  it("rejects a next action date in the past", async () => {
    setup();
    const f = await form();
    await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), "NO_ANSWER");
    await userEvent.type(within(f).getByLabelText(/Next action due/), "2020-01-01");
    await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));
    expect(within(f).getByText("The next action can't be due in the past.")).toBeInTheDocument();
  });

  it("submits a valid attempt to the right endpoint with the API's field names", async () => {
    const api = setup();
    const f = await form();
    await userEvent.click(within(f).getByRole("radio", { name: "SMS" }));
    await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), "NO_ANSWER");
    await userEvent.type(within(f).getByLabelText(/Next action due/), tomorrow());
    await userEvent.type(within(f).getByLabelText(/Note/), "  Phone off  ");
    await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));

    expect(await screen.findByText("Contact attempt recorded.")).toBeInTheDocument();
    const calls = api.callsTo("POST", "/referrals/ref-0001/contact-attempts");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toEqual({ channel: "sms", outcome: "NO_ANSWER", nextActionDueOn: tomorrow(), note: "Phone off", templateLanguage: "sw" });
  });

  it("shows the new status, resets the form and reloads the referral after success", async () => {
    const api = setup();
    const f = await form();
    await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), "NO_ANSWER");
    await userEvent.type(within(f).getByLabelText(/Next action due/), tomorrow());
    await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));

    expect(await within(f).findByRole("status")).toHaveTextContent("Referral status is now Unreachable");
    expect(within(f).getByLabelText(/Outcome/)).toHaveValue("");
    expect(api.callsTo("GET", "/referrals/ref-0001").length).toBeGreaterThanOrEqual(2);
  });

  it("prevents duplicate submissions while saving", async () => {
    let release!: () => void;
    const api = setup({
      post: () =>
        new Promise((resolve) => {
          release = () => resolve({ referral: makeReferral({ status: "CONTACT_ATTEMPTED" }), attempt: makeAttempt() });
        }),
    });
    const f = await form();
    await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), "REACHED");
    await userEvent.type(within(f).getByLabelText(/Next action due/), tomorrow());
    const submit = within(f).getByRole("button", { name: "Save contact attempt" });
    await userEvent.click(submit);
    await userEvent.click(submit);
    await userEvent.dblClick(submit);
    expect(submit).toBeDisabled();
    expect(api.callsTo("POST", "/referrals/ref-0001/contact-attempts")).toHaveLength(1);
    release();
    expect(await screen.findByText("Contact attempt recorded.")).toBeInTheDocument();
  });

  it("shows the API error code, not the server message", async () => {
    setup({ post: () => apiError(403, "NOT_CURRENT_OWNER", "Referral ref-0001 is assigned to officer usr-officer-02") });
    const f = await form();
    await userEvent.selectOptions(within(f).getByLabelText(/Outcome/), "DECLINED");
    await userEvent.click(within(f).getByRole("button", { name: "Save contact attempt" }));
    const alert = await within(f).findByRole("alert");
    expect(alert).toHaveTextContent("NOT_CURRENT_OWNER");
    expect(alert).not.toHaveTextContent("assigned to officer usr-officer-02");
  });

  it("isn't offered to roles that can't record contact", async () => {
    setup({ user: clinician });
    expect(await screen.findByText("Your role can view this referral but cannot record contact attempts.")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Record contact attempt" })).not.toBeInTheDocument();
  });

  it("explains that officers can't act on another officer's referral", async () => {
    setup({ detail: makeDetail({ referral: makeReferral({ assignedOfficerId: otherOfficerId, status: "CONTACT_ATTEMPTED" }) }) });
    expect((await screen.findAllByText(/assigned to another officer/)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("form", { name: "Record contact attempt" })).not.toBeInTheDocument();
  });
});
