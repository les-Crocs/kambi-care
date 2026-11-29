import type { RouteObject } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { RequireAuth } from "../features/auth/RequireAuth";
import { OverviewPage } from "../features/dashboard/pages/OverviewPage";
import { PatientDetailPage } from "../features/patients/pages/PatientDetailPage";
import { PatientsPage } from "../features/patients/pages/PatientsPage";
import { QueuePage } from "../features/queue/pages/QueuePage";
import { ReferralDetailPage } from "../features/referrals/pages/ReferralDetailPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { RouteErrorPage } from "../pages/RouteErrorPage";

/** Route table, shared by the browser router and tests (memory router). */
export const routes: RouteObject[] = [
  { path: "/login", element: <LoginPage />, errorElement: <RouteErrorPage /> },
  {
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <QueuePage /> },
      { path: "referrals/:referralId", element: <ReferralDetailPage /> },
      { path: "patients", element: <PatientsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
