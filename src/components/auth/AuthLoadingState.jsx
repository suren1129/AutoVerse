export function AuthLoadingState({ label = 'Restoring session...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="av-surface-panel p-8 flex items-center justify-center gap-3 text-xs font-mono uppercase tracking-[0.12em] text-[var(--av-text-muted)]"
    >
      <span className="h-2 w-2 rounded-full bg-[var(--av-accent-blue-bright)] animate-pulse" />
      <span>{label}</span>
    </div>
  );
}
