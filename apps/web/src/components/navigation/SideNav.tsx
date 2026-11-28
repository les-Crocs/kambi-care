import { NavLink } from "react-router";
import { cn } from "../../lib/utils/cn";
import { navItems } from "./navItems";

/** Desktop navigation links (inside the navy sidebar). */
export function SideNav() {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive ? "bg-navy-800 text-white" : "text-navy-100 hover:bg-navy-900 hover:text-white",
            )
          }
        >
          {item.icon}
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Phone navigation: a fixed bottom tab bar, reachable with one thumb. */
export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-2">
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-0.5 py-2 text-xs font-medium",
                  isActive ? "text-teal-700" : "text-slate-500 hover:text-slate-800",
                )
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
