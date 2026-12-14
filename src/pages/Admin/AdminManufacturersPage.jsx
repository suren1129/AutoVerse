import { useCallback, useEffect, useState } from 'react';
import { Building2, Edit3, ImagePlus, PlusCircle, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import {
  createAdminManufacturer,
  deleteAdminManufacturer,
  fetchAdminManufacturers,
  updateAdminManufacturer,
  uploadVehicleImageFile,
} from '@/services/api/adminApi';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function toSlug(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EMPTY_MFG = { id: '', name: '', slug: '', country: '', logoUrl: '' };

export function AdminManufacturersPage() {
  useDocumentTitle('Manufacturers · Admin', { noindex: true });

  const [manufacturers, setManufacturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState(EMPTY_MFG);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [expandedVehiclesId, setExpandedVehiclesId] = useState('');

  const loadManufacturers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminManufacturers();
      setManufacturers(res.manufacturers ?? []);
    } catch (err) {
      setError(err?.message || 'Unable to load manufacturers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadManufacturers();
  }, [loadManufacturers]);

  const handleEditSelect = (mfg) => {
    setNotice('');
    setError('');
    setSlugTouched(true);
    setForm({
      id: mfg.id,
      name: mfg.name || '',
      slug: mfg.slug || '',
      country: mfg.country || '',
      logoUrl: mfg.logo_url || '',
    });
  };

  const handleResetForm = () => {
    setForm(EMPTY_MFG);
    setSlugTouched(false);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    try {
      const res = await uploadVehicleImageFile(file, 'manufacturers');
      setForm((p) => ({ ...p, logoUrl: res.publicUrl || '' }));
    } catch (err) {
      setError(err?.message || 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setNotice('');

    const payload = {
      name: form.name.trim(),
      slug: toSlug(form.slug || form.name),
      country: form.country.trim() || null,
      logoUrl: form.logoUrl.trim() || null,
    };

    setSaving(true);
    try {
      if (form.id) {
        await updateAdminManufacturer(form.id, payload);
        setNotice(`Manufacturer "${payload.name}" updated cleanly.`);
      } else {
        await createAdminManufacturer(payload);
        setNotice(`Manufacturer "${payload.name}" added to catalog.`);
      }
      handleResetForm();
      loadManufacturers();
    } catch (err) {
      setError(err?.message || 'Unable to save manufacturer.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setError('');
    setNotice('');
    try {
      await deleteAdminManufacturer(deleteTarget.id);
      setNotice(`Manufacturer "${deleteTarget.name}" removed.`);
      setDeleteTarget(null);
      loadManufacturers();
    } catch (err) {
      setError(err?.message || 'Unable to remove manufacturer.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
          OEM Brands
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Manufacturers ({manufacturers.length})
        </h1>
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
        {/* Add / Edit Manufacturer Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-4 av-surface-panel p-6 space-y-4 self-start">
          <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <PlusCircle className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
            <span>{form.id ? 'Edit Manufacturer' : 'Add Manufacturer'}</span>
          </h2>

          <div>
            <label htmlFor="mfg-name" className="block text-xs font-medium text-white mb-1.5">
              Brand Name *
            </label>
            <input
              id="mfg-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                const next = e.target.value;
                setForm((p) => ({
                  ...p,
                  name: next,
                  slug: slugTouched ? p.slug : toSlug(next),
                }));
              }}
              placeholder="e.g. Skoda"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="mfg-slug" className="block text-xs font-medium text-white mb-1.5">
              Unique Slug *
            </label>
            <input
              id="mfg-slug"
              type="text"
              required
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((p) => ({ ...p, slug: toSlug(e.target.value) }));
              }}
              placeholder="skoda"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="mfg-country" className="block text-xs font-medium text-white mb-1.5">
              Origin Country
            </label>
            <input
              id="mfg-country"
              type="text"
              value={form.country}
              onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
              placeholder="India / Germany / Japan"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="mfg-logo" className="block text-xs font-medium text-white mb-1.5">
              Logo URL (or upload to Storage)
            </label>
            <div className="flex gap-2">
              <input
                id="mfg-logo"
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm((p) => ({ ...p, logoUrl: e.target.value }))}
                placeholder="https://..."
                className="h-10 flex-1 rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-xs text-white border border-[var(--av-border-default)]"
              />
              <label className="inline-flex h-10 items-center gap-1.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] bg-[var(--av-bg-elevated)] px-3 text-xs text-white hover:border-[var(--av-border-accent)] cursor-pointer shrink-0">
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploadingLogo ? '...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploadingLogo}
                  onChange={handleLogoUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Button type="submit" disabled={saving} variant="primary" size="sm" className="flex-1">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : form.id ? 'Update' : 'Add Brand'}</span>
            </Button>
            {form.id && (
              <Button type="button" variant="secondary" size="sm" onClick={handleResetForm}>
                Cancel
              </Button>
            )}
          </div>
        </form>

        {/* Manufacturer List */}
        <div className="lg:col-span-8 av-surface-panel overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 rounded bg-[var(--av-bg-elevated)] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                    <th className="py-3.5 px-4">Manufacturer</th>
                    <th className="py-3.5 px-4">Country</th>
                    <th className="py-3.5 px-4">Vehicles</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--av-border-subtle)]">
                  {manufacturers.map((m) => (
                    <tr key={m.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {m.logo_url ? (
                            <img
                              src={m.logo_url}
                              alt={`${m.name} logo`}
                              className="h-8 w-8 rounded-[var(--av-radius-xs)] object-contain bg-white/5 p-1"
                            />
                          ) : (
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] bg-[var(--av-bg-elevated)] text-[var(--av-text-muted)]">
                              <Building2 className="h-4 w-4" aria-hidden="true" />
                            </span>
                          )}
                          <div>
                            <p className="font-medium text-white">{m.name}</p>
                            <p className="font-mono text-[11px] text-[var(--av-text-muted)]">{m.slug}</p>
                          </div>
                        </div>
                        {expandedVehiclesId === m.id && m.vehicles?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5 pl-11">
                            {m.vehicles.map((v) => (
                              <span
                                key={v.id}
                                className="rounded bg-[var(--av-bg-primary)] border border-[var(--av-border-subtle)] px-2 py-0.5 text-[11px] text-[var(--av-text-secondary)]"
                              >
                                {v.name} ({v.status || 'published'})
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--av-text-secondary)]">
                        {m.country || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedVehiclesId((prev) => (prev === m.id ? '' : m.id))
                          }
                          className="cursor-pointer"
                        >
                          <Badge tone={m.vehicleCount > 0 ? 'electric' : 'neutral'}>
                            {m.vehicleCount} {m.vehicleCount === 1 ? 'Model' : 'Models'}
                          </Badge>
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditSelect(m)}
                            className="inline-flex h-8 items-center gap-1 rounded-[var(--av-radius-xs)] border border-[var(--av-border-default)] px-2.5 text-[11px] text-[var(--av-text-secondary)] hover:text-white cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={m.vehicleCount > 0}
                            title={
                              m.vehicleCount > 0
                                ? `Cannot delete manufacturer with ${m.vehicleCount} associated vehicles`
                                : 'Delete manufacturer'
                            }
                            onClick={() => setDeleteTarget(m)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] text-[var(--av-text-muted)] hover:text-rose-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Manufacturer?"
        description={`Confirm deleting "${deleteTarget?.name}". Manufacturers with associated vehicles cannot be deleted.`}
        confirmLabel="Delete"
        tone="danger"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default AdminManufacturersPage;
