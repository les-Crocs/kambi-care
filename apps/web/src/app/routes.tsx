import type { RouteObject } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { PatientsPage } from "../features/patients/pages/PatientsPage";
import { QueuePage } from "../features/referrals/pages/QueuePage";
import { ReferralDetailPage } from "../features/referrals/pages/ReferralDetailPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { RouteErrorPage } from "../pages/RouteErrorPage";

/** Route table, shared by the browser router and tests (memory router). */
export const routes: RouteObject[] = [
  { path: "login", element: <LoginPage /> },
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
