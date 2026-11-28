import { Spinner } from "../ui/Spinner";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 py-12 text-sm text-slate-600">
      <Spinner className="text-teal-700" />
      <span>{label}</span>
    </div>
  );
}
