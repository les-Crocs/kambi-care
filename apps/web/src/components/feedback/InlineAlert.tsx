import type { ReactNode } from "react";
import { cn } from "../../lib/utils/cn";

type Tone = "info" | "warning" | "danger" | "success";

const toneClasses: Record<Tone, string> = {
  info: "border-navy-200 bg-navy-50 text-navy-900",
  warning: "border-amber-300 bg-amber-50 text-amber-900",
  danger: "border-red-200 bg-red-50 text-red-900",
  success: "border-teal-200 bg-teal-50 text-teal-900",
};

/** Small in-context notice: a reason an action isn't available, a confirmation, etc. */
export function InlineAlert({
  tone = "info",
  title,
  children,
  className,
  role,
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  className?: string;
  role?: "alert" | "status";
}) {
  return (
    <div role={role} className={cn("rounded-md border px-3 py-2.5 text-sm", toneClasses[tone], className)}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={cn(title && "mt-0.5")}>{children}</div>}
    </div>
  );
}
