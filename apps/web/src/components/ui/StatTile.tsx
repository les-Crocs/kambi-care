import { cn } from "../../lib/utils/cn";

type Tone = "neutral" | "danger" | "warning" | "success";

const valueTone: Record<Tone, string> = {
  neutral: "text-navy-950",
  danger: "text-red-700",
  warning: "text-amber-700",
  success: "text-teal-700",
};

/** A single real count with a label. No charts. */
export function StatTile({ label, value, tone = "neutral", hint }: { label: string; value: number; tone?: Tone; hint?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", value > 0 ? valueTone[tone] : "text-slate-400")}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
