import { Link } from "react-router";
import { EmptyState } from "../components/feedback/EmptyState";
import { PageHeader } from "../components/layout/PageHeader";

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState
        title="This page does not exist"
        description="The link may be out of date."
        action={
          <Link to="/" className="text-sm font-medium text-teal-700 hover:text-teal-900">
            Go to the follow-up queue
          </Link>
        }
      />
    </>
  );
}
