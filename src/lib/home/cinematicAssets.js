/**
 * Verified local photography assets used across Phase 2 cinematic sequences
 * and hero presentation. Replace paths here with optimized WebP/AVIF assets
 * when upgrading media in `public/images/`.
 */
export const CINEMATIC_ASSETS = Object.freeze({
  hero: {
    src: '/images/hero-supercar.jpg',
    fallbackSrc: '/images/car-sports-sedan.jpg',
    alt: 'Matte obsidian flagship performance car under dark studio twilight with illuminated headlights',
  },
  ignition: {
    src: '/images/hero-supercar.jpg',
    fallbackSrc: '/images/car-electric-gt.jpg',
    alt: 'Performance coupe front fascia illuminating from darkness',
  },
  carReveal: {
    src: '/images/discovery-cars.jpg',
    fallbackSrc: '/images/car-electric-gt.jpg',
    alt: 'Sculpted dark metallic grand tourer sedan inside a minimalist automotive showroom',
  },
  bikeReveal: {
    src: '/images/discovery-bikes.jpg',
    fallbackSrc: '/images/bike-electric-sport.jpg',
    alt: 'Carbon-black and titanium superbike lit in a dramatic dark studio',
  },
});

export const INTRO_TIMELINE_DESKTOP_MS = Object.freeze({
  scene1Darkness: 0,
  scene2Ignition: 850,
  scene3CarReveal: 1700,
  scene4BikeReveal: 2950,
  scene5HeroLanding: 4250,
  completeMs: 4650,
});

export const INTRO_TIMELINE_MOBILE_MS = Object.freeze({
  scene1Darkness: 0,
  scene2Ignition: 550,
  scene3CarReveal: 1150,
  scene4BikeReveal: 1850,
  scene5HeroLanding: 2550,
  completeMs: 2850,
});
