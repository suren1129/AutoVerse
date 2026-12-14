import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Cpu, Gauge } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { ROUTES } from '@/constants/navigation';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useAudio } from '@/hooks/useAudio';
import { createScrollStoryContext } from '@/lib/motion/scrollStories';

const STORY_CHAPTERS = [
  {
    id: 'aerodynamics',
    step: '01',
    icon: Compass,
    title: 'Curated Studio Lineup',
    description:
      'Every passenger car and performance motorcycle carries verified variant specs, category tagging, and ex-showroom benchmarks.',
    image: '/images/car-electric-gt.jpg',
    imageAlt: 'Electric grand tourer in a dark AutoVerse spotlight studio',
    ctaLabel: 'Browse Cars',
    to: ROUTES.CARS,
  },
  {
    id: 'telemetry',
    step: '02',
    icon: Gauge,
    title: 'Two-Wheel Precision',
    description:
      'Inspect streetfighters, cruisers, commuters, and adventure tourers side by side with kerb weight, torque, and riding-range clarity.',
    image: '/images/bike-electric-sport.jpg',
    imageAlt: 'Performance sport motorcycle framed in dark crimson lighting',
    ctaLabel: 'Explore Bikes',
    to: ROUTES.BIKES,
  },
  {
    id: 'intelligence',
    step: '03',
    icon: Cpu,
    title: 'Data-Grounded Comparison',
    description:
      'Compare up to three vehicles across powertrain, running cost, and monthly EMI scenarios without synthetic claims.',
    image: '/images/car-ev-suv.jpg',
    imageAlt: 'Modern electric SUV photographed against a dramatic studio backdrop',
    ctaLabel: 'Open Compare',
    to: ROUTES.COMPARE,
  },
];

/**
 * Dedicated Phase 4 GSAP ScrollTrigger showcase section highlighting how
 * AutoVerse bridges visual storytelling with real database discovery.
 */
export function ScrollShowcaseSection() {
  const sectionRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const { playSound } = useAudio();

  useEffect(() => {
    const cleanup = createScrollStoryContext(sectionRef.current, {
      prefersReducedMotion,
    });
    return cleanup;
  }, [prefersReducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="scroll-story-heading"
      className="relative overflow-hidden border-t border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] py-16 sm:py-24"
    >
      {/* Scrubbed red ambient beam */}
      <div
        data-scroll-beam
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-2/3 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(220, 38, 38, 0.16), transparent 72%)',
        }}
      />

      <Container className="relative space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-red-400">
              Engineering Showcase
            </p>
            <h2
              id="scroll-story-heading"
              className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--av-text-primary)]"
            >
              Built Around Real Showroom Decisions
            </h2>
            <p className="max-w-2xl text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed">
              Move smoothly from dark studio discovery to verified ex-showroom figures,
              on-road ownership estimates, and direct multi-vehicle spec comparisons.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)] aspect-[16/9]">
              <img
                data-scroll-stage-media
                src="/images/car-sports-sedan.jpg"
                alt="Dark performance sedan framed in red rim light"
                loading="lazy"
                className="h-full w-full object-cover will-change-transform"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STORY_CHAPTERS.map((chapter) => {
            const Icon = chapter.icon;
            return (
              <article
                key={chapter.id}
                data-scroll-card
                className="group flex flex-col overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)]/90 transition-colors hover:border-red-500/40"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[var(--av-bg-void)]">
                  <img
                    src={chapter.image}
                    alt={chapter.imageAlt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-md border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-red-400">
                    {chapter.step}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-white">
                      <Icon className="h-4 w-4 text-red-400" aria-hidden="true" />
                      <h3 className="font-display text-base font-semibold tracking-[-0.01em]">
                        {chapter.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--av-text-secondary)] leading-relaxed">
                      {chapter.description}
                    </p>
                  </div>

                  <Link
                    to={chapter.to}
                    onClick={() => playSound('uiClick')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400 hover:text-red-300 transition-colors"
                  >
                    <span>{chapter.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
