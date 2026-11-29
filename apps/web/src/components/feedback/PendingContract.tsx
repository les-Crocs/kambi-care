import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";

export interface PendingEndpoint {
  method: string;
  path: string;
  /** Status in docs/api/endpoints.md. */
  status: "Proposed" | "Not in contract";
}

/**
 * Placeholder for a screen whose API is not agreed or built yet.
 * See apps/web/CONTRACT_GAPS.md for what each screen needs.
 */
export function PendingContract({ feature, endpoints, needs }: { feature: string; endpoints: PendingEndpoint[]; needs: string[] }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold text-slate-900">{feature}: waiting for the API contract</h2>
        <Badge tone="warning">Not built yet</Badge>
      </div>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        This screen will be built when the backend team has agreed and implemented the endpoints below. Until then the
        app shows no data here, rather than guessing at the response shape.
      </p>

      <h3 className="mt-5 text-xs font-semibold tracking-wide text-slate-500 uppercase">Endpoints</h3>
      <ul className="mt-2 divide-y divide-slate-100 rounded-md border border-slate-200">
        {endpoints.map((endpoint) => (
          <li key={`${endpoint.method} ${endpoint.path}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <code className="font-mono text-sm text-slate-800">
              <span className="font-semibold text-navy-700">{endpoint.method}</span> {endpoint.path}
            </code>
            <Badge tone={endpoint.status === "Proposed" ? "info" : "danger"}>{endpoint.status}</Badge>
          </li>
        ))}
      </ul>

      <h3 className="mt-5 text-xs font-semibold tracking-wide text-slate-500 uppercase">Still to agree</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
        {needs.map((need) => (
          <li key={need}>{need}</li>
        ))}
      </ul>
    </Card>
  );
}
