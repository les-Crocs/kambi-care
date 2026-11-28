import { describeErrorCode, toApiError } from "../../lib/api/errors";
import { Button } from "../ui/Button";

interface ErrorStateProps {
  /** Anything thrown. Only its error code is shown, never a server message. */
  error: unknown;
  title?: string;
  onRetry?: () => void;
  retrying?: boolean;
}

export function ErrorState({ error, title = "Could not load this information", onRetry, retrying }: ErrorStateProps) {
  const { code } = toApiError(error);

  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <svg className="mt-0.5 size-5 shrink-0 text-red-700" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
            clipRule="evenodd"
          />
        </svg>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-red-900">{title}</h2>
          <p className="mt-1 text-sm text-red-800">{describeErrorCode(code)}</p>
          <p className="mt-2 text-xs text-red-800">
            Error code: <code className="rounded bg-red-100 px-1.5 py-0.5 font-mono font-semibold">{code}</code>
          </p>
          {onRetry && (
            <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry} loading={retrying}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
