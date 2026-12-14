import { useState } from 'react';
import { Bookmark, Check, Edit3, FolderOpen, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AuthModal } from '@/components/auth';
import { useAuth } from '@/hooks/useAuth';
import { useCompare } from '@/hooks/useCompare';

/**
 * Saved Comparisons management bar integrated with Supabase for signed-in users,
 * with a clean sign-in callout for guests.
 */
export function SavedComparisonsPanel() {
  const { isAuthenticated, isConfigured } = useAuth();
  const {
    compareCount,
    savedComparisons,
    savedLoading,
    savedError,
    saveCurrentComparison,
    loadSavedComparison,
    renameSavedComparisonById,
    deleteSavedComparisonById,
  } = useCompare();

  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    if (!saveName.trim()) {
      setSaveError('Enter a name for this comparison.');
      return;
    }
    setSaving(true);
    const res = await saveCurrentComparison(saveName);
    setSaving(false);
    if (!res.ok) {
      setSaveError(res.error || 'Could not save comparison.');
    } else {
      setSaveName('');
    }
  };

  const handleStartRename = (comp) => {
    setEditingId(comp.id);
    setEditingName(comp.name);
  };

  const handleConfirmRename = async (id) => {
    if (!editingName.trim()) return;
    const res = await renameSavedComparisonById(id, editingName);
    if (res.ok) {
      setEditingId(null);
      setEditingName('');
    }
  };

  return (
    <section
      aria-label="Saved vehicle comparisons"
      className="av-surface-panel p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)] mb-1">
            Account Persistence
          </p>
          <h2 className="font-display text-lg font-semibold text-[var(--av-text-primary)]">
            Saved Comparisons
          </h2>
        </div>

        {!isAuthenticated && (
          <Button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            variant="secondary"
            size="sm"
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign In to Save Comparisons</span>
          </Button>
        )}
      </div>

      {isAuthenticated && isConfigured && (
        <>
          {compareCount > 0 && (
            <form
              onSubmit={handleSave}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-[var(--av-border-subtle)]"
            >
              <label htmlFor="save-comparison-name" className="sr-only">
                Comparison name
              </label>
              <input
                id="save-comparison-name"
                type="text"
                maxLength={120}
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Name this comparison (e.g., Family EV Shortlist)..."
                className="h-10 flex-1 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
              />
              <Button type="submit" disabled={saving} variant="primary" size="sm">
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save Current Selection'}</span>
              </Button>
            </form>
          )}

          {(saveError || savedError) && (
            <p role="alert" className="text-xs text-[var(--av-status-danger)]">
              {saveError || savedError}
            </p>
          )}

          {savedLoading ? (
            <p className="font-mono text-xs text-[var(--av-text-muted)]">
              Loading saved comparisons...
            </p>
          ) : savedComparisons.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {savedComparisons.map((comp) => (
                <div
                  key={comp.id}
                  className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-3.5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      {editingId === comp.id ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            maxLength={120}
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="h-8 flex-1 rounded bg-[var(--av-bg-charcoal)] px-2 text-xs text-white border border-[var(--av-border-accent)]"
                          />
                          <button
                            type="button"
                            onClick={() => handleConfirmRename(comp.id)}
                            aria-label="Confirm rename"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--av-border-default)] text-[#6ee7b7] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel rename"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--av-border-subtle)] text-[var(--av-text-muted)] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <h3 className="font-display text-sm font-semibold text-[var(--av-text-primary)] truncate">
                          {comp.name}
                        </h3>
                      )}

                      <Badge tone={comp.vehicleType === 'bike' ? 'violet' : 'electric'}>
                        {comp.vehicleType === 'bike' ? 'Bikes' : 'Cars'}
                      </Badge>
                    </div>

                    <p className="mt-1.5 font-mono text-[11px] text-[var(--av-text-muted)] truncate">
                      {comp.vehicles.map((v) => v.name).join(' vs ')}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--av-border-subtle)]">
                    <button
                      type="button"
                      onClick={() => loadSavedComparison(comp.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--av-accent-ice)] hover:underline cursor-pointer"
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Load into Matrix</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartRename(comp)}
                        aria-label={`Rename ${comp.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedComparisonById(comp.id)}
                        aria-label={`Delete ${comp.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-[var(--av-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--av-text-muted)]">
              No saved comparisons yet. Select 1–3 vehicles and save them above for quick reload later.
            </p>
          )}
        </>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </section>
  );
}
