export const INITIAL_ADVISOR_PROMPTS = [
  'Suggest a comfortable SUV under ₹15 lakh for my family.',
  'I need a fuel-efficient bike for daily office commuting.',
  'Recommend an electric scooter for city travel.',
  'I want a powerful motorcycle for long-distance touring.',
  'Compare practical cars for a family of five.',
  'I have ₹20,000 monthly EMI capacity. What cars should I consider?',
];

export const FOLLOW_UP_PROMPTS = [
  'Show me more affordable options.',
  'What if I prefer an electric vehicle?',
  'Which option is better for highway use?',
  'Compare the recommended vehicles.',
  'Show me alternatives with lower maintenance requirements.',
];

export const GUIDED_VEHICLE_TYPES = [
  { value: 'any', label: 'No preference' },
  { value: 'car', label: 'Car' },
  { value: 'bike', label: 'Motorcycle' },
];

export const GUIDED_USAGE_OPTIONS = [
  { value: '', label: 'Any usage' },
  { value: 'daily-commute', label: 'Daily commute' },
  { value: 'family', label: 'Family travel' },
  { value: 'touring', label: 'Long-distance touring' },
  { value: 'city', label: 'City driving' },
  { value: 'performance', label: 'Performance' },
  { value: 'mixed', label: 'Mixed usage' },
];

export const GUIDED_FUEL_OPTIONS = [
  { value: 'any', label: 'No preference' },
  { value: 'Petrol', label: 'Petrol' },
  { value: 'Diesel', label: 'Diesel' },
  { value: 'CNG', label: 'CNG' },
  { value: 'Electric', label: 'Electric' },
  { value: 'Hybrid', label: 'Hybrid' },
];

export const GUIDED_PRIORITIES = [
  { value: 'mileage', label: 'Mileage / Efficiency' },
  { value: 'comfort', label: 'Comfort' },
  { value: 'performance', label: 'Performance' },
  { value: 'safety', label: 'Safety' },
  { value: 'technology', label: 'Technology' },
  { value: 'low-maintenance', label: 'Low Maintenance' },
  { value: 'range', label: 'Range' },
];
