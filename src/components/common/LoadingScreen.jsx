export function LoadingScreen({ label = 'Loading module' }) {
  return (
    <div
      className="flex min-h-[60svh] w-full items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.14em] text-[var(--av-text-muted)]">
        <span className="h-2 w-2 rounded-full bg-[var(--av-accent-blue-bright)] animate-pulse" />
        <span>{label}</span>
      </div>
    </div>
  );
}
