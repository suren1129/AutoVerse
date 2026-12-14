import { Compass } from 'lucide-react';
import { AdvisorPromptChips } from '@/components/advisor/AdvisorPromptChips';
import { INITIAL_ADVISOR_PROMPTS } from '@/data/advisorPrompts';

export function AdvisorEmptyState({ onSelectPrompt, isLoading }) {
  return (
    <div className="py-6 sm:py-8 space-y-7">
      <div className="max-w-xl">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] bg-[var(--av-bg-primary)] text-[var(--av-accent-blue-bright)] mb-4">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>

        <h3 className="font-display text-xl font-semibold text-[var(--av-text-primary)]">
          Start with a natural question or pick an Indian-market scenario
        </h3>
        <p className="mt-2 text-sm text-[var(--av-text-secondary)] leading-relaxed">
          All vehicle matches are strictly grounded in AutoVerse&apos;s demonstration
          cars and motorcycles datasets—no fabricated specifications or dealer quotes.
        </p>
      </div>

      <AdvisorPromptChips
        title="Try an Example Request"
        prompts={INITIAL_ADVISOR_PROMPTS}
        onSelect={onSelectPrompt}
        disabled={isLoading}
      />
    </div>
  );
}
