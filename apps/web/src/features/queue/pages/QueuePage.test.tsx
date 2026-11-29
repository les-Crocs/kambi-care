import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { coordinator, makeDetail, makeQueueItem, officer, queueItems } from "../../../test/fixtures";
import { apiError, mockApi, renderApp, sessionHandlers } from "../../../test/utils";

const queue = { count: queueItems.length, items: queueItems };

function cards() {
  return screen.getAllByTestId("queue-card");
}

describe("Today's follow-up queue", () => {
  it("shows a loading state while the queue loads", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => new Promise(() => {}) });
    renderApp("/", { user: officer });
    expect(await screen.findByText("Loading today's queue…")).toBeInTheDocument();
  });

  it("shows the action count from the API in the header", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    expect(await screen.findByText("3 referrals require action today")).toBeInTheDocument();
    expect(cards()).toHaveLength(3);
  });

  it("renders priority, status, owner, due date and next step for each referral", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText("3 referrals require action today");

    const [emergency, urgent, routine] = cards();
    expect(within(emergency!).getByText("Baraka Sample")).toBeInTheDocument();
    expect(within(emergency!).getByText("Emergency")).toBeInTheDocument();
    expect(within(emergency!).getByText("Unreachable")).toBeInTheDocument();
    expect(within(emergency!).getByText("You")).toBeInTheDocument();
    expect(within(emergency!).getByText("Retry contact or check the number")).toBeInTheDocument();
    expect(within(emergency!).getByText(/Was due 2 days ago/)).toBeInTheDocument();

    expect(within(urgent!).getByText("Urgent")).toBeInTheDocument();
    expect(within(urgent!).getByText("usr-officer-02")).toBeInTheDocument();
    expect(within(urgent!).getByText("Due today")).toBeInTheDocument();

    // Routine is not badged in the queue, so higher priorities stand out.
    expect(within(routine!).queryByText("Routine")).not.toBeInTheDocument();
    expect(within(routine!).getByText("Not set")).toBeInTheDocument();
  });

  it("marks overdue referrals using the backend isOverdue flag", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText("3 referrals require action today");

    const [overdue, notOverdue] = cards();
    expect(overdue).toHaveAttribute("data-overdue", "true");
    expect(within(overdue!).getByText("Overdue")).toBeInTheDocument();
    expect(notOverdue).not.toHaveAttribute("data-overdue");
    expect(within(notOverdue!).queryByText("Overdue")).not.toBeInTheDocument();
  });

  it('shows "Unowned" for referrals without an assigned officer', async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText("3 referrals require action today");
    expect(within(cards()[2]!).getByText("Unowned")).toBeInTheDocument();
  });

  it("shows an empty state when nothing needs action", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => ({ count: 0, items: [] }) });
    renderApp("/", { user: officer });
    expect(await screen.findByText("The queue is clear")).toBeInTheDocument();
    expect(screen.getByText("No referrals require action today")).toBeInTheDocument();
  });

  it("shows the API error code, never the server message, and can retry", async () => {
    let fail = true;
    mockApi({
      ...sessionHandlers(officer),
      "GET /queue/today": () => (fail ? apiError(500, "INTERNAL_SERVER_ERROR", "stack trace at line 42") : queue),
    });
    renderApp("/", { user: officer });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("INTERNAL_SERVER_ERROR");
    expect(alert).not.toHaveTextContent("stack trace");

    fail = false;
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("3 referrals require action today")).toBeInTheDocument();
  });

  it("filters by overdue, priority, ownership, service line and search", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText("3 referrals require action today");

    await userEvent.click(screen.getByRole("button", { name: /^Overdue/ }));
    expect(cards()).toHaveLength(1);

    await userEvent.click(screen.getByRole("button", { name: /^Unowned/ }));
    expect(cards()).toHaveLength(1);
    expect(within(cards()[0]!).getByText("Amani Fictional")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Assigned to me/ }));
    expect(within(cards()[0]!).getByText("Baraka Sample")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^All/ }));
    await userEvent.selectOptions(screen.getByLabelText("Service line"), "HYPERTENSION");
    expect(cards()).toHaveLength(1);

    await userEvent.selectOptions(screen.getByLabelText("Service line"), "");
    await userEvent.type(screen.getByLabelText("Search this queue"), "KC-TEST-0002");
    expect(cards()).toHaveLength(1);

    await userEvent.clear(screen.getByLabelText("Search this queue"));
    await userEvent.type(screen.getByLabelText("Search this queue"), "zzz-no-match");
    expect(screen.getByText("No referrals match these filters")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(cards()).toHaveLength(3);
  });

  it("builds service line options from the data, not a fixed list", async () => {
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText("3 referrals require action today");
    const options = within(screen.getByLabelText("Service line")).getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["All service lines", "Eye", "Fistula", "Hypertension"]);
  });

  it('only offers "Assigned to me" to follow-up officers', async () => {
    mockApi({ ...sessionHandlers(coordinator), "GET /queue/today": () => queue });
    renderApp("/", { user: coordinator });
    await screen.findByText("3 referrals require action today");
    expect(screen.queryByRole("button", { name: /Assigned to me/ })).not.toBeInTheDocument();
  });

  it("opens the referral detail screen from a queue card", async () => {
    mockApi({
      ...sessionHandlers(officer),
      "GET /queue/today": () => queue,
      "GET /referrals/:id": ({ params }) => makeDetail({ referral: { ...makeDetail().referral, id: params.id! } }),
    });
    renderApp("/", { user: officer });
    await screen.findByText("3 referrals require action today");

    await userEvent.click(cards()[0]!);
    expect(await screen.findByRole("heading", { level: 1, name: "Referral details" })).toBeInTheDocument();
  });

  it("renders a large queue in pages of 50 and resets paging when filters change", async () => {
    const many = Array.from({ length: 120 }, (_, n) =>
      makeQueueItem({ id: `ref-${n}`, priority: n < 10 ? "EMERGENCY" : "ROUTINE" }, { isOverdue: n % 2 === 0 }),
    );
    mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => ({ count: many.length, items: many }) });
    renderApp("/", { user: officer });

    expect(await screen.findByText("120 referrals require action today")).toBeInTheDocument();
    expect(cards()).toHaveLength(50);
    expect(screen.getByText("Showing 50 of 120")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show 50 more (70 remaining)" }));
    expect(cards()).toHaveLength(100);
    await userEvent.click(screen.getByRole("button", { name: "Show 20 more (20 remaining)" }));
    expect(cards()).toHaveLength(120);
    expect(screen.queryByRole("button", { name: /more/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Overdue/ }));
    expect(cards()).toHaveLength(50);
    expect(screen.getByText("Showing 50 of 60 matching (120 in the queue)")).toBeInTheDocument();
  });

  it("refreshes on demand", async () => {
    const api = mockApi({ ...sessionHandlers(officer), "GET /queue/today": () => queue });
    renderApp("/", { user: officer });
    await screen.findByText("3 referrals require action today");
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    await screen.findByText("3 referrals require action today");
    expect(api.callsTo("GET", "/queue/today").length).toBeGreaterThanOrEqual(2);
  });
});
