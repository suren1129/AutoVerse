import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { fetchAdminEmailHistory } from '@/services/api/adminApi';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminEmailHistoryPage() {
  useDocumentTitle('Email History · Admin', { noindex: true });

  const [campaigns, setCampaigns] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminEmailHistory({ page, pageSize: 15 });
      setCampaigns(res.campaigns ?? []);
      setTotalCount(res.totalCount ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      setError(err?.message || 'Unable to load email history.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
            Delivery Audit
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Email History ({totalCount})
          </h1>
        </div>

        <Button to="/admin/emails" variant="primary" size="sm">
          Compose Email
        </Button>
      </div>

      {error && (
        <div role="alert" className="rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-xs text-[#fecaca]">
          {error}
        </div>
      )}

      <div className="av-surface-panel overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 rounded bg-[var(--av-bg-elevated)] animate-pulse" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-[var(--av-text-secondary)]">
              No email campaigns have been dispatched yet.
            </p>
            <Link to="/admin/emails" className="inline-block font-mono text-xs text-[var(--av-accent-ice)] hover:underline">
              Compose first email →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                  <th className="py-3.5 px-4">Subject &amp; Template</th>
                  <th className="py-3.5 px-4">Type &amp; Sender</th>
                  <th className="py-3.5 px-4">Delivery Counts</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--av-border-subtle)]">
                {campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-white">{c.subject}</p>
                      <p className="font-mono text-[11px] text-[var(--av-text-muted)]">
                        {c.template_key} · audience: {c.audience_type}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="capitalize text-white">{c.campaign_type}</p>
                      <p className="text-[11px] text-[var(--av-text-secondary)]">{c.sender_email}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="text-emerald-300">{c.sent_count} sent</span>
                      {c.failed_count > 0 && (
                        <span className="text-rose-300 ml-2">· {c.failed_count} failed</span>
                      )}
                      <p className="text-[10px] text-[var(--av-text-muted)] mt-0.5">
                        IDs: {c.provider_message_ids?.slice(0, 2).join(', ') || '—'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge tone={c.status === 'sent' ? 'success' : 'neutral'}>
                        {c.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--av-text-muted)]">
                      {c.sent_at ? new Date(c.sent_at).toLocaleString('en-IN') : '—'}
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

export default AdminEmailHistoryPage;
