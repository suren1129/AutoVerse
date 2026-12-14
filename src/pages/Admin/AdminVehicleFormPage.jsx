import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  AudioWaveform,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  createAdminVehicle,
  deleteVehicleAudioFile,
  deleteVehicleImageFile,
  fetchAdminManufacturers,
  fetchAdminVehicleById,
  updateAdminVehicle,
  uploadVehicleAudioFile,
  uploadVehicleImageFile,
} from '@/services/api/adminApi';
import {
  BIKE_ENGINE_BRACKETS,
  BIKE_FUEL_TYPES,
  BIKE_TRANSMISSIONS,
  BIKE_TYPES,
  CAR_BODY_TYPES,
  CAR_FUEL_TYPES,
  CAR_TRANSMISSIONS,
} from '@/data/vehicleCategories';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';

function toSlug(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EMPTY_FORM = {
  vehicleType: 'car',
  manufacturerId: '',
  name: '',
  model: '',
  slug: '',
  variant: '',
  category: 'SUV',
  startingPrice: '',
  fuelType: 'Petrol',
  fuelOptions: ['Petrol'],
  transmission: 'Manual',
  transmissionOptions: ['Manual'],
  seatingCapacity: '5',
  displacementCc: '',
  engineBracket: '200-400',
  description: '',
  keywordsText: '',
  status: 'draft',
  isFeatured: false,
  isNew: true,
  imageUrl: '',
  gallery: [],
  specEngine: '',
  specDisplacement: '',
  specMaxPower: '',
  specMaxTorque: '',
  specMileage: '',
  specDriveType: '',
  specDimensions: '',
  specKerbWeight: '',
  specSeatHeight: '',
  soundIgnition: '',
  soundIdle: '',
  soundAcceleration: '',
  soundMotorcycle: '',
  soundExhaust: '',
};

const AUDIO_FORM_SLOTS = [
  {
    key: 'engineIgnition',
    field: 'soundIgnition',
    label: 'Engine Ignition / Start',
    placeholder: '/audio/previews/engine-ignition.wav or uploaded MP3/WAV URL',
  },
  {
    key: 'engineIdle',
    field: 'soundIdle',
    label: 'Engine Idle',
    placeholder: '/audio/previews/engine-idle.wav or uploaded MP3/WAV URL',
  },
  {
    key: 'engineAcceleration',
    field: 'soundAcceleration',
    label: 'Acceleration Sweep',
    placeholder: '/audio/previews/engine-acceleration.wav or uploaded MP3/WAV URL',
  },
  {
    key: 'exhaustNote',
    field: 'soundExhaust',
    label: 'Exhaust Note',
    placeholder: '/audio/previews/exhaust-note.wav or uploaded MP3/WAV URL',
  },
  {
    key: 'motorcycleEngine',
    field: 'soundMotorcycle',
    label: 'Motorcycle Engine',
    placeholder: '/audio/previews/motorcycle-engine.wav or uploaded MP3/WAV URL',
    bikeOnly: true,
  },
];

export function AdminVehicleFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  useDocumentTitle(isEditMode ? 'Edit Vehicle · Admin' : 'Add Vehicle · Admin', {
    noindex: true,
  });

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(isEditMode);
  const [manufacturers, setManufacturers] = useState([]);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingAudioField, setUploadingAudioField] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchAdminManufacturers()
      .then((res) => {
        const list = res.manufacturers ?? [];
        setManufacturers(list);
        if (!isEditMode && list.length > 0) {
          setForm((prev) =>
            prev.manufacturerId ? prev : { ...prev, manufacturerId: list[0].id }
          );
        }
      })
      .catch(() => {});
  }, [isEditMode]);

  useEffect(() => {
    if (!isEditMode) return undefined;
    let active = true;
    setLoading(true);

    fetchAdminVehicleById(id)
      .then((res) => {
        if (!active) return;
        const v = res.vehicle;
        const specs = v.specifications || {};
        const soundPreviews =
          specs.soundPreviews && typeof specs.soundPreviews === 'object'
            ? specs.soundPreviews
            : {};
        setForm({
          vehicleType: v.vehicle_type || 'car',
          manufacturerId: v.manufacturer_id || '',
          name: v.name || '',
          model: v.model || '',
          slug: v.slug || '',
          variant: v.variant || '',
          category: v.category || (v.vehicle_type === 'bike' ? 'Street' : 'SUV'),
          startingPrice: v.starting_price !== undefined ? String(v.starting_price) : '',
          fuelType: v.fuel_type || 'Petrol',
          fuelOptions: Array.isArray(v.fuel_options) ? v.fuel_options : [v.fuel_type || 'Petrol'],
          transmission: v.transmission || 'Manual',
          transmissionOptions: Array.isArray(v.transmission_options)
            ? v.transmission_options
            : [v.transmission || 'Manual'],
          seatingCapacity:
            v.seating_capacity !== null && v.seating_capacity !== undefined
              ? String(v.seating_capacity)
              : '',
          displacementCc:
            v.displacement_cc !== null && v.displacement_cc !== undefined
              ? String(v.displacement_cc)
              : '',
          engineBracket: v.engine_bracket || '',
          description: v.description || '',
          keywordsText: Array.isArray(v.keywords) ? v.keywords.join(', ') : '',
          status: v.status || (v.is_active ? 'published' : 'archived'),
          isFeatured: Boolean(v.is_featured),
          isNew: Boolean(v.is_new),
          imageUrl: v.image_url || '',
          gallery: Array.isArray(v.gallery) ? v.gallery : [],
          specEngine: specs.engine || '',
          specDisplacement: specs.displacement || '',
          specMaxPower: specs.maxPower || '',
          specMaxTorque: specs.maxTorque || '',
          specMileage: specs.mileageOrRange || '',
          specDriveType: specs.driveType || '',
          specDimensions: specs.dimensions || '',
          specKerbWeight: specs.kerbWeight || '',
          specSeatHeight: specs.seatHeight || '',
          soundIgnition: soundPreviews.engineIgnition || '',
          soundIdle: soundPreviews.engineIdle || '',
          soundAcceleration: soundPreviews.engineAcceleration || '',
          soundMotorcycle: soundPreviews.motorcycleEngine || '',
          soundExhaust: soundPreviews.exhaustNote || '',
        });
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load vehicle details.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  const handleTypeChange = (nextType) => {
    setForm((prev) => ({
      ...prev,
      vehicleType: nextType,
      category: nextType === 'bike' ? 'Street' : 'SUV',
      fuelType: 'Petrol',
      fuelOptions: ['Petrol'],
      transmission: 'Manual',
      transmissionOptions: ['Manual'],
      seatingCapacity: nextType === 'car' ? '5' : '',
      engineBracket: nextType === 'bike' ? '200-400' : '',
    }));
  };

  const toggleMultiOption = (field, value) => {
    setForm((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(value);
      const next = exists
        ? current.filter((item) => item !== value)
        : [...current, value];
      return {
        ...prev,
        [field]: next.length ? next : [value],
      };
    });
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingImage(true);
    setError('');
    try {
      const uploadedUrls = [];
      for (const file of files.slice(0, 5)) {
        const res = await uploadVehicleImageFile(file, 'vehicles');
        if (res.publicUrl) uploadedUrls.push(res.publicUrl);
      }

      setForm((prev) => {
        const mergedGallery = Array.from(
          new Set([...(prev.gallery || []), ...uploadedUrls])
        );
        return {
          ...prev,
          imageUrl: prev.imageUrl || uploadedUrls[0] || '',
          gallery: mergedGallery,
        };
      });
    } catch (err) {
      setError(err?.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = async (url) => {
    setForm((prev) => {
      const remaining = (prev.gallery || []).filter((item) => item !== url);
      const nextPrimary =
        prev.imageUrl === url ? remaining[0] || '' : prev.imageUrl;
      return {
        ...prev,
        gallery: remaining,
        imageUrl: nextPrimary,
      };
    });

    try {
      await deleteVehicleImageFile(url);
    } catch {
      // Non-fatal cleanup
    }
  };

  const handleAudioUpload = async (field, event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingAudioField(field);
    setError('');
    try {
      const res = await uploadVehicleAudioFile(file);
      if (res?.publicUrl) {
        setForm((prev) => ({ ...prev, [field]: res.publicUrl }));
      }
    } catch (err) {
      setError(err?.message || 'Audio upload failed.');
    } finally {
      setUploadingAudioField('');
      event.target.value = '';
    }
  };

  const handleClearAudio = async (field) => {
    const currentUrl = form[field];
    setForm((prev) => ({ ...prev, [field]: '' }));
    if (currentUrl) {
      try {
        await deleteVehicleAudioFile(currentUrl);
      } catch {
        // Non-fatal storage cleanup
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setSuccessMsg('');

    const soundPreviews = {
      ...(form.soundIgnition.trim() ? { engineIgnition: form.soundIgnition.trim() } : {}),
      ...(form.soundIdle.trim() ? { engineIdle: form.soundIdle.trim() } : {}),
      ...(form.soundAcceleration.trim()
        ? { engineAcceleration: form.soundAcceleration.trim() }
        : {}),
      ...(form.soundMotorcycle.trim()
        ? { motorcycleEngine: form.soundMotorcycle.trim() }
        : {}),
      ...(form.soundExhaust.trim() ? { exhaustNote: form.soundExhaust.trim() } : {}),
    };

    const specifications = {
      ...(form.specEngine ? { engine: form.specEngine } : {}),
      ...(form.specDisplacement ? { displacement: form.specDisplacement } : {}),
      ...(form.specMaxPower ? { maxPower: form.specMaxPower } : {}),
      ...(form.specMaxTorque ? { maxTorque: form.specMaxTorque } : {}),
      ...(form.specMileage ? { mileageOrRange: form.specMileage } : {}),
      ...(form.vehicleType === 'car' && form.specDriveType
        ? { driveType: form.specDriveType }
        : {}),
      ...(form.vehicleType === 'car' && form.specDimensions
        ? { dimensions: form.specDimensions }
        : {}),
      ...(form.vehicleType === 'car' && form.seatingCapacity
        ? { seatingCapacity: `${form.seatingCapacity} Seater` }
        : {}),
      ...(form.vehicleType === 'car' ? { bodyType: form.category } : {}),
      ...(form.vehicleType === 'bike' && form.specKerbWeight
        ? { kerbWeight: form.specKerbWeight }
        : {}),
      ...(form.vehicleType === 'bike' && form.specSeatHeight
        ? { seatHeight: form.specSeatHeight }
        : {}),
      ...(form.vehicleType === 'bike' ? { bikeCategory: form.category } : {}),
      ...(Object.keys(soundPreviews).length > 0 ? { soundPreviews } : {}),
    };

    const payload = {
      vehicleType: form.vehicleType,
      manufacturerId: form.manufacturerId,
      name: form.name.trim(),
      model: form.model.trim() || form.name.trim(),
      slug: toSlug(form.slug || form.name),
      variant: form.variant.trim() || null,
      category: form.category,
      startingPrice: Number(form.startingPrice),
      fuelType: form.fuelType,
      fuelOptions: form.fuelOptions,
      transmission: form.transmission,
      transmissionOptions: form.transmissionOptions,
      seatingCapacity:
        form.vehicleType === 'car' && form.seatingCapacity
          ? Number(form.seatingCapacity)
          : null,
      displacementCc:
        form.vehicleType === 'bike' && form.displacementCc
          ? Number(form.displacementCc)
          : null,
      engineBracket:
        form.vehicleType === 'bike' ? form.engineBracket || null : null,
      description: form.description.trim(),
      keywords: form.keywordsText
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean),
      status: form.status,
      isFeatured: form.isFeatured,
      isNew: form.isNew,
      imageUrl: form.imageUrl.trim() || form.gallery[0] || '',
      gallery: form.gallery,
      specifications,
    };

    setSaving(true);
    try {
      if (isEditMode) {
        await updateAdminVehicle(id, payload);
        setSuccessMsg('Vehicle changes saved successfully.');
      } else {
        const res = await createAdminVehicle(payload);
        setSuccessMsg('Vehicle created cleanly.');
        navigate(`/admin/vehicles/${res.vehicle.id}/edit`, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Unable to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="av-surface-panel p-10 animate-pulse h-96" />;
  }

  const categoryList = form.vehicleType === 'bike' ? BIKE_TYPES : CAR_BODY_TYPES;
  const fuelList = form.vehicleType === 'bike' ? BIKE_FUEL_TYPES : CAR_FUEL_TYPES;
  const transmissionList =
    form.vehicleType === 'bike' ? BIKE_TRANSMISSIONS : CAR_TRANSMISSIONS;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/vehicles"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--av-text-secondary)] hover:text-white mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Vehicles</span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {isEditMode ? `Edit Vehicle: ${form.name || 'Catalog Item'}` : 'Add New Vehicle'}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {isEditMode && form.slug && form.status === 'published' && (
            <Link
              to={`/${form.vehicleType === 'bike' ? 'bikes' : 'cars'}/${form.slug}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] bg-[var(--av-bg-elevated)] px-3 text-xs text-[var(--av-text-secondary)] hover:text-white"
            >
              <span>View Public Page</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          <Badge tone={form.status === 'published' ? 'success' : 'violet'}>
            {form.status}
          </Badge>
          <Button type="submit" disabled={saving} variant="primary" size="sm">
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create Vehicle'}</span>
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-xs text-[#fecaca]">
          {error}
        </div>
      )}
      {successMsg && (
        <div role="status" className="flex items-center gap-2 rounded-[var(--av-radius-sm)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] px-4 py-3 text-xs text-[#6ee7b7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Core Identity */}
      <div className="av-surface-panel p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-white">
          Core Identity &amp; Publication
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="veh-type" className="block text-xs font-medium text-white mb-1.5">
              Vehicle Type
            </label>
            <select
              id="veh-type"
              value={form.vehicleType}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            >
              <option value="car">Car</option>
              <option value="bike">Motorcycle</option>
            </select>
          </div>

          <div>
            <label htmlFor="veh-mfg" className="block text-xs font-medium text-white mb-1.5">
              Manufacturer
            </label>
            <select
              id="veh-mfg"
              required
              value={form.manufacturerId}
              onChange={(e) => setForm((p) => ({ ...p, manufacturerId: e.target.value }))}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            >
              <option value="" disabled>
                Select manufacturer...
              </option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="veh-status" className="block text-xs font-medium text-white mb-1.5">
              Publication Status
            </label>
            <select
              id="veh-status"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            >
              <option value="draft">Draft (Hidden from public)</option>
              <option value="published">Published (Live in catalog &amp; AI)</option>
              <option value="archived">Archived (Hidden, preserves user links)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="veh-name" className="block text-xs font-medium text-white mb-1.5">
              Display Name *
            </label>
            <input
              id="veh-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm((p) => ({
                  ...p,
                  name: nextName,
                  slug: slugTouched ? p.slug : toSlug(nextName),
                }));
              }}
              placeholder="e.g. Tata Sierra EV"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="veh-slug" className="block text-xs font-medium text-white mb-1.5">
              URL Slug *
            </label>
            <input
              id="veh-slug"
              type="text"
              required
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((p) => ({ ...p, slug: toSlug(e.target.value) }));
              }}
              placeholder="tata-sierra-ev"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="veh-model" className="block text-xs font-medium text-white mb-1.5">
              Model
            </label>
            <input
              id="veh-model"
              type="text"
              value={form.model}
              onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
              placeholder="Sierra EV"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="veh-variant" className="block text-xs font-medium text-white mb-1.5">
              Variant
            </label>
            <input
              id="veh-variant"
              type="text"
              value={form.variant}
              onChange={(e) => setForm((p) => ({ ...p, variant: e.target.value }))}
              placeholder="Empowered+ LR"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="veh-price" className="block text-xs font-medium text-white mb-1.5">
              Starting Price (INR Ex-Showroom) *
            </label>
            <input
              id="veh-price"
              type="number"
              min={0}
              required
              value={form.startingPrice}
              onChange={(e) => setForm((p) => ({ ...p, startingPrice: e.target.value }))}
              placeholder="1500000"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="veh-desc" className="block text-xs font-medium text-white mb-1.5">
            Editorial Description
          </label>
          <textarea
            id="veh-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Concise automotive summary for discovery cards and AI grounding..."
            className="w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] p-3 text-sm text-white border border-[var(--av-border-default)]"
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))}
            />
            <span>Featured vehicle</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={form.isNew}
              onChange={(e) => setForm((p) => ({ ...p, isNew: e.target.checked }))}
            />
            <span>Mark as New Arrival</span>
          </label>
        </div>
      </div>

      {/* Category, Powertrain & Schema-Specific Fields */}
      <div className="av-surface-panel p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-white">
          {form.vehicleType === 'bike'
            ? 'Motorcycle Configuration & Displacement'
            : 'Car Body, Powertrain & Seating'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="veh-category" className="block text-xs font-medium text-white mb-1.5">
              {form.vehicleType === 'bike' ? 'Motorcycle Category' : 'Body Type'}
            </label>
            <select
              id="veh-category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            >
              {categoryList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="veh-fuel" className="block text-xs font-medium text-white mb-1.5">
              Primary Fuel Type
            </label>
            <select
              id="veh-fuel"
              value={form.fuelType}
              onChange={(e) => {
                const val = e.target.value;
                setForm((p) => ({
                  ...p,
                  fuelType: val,
                  fuelOptions: p.fuelOptions.includes(val) ? p.fuelOptions : [val, ...p.fuelOptions],
                }));
              }}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            >
              {fuelList.map((fuel) => (
                <option key={fuel} value={fuel}>
                  {fuel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="veh-trans" className="block text-xs font-medium text-white mb-1.5">
              Primary Transmission
            </label>
            <select
              id="veh-trans"
              value={form.transmission}
              onChange={(e) => {
                const val = e.target.value;
                setForm((p) => ({
                  ...p,
                  transmission: val,
                  transmissionOptions: p.transmissionOptions.includes(val)
                    ? p.transmissionOptions
                    : [val, ...p.transmissionOptions],
                }));
              }}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            >
              {transmissionList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {form.vehicleType === 'car' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="veh-seats" className="block text-xs font-medium text-white mb-1.5">
                Seating Capacity
              </label>
              <input
                id="veh-seats"
                type="number"
                min={1}
                max={12}
                value={form.seatingCapacity}
                onChange={(e) => setForm((p) => ({ ...p, seatingCapacity: e.target.value }))}
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-white border border-[var(--av-border-default)]"
              />
            </div>

            <div>
              <label htmlFor="veh-drive" className="block text-xs font-medium text-white mb-1.5">
                Drive Type
              </label>
              <input
                id="veh-drive"
                type="text"
                value={form.specDriveType}
                onChange={(e) => setForm((p) => ({ ...p, specDriveType: e.target.value }))}
                placeholder="Front-Wheel Drive (FWD)"
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
              />
            </div>

            <div>
              <label htmlFor="veh-dims" className="block text-xs font-medium text-white mb-1.5">
                Dimensions (L × W × H)
              </label>
              <input
                id="veh-dims"
                type="text"
                value={form.specDimensions}
                onChange={(e) => setForm((p) => ({ ...p, specDimensions: e.target.value }))}
                placeholder="4300 × 1820 × 1620 mm"
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="veh-cc" className="block text-xs font-medium text-white mb-1.5">
                Displacement (cc)
              </label>
              <input
                id="veh-cc"
                type="number"
                step="0.1"
                min={0}
                value={form.displacementCc}
                onChange={(e) => setForm((p) => ({ ...p, displacementCc: e.target.value }))}
                placeholder="452"
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-sm text-white border border-[var(--av-border-default)]"
              />
            </div>

            <div>
              <label htmlFor="veh-bracket" className="block text-xs font-medium text-white mb-1.5">
                Engine Bracket
              </label>
              <select
                id="veh-bracket"
                value={form.engineBracket}
                onChange={(e) => setForm((p) => ({ ...p, engineBracket: e.target.value }))}
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
              >
                {BIKE_ENGINE_BRACKETS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="veh-kerb" className="block text-xs font-medium text-white mb-1.5">
                Kerb Weight
              </label>
              <input
                id="veh-kerb"
                type="text"
                value={form.specKerbWeight}
                onChange={(e) => setForm((p) => ({ ...p, specKerbWeight: e.target.value }))}
                placeholder="196 kg"
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
              />
            </div>

            <div>
              <label htmlFor="veh-seat-height" className="block text-xs font-medium text-white mb-1.5">
                Seat Height
              </label>
              <input
                id="veh-seat-height"
                type="text"
                value={form.specSeatHeight}
                onChange={(e) => setForm((p) => ({ ...p, specSeatHeight: e.target.value }))}
                placeholder="825 mm"
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="block text-xs font-medium text-white mb-2">
              Available Fuel Options
            </span>
            <div className="flex flex-wrap gap-1.5">
              {fuelList.map((f) => {
                const active = form.fuelOptions.includes(f);
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => toggleMultiOption('fuelOptions', f)}
                    className={cn(
                      'px-2.5 py-1 rounded-[var(--av-radius-xs)] border text-xs cursor-pointer',
                      active
                        ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                        : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)]'
                    )}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-white mb-2">
              Available Transmissions
            </span>
            <div className="flex flex-wrap gap-1.5">
              {transmissionList.map((t) => {
                const active = form.transmissionOptions.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleMultiOption('transmissionOptions', t)}
                    className={cn(
                      'px-2.5 py-1 rounded-[var(--av-radius-xs)] border text-xs cursor-pointer',
                      active
                        ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                        : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)]'
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications */}
      <div className="av-surface-panel p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">
          Engine &amp; Performance Specifications
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="spec-engine" className="block text-xs font-medium text-white mb-1.5">
              Engine / Motor
            </label>
            <input
              id="spec-engine"
              type="text"
              value={form.specEngine}
              onChange={(e) => setForm((p) => ({ ...p, specEngine: e.target.value }))}
              placeholder="1.5L Turbocharged Inline-4"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="spec-disp" className="block text-xs font-medium text-white mb-1.5">
              Engine Capacity Label
            </label>
            <input
              id="spec-disp"
              type="text"
              value={form.specDisplacement}
              onChange={(e) => setForm((p) => ({ ...p, specDisplacement: e.target.value }))}
              placeholder="1498 cc / Zero-Emission EV"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="spec-power" className="block text-xs font-medium text-white mb-1.5">
              Max Power
            </label>
            <input
              id="spec-power"
              type="text"
              value={form.specMaxPower}
              onChange={(e) => setForm((p) => ({ ...p, specMaxPower: e.target.value }))}
              placeholder="168 bhp @ 5500 rpm"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="spec-torque" className="block text-xs font-medium text-white mb-1.5">
              Max Torque
            </label>
            <input
              id="spec-torque"
              type="text"
              value={form.specMaxTorque}
              onChange={(e) => setForm((p) => ({ ...p, specMaxTorque: e.target.value }))}
              placeholder="253 Nm @ 1500 rpm"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="spec-mileage" className="block text-xs font-medium text-white mb-1.5">
              Mileage / Claimed Range
            </label>
            <input
              id="spec-mileage"
              type="text"
              value={form.specMileage}
              onChange={(e) => setForm((p) => ({ ...p, specMileage: e.target.value }))}
              placeholder="18.4 km/l or 500 km range"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="veh-keywords" className="block text-xs font-medium text-white mb-1.5">
              Search Keywords (comma-separated)
            </label>
            <input
              id="veh-keywords"
              type="text"
              value={form.keywordsText}
              onChange={(e) => setForm((p) => ({ ...p, keywordsText: e.target.value }))}
              placeholder="ev, suv, 5 seater, automatic"
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>
        </div>
      </div>

      {/* Supabase Storage Media Manager */}
      <div className="av-surface-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Vehicle Photography (Supabase Storage)
            </h2>
            <p className="text-xs text-[var(--av-text-secondary)]">
              Upload JPEG, PNG, WebP, or AVIF images (max 5 MB) into the <code>vehicle-images</code> bucket, select primary visual, or remove unused files.
            </p>
          </div>

          <label className="inline-flex h-9 items-center gap-2 rounded-[var(--av-radius-sm)] bg-[var(--av-accent-blue)] px-3.5 text-xs font-medium text-white hover:bg-[var(--av-accent-blue-bright)] cursor-pointer">
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>{uploadingImage ? 'Uploading...' : 'Upload Images'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              disabled={uploadingImage}
              onChange={handleImageUpload}
              className="sr-only"
            />
          </label>
        </div>

        <div>
          <label htmlFor="veh-primary-url" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1">
            Primary Image URL (auto-populated on upload or enter existing /images/ path)
          </label>
          <input
            id="veh-primary-url"
            type="text"
            value={form.imageUrl}
            onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
            placeholder="/images/car-flagship-suv.jpg"
            className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-xs text-white border border-[var(--av-border-default)]"
          />
        </div>

        {(form.gallery?.length > 0 || form.imageUrl) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
            {Array.from(
              new Set([form.imageUrl, ...(form.gallery || [])].filter(Boolean))
            ).map((url) => {
              const isPrimary = form.imageUrl === url;
              return (
                <div
                  key={url}
                  className={cn(
                    'group relative rounded-[var(--av-radius-sm)] overflow-hidden border bg-[var(--av-bg-primary)]',
                    isPrimary
                      ? 'border-[var(--av-accent-blue-bright)]'
                      : 'border-[var(--av-border-subtle)]'
                  )}
                >
                  <img
                    src={url}
                    alt="Vehicle upload preview"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="p-2 flex items-center justify-between gap-1 bg-[var(--av-bg-charcoal)]">
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, imageUrl: url }))}
                      className={cn(
                        'inline-flex items-center gap-1 text-[10px] font-mono cursor-pointer',
                        isPrimary ? 'text-[var(--av-accent-ice)] font-semibold' : 'text-[var(--av-text-muted)] hover:text-white'
                      )}
                    >
                      <Star className="h-3 w-3" aria-hidden="true" />
                      <span>{isPrimary ? 'Primary' : 'Set Primary'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveImage(url)}
                      aria-label="Remove image"
                      className="text-[var(--av-text-muted)] hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Vehicle Sound Studio Audio Manager */}
      <div className="av-surface-panel p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <AudioWaveform className="h-4 w-4 text-red-400" aria-hidden="true" />
            <span>Vehicle Sound Studio Audio (Admin Upload)</span>
          </h2>
          <p className="mt-1 text-xs text-[var(--av-text-secondary)]">
            Upload custom MP3, WAV, OGG, WebM, or M4A clips (max 10 MB) per sound category for this vehicle, or paste an audio URL. Leave blank to use default studio acoustic cues.
          </p>
        </div>

        <div className="space-y-3">
          {AUDIO_FORM_SLOTS.filter(
            (slot) => !slot.bikeOnly || form.vehicleType === 'bike' || Boolean(form[slot.field])
          ).map((slot) => {
            const currentUrl = form[slot.field];
            const isUploadingSlot = uploadingAudioField === slot.field;
            return (
              <div
                key={slot.key}
                className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`sound-${slot.key}`}
                    className="text-xs font-medium text-white"
                  >
                    {slot.label}
                  </label>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex h-8 items-center gap-1.5 rounded-[var(--av-radius-xs)] border border-[var(--av-border-default)] bg-[var(--av-bg-elevated)] px-2.5 text-[11px] font-medium text-white hover:border-red-500/45 cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                      <span>{isUploadingSlot ? 'Uploading...' : 'Upload Audio'}</span>
                      <input
                        type="file"
                        accept="audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4,.mp3,.wav,.ogg,.webm,.m4a,.aac"
                        disabled={Boolean(uploadingAudioField)}
                        onChange={(e) => handleAudioUpload(slot.field, e)}
                        className="sr-only"
                      />
                    </label>

                    {currentUrl && (
                      <button
                        type="button"
                        onClick={() => handleClearAudio(slot.field)}
                        aria-label={`Remove ${slot.label} audio`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] text-[var(--av-text-muted)] hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  id={`sound-${slot.key}`}
                  type="text"
                  value={currentUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [slot.field]: e.target.value }))
                  }
                  placeholder={slot.placeholder}
                  className="h-9 w-full rounded-[var(--av-radius-xs)] bg-[var(--av-bg-elevated)] px-3 font-mono text-xs text-white border border-[var(--av-border-default)]"
                />

                {currentUrl && (
                  <audio
                    controls
                    preload="none"
                    src={currentUrl}
                    className="h-8 w-full"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-3 pb-6">
        <Button to="/admin/vehicles" variant="secondary">
          Cancel
        </Button>
        <Button type="submit" disabled={saving} variant="primary">
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : isEditMode ? 'Update Vehicle' : 'Save Vehicle'}</span>
        </Button>
      </div>
    </form>
  );
}

export default AdminVehicleFormPage;
