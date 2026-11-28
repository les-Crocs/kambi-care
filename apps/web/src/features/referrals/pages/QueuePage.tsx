import { PageHeader } from "../../../components/layout/PageHeader";
import { PendingContract } from "../../../components/feedback/PendingContract";

export function QueuePage() {
  return (
    <>
      <PageHeader title="Follow-up queue" description="Referrals from all health camps that need action today." />
      <PendingContract
        feature="Follow-up queue"
        endpoints={[{ method: "GET", path: "/queue/today", status: "Proposed" }]}
        needs={[
          "The fields in each queue item. The contract only gives { count, items: [...] }.",
          "How priority, due date, owner and next action are represented, and their allowed values.",
          "How 'overdue' is decided: by the server, or from a due date the client compares to today.",
        ]}
      />
    </>
  );
}
