import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router";
import { InlineAlert } from "../../../components/feedback/InlineAlert";
import { Button } from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import { describeErrorCode, toApiError } from "../../../lib/api/errors";
import { usePageTitle } from "../../../lib/utils/usePageTitle";
import { useAuth } from "../AuthProvider";

/**
 * Fictional accounts the API seeds only with DEMO_DATA=1 or in tests
 * (apps/api authApplicationService). Shown, and the password filled in, only
 * in development builds, so these credentials never ship in a production bundle.
 */
const DEMO_PASSWORD = import.meta.env.DEV ? "Password123!" : "";
const DEMO_ACCOUNTS = [
  { email: "officer1@kambicare.org", role: "Follow-up officer" },
  { email: "frontdesk@kambicare.org", role: "Front desk" },
  { email: "clinician@kambicare.org", role: "Clinician" },
  { email: "coordinator@kambicare.org", role: "Camp coordinator" },
  { email: "supervisor@kambicare.org", role: "Supervisor" },
];

export function LoginPage() {
  usePageTitle("Sign in");
  const { status, login, sessionExpired } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === "authenticated") return <Navigate to={from} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const errors: typeof fieldErrors = {};
    if (!email.trim()) errors.email = "Enter your work email.";
    if (!password) errors.password = "Enter your password.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    setErrorCode(null);
    try {
      await login({ email: email.trim(), password });
    } catch (error) {
      setErrorCode(toApiError(error).code);
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 md:flex-row">
      <aside className="bg-navy-950 px-6 py-8 text-white md:flex md:w-[42%] md:flex-col md:justify-between md:px-12 md:py-12">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="size-9 rounded-md" />
          <div className="leading-tight">
            <p className="font-semibold">Kambi Care</p>
            <p className="text-sm text-navy-200">Camp follow-up</p>
          </div>
        </div>
        <div className="mt-8 hidden max-w-sm md:block">
          <p className="text-2xl font-semibold tracking-tight">Every camp referral gets an owner, a next step and a record.</p>
          <p className="mt-3 text-sm text-navy-200">
            For front desk, outreach and clinical staff. Staff decide; the tool records and prompts.
          </p>
        </div>
        <p className="mt-6 hidden text-xs text-navy-300 md:block">Authorised staff only. Activity is audit-logged.</p>
      </aside>

      <main className="flex flex-1 items-start justify-center px-4 py-10 md:items-center">
        <div className="w-full max-w-sm">
          <h1 className="text-xl font-semibold text-navy-950">Sign in</h1>
          <p className="mt-1 text-sm text-slate-600">Use your Kambi Care staff account.</p>

          {sessionExpired && !errorCode && (
            <InlineAlert tone="warning" className="mt-5" role="status">
              Your session ended. Sign in again to continue.
            </InlineAlert>
          )}

          {errorCode && (
            <InlineAlert tone="danger" className="mt-5" role="alert" title="Sign-in failed">
              <p>{errorCode === "UNAUTHORIZED" ? "The email or password is incorrect." : describeErrorCode(errorCode)}</p>
              <p className="mt-1 text-xs">
                Error code: <code className="font-mono font-semibold">{errorCode}</code>
              </p>
            </InlineAlert>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <TextField
              label="Work email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              required
            />
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              required
            />
            <Button type="submit" className="w-full" loading={submitting}>
              Sign in
            </Button>
          </form>

          {import.meta.env.DEV && (
            <details className="mt-8 rounded-md border border-slate-200 bg-white p-3 text-sm">
              <summary className="cursor-pointer font-medium text-slate-700">Demo accounts (development only)</summary>
              <p className="mt-2 text-xs text-slate-500">
                Fictional staff accounts seeded by the local API with DEMO_DATA=1. Choose one to fill in the sign-in form.
              </p>
              <ul className="mt-2 space-y-1">
                {DEMO_ACCOUNTS.map((account) => (
                  <li key={account.email}>
                    <button
                      type="button"
                      className="w-full rounded px-2 py-1.5 text-left hover:bg-slate-50"
                      onClick={() => {
                        setEmail(account.email);
                        setPassword(DEMO_PASSWORD);
                        setFieldErrors({});
                      }}
                    >
                      <span className="block font-mono text-xs text-slate-800">{account.email}</span>
                      <span className="block text-xs text-slate-500">{account.role}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </main>
    </div>
  );
}
