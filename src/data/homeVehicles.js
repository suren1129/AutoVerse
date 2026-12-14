import { ROUTES } from '@/constants/navigation';

/**
 * Demonstration Indian-market automotive data for Phase 2 homepage sections.
 * Values represent illustrative sample ranges for UI prototyping—full verified
 * specification records will be served from Supabase in later phases.
 */

export const HERO_CONTENT = {
  eyebrow: 'India · Automotive Intelligence',
  heading: 'DRIVE BEYOND ORDINARY.',
  subheading:
    'Discover. Compare. Experience. Your next machine starts here.',
  image: '/images/hero-supercar.jpg',
  imageAlt:
    'Matte obsidian modern supercar photographed on dark wet asphalt at twilight with cool LED headlights',
  primaryCta: { label: 'Explore Cars', to: ROUTES.CARS },
  secondaryCta: { label: 'Explore Bikes', to: ROUTES.BIKES },
  tertiaryCta: { label: 'Discover Your Machine', targetId: 'discovery' },
};

export const DISCOVERY_PANELS = [
  {
    id: 'cars',
    eyebrow: 'Four-Wheelers',
    title: 'Cars',
    description:
      'From agile urban hatchbacks and electric SUV-coupes to flagship performance sedans built for Indian highways.',
    ctaLabel: 'Explore Cars',
    to: ROUTES.CARS,
    image: '/images/discovery-cars.jpg',
    imageAlt:
      'Dark metallic luxury performance grand tourer sedan inside a minimalist architectural showroom',
    accent: 'electric',
  },
  {
    id: 'bikes',
    eyebrow: 'Two-Wheelers',
    title: 'Motorcycles',
    description:
      'Adventure tourers, streetfighters, track-bred supersports, and electric performance motorcycles tuned for rider engagement.',
    ctaLabel: 'Explore Bikes',
    to: ROUTES.BIKES,
    image: '/images/discovery-bikes.jpg',
    imageAlt:
      'Carbon-black and titanium performance sport motorcycle lit in a dark studio with cool rim lighting',
    accent: 'violet',
  },
];

export const FEATURED_VEHICLES = [
  {
    id: 'mahindra-be6',
    slug: 'mahindra-be-6',
    type: 'car',
    manufacturer: 'Mahindra',
    name: 'BE 6 (Sample EV)',
    category: 'Electric SUV-Coupe',
    startingPriceInr: 1890000,
    powertrainSpec: '79 kWh · RWD',
    fuelType: 'Electric',
    segmentCode: 'EV · C-SUV',
    image: '/images/car-ev-suv.jpg',
    imageAlt:
      'Matte-obsidian electric coupe-SUV with sharp C-shaped LED daytime running lights in studio',
    isDemoData: true,
  },
  {
    id: 'bmw-m340i',
    slug: 'bmw-m340i-xdrive',
    type: 'car',
    manufacturer: 'BMW',
    name: 'M340i xDrive (Sample)',
    category: 'Performance Sedan',
    startingPriceInr: 7290000,
    powertrainSpec: '3.0L Inline-6 Turbo',
    fuelType: 'Petrol',
    segmentCode: 'AWD · Sedan',
    image: '/images/car-sports-sedan.jpg',
    imageAlt:
      'Deep sapphire-charcoal four-door luxury sports sedan with twin-LED headlamps in dark studio',
    isDemoData: true,
  },
  {
    id: 'tata-harrier-ev',
    slug: 'tata-harrier-ev',
    type: 'car',
    manufacturer: 'Tata Motors',
    name: 'Harrier EV (Sample)',
    category: 'Flagship SUV',
    startingPriceInr: 2450000,
    powertrainSpec: 'Dual-Motor AWD',
    fuelType: 'Electric',
    segmentCode: 'EV · Mid-SUV',
    image: '/images/car-flagship-suv.jpg',
    imageAlt:
      'Dark obsidian-grey modern SUV with full-width LED light bar on a dark studio floor',
    isDemoData: true,
  },
  {
    id: 're-himalayan-450',
    slug: 'royal-enfield-himalayan-450',
    type: 'bike',
    manufacturer: 'Royal Enfield',
    name: 'Himalayan 450 (Sample)',
    category: 'Adventure Tourer',
    startingPriceInr: 285000,
    powertrainSpec: '452cc Liquid-Cooled',
    fuelType: 'Petrol',
    segmentCode: 'ADV · 450cc',
    image: '/images/bike-adventure.jpg',
    imageAlt:
      'Matte gunmetal-black adventure touring motorcycle with spoked wheels and tall rally windscreen',
    isDemoData: true,
  },
  {
    id: 'ultraviolette-f77',
    slug: 'ultraviolette-f77-mach-2',
    type: 'bike',
    manufacturer: 'Ultraviolette',
    name: 'F77 Mach 2 (Sample)',
    category: 'Electric Sportbike',
    startingPriceInr: 299000,
    powertrainSpec: '10.3 kWh · 30 kW',
    fuelType: 'Electric',
    segmentCode: 'EV · Sport',
    image: '/images/bike-electric-sport.jpg',
    imageAlt:
      'Stealth matte-black carbon aero-faired electric sportbike with subtle blue LED accent',
    isDemoData: true,
  },
  {
    id: 'ktm-duke-390',
    slug: 'ktm-390-duke',
    type: 'bike',
    manufacturer: 'KTM',
    name: '390 Duke (Sample)',
    category: 'Streetfighter',
    startingPriceInr: 313000,
    powertrainSpec: '398.6cc Single',
    fuelType: 'Petrol',
    segmentCode: 'Naked · 400cc',
    image: '/images/bike-streetfighter.jpg',
    imageAlt:
      'Charcoal and titanium naked streetfighter motorcycle with exposed trellis frame in dark studio',
    isDemoData: true,
  },
];

export const TRENDING_VEHICLES = [
  {
    id: 'mahindra-be6',
    slug: 'mahindra-be-6',
    rank: 1,
    type: 'car',
    manufacturer: 'Mahindra',
    name: 'BE 6 Electric Coupe',
    startingPriceInr: 1890000,
    image: '/images/car-ev-suv.jpg',
    imageAlt: 'Mahindra BE 6 style electric SUV-coupe studio view',
  },
  {
    id: 're-himalayan-450',
    slug: 'royal-enfield-himalayan-450',
    rank: 2,
    type: 'bike',
    manufacturer: 'Royal Enfield',
    name: 'Himalayan 450',
    startingPriceInr: 285000,
    image: '/images/bike-adventure.jpg',
    imageAlt: 'Adventure touring motorcycle studio view',
  },
  {
    id: 'audi-rs-etron-gt',
    slug: 'audi-rs-e-tron-gt',
    rank: 3,
    type: 'car',
    manufacturer: 'Audi',
    name: 'RS e-tron GT',
    startingPriceInr: 19500000,
    image: '/images/car-electric-gt.jpg',
    imageAlt: 'Deep graphite four-door electric grand tourer sedan in studio',
  },
  {
    id: 'ultraviolette-f77',
    slug: 'ultraviolette-f77-mach-2',
    rank: 4,
    type: 'bike',
    manufacturer: 'Ultraviolette',
    name: 'F77 Mach 2 Recon',
    startingPriceInr: 399000,
    image: '/images/bike-electric-sport.jpg',
    imageAlt: 'Stealth electric sportbike studio view',
  },
  {
    id: 'bmw-m340i',
    slug: 'bmw-m340i-xdrive',
    rank: 5,
    type: 'car',
    manufacturer: 'BMW',
    name: 'M340i xDrive',
    startingPriceInr: 7290000,
    image: '/images/car-sports-sedan.jpg',
    imageAlt: 'Dark luxury performance sports sedan studio view',
  },
  {
    id: 'ktm-duke-390',
    slug: 'ktm-390-duke',
    rank: 6,
    type: 'bike',
    manufacturer: 'KTM',
    name: '390 Duke Gen-3',
    startingPriceInr: 313000,
    image: '/images/bike-streetfighter.jpg',
    imageAlt: 'Naked streetfighter performance motorcycle studio view',
  },
];

export const COMPARE_PREVIEW = {
  vehicles: [
    {
      id: 'bmw-m340i',
      manufacturer: 'BMW',
      name: 'M340i xDrive',
      tag: 'ICE Benchmark',
      image: '/images/car-sports-sedan.jpg',
      imageAlt: 'BMW M340i style dark performance sedan preview',
    },
    {
      id: 'taycan-gt',
      manufacturer: 'Porsche',
      name: 'Taycan 4S',
      tag: 'Electric GT',
      image: '/images/car-electric-gt.jpg',
      imageAlt: 'Electric grand tourer coupe-sedan comparison preview',
    },
  ],
  categories: [
    {
      category: 'Price',
      metric: 'Est. Ex-Showroom (Sample)',
      leftValue: '₹72.90 Lakh',
      rightValue: '₹1.89 Cr',
    },
    {
      category: 'Engine / Powertrain',
      metric: 'Architecture',
      leftValue: '3.0L TwinPower I6',
      rightValue: 'Dual-Motor 800V EV',
    },
    {
      category: 'Performance',
      metric: '0–100 km/h (Sample)',
      leftValue: '4.4s · 374 hp',
      rightValue: '3.7s · 544 hp',
    },
  ],
};

export const HOME_TOOLS = [
  {
    id: 'emi-calculator',
    iconName: 'Calculator',
    title: 'EMI Calculator',
    description:
      'Calibrate down payment, interest rate, and tenure in INR to estimate realistic monthly vehicle ownership commitments.',
    ctaLabel: 'Open Calculator',
    to: ROUTES.TOOLS,
    badge: 'INR Finance',
  },
  {
    id: 'vehicle-comparison',
    iconName: 'GitCompareArrows',
    title: 'Vehicle Comparison',
    description:
      'Line up cars or motorcycles side by side to isolate drivetrain, safety tech, dimensions, and value deltas.',
    ctaLabel: 'Launch Compare',
    to: ROUTES.COMPARE,
    badge: 'Spec Matrix',
  },
  {
    id: 'vehicle-finder',
    iconName: 'Compass',
    title: 'Vehicle Finder',
    description:
      'Narrow down the ideal machine for Indian city commutes, highway touring, and family utility with guided discovery.',
    ctaLabel: 'Find Your Match',
    to: ROUTES.ADVISOR,
    badge: 'Guided Match',
  },
];
