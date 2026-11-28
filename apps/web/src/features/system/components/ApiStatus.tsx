import { toApiError } from "../../../lib/api/errors";
import { cn } from "../../../lib/utils/cn";
import { useApiHealth } from "../hooks/useApiHealth";

/** Small connection indicator for the navigation, backed by GET /health. */
export function ApiStatus({ compact = false }: { compact?: boolean }) {
  const { data, error, isPending } = useApiHealth();

  let tone: "pending" | "ok" | "down";
  let label: string;
  if (isPending) {
    tone = "pending";
    label = "Checking server…";
  } else if (error || data?.status !== "ok") {
    tone = "down";
    label = `Server unreachable (${error ? toApiError(error).code : "INVALID_RESPONSE"})`;
  } else {
    tone = "ok";
    label = "Server connected";
  }

  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs text-navy-100" title={label}>
      <span
        aria-hidden="true"
        className={cn(
          "size-2 shrink-0 rounded-full",
          tone === "ok" && "bg-teal-400",
          tone === "down" && "bg-red-400",
          tone === "pending" && "animate-pulse bg-navy-300",
        )}
      />
      <span className={cn(compact && "sr-only")}>{label}</span>
    </div>
  );
}
