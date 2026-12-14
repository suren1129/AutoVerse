import { useRef, useState } from 'react';
import { m, useScroll, useTransform } from 'motion/react';
import { ArrowDown, ArrowRight, Compass, RotateCcw } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAudio } from '@/hooks/useAudio';
import { useMotionPreferences } from '@/hooks/useReducedMotion';
import { HERO_CONTENT } from '@/data/homeVehicles';
import { CINEMATIC_ASSETS } from '@/lib/home/cinematicAssets';
import { AV_EASING } from '@/lib/motion/transitions';

export function HeroSection({ introActive = false, onReplayIntro = null }) {
  const { playSound } = useAudio();
  const { prefersReducedMotion, isCompactViewport } = useMotionPreferences();
  const sectionRef = useRef(null);

  const [heroSrc, setHeroSrc] = useState(CINEMATIC_ASSETS.hero.src);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const parallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion || isCompactViewport ? [0, 0] : [0, 44]
  );

  const handleScrollToDiscovery = () => {
    playSound('uiClick');
    const target = document.getElementById(
      HERO_CONTENT.tertiaryCta?.targetId || 'discovery'
    );
    if (target) {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  const revealState = introActive ? 'hidden' : 'visible';

  return (
    <section
      ref={sectionRef}
      aria-label="AutoVerse Hero"
      className="relative isolate flex min-h-[calc(100svh-var(--av-navbar-height))] max-h-[900px] w-full items-center overflow-hidden border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-void)]"
    >
      {/* Full-width cinematic vehicle backdrop with subtle parallax & fallback */}
      <m.div
        style={{ y: parallaxY }}
        initial={
          prefersReducedMotion ? { opacity: 1, scale: 1 } : { scale: 1.05, opacity: 0.72 }
        }
        animate={
          introActive
            ? { scale: 1.04, opacity: 0.7 }
            : { scale: 1, opacity: 1 }
        }
        transition={{
          duration: prefersReducedMotion ? 0.01 : 0.85,
          ease: AV_EASING,
        }}
        className="absolute inset-0 -z-10"
      >
        {!heroImgFailed ? (
          <img
            src={heroSrc}
            alt={CINEMATIC_ASSETS.hero.alt}
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            onError={() => {
              if (
                CINEMATIC_ASSETS.hero.fallbackSrc &&
                heroSrc !== CINEMATIC_ASSETS.hero.fallbackSrc
              ) {
                setHeroSrc(CINEMATIC_ASSETS.hero.fallbackSrc);
              } else {
                setHeroImgFailed(true);
              }
            }}
            className="h-full w-full object-cover object-center sm:object-[68%_center]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full bg-[radial-gradient(ellipse_80%_65%_at_65%_45%,rgba(220,38,38,0.18),rgba(14,17,24,0.95)_60%,#06070a)]"
          />
        )}

        {/* Directional dark readability scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#06070a] via-[#06070a]/84 to-[#06070a]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#06070a] via-transparent to-[#06070a]/45"
        />

        {/* Controlled red ambient bloom & subtle headlight flare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 52% 42% at 72% 62%, rgba(220, 38, 38, 0.14), transparent 72%), radial-gradient(circle at 60% 56%, rgba(147, 197, 253, 0.08), transparent 36%)',
          }}
        />
      </m.div>

      <Container className="py-16 sm:py-20 lg:py-24">
        <div className="max-w-2xl">
          <m.div
            variants={{
              hidden: { opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 12 },
              visible: { opacity: 1, y: 0 },
            }}
            initial="hidden"
            animate={revealState}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.38, ease: AV_EASING }}
          >
            <Badge tone="electric" className="mb-6">
              {HERO_CONTENT.eyebrow}
            </Badge>
          </m.div>

          <m.h1
            variants={{
              hidden: { opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 18 },
              visible: { opacity: 1, y: 0 },
            }}
            initial="hidden"
            animate={revealState}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.5,
              delay: prefersReducedMotion ? 0 : 0.08,
              ease: AV_EASING,
            }}
            className="font-display font-semibold tracking-[-0.035em] bg-gradient-to-b from-white via-[#f4f6fb] to-[#94a3b8] bg-clip-text text-transparent"
            style={{
              fontSize: 'clamp(2.5rem, 5.4vw, 4.5rem)',
              lineHeight: 1.03,
            }}
          >
            {HERO_CONTENT.heading}
          </m.h1>

          <m.p
            variants={{
              hidden: { opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 16 },
              visible: { opacity: 1, y: 0 },
            }}
            initial="hidden"
            animate={revealState}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.48,
              delay: prefersReducedMotion ? 0 : 0.16,
              ease: AV_EASING,
            }}
            className="mt-5 max-w-xl text-base sm:text-lg text-[var(--av-text-secondary)] leading-relaxed"
          >
            {HERO_CONTENT.subheading}
          </m.p>

          {/* Staggered CTA row */}
          <m.div
            variants={{
              hidden: { opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 14 },
              visible: { opacity: 1, y: 0 },
            }}
            initial="hidden"
            animate={revealState}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.44,
              delay: prefersReducedMotion ? 0 : 0.24,
              ease: AV_EASING,
            }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button
              to={HERO_CONTENT.primaryCta.to}
              variant="primary"
              size="lg"
              onClick={() => playSound('uiClick')}
              className="hover:-translate-y-0.5"
            >
              <span>{HERO_CONTENT.primaryCta.label}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              to={HERO_CONTENT.secondaryCta.to}
              variant="secondary"
              size="lg"
              onClick={() => playSound('uiClick')}
              className="hover:-translate-y-0.5"
            >
              <span>{HERO_CONTENT.secondaryCta.label}</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={handleScrollToDiscovery}
              className="border border-red-500/35 bg-red-500/10 text-red-100 hover:bg-red-500/20 hover:border-red-400/60 hover:-translate-y-0.5"
            >
              <Compass className="h-4 w-4 text-red-400" aria-hidden="true" />
              <span>{HERO_CONTENT.tertiaryCta.label}</span>
            </Button>
          </m.div>

          {onReplayIntro && !prefersReducedMotion && (
            <m.div
              variants={{
                hidden: { opacity: 0 },
                visible: { opacity: 1 },
              }}
              initial="hidden"
              animate={revealState}
              transition={{ duration: 0.35, delay: 0.38 }}
              className="mt-6"
            >
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  onReplayIntro();
                }}
                aria-label="Replay cinematic introduction"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--av-text-muted)] hover:text-red-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3 text-red-400" aria-hidden="true" />
                <span>Replay Intro</span>
              </button>
            </m.div>
          )}
        </div>
      </Container>

      {/* Subtle animated scroll indicator */}
      <m.button
        type="button"
        onClick={handleScrollToDiscovery}
        initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
        animate={{ opacity: introActive ? 0 : 1 }}
        transition={{ delay: prefersReducedMotion ? 0 : 0.45, duration: 0.35 }}
        aria-label="Scroll to automotive discovery"
        className="group absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:inline-flex flex-col items-center gap-2 text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)] transition-colors cursor-pointer"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
          Scroll
        </span>
        <m.span
          animate={prefersReducedMotion ? undefined : { y: [0, 4, 0] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <ArrowDown className="h-3.5 w-3.5 text-red-400/80" aria-hidden="true" />
        </m.span>
      </m.button>
    </section>
  );
}
