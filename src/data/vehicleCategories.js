/**
 * Filter taxonomy, preset price brackets, and sorting definitions
 * for Cars and Motorcycles discovery modules.
 */

export const CAR_BODY_TYPES = [
  'SUV',
  'Sedan',
  'Hatchback',
  'Coupe',
  'MPV',
];

export const CAR_FUEL_TYPES = [
  'Petrol',
  'Diesel',
  'Electric',
  'Hybrid',
  'CNG',
];

export const CAR_TRANSMISSIONS = [
  'Manual',
  'Automatic',
  'DCT',
  'CVT',
];

export const CAR_SEATING_OPTIONS = [
  { label: '2', value: '2' },
  { label: '4', value: '4' },
  { label: '5', value: '5' },
  { label: '6', value: '6' },
  { label: '7+', value: '7+' },
];

export const CAR_PRICE_PRESETS = [
  { id: 'under-10l', label: 'Under ₹10 Lakh', min: 0, max: 1000000 },
  { id: '10l-20l', label: '₹10 – 20 Lakh', min: 1000000, max: 2000000 },
  { id: '20l-40l', label: '₹20 – 40 Lakh', min: 2000000, max: 4000000 },
  { id: '40l-80l', label: '₹40 – 80 Lakh', min: 4000000, max: 8000000 },
  { id: 'above-80l', label: 'Above ₹80 Lakh', min: 8000000, max: null },
];

export const BIKE_TYPES = [
  'Commuter',
  'Street',
  'Sport',
  'Cruiser',
  'Adventure',
  'Touring',
  'Electric',
];

export const BIKE_FUEL_TYPES = [
  'Petrol',
  'Electric',
];

export const BIKE_TRANSMISSIONS = [
  'Manual',
  'Single-Speed Direct',
  'Automatic',
];

export const BIKE_ENGINE_BRACKETS = [
  { id: 'under-125', label: 'Under 125cc' },
  { id: '125-200', label: '125 – 200cc' },
  { id: '200-400', label: '200 – 400cc' },
  { id: '400-650', label: '400 – 650cc' },
  { id: 'above-650', label: 'Above 650cc' },
  { id: 'electric', label: 'Electric' },
];

export const BIKE_PRICE_PRESETS = [
  { id: 'under-1l', label: 'Under ₹1 Lakh', min: 0, max: 100000 },
  { id: '1l-2l', label: '₹1 – 2 Lakh', min: 100000, max: 200000 },
  { id: '2l-5l', label: '₹2 – 5 Lakh', min: 200000, max: 500000 },
  { id: '5l-10l', label: '₹5 – 10 Lakh', min: 500000, max: 1000000 },
  { id: 'above-10l', label: 'Above ₹10 Lakh', min: 1000000, max: null },
];

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended Order' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'latest', label: 'Latest / Recently Added' },
];
