import { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, Search, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import {
  deleteAdminUser,
  fetchAdminUsers,
  updateAdminUserStatus,
} from '@/services/api/adminApi';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminUsersPage() {
  useDocumentTitle('Users · Admin', { noindex: true });

  const [users, setUsers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [registeredAfter, setRegisteredAfter] = useState('');
  const [registeredBefore, setRegisteredBefore] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminUsers({
        search,
        registeredAfter,
        registeredBefore,
        page,
        pageSize: 15,
      });
      setUsers(res.users ?? []);
      setTotalCount(res.totalCount ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      setError(err?.message || 'Unable to load registered users.');
    } finally {
      setLoading(false);
    }
  }, [search, registeredAfter, registeredBefore, page]);

  useEffect(() => {
    const t = window.setTimeout(loadUsers, 220);
    return () => window.clearTimeout(t);
  }, [loadUsers]);

  const handleConfirmStatusChange = async () => {
    if (!statusTarget || updatingStatus) return;
    setUpdatingStatus(true);
    setError('');
    setNotice('');
    try {
      const nextStatus = statusTarget.status === 'suspended' ? 'active' : 'suspended';
      await updateAdminUserStatus(statusTarget.id, nextStatus);
      setNotice(
        `Account ${statusTarget.email} is now ${nextStatus === 'suspended' ? 'suspended' : 'active'}.`
      );
      setStatusTarget(null);
      loadUsers();
    } catch (err) {
      setError(err?.message || 'Unable to update user account status.');
      setStatusTarget(null);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget || deletingUser) return;
    setDeletingUser(true);
    setError('');
    setNotice('');
    try {
      await deleteAdminUser(deleteTarget.id);
      if (selectedUser?.id === deleteTarget.id) {
        setSelectedUser(null);
      }
      setNotice(`Account ${deleteTarget.email} has been permanently deleted.`);
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      setError(err?.message || 'Unable to delete user account.');
      setDeleteTarget(null);
    } finally {
      setDeletingUser(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
          Registered Accounts (Read-Safe)
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Users ({totalCount})
        </h1>
        <p className="mt-1 text-xs text-[var(--av-text-secondary)]">
          Passwords and session tokens are never retrieved or exposed. Admins cannot assign roles or edit user passwords from this view.
        </p>
      </div>

      {/* Filters */}
      <div className="av-surface-panel p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <label htmlFor="admin-user-search" className="sr-only">
            Search users
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--av-text-muted)]"
            aria-hidden="true"
          />
          <input
            id="admin-user-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or city..."
            className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] pl-9 pr-3 text-xs text-white border border-[var(--av-border-default)]"
          />
        </div>

        <div>
          <label htmlFor="reg-after" className="sr-only">
            Registered from date
          </label>
          <input
            id="reg-after"
            type="date"
            value={registeredAfter}
            onChange={(e) => {
              setRegisteredAfter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
          />
        </div>

        <div>
          <label htmlFor="reg-before" className="sr-only">
            Registered before date
          </label>
          <input
            id="reg-before"
            type="date"
            value={registeredBefore}
            onChange={(e) => {
              setRegisteredBefore(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
          />
        </div>
      </div>

      {notice && (
        <div role="status" className="rounded-[var(--av-radius-sm)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-4 py-3 text-xs text-[#6ee7b7]">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-xs text-[#fecaca]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 av-surface-panel overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 rounded bg-[var(--av-bg-elevated)] animate-pulse" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <p className="p-10 text-center text-sm text-[var(--av-text-secondary)]">
              No matching users found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                    <th className="py-3.5 px-4">User</th>
                    <th className="py-3.5 px-4">Role &amp; Consent</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--av-border-subtle)]">
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => setSelectedUser(u)}
                      className="hover:bg-white/[0.03] cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-white">{u.fullName}</p>
                        <p className="text-[11px] text-[var(--av-text-secondary)]">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone={u.role === 'admin' ? 'electric' : 'neutral'}>
                            {u.role}
                          </Badge>
                          <Badge tone={u.preferences?.marketingOptIn ? 'success' : 'neutral'}>
                            {u.preferences?.marketingOptIn ? 'Opted In' : 'No Promo'}
                          </Badge>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={u.status === 'suspended' ? 'neutral' : 'success'}>
                          {u.status}
                        </Badge>
                      </td>
                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {u.role !== 'admin' && (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setStatusTarget(u)}
                              className="inline-flex h-8 items-center gap-1 rounded-[var(--av-radius-xs)] border border-[var(--av-border-default)] px-2.5 text-[11px] text-[var(--av-text-secondary)] hover:text-white cursor-pointer"
                            >
                              {u.status === 'suspended' ? (
                                <>
                                  <UserCheck className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                                  <span>Restore</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="h-3 w-3 text-rose-300" aria-hidden="true" />
                                  <span>Suspend</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(u)}
                              aria-label={`Delete ${u.email}`}
                              className="inline-flex h-8 items-center gap-1 rounded-[var(--av-radius-xs)] border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.08)] px-2.5 text-[11px] text-[#fecaca] hover:bg-[rgba(239,68,68,0.16)] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* User Details Inspector */}
        <div className="lg:col-span-4 av-surface-panel p-6 self-start">
          <h2 className="font-display text-base font-semibold text-white mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
            <span>Account Inspector</span>
          </h2>

          {!selectedUser ? (
            <p className="text-xs text-[var(--av-text-secondary)] leading-relaxed">
              Select any registered user row to view their profile summary, email verification state, registration date, and AI Advisor preferences.
            </p>
          ) : (
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="font-mono text-[10px] uppercase text-[var(--av-text-muted)]">Name</dt>
                <dd className="mt-0.5 text-white font-medium">{selectedUser.fullName}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[var(--av-text-muted)]">Email</dt>
                <dd className="mt-0.5 text-[var(--av-text-secondary)]">{selectedUser.email}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[var(--av-text-muted)]">Email Verified</dt>
                  <dd className="mt-0.5 text-white inline-flex items-center gap-1">
                    {selectedUser.emailConfirmed ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Verified</span>
                      </>
                    ) : (
                      'Pending'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase text-[var(--av-text-muted)]">City</dt>
                  <dd className="mt-0.5 text-white">{selectedUser.city || '—'}</dd>
                </div>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[var(--av-text-muted)]">Registered</dt>
                <dd className="mt-0.5 font-mono text-[var(--av-text-secondary)]">
                  {selectedUser.createdAt
                    ? new Date(selectedUser.createdAt).toLocaleString('en-IN')
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[var(--av-text-muted)]">Vehicle Preferences</dt>
                <dd className="mt-1 text-[var(--av-text-secondary)]">
                  {selectedUser.preferences
                    ? `Type: ${selectedUser.preferences.preferredVehicleType || 'any'} · Fuels: ${selectedUser.preferences.preferredFuelTypes?.join(', ') || 'any'}`
                    : 'No saved preferences'}
                </dd>
              </div>
              {selectedUser.role !== 'admin' && (
                <div className="pt-3 border-t border-[var(--av-border-subtle)] flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setStatusTarget(selectedUser)}
                  >
                    {selectedUser.status === 'suspended' ? 'Restore Access' : 'Suspend'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedUser)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[var(--av-radius-xs)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.1)] px-3 text-xs font-medium text-[#fecaca] hover:bg-[rgba(239,68,68,0.2)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete User</span>
                  </button>
                </div>
              )}
            </dl>
          )}
        </div>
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

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        title={
          statusTarget?.status === 'suspended'
            ? 'Reactivate User Account?'
            : 'Suspend User Account?'
        }
        description={
          statusTarget?.status === 'suspended'
            ? `Restore login access for ${statusTarget?.email}.`
            : `Suspending ${statusTarget?.email} prevents future sign-ins and blocks admin actions without deleting their account data.`
        }
        confirmLabel={statusTarget?.status === 'suspended' ? 'Restore Access' : 'Suspend Account'}
        tone={statusTarget?.status === 'suspended' ? 'primary' : 'danger'}
        loading={updatingStatus}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setStatusTarget(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Permanently Delete User Account?"
        description={`Deleting ${deleteTarget?.email} permanently removes their authentication login, profile, saved wishlist, comparisons, and preferences. This cannot be undone.`}
        confirmLabel="Delete User"
        tone="danger"
        loading={deletingUser}
        onConfirm={handleConfirmDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default AdminUsersPage;
