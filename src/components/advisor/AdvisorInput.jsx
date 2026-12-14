import { useState } from 'react';
import { Send } from 'lucide-react';
import { cn } from '@/utils/cn';

const MAX_LENGTH = 1000;

export function AdvisorInput({ onSend, isLoading = false }) {
  const [text, setText] = useState('');

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && trimmed.length <= MAX_LENGTH && !isLoading;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSend) return;
    onSend(trimmed);
    setText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend(trimmed);
        setText('');
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4"
    >
      <label htmlFor="advisor-chat-input" className="sr-only">
        Ask AutoVerse AI Advisor
      </label>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
        <div className="relative flex-1">
          <textarea
            id="advisor-chat-input"
            rows={2}
            value={text}
            maxLength={MAX_LENGTH}
            disabled={isLoading}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your driving needs, budget in ₹ Lakh, fuel preference, or family size..."
            className={cn(
              'w-full resize-none rounded-[var(--av-radius-sm)] border bg-[var(--av-bg-charcoal)] px-3.5 py-2.5 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)]',
              'border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none',
              'disabled:opacity-60'
            )}
          />
          <span className="pointer-events-none absolute bottom-2 right-3 font-mono text-[10px] text-[var(--av-text-muted)]">
            {text.length}/{MAX_LENGTH}
          </span>
        </div>

        <button
          type="submit"
          disabled={!canSend}
          className={cn(
            'inline-flex h-11 shrink-0 items-center justify-center gap-2 px-5 rounded-[var(--av-radius-sm)] text-xs font-medium transition-colors',
            canSend
              ? 'bg-[var(--av-accent-blue)] text-white hover:bg-[var(--av-accent-blue-bright)] cursor-pointer'
              : 'bg-[var(--av-bg-elevated)] text-[var(--av-text-muted)] border border-[var(--av-border-subtle)] cursor-not-allowed'
          )}
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isLoading ? 'Analyzing...' : 'Ask Advisor'}</span>
        </button>
      </div>
    </form>
  );
}
