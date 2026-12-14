import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let scrollTriggerRegistered = false;

export function ensureScrollTriggerRegistered() {
  if (typeof window === 'undefined') return false;
  if (!scrollTriggerRegistered) {
    gsap.registerPlugin(ScrollTrigger);
    scrollTriggerRegistered = true;
  }
  return true;
}

/**
 * Sets up selective GSAP + ScrollTrigger storytelling for the homepage
 * Engineering Showcase without touching Motion-managed siblings.
 *
 * Uses `gsap.matchMedia()` so desktop viewports get scrubbed showroom spotlight
 * and staggered telemetry card depth, while mobile and `prefers-reduced-motion`
 * render immediately without scroll-lock overhead.
 */
export function createScrollStoryContext(containerEl, { prefersReducedMotion = false } = {}) {
  if (!containerEl || prefersReducedMotion || !ensureScrollTriggerRegistered()) {
    return () => {};
  }

  const mm = gsap.matchMedia(containerEl);

  mm.add('(min-width: 1024px)', () => {
    const beam = containerEl.querySelector('[data-scroll-beam]');
    const stageImage = containerEl.querySelector('[data-scroll-stage-media]');
    const cards = containerEl.querySelectorAll('[data-scroll-card]');

    if (beam) {
      gsap.fromTo(
        beam,
        { opacity: 0.25, xPercent: -12 },
        {
          opacity: 0.9,
          xPercent: 14,
          ease: 'none',
          scrollTrigger: {
            trigger: containerEl,
            start: 'top 80%',
            end: 'bottom 25%',
            scrub: 0.8,
          },
        }
      );
    }

    if (stageImage) {
      gsap.fromTo(
        stageImage,
        { scale: 1.08, y: 18 },
        {
          scale: 1,
          y: -14,
          ease: 'none',
          scrollTrigger: {
            trigger: containerEl,
            start: 'top 85%',
            end: 'bottom 20%',
            scrub: 0.9,
          },
        }
      );
    }

    if (cards.length > 0) {
      gsap.from(cards, {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.14,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: containerEl,
          start: 'top 72%',
          once: true,
        },
      });
    }
  });

  return () => {
    mm.revert();
  };
}
