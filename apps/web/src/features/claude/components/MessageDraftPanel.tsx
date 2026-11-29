import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { useToast } from "../../../components/feedback/Toast";
import { Button } from "../../../components/ui/Button";
import { SelectField } from "../../../components/ui/Field";
import { Section } from "../../../components/ui/Section";
import { PREFERRED_LANGUAGES, type PreferredLanguage } from "../../../lib/api/contract";
import { languageLabel } from "../../../lib/format/labels";
import { draftMessage } from "../services/claudeService";

/**
 * Drafts a follow-up SMS (POST /claude/draft-message) for staff to review and
 * copy. Nothing is sent from here. The draft is only kept in component state.
 */
export function MessageDraftPanel({
  referralId,
  defaultLanguage,
}: {
  referralId: string;
  defaultLanguage: PreferredLanguage;
}) {
  const toast = useToast();
  const [language, setLanguage] = useState<PreferredLanguage>(defaultLanguage);
  const mutation = useMutation({ mutationFn: () => draftMessage({ referralId, language }) });

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Draft copied.");
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }

  return (
    <Section title="SMS draft assistant" description="Drafts a message for you to review. Nothing is sent automatically." id="sms-draft">
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-44">
            <SelectField label="Language" value={language} onChange={(e) => setLanguage(e.target.value as PreferredLanguage)}>
              {PREFERRED_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {languageLabel(l)}
                </option>
              ))}
            </SelectField>
          </div>
          <Button variant="secondary" onClick={() => mutation.mutate()} loading={mutation.isPending}>
            {mutation.data ? "Draft again" : "Draft SMS"}
          </Button>
        </div>

        {mutation.isError && <ErrorState error={mutation.error} title="Could not draft a message" />}

        {mutation.data && (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm whitespace-pre-line text-slate-800" data-testid="sms-draft">
              {mutation.data.draft}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500">Review before sending. Staff decide.</p>
              <Button size="sm" variant="ghost" onClick={() => copy(mutation.data.draft)}>
                Copy
              </Button>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
