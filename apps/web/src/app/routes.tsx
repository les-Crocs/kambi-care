import type { RouteObject } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { RequireAuth } from "../features/auth/RequireAuth";
import { OperationalDashboard } from "../features/dashboard/pages/OperationalDashboard";
import { OverviewPage } from "../features/dashboard/pages/OverviewPage";
import { PatientDetailPage } from "../features/patients/pages/PatientDetailPage";
import { PatientsPage } from "../features/patients/pages/PatientsPage";
import { QueuePage } from "../features/queue/pages/QueuePage";
import { ReferralDetailPage } from "../features/referrals/pages/ReferralDetailPage";
import { ReferralsPage } from "../features/referrals/pages/ReferralsPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { RouteErrorPage } from "../pages/RouteErrorPage";

/**
 * Route table, shared by the browser router and tests (memory router).
 * URLs carry only opaque record IDs, never names, phone numbers or search terms.
 */
export const routes: RouteObject[] = [
  { path: "/login", element: <LoginPage />, errorElement: <RouteErrorPage /> },
  { path: "login", element: <LoginPage />, errorElement: <RouteErrorPage /> },
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <QueuePage /> },
      { path: "dashboard", element: <OperationalDashboard /> },
      { path: "referrals", element: <ReferralsPage /> },
      { path: "referrals/:referralId", element: <ReferralDetailPage /> },
      { path: "patients", element: <PatientsPage /> },
      { path: "patients/:patientId", element: <PatientDetailPage /> },
      { path: "overview", element: <OverviewPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
