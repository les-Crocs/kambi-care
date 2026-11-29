import type { ReactNode } from "react";
import type { Role } from "../../lib/api/contract";
import { canViewInsights } from "../../lib/auth/permissions";

export interface NavItem {
  to: string;
  label: string;
  /** Shorter label for the phone tab bar. */
  shortLabel: string;
  icon: ReactNode;
  /** Only match the exact path (for the root route). */
  end?: boolean;
}

const iconProps = {
  className: "size-5 shrink-0",
  fill: "none",
  viewBox: "0 0 24 24",
  stroke: "currentColor",
  strokeWidth: 1.75,
  "aria-hidden": true,
} as const;

const QUEUE: NavItem = {
  to: "/",
  label: "Today's queue",
  shortLabel: "Queue",
  end: true,
  icon: (
    <svg {...iconProps}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
    </svg>
  ),
};

const REFERRALS: NavItem = {
  to: "/referrals",
  label: "Referrals",
  shortLabel: "Referrals",
  icon: (
    <svg {...iconProps}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12h6m-6 4h6M8.25 3.75h7.5A2.25 2.25 0 0 1 18 6v12a2.25 2.25 0 0 1-2.25 2.25h-7.5A2.25 2.25 0 0 1 6 18V6a2.25 2.25 0 0 1 2.25-2.25ZM9 8h6"
      />
    </svg>
  ),
};

const PATIENTS: NavItem = {
  to: "/patients",
  label: "Patients",
  shortLabel: "Patients",
  icon: (
    <svg {...iconProps}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.1a7.5 7.5 0 0 1 15 0A17.9 17.9 0 0 1 12 21.75a17.9 17.9 0 0 1-7.5-1.65Z"
      />
    </svg>
  ),
};

const OVERVIEW: NavItem = {
  to: "/overview",
  label: "Overview",
  shortLabel: "Overview",
  icon: (
    <svg {...iconProps}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75h6.5v6.5h-6.5zM13.75 3.75h6.5v6.5h-6.5zM3.75 13.75h6.5v6.5h-6.5zM13.75 13.75h6.5v6.5h-6.5z" />
    </svg>
  ),
};

const DASHBOARD: NavItem = {
  to: "/dashboard",
  label: "Dashboard",
  shortLabel: "Dashboard",
  icon: (
    <svg {...iconProps}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
    </svg>
  ),
};

/** Navigation for a role. Only screens the role can actually use are listed. */
export function navItemsFor(role: Role): NavItem[] {
  return canViewInsights(role)
    ? [QUEUE, REFERRALS, PATIENTS, OVERVIEW, DASHBOARD]
    : [QUEUE, REFERRALS, PATIENTS];
}
