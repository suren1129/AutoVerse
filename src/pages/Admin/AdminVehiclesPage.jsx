import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  AudioWaveform,
  CheckCircle2,
  Download,
  Edit3,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import {
  deleteAdminVehicle,
  fetchAdminManufacturers,
  fetchAdminVehicles,
  importAdminCatalogVehicles,
  updateAdminVehicle,
} from '@/services/api/adminApi';
import { formatINR } from '@/utils/formatters';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const STATUS_BADGE_TONE = {
  published: 'success',
  draft: 'violet',
  archived: 'neutral',
};

export function AdminVehiclesPage() {
  useDocumentTitle('Manage Vehicles · Admin', { noindex: true });

  const [vehicles, setVehicles] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const [search, setSearch] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [manufacturerId, setManufacturerId] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('created-desc');
  const [page, setPage] = useState(1);

  const [confirmTarget, setConfirmTarget] = useState(null); // { mode: 'archive' | 'delete', vehicle }
  const [processingAction, setProcessingAction] = useState(false);
  const [importingCatalog, setImportingCatalog] = useState(false);

  useEffect(() => {
    fetchAdminManufacturers()
      .then((res) => setManufacturers(res.manufacturers ?? []))
      .catch(() => {});
  }, []);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminVehicles({
        search,
        vehicleType,
        manufacturerId,
        status,
        sortBy,
        page,
        pageSize: 10,
      });
      setVehicles(res.vehicles ?? []);
      setTotalCount(res.totalCount ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      setError(err?.message || 'Unable to load vehicles.');
    } finally {
      setLoading(false);
    }
  }, [search, vehicleType, manufacturerId, status, sortBy, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadVehicles();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [loadVehicles]);

  const handlePublishQuick = async (vehicle) => {
    setActionNotice('');
    try {
      await updateAdminVehicle(vehicle.id, { status: 'published' });
      setActionNotice(`"${vehicle.name}" published and now visible in public catalog.`);
      loadVehicles();
    } catch (err) {
      setError(err?.message || 'Unable to publish vehicle.');
    }
  };

  const handleConfirmSubmit = async () => {
    if (!confirmTarget || processingAction) return;
    setProcessingAction(true);
    setActionNotice('');
    setError('');
    try {
      if (confirmTarget.mode === 'archive') {
        await updateAdminVehicle(confirmTarget.vehicle.id, { status: 'archived' });
        setActionNotice(
          `"${confirmTarget.vehicle.name}" archived and removed from public discovery.`
        );
      } else {
        await deleteAdminVehicle(confirmTarget.vehicle.id);
        setActionNotice(`"${confirmTarget.vehicle.name}" deleted permanently.`);
      }
      setConfirmTarget(null);
      loadVehicles();
    } catch (err) {
      setError(err?.message || 'Operation failed.');
      setConfirmTarget(null);
    } finally {
      setProcessingAction(false);
    }
  };

  const handleImportCatalog = async () => {
    if (importingCatalog) return;
    setImportingCatalog(true);
    setActionNotice('');
    setError('');
    try {
      const res = await importAdminCatalogVehicles();
      const added = Number(res?.insertedCount || 0);
      setActionNotice(
        added > 0
          ? `Imported ${added} built-in vehicle(s) into Supabase. Click Edit on any row to customize specs or upload custom audio.`
          : 'All built-in showcase vehicles are already in your Supabase catalog.'
      );
      loadVehicles();
    } catch (err) {
      setError(err?.message || 'Unable to import built-in showcase vehicles.');
    } finally {
      setImportingCatalog(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
            Vehicle Catalog CMS
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white">
            Vehicles ({totalCount})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            onClick={handleImportCatalog}
            disabled={importingCatalog}
            variant="secondary"
            size="sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{importingCatalog ? 'Syncing...' : 'Sync Existing Catalog'}</span>
          </Button>
          <Button to="/admin/vehicles/new" variant="primary" size="sm">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Add Vehicle</span>
          </Button>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="av-surface-panel p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <label htmlFor="admin-veh-search" className="sr-only">
            Search vehicles
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--av-text-muted)]"
            aria-hidden="true"
          />
          <input
            id="admin-veh-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by vehicle name, model, or slug..."
            className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] pl-9 pr-3 text-xs text-white border border-[var(--av-border-default)] focus:border-[var(--av-accent-blue-bright)] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by vehicle type"
          value={vehicleType}
          onChange={(e) => {
            setVehicleType(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
        >
          <option value="">All Types</option>
          <option value="car">Cars Only</option>
          <option value="bike">Motorcycles Only</option>
        </select>

        <select
          aria-label="Filter by manufacturer"
          value={manufacturerId}
          onChange={(e) => {
            setManufacturerId(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
        >
          <option value="">All Manufacturers</option>
          {manufacturers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-2.5 text-xs text-white border border-[var(--av-border-default)]"
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Sort vehicles"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-10 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-2.5 text-xs text-white border border-[var(--av-border-default)]"
          >
            <option value="created-desc">Newest</option>
            <option value="name-asc">Name A–Z</option>
            <option value="price-asc">Price Low–High</option>
            <option value="price-desc">Price High–Low</option>
          </select>
        </div>
      </div>

      {actionNotice && (
        <div
          role="status"
          className="rounded-[var(--av-radius-sm)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-4 py-3 text-xs text-[#6ee7b7]"
        >
          {actionNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-xs text-[#fecaca]"
        >
          {error}
        </div>
      )}

      {/* Vehicles Data Table */}
      <div className="av-surface-panel overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 rounded bg-[var(--av-bg-elevated)] animate-pulse" />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm text-[var(--av-text-secondary)]">
              No vehicles match the selected filters.
            </p>
            <Button
              onClick={() => {
                setSearch('');
                setVehicleType('');
                setManufacturerId('');
                setStatus('');
                setPage(1);
              }}
              variant="secondary"
              size="sm"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                  <th className="py-3.5 px-4">Vehicle</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Starting Price</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--av-border-subtle)]">
                {vehicles.map((v) => {
                  const rowStatus = v.status || (v.is_active ? 'published' : 'archived');
                  const customSoundCount = Object.values(
                    v.specifications?.soundPreviews || {}
                  ).filter(Boolean).length;
                  return (
                    <tr key={v.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {v.image_url ? (
                            <img
                              src={v.image_url}
                              alt={v.name}
                              className="h-10 w-14 rounded-[var(--av-radius-xs)] object-cover bg-[var(--av-bg-elevated)] shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-14 rounded-[var(--av-radius-xs)] bg-[var(--av-bg-elevated)] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-white truncate">{v.name}</p>
                            <p className="text-[11px] text-[var(--av-text-secondary)] truncate flex items-center gap-2">
                              <span>
                                {v.manufacturers?.name || '—'} · {v.category} · {v.fuel_type}
                              </span>
                              {customSoundCount > 0 && (
                                <span className="inline-flex items-center gap-1 rounded bg-red-500/15 px-1.5 py-0.5 font-mono text-[9px] text-red-300 border border-red-500/30">
                                  <AudioWaveform className="h-2.5 w-2.5" aria-hidden="true" />
                                  {customSoundCount} audio
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 capitalize text-[var(--av-text-secondary)]">
                        {v.vehicle_type}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-white">
                        {formatINR(v.starting_price)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={STATUS_BADGE_TONE[rowStatus] || 'neutral'}>
                          {rowStatus}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/admin/vehicles/${v.id}/edit`}
                            className="inline-flex h-8 items-center gap-1 rounded-[var(--av-radius-xs)] border border-[var(--av-border-default)] px-2.5 text-[11px] text-[var(--av-text-secondary)] hover:text-white"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>

                          {rowStatus !== 'published' ? (
                            <button
                              type="button"
                              onClick={() => handlePublishQuick(v)}
                              className="inline-flex h-8 items-center gap-1 rounded-[var(--av-radius-xs)] border border-emerald-500/40 bg-emerald-500/10 px-2.5 text-[11px] text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              <span>Publish</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmTarget({ mode: 'archive', vehicle: v })}
                              className="inline-flex h-8 items-center gap-1 rounded-[var(--av-radius-xs)] border border-amber-500/35 px-2.5 text-[11px] text-amber-200 hover:bg-amber-500/15 cursor-pointer"
                            >
                              <Archive className="h-3 w-3" aria-hidden="true" />
                              <span>Archive</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setConfirmTarget({ mode: 'delete', vehicle: v })}
                            aria-label={`Delete ${v.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] text-[var(--av-text-muted)] hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[var(--av-text-secondary)]">
          <span className="font-mono">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title={
          confirmTarget?.mode === 'archive'
            ? 'Archive Vehicle?'
            : 'Delete Vehicle Permanently?'
        }
        description={
          confirmTarget?.mode === 'archive'
            ? `Archiving "${confirmTarget?.vehicle?.name}" hides it from public Cars/Bikes discovery and AI recommendations while preserving existing wishlists and saved comparisons.`
            : `Delete "${confirmTarget?.vehicle?.name}" permanently? If any customer wishlist or comparison references this vehicle, deletion will be blocked safely.`
        }
        confirmLabel={confirmTarget?.mode === 'archive' ? 'Archive Vehicle' : 'Delete Vehicle'}
        tone={confirmTarget?.mode === 'archive' ? 'primary' : 'danger'}
        loading={processingAction}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}

export default AdminVehiclesPage;
