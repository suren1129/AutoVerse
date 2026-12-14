import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { m } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  ChevronRight,
  Edit3,
  GitCompareArrows,
  Heart,
  Info,
  Pause,
  Volume2,
} from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AnimatedCounter, RevealOnScroll } from '@/components/motion';
import {
  VehicleCard,
  VehicleGrid,
  VehicleSpecRow,
} from '@/components/vehicles';
import { Vehicle3DViewer } from '@/components/three/Vehicle3DViewer';
import { VehicleSoundStudio } from '@/components/audio/VehicleSoundStudio';
import { CARS } from '@/data/cars';
import { BIKES } from '@/data/bikes';
import {
  getVehiclePreviewTracks,
  SOUND_EFFECTS_REGISTRY,
} from '@/lib/audio/audioConfig';
import { AV_EASING } from '@/lib/motion/transitions';
import { fetchActiveVehicles, fetchVehicleBySlug } from '@/services/vehicleService';
import { useAudio } from '@/hooks/useAudio';
import { useAuth } from '@/hooks/useAuth';
import { useCompare } from '@/hooks/useCompare';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useWishlist } from '@/hooks/useWishlist';
import { calculateEmi } from '@/utils/calculators/emiCalculator';
import { formatINR } from '@/utils/formatters';
import { ROUTES } from '@/constants/navigation';
import { TOOL_ROUTES } from '@/data/tools';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/**
 * Extracts a leading numeric metric + trailing unit from a verified dataset
 * string (e.g., "1498 cc" -> { num: 1498, decimals: 0, suffix: " cc" }).
 * Returns null for ranges or text strings so specs are never altered or invented.
 */
function parseNumericSpecDisplay(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(cc|kWh|bhp|ps|nm|km\/l|km\/kg|km|kg|mm)$/i);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num)) return null;
  const decimals = match[1].includes('.') ? match[1].split('.')[1].length : 0;
  return {
    num,
    decimals,
    suffix: ` ${match[2]}`,
  };
}

function SpecHighlightValue({ value, fallback = 'Not specified' }) {
  const display = value || fallback;
  const parsed = parseNumericSpecDisplay(display);
  if (!parsed) {
    return <span>{display}</span>;
  }
  return (
    <AnimatedCounter
      value={parsed.num}
      duration={0.7}
      formatValue={(n) =>
        `${parsed.decimals > 0 ? n.toFixed(parsed.decimals) : Math.round(n).toLocaleString('en-IN')}${parsed.suffix}`
      }
    />
  );
}

export function VehicleDetailsPage({ vehicleType = 'car' }) {
  const { slug } = useParams();
  const fallbackDataset = vehicleType === 'bike' ? BIKES : CARS;
  const listingRoute = vehicleType === 'bike' ? ROUTES.BIKES : ROUTES.CARS;
  const listingLabel = vehicleType === 'bike' ? 'Bikes' : 'Cars';

  const [vehicle, setVehicle] = useState(() =>
    fallbackDataset.find((item) => item.slug === slug) ?? null
  );
  const [dataset, setDataset] = useState(fallbackDataset);
  const [loading, setLoading] = useState(true);
  const [emiDownPct, setEmiDownPct] = useState(20);
  const [emiTenureYears, setEmiTenureYears] = useState(5);

  const {
    playSound,
    playPreview,
    pausePreview,
    activePreviewId,
    previewPlaying,
    masterVolume,
  } = useAudio();
  const { isAdmin } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const revealedSlugRef = useRef(null);

  const previewTracks = useMemo(() => getVehiclePreviewTracks(vehicle), [vehicle]);
  const quickPreviewTrack = useMemo(() => {
    if (!previewTracks.length) return null;
    if (vehicle?.vehicleType === 'bike') {
      return (
        previewTracks.find((t) => t.id === 'motorcycleEngine' && t.isCustomVehicleAudio) ||
        previewTracks.find((t) => t.id === 'engineIgnition' && t.isCustomVehicleAudio) ||
        previewTracks.find((t) => t.id === 'motorcycleEngine') ||
        previewTracks.find((t) => t.id === 'engineIgnition') ||
        previewTracks[0]
      );
    }
    return (
      previewTracks.find((t) => t.id === 'engineIgnition') ||
      previewTracks.find((t) => t.isCustomVehicleAudio) ||
      previewTracks[0]
    );
  }, [previewTracks, vehicle?.vehicleType]);

  const hasEngineAudioAsset =
    (Array.isArray(quickPreviewTrack?.sources) && quickPreviewTrack.sources.length > 0) ||
    (Array.isArray(SOUND_EFFECTS_REGISTRY.engineStart?.sources) &&
      SOUND_EFFECTS_REGISTRY.engineStart.sources.length > 0);

  const isQuickAudioPlaying = Boolean(
    quickPreviewTrack && previewPlaying && activePreviewId === quickPreviewTrack.id
  );

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([
      fetchVehicleBySlug(vehicleType, slug),
      fetchActiveVehicles({ vehicleType }),
    ])
      .then(([detailRes, listRes]) => {
        if (!active) return;
        setVehicle(detailRes.vehicle ?? null);
        if (listRes.vehicles?.length) {
          setDataset(listRes.vehicles);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setVehicle(fallbackDataset.find((item) => item.slug === slug) ?? null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [vehicleType, slug, fallbackDataset]);

  // Play optional vehicle reveal cue once per vehicle load (never on rerenders)
  useEffect(() => {
    if (!loading && vehicle?.slug && revealedSlugRef.current !== vehicle.slug) {
      revealedSlugRef.current = vehicle.slug;
      playSound('vehicleReveal');
    }
  }, [loading, vehicle?.slug, playSound]);

  const detailMeta = useMemo(() => {
    if (!vehicle) {
      return {
        description: 'Requested vehicle record could not be found in the AutoVerse catalog.',
        noindex: true,
      };
    }

    const basePath = vehicleType === 'bike' ? '/bikes' : '/cars';
    const priceLabel = formatINR(vehicle.price);
    const shortDesc = `${vehicle.manufacturer} ${vehicle.model} (${vehicle.category}, ${vehicle.fuelType}) starting at ${priceLabel} ex-showroom (sample). Compare specifications and ownership costs on AutoVerse.`;

    return {
      description: shortDesc,
      image: vehicle.image || '/images/hero-supercar.jpg',
      canonicalPath: `${basePath}/${vehicle.slug}`,
    };
  }, [vehicle, vehicleType]);

  useDocumentTitle(vehicle ? `${vehicle.name} — Specs & Price` : 'Vehicle Not Found', detailMeta);

  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useCompare();

  const relatedVehicles = useMemo(() => {
    if (!vehicle) return [];
    const sameCategory = dataset.filter(
      (item) => item.slug !== vehicle.slug && item.category === vehicle.category
    );
    const nearbyPrice = dataset.filter(
      (item) =>
        item.slug !== vehicle.slug &&
        item.category !== vehicle.category &&
        Math.abs(item.price - vehicle.price) <= vehicle.price * 0.45
    );
    return [...sameCategory, ...nearbyPrice].slice(0, 3);
  }, [dataset, vehicle]);

  const emiEstimate = useMemo(() => {
    if (!vehicle?.price) return null;
    const downPayment = Math.round((vehicle.price * emiDownPct) / 100);
    return calculateEmi({
      vehicleType: vehicle.vehicleType,
      vehiclePrice: vehicle.price,
      downPayment,
      annualInterestRate: 9.2,
      tenureValue: emiTenureYears,
      tenureUnit: 'years',
    });
  }, [vehicle, emiDownPct, emiTenureYears]);

  if (loading && !vehicle) {
    return (
      <Container className="py-24">
        <div className="av-surface-panel p-8 space-y-4">
          <div className="h-6 w-48 rounded bg-[var(--av-bg-elevated)] animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 aspect-[16/9] rounded-[var(--av-radius-md)] bg-[var(--av-bg-elevated)] animate-pulse" />
            <div className="lg:col-span-5 h-72 rounded-[var(--av-radius-md)] bg-[var(--av-bg-elevated)] animate-pulse" />
          </div>
        </div>
      </Container>
    );
  }

  if (!vehicle) {
    return (
      <Container className="py-24">
        <div className="max-w-xl av-surface-panel p-8">
          <Badge tone="violet" className="mb-4">
            Record Not Found
          </Badge>
          <h1 className="font-display text-3xl font-semibold text-[var(--av-text-primary)] mb-3">
            Vehicle profile unavailable
          </h1>
          <p className="text-sm text-[var(--av-text-secondary)] mb-6">
            The requested {vehicleType === 'bike' ? 'motorcycle' : 'car'} could not be
            found in the current AutoVerse demonstration dataset.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button to={listingRoute} variant="primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Browse {listingLabel}</span>
            </Button>
            <Button to={ROUTES.HOME} variant="secondary">
              Back to Home
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  const saved = isWishlisted(vehicle.vehicleType, vehicle.slug);
  const compared = isInCompare(vehicle.vehicleType, vehicle.slug);
  const specs = vehicle.specifications ?? {};

  const specRows =
    vehicle.vehicleType === 'bike'
      ? [
          { label: 'Engine / Motor', value: specs.engine },
          { label: 'Displacement', value: specs.displacement },
          { label: 'Maximum Power', value: specs.maxPower },
          { label: 'Maximum Torque', value: specs.maxTorque },
          { label: 'Transmission', value: specs.transmission },
          { label: 'Fuel / Powertrain', value: specs.fuelType },
          { label: 'Mileage / Claimed Range', value: specs.mileageOrRange },
          { label: 'Kerb Weight', value: specs.kerbWeight },
          { label: 'Seat Height', value: specs.seatHeight },
          { label: 'Bike Category', value: specs.bikeCategory ?? vehicle.category },
        ]
      : [
          { label: 'Engine / Motor', value: specs.engine },
          { label: 'Displacement', value: specs.displacement },
          { label: 'Maximum Power', value: specs.maxPower },
          { label: 'Maximum Torque', value: specs.maxTorque },
          { label: 'Transmission', value: specs.transmission },
          { label: 'Fuel Type', value: specs.fuelType },
          { label: 'Mileage / Claimed Range', value: specs.mileageOrRange },
          { label: 'Seating Capacity', value: specs.seatingCapacity },
          { label: 'Body Type', value: specs.bodyType ?? vehicle.category },
          { label: 'Drive Type', value: specs.driveType },
          { label: 'Dimensions (L × W × H)', value: specs.dimensions },
        ];

  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      {/* Breadcrumb & Detail Hero */}
      <section className="relative border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] av-ambient-backdrop">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 45% at 20% 25%, rgba(220, 38, 38, 0.08), transparent 70%)',
          }}
        />
        <Container className="relative py-10 lg:py-14">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[var(--av-text-muted)]"
          >
            <Link to={ROUTES.HOME} className="hover:text-[var(--av-text-primary)] transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link to={listingRoute} className="hover:text-[var(--av-text-primary)] transition-colors">
              {listingLabel}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[var(--av-text-primary)] font-medium">
              {vehicle.name}
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Interactive Photography + Progressive 3D Showcase */}
            <m.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.36, ease: AV_EASING }}
              className="lg:col-span-7"
            >
              <Vehicle3DViewer vehicle={vehicle} />
            </m.div>

            {/* Primary Details & Actions */}
            <m.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.4,
                delay: prefersReducedMotion ? 0 : 0.06,
                ease: AV_EASING,
              }}
              className="lg:col-span-5 av-surface-panel p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={vehicle.vehicleType === 'bike' ? 'violet' : 'electric'}>
                    {vehicle.category}
                  </Badge>
                  <Badge tone="neutral">{vehicle.fuelType}</Badge>
                  {vehicle.dataMeta?.isDemo && (
                    <Badge tone="neutral">Sample Record</Badge>
                  )}
                </div>

                {isAdmin && vehicle.dbId && (
                  <Link
                    to={`/admin/vehicles/${vehicle.dbId}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-[var(--av-radius-xs)] border border-[var(--av-border-default)] bg-[var(--av-bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-white hover:border-red-500/45"
                  >
                    <Edit3 className="h-3 w-3 text-red-400" aria-hidden="true" />
                    <span>Edit Vehicle &amp; Audio</span>
                  </Link>
                )}
              </div>

              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--av-text-muted)]">
                {vehicle.manufacturer}
              </p>

              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--av-text-primary)]">
                {vehicle.name}
              </h1>

              {vehicle.variant && (
                <p className="mt-1.5 text-sm text-[var(--av-text-secondary)]">
                  Featured Trim: {vehicle.variant}
                </p>
              )}

              <div className="mt-6 pt-5 border-t border-[var(--av-border-subtle)]">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
                  Starting Ex-Showroom (Sample INR)
                </p>
                <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[var(--av-text-primary)]">
                  <AnimatedCounter
                    value={Number(vehicle.price) || 0}
                    duration={0.8}
                    formatValue={(n) => formatINR(Math.round(n))}
                  />
                </p>
              </div>

              {/* Key Performance Highlights */}
              <div className="mt-5 grid grid-cols-2 gap-3 pt-5 border-t border-[var(--av-border-subtle)]">
                <div className="rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)]/70 p-2.5 border border-[var(--av-border-subtle)]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                    Powertrain
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--av-text-primary)]">
                    <SpecHighlightValue value={specs.displacement || vehicle.fuelType} />
                  </p>
                </div>
                <div className="rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)]/70 p-2.5 border border-[var(--av-border-subtle)]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                    Transmission
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--av-text-primary)]">
                    {vehicle.transmission}
                  </p>
                </div>
                <div className="rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)]/70 p-2.5 border border-[var(--av-border-subtle)]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                    Output
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--av-text-primary)]">
                    <SpecHighlightValue value={specs.maxPower} />
                  </p>
                </div>
                <div className="rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)]/70 p-2.5 border border-[var(--av-border-subtle)]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                    Efficiency / Range
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--av-text-primary)]">
                    <SpecHighlightValue value={specs.mileageOrRange} />
                  </p>
                </div>
              </div>

              {/* Vehicle Sound Preview Trigger (works cleanly for both cars and bikes) */}
              {hasEngineAudioAsset && quickPreviewTrack && (
                <div className="mt-4 space-y-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (isQuickAudioPlaying) {
                        pausePreview();
                        return;
                      }
                      const result = playPreview(quickPreviewTrack.id, {
                        sources: quickPreviewTrack.sources,
                      });
                      if (!result?.started) {
                        playSound('engineStart');
                      }
                    }}
                    className={`w-full border ${
                      isQuickAudioPlaying
                        ? 'border-red-500 bg-red-500/20 text-white'
                        : 'border-red-500/35 bg-red-500/10 text-red-200 hover:bg-red-500/20'
                    }`}
                  >
                    {isQuickAudioPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                        <span>Pause {quickPreviewTrack.label}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                        <span>
                          {vehicle.vehicleType === 'bike'
                            ? 'Preview Bike Engine Audio'
                            : 'Preview Engine Audio'}
                        </span>
                      </>
                    )}
                  </Button>
                  {masterVolume === 0 && (
                    <p className="text-center font-mono text-[10px] text-amber-300">
                      Master sound is muted (0%). Raise volume in Sound controls to hear playback.
                    </p>
                  )}
                </div>
              )}

              {/* Interactive Compare & Wishlist Actions */}
              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <Button
                  type="button"
                  onClick={() => {
                    playSound('uiClick');
                    toggleCompare(vehicle);
                  }}
                  variant={compared ? 'secondary' : 'primary'}
                  className="flex-1"
                >
                  {compared ? (
                    <Check className="h-4 w-4 text-[var(--av-accent-ice)]" aria-hidden="true" />
                  ) : (
                    <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{compared ? 'Added to Compare' : 'Add to Compare'}</span>
                </Button>

                <Button
                  type="button"
                  onClick={() => {
                    playSound(saved ? 'uiClick' : 'wishlistSuccess');
                    toggleWishlist(vehicle);
                  }}
                  variant="secondary"
                  className="flex-1"
                >
                  <Heart
                    className={`h-4 w-4 ${saved ? 'fill-current text-red-400' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{saved ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
                </Button>
              </div>

              {/* Quick Cross-Navigation */}
              <div className="mt-5 pt-4 border-t border-[var(--av-border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <Link
                  to={ROUTES.COMPARE}
                  onClick={() => playSound('uiClick')}
                  className="inline-flex items-center gap-1 text-[var(--av-accent-ice)] hover:underline"
                >
                  <span>Open Compare</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to={ROUTES.WISHLIST}
                  onClick={() => playSound('uiClick')}
                  className="inline-flex items-center gap-1 text-[var(--av-text-secondary)] hover:text-white"
                >
                  <span>View Wishlist</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </m.div>
          </div>
        </Container>
      </section>

      {/* Overview, Technical Specifications, EMI Integration & Pricing */}
      <Container className="py-12 lg:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <RevealOnScroll preset="slideUp">
              <section className="av-surface-panel p-6">
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] mb-3">
                  Overview
                </h2>
                <p className="text-sm text-[var(--av-text-secondary)] leading-relaxed">
                  {vehicle.description}
                </p>
              </section>
            </RevealOnScroll>

            <RevealOnScroll preset="slideUp" delay={0.05}>
              <section className="av-surface-panel p-6">
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] mb-3">
                  Pricing Information
                </h2>
                <dl className="divide-y divide-[var(--av-border-subtle)] rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
                  <VehicleSpecRow
                    label="Starting Ex-Showroom"
                    value={formatINR(vehicle.price)}
                    highlight
                  />
                  <VehicleSpecRow
                    label="Reference Variant"
                    value={vehicle.variant}
                  />
                  <VehicleSpecRow
                    label="Record Status"
                    value={vehicle.dataMeta?.verificationStatus}
                  />
                </dl>

                <div className="mt-4 flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-3.5 text-xs text-[var(--av-text-muted)] leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 text-[var(--av-accent-blue-bright)] mt-0.5" aria-hidden="true" />
                  <p>
                    {vehicle.dataMeta?.sourceNote ||
                      'Demonstration pricing shown for discovery preview only. Confirm city-wise ex-showroom and on-road figures with an authorized dealership.'}
                  </p>
                </div>
              </section>
            </RevealOnScroll>

            {/* Quick EMI Estimator Integration */}
            {emiEstimate && (
              <RevealOnScroll preset="slideUp" delay={0.1}>
                <section className="av-surface-panel p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] flex items-center gap-2">
                      <Calculator className="h-4 w-4 text-red-400" aria-hidden="true" />
                      <span>Quick EMI Estimate</span>
                    </h2>
                    <Link
                      to={TOOL_ROUTES.EMI}
                      onClick={() => playSound('uiClick')}
                      className="font-mono text-[11px] text-[var(--av-accent-ice)] hover:underline"
                    >
                      Full Calculator →
                    </Link>
                  </div>

                  <div className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-accent)] bg-[var(--av-bg-primary)] p-4 flex items-baseline justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                        Est. Monthly EMI (9.2% p.a.)
                      </p>
                      <p className="mt-1 font-mono text-2xl font-semibold text-white">
                        {formatINR(Math.round(emiEstimate.monthlyEmi))}/mo
                      </p>
                    </div>
                    <p className="font-mono text-[11px] text-[var(--av-text-secondary)] text-right">
                      Loan {formatINR(Math.round(emiEstimate.principal))}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1.5">
                        Down Payment
                      </span>
                      <div className="flex gap-1.5">
                        {[10, 20, 30].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => {
                              playSound('uiClick');
                              setEmiDownPct(pct);
                            }}
                            aria-pressed={emiDownPct === pct}
                            className={`flex-1 h-8 rounded-[var(--av-radius-xs)] border font-mono text-[11px] cursor-pointer transition-colors ${
                              emiDownPct === pct
                                ? 'border-red-500/55 bg-red-500/15 text-white'
                                : 'border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-muted)] hover:text-white'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mb-1.5">
                        Tenure
                      </span>
                      <div className="flex gap-1.5">
                        {[3, 5, 7].map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              playSound('uiClick');
                              setEmiTenureYears(yr);
                            }}
                            aria-pressed={emiTenureYears === yr}
                            className={`flex-1 h-8 rounded-[var(--av-radius-xs)] border font-mono text-[11px] cursor-pointer transition-colors ${
                              emiTenureYears === yr
                                ? 'border-red-500/55 bg-red-500/15 text-white'
                                : 'border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-muted)] hover:text-white'
                            }`}
                          >
                            {yr}Y
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </RevealOnScroll>
            )}

            <RevealOnScroll preset="slideUp" delay={0.14}>
              <VehicleSoundStudio vehicle={vehicle} />
            </RevealOnScroll>
          </div>

          <RevealOnScroll preset="slideUp" delay={0.08} className="lg:col-span-7">
            <section className="av-surface-panel p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]">
                  Technical Specifications
                </h2>
                <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                  Sample Data Sheet
                </span>
              </div>

              <dl className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
                {specRows.map((row) => (
                  <VehicleSpecRow
                    key={row.label}
                    label={row.label}
                    value={row.value}
                  />
                ))}
              </dl>
            </section>
          </RevealOnScroll>
        </div>

        {/* Related Vehicles */}
        {relatedVehicles.length > 0 && (
          <section className="pt-4 border-t border-[var(--av-border-subtle)]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mb-2">
                  Similar Alternatives
                </p>
                <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]">
                  Related {listingLabel}
                </h2>
              </div>

              <Button to={listingRoute} variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to All {listingLabel}</span>
              </Button>
            </div>

            <VehicleGrid columns={3}>
              {relatedVehicles.map((rel, index) => (
                <VehicleCard key={rel.id} vehicle={rel} index={index} />
              ))}
            </VehicleGrid>
          </section>
        )}
      </Container>
    </div>
  );
}

export default VehicleDetailsPage;
