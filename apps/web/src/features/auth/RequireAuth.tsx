import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { LoadingState } from "../../components/feedback/LoadingState";
import { useAuth } from "./AuthProvider";

/** Guards staff routes: no session → login screen, with a way back to the page they asked for. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LoadingState label="Checking your session…" />
      </div>
    );
  }

  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
