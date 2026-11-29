import { Outlet } from "react-router";
import { useAuth, useSessionUser } from "../../features/auth/AuthProvider";
import { ApiStatus } from "../../features/system/components/ApiStatus";
import { roleLabel } from "../../lib/format/labels";
import { navItemsFor } from "../navigation/navItems";
import { BottomNav, SideNav } from "../navigation/SideNav";

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="size-8 rounded-md" />
      <div className="leading-tight">
        <p className="text-sm font-semibold text-white">Kambi Care</p>
        <p className="text-xs text-navy-200">Camp follow-up</p>
      </div>
    </div>
  );
}

function SignOutButton({ compact = false }: { compact?: boolean }) {
  const { logout } = useAuth();
  return (
    <button
      type="button"
      onClick={logout}
      className={
        compact
          ? "rounded-md px-2 py-1.5 text-xs font-medium text-navy-100 hover:bg-navy-900 hover:text-white"
          : "mt-2 w-full rounded-md px-2 py-1.5 text-left text-xs font-medium text-navy-100 hover:bg-navy-900 hover:text-white"
      }
    >
      Sign out
    </button>
  );
}

export function AppShell() {
  const user = useSessionUser();
  const items = navItemsFor(user.role);

  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-white px-3 py-2 text-sm font-medium text-navy-900 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-navy-950 px-3 py-5 md:flex">
        <div className="px-2">
          <Brand />
        </div>
        <div className="mt-8 flex-1">
          <SideNav items={items} />
        </div>
        <div className="space-y-3 border-t border-navy-800 px-2 pt-4">
          <div className="leading-tight">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="text-xs text-navy-200">{roleLabel(user.role)}</p>
            <SignOutButton />
          </div>
          <ApiStatus />
        </div>
      </aside>

      {/* Phone top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-navy-950 px-4 py-3 md:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          <ApiStatus compact />
          <span className="max-w-28 truncate text-xs text-navy-100" title={`${user.name}, ${roleLabel(user.role)}`}>
            {roleLabel(user.role)}
          </span>
          <SignOutButton compact />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-24 focus:outline-none md:pb-0">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <BottomNav items={items} />
    </div>
  );
}
