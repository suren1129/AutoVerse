import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { fetchAdminActivityLogs } from '@/services/api/adminApi';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminActivityLogsPage() {
  useDocumentTitle('Activity Logs · Admin', { noindex: true });

  const [logs, setLogs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminActivityLogs({ entityType, page, pageSize: 20 });
      setLogs(res.logs ?? []);
      setTotalCount(res.totalCount ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      setError(err?.message || 'Unable to load activity logs.');
    } finally {
      setLoading(false);
    }
  }, [entityType, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
            Immutable Security &amp; CMS Log
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Activity Logs ({totalCount})
          </h1>
        </div>

        <select
          aria-label="Filter by entity type"
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
        >
          <option value="">All Entities</option>
          <option value="vehicle">Vehicles</option>
          <option value="manufacturer">Manufacturers</option>
          <option value="user">Users</option>
          <option value="email_campaign">Email Campaigns</option>
          <option value="storage_object">Storage Images</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-xs text-[#fecaca]">
          {error}
        </div>
      )}

      <div className="av-surface-panel overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 rounded bg-[var(--av-bg-elevated)] animate-pulse" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <p className="p-10 text-center text-sm text-[var(--av-text-secondary)]">
            No administrative audit events recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4">Actor</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Entity</th>
                  <th className="py-3.5 px-4">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--av-border-subtle)]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono text-[11px] text-[var(--av-text-muted)] whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-[var(--av-text-secondary)]">
                      {log.actor_email || 'system'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone="electric">{log.action}</Badge>
                    </td>
                    <td className="py-3 px-4 text-white">
                      {log.entity_label || log.entity_type}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[var(--av-text-muted)] max-w-xs truncate">
                      {JSON.stringify(log.metadata || {})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[var(--av-text-secondary)]">
          <span className="font-mono">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Prev
            </Button>
            <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminActivityLogsPage;
