import { Badge } from "../../../components/ui/Badge";
import { Section } from "../../../components/ui/Section";
import type { ContactAttempt } from "../../../lib/api/contract";
import { formatDate, formatDateTime } from "../../../lib/format/dates";
import { channelLabel, languageLabel, outcomeLabel, outcomeTone } from "../../../lib/format/labels";

/** Every call and SMS on this referral, oldest first; the latest attempt is marked. */
export function ContactHistory({ attempts, currentUserId }: { attempts: ContactAttempt[]; currentUserId: string }) {
  const ordered = [...attempts].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  const latestId = ordered.at(-1)?.id;

  return (
    <Section
      title="Contact history"
      description={ordered.length ? `${ordered.length} attempt${ordered.length === 1 ? "" : "s"}, oldest first` : undefined}
      id="contact-history"
    >
      {ordered.length === 0 ? (
        <p className="text-sm text-slate-500">No contact attempts yet.</p>
      ) : (
        <ol className="relative space-y-4 border-l border-slate-200 pl-5">
          {ordered.map((attempt) => (
            <li key={attempt.id} className="relative" data-testid="contact-attempt">
              <span
                aria-hidden="true"
                className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-white bg-slate-400 ring-1 ring-slate-300"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={outcomeTone(attempt.outcome)}>{outcomeLabel(attempt.outcome)}</Badge>
                <span className="text-sm font-medium text-slate-800">
                  {channelLabel(attempt.channel)}
                  {attempt.templateLanguage && (
                    <span className="font-normal text-slate-500"> · {languageLabel(attempt.templateLanguage)}</span>
                  )}
                </span>
                {attempt.id === latestId && <Badge tone="info">Latest</Badge>}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                <time dateTime={attempt.createdAt}>{formatDateTime(attempt.createdAt)}</time>
                {" · by "}
                {attempt.actorId === currentUserId ? "you" : attempt.actorId}
              </p>
              {attempt.note && <p className="mt-1.5 text-sm whitespace-pre-line text-slate-700">{attempt.note}</p>}
              {attempt.nextActionDueOn && (
                <p className="mt-1 text-xs text-slate-600">Next action set for {formatDate(attempt.nextActionDueOn)}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
