import { Link } from "react-router";

/**
 * Shown when a route throws while rendering. Deliberately generic: no error
 * details, which could contain patient data, reach the screen.
 */
export function RouteErrorPage() {
  return (
    <div role="alert" className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="text-xl font-semibold text-navy-950">Something went wrong</h1>
      <p className="mt-2 text-sm text-slate-600">
        The page could not be displayed. Reload, or go back to the queue. If it keeps happening, report the code below.
      </p>
      <p className="mt-3 text-xs text-slate-600">
        Error code: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold">UI_RENDER_ERROR</code>
      </p>
      <Link to="/" className="mt-6 inline-block text-sm font-medium text-teal-700 hover:text-teal-900">
        Go to the follow-up queue
      </Link>
    </div>
  );
}
