import type { ReactNode } from "react";
import { cn } from "../../lib/utils/cn";
import { Card } from "./Card";

/** A titled card section, the building block of detail screens. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  id,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      <section aria-labelledby={headingId} id={id}>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 id={headingId} className="text-base font-semibold text-navy-950">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
          </div>
          {actions}
        </div>
        {children}
      </section>
    </Card>
  );
}
