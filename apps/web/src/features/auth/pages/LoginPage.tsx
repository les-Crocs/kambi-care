import { useState } from "react";
import { useNavigate } from "react-router";
import { Card } from "../../../components/ui/Card";
import { Button } from "../../../components/ui/Button";
import { TextField } from "../../../components/ui/Field";
import { loginUser } from "../services/authService";
import { usePageTitle } from "../../../lib/utils/usePageTitle";

export function LoginPage() {
  usePageTitle("Staff Login");
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await loginUser(email.trim(), password);
      navigate("/");
    } catch {
      setError("Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password123!");
    setError(null);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex size-12 items-center justify-center rounded-xl bg-navy-950 text-white font-bold text-xl shadow-md">
            KC
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-950">Kambi Care Staff Portal</h1>
          <p className="text-sm text-slate-600">
            Secure clinical authentication for outreach & referral management
          </p>
        </div>

        <Card className="p-6 space-y-5 border-slate-200 shadow-sm">
          {error && (
            <div role="alert" className="p-3 bg-red-50 text-red-800 text-xs rounded border border-red-200 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <TextField
              label="Staff Email"
              type="email"
              placeholder="e.g. officer1@kambicare.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <TextField
              label="Password"
              type="password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full font-semibold"
              loading={loading}
            >
              Sign In to Queue
            </Button>
          </form>

          {/* 1-Click Demo Login Shortcuts */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Quick Demo Accounts
            </span>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin("officer1@kambicare.org")}
                className="w-full text-left p-2 rounded border border-slate-200 hover:border-teal-500 hover:bg-teal-50/30 text-xs text-slate-700 transition-colors"
              >
                <span className="font-semibold text-navy-950 block">Follow-up Officer (Grace Achieng)</span>
                <span className="text-slate-500">officer1@kambicare.org</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin("frontdesk@kambicare.org")}
                className="w-full text-left p-2 rounded border border-slate-200 hover:border-teal-500 hover:bg-teal-50/30 text-xs text-slate-700 transition-colors"
              >
                <span className="font-semibold text-navy-950 block">Front Desk (Amina Hassan)</span>
                <span className="text-slate-500">frontdesk@kambicare.org</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin("coordinator@kambicare.org")}
                className="w-full text-left p-2 rounded border border-slate-200 hover:border-teal-500 hover:bg-teal-50/30 text-xs text-slate-700 transition-colors"
              >
                <span className="font-semibold text-navy-950 block">Camp Coordinator (Faith Mutua)</span>
                <span className="text-slate-500">coordinator@kambicare.org</span>
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
