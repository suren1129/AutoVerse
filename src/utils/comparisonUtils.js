import { CARS } from '../data/cars.js';
import { BIKES } from '../data/bikes.js';
import { formatINR } from './formatters.js';

export const MISSING_SPEC_LABEL = 'Not specified';

/**
 * Resolves lightweight stored CompareContext snapshots back to full vehicle
 * records from src/data/cars.js or src/data/bikes.js.
 */
export function hydrateComparisonVehicles(compareItems = []) {
  return compareItems.map((item) => {
    const source = item.vehicleType === 'bike' ? BIKES : CARS;
    const match = source.find((v) => v.slug === item.slug);
    return match ?? item;
  });
}

function parseDimensionsTuple(dimString) {
  if (!dimString || typeof dimString !== 'string') {
    return { length: null, width: null, height: null };
  }
  const match = dimString.match(/(\d+)\s*[×x]\s*(\d+)\s*[×x]\s*(\d+)/i);
  if (!match) {
    return { length: null, width: null, height: null };
  }
  return {
    length: `${match[1]} mm`,
    width: `${match[2]} mm`,
    height: `${match[3]} mm`,
  };
}

function normalizeDisplayValue(value) {
  if (value === null || value === undefined || value === '') {
    return MISSING_SPEC_LABEL;
  }
  return String(value);
}

/**
 * Determines whether values across compared vehicles meaningfully differ.
 * Returns false if fewer than 2 vehicles are compared or if all values match.
 */
export function hasRowDifference(values = []) {
  if (values.length < 2) return false;
  const normalized = values.map((v) =>
    String(v ?? MISSING_SPEC_LABEL)
      .trim()
      .toLowerCase()
  );
  return new Set(normalized).size > 1;
}

/**
 * Computes INR pricing analytics across 1–3 compared vehicles.
 */
export function computePriceSummary(vehicles = []) {
  const priced = vehicles.filter(
    (v) => typeof v.price === 'number' && !Number.isNaN(v.price) && v.price > 0
  );

  if (priced.length === 0) {
    return null;
  }

  const prices = priced.map((v) => v.price);
  const lowestPrice = Math.min(...prices);
  const highestPrice = Math.max(...prices);
  const priceGap = highestPrice - lowestPrice;
  const relativeDifferencePercent =
    priced.length >= 2 && lowestPrice > 0
      ? Number((((highestPrice - lowestPrice) / lowestPrice) * 100).toFixed(1))
      : 0;

  const lowestVehicles = priced.filter((v) => v.price === lowestPrice);
  const highestVehicles = priced.filter((v) => v.price === highestPrice);

  return {
    lowestPrice,
    highestPrice,
    priceGap,
    relativeDifferencePercent,
    lowestVehicleNames: lowestVehicles.map((v) => v.name),
    highestVehicleNames: highestVehicles.map((v) => v.name),
    perVehicle: vehicles.map((v) => ({
      slug: v.slug,
      name: v.name,
      manufacturer: v.manufacturer,
      price: v.price,
      deltaFromLowest:
        typeof v.price === 'number' ? v.price - lowestPrice : null,
    })),
  };
}

/**
 * Builds structured specification matrix categories from actual vehicle dataset values.
 * Rows with zero populated values across all compared vehicles are omitted so
 * missing fields are never fabricated.
 */
export function buildComparisonMatrix(vehicles = [], vehicleType = 'car') {
  if (vehicles.length === 0) return [];

  const priceSummary = computePriceSummary(vehicles);
  const lowestPrice = priceSummary?.lowestPrice ?? null;

  const rawCategories =
    vehicleType === 'bike'
      ? [
          {
            id: 'general',
            title: 'General Information',
            rows: [
              {
                key: 'manufacturer',
                label: 'Manufacturer',
                getValue: (v) => v.manufacturer,
              },
              {
                key: 'model',
                label: 'Model',
                getValue: (v) => v.model ?? v.name,
              },
              {
                key: 'category',
                label: 'Bike Category',
                getValue: (v) => v.specifications?.bikeCategory ?? v.category,
              },
              {
                key: 'variant',
                label: 'Variant',
                getValue: (v) => v.variant,
              },
            ],
          },
          {
            id: 'pricing',
            title: 'Pricing (INR · Sample)',
            rows: [
              {
                key: 'price',
                label: 'Starting Ex-Showroom',
                getValue: (v) => formatINR(v.price),
              },
              {
                key: 'price-gap',
                label: 'Difference vs Lowest',
                getValue: (v) => {
                  if (lowestPrice === null || typeof v.price !== 'number') {
                    return null;
                  }
                  const diff = v.price - lowestPrice;
                  return diff === 0
                    ? 'Lowest in selection'
                    : `+${formatINR(diff)}`;
                },
              },
            ],
          },
          {
            id: 'powertrain',
            title: 'Engine & Powertrain',
            rows: [
              {
                key: 'displacement',
                label: 'Engine Displacement',
                getValue: (v) => v.specifications?.displacement,
              },
              {
                key: 'fuelType',
                label: 'Fuel / Powertrain',
                getValue: (v) => v.specifications?.fuelType ?? v.fuelType,
              },
              {
                key: 'engine',
                label: 'Engine / Motor',
                getValue: (v) => v.specifications?.engine,
              },
              {
                key: 'maxPower',
                label: 'Maximum Power',
                getValue: (v) => v.specifications?.maxPower,
              },
              {
                key: 'maxTorque',
                label: 'Maximum Torque',
                getValue: (v) => v.specifications?.maxTorque,
              },
              {
                key: 'transmission',
                label: 'Transmission',
                getValue: (v) => v.specifications?.transmission ?? v.transmission,
              },
              {
                key: 'cooling',
                label: 'Cooling System',
                getValue: (v) => v.specifications?.coolingSystem,
              },
            ],
          },
          {
            id: 'performance',
            title: 'Performance & Efficiency',
            rows: [
              {
                key: 'mileage',
                label: 'Claimed Mileage (Petrol)',
                getValue: (v) =>
                  v.fuelType === 'Electric'
                    ? null
                    : v.specifications?.mileageOrRange,
              },
              {
                key: 'electricRange',
                label: 'Claimed Range (Electric)',
                getValue: (v) =>
                  v.fuelType === 'Electric'
                    ? v.specifications?.mileageOrRange
                    : null,
              },
              {
                key: 'topSpeed',
                label: 'Top Speed',
                getValue: (v) => v.specifications?.topSpeed,
              },
            ],
          },
          {
            id: 'dimensions',
            title: 'Dimensions & Ergonomics',
            rows: [
              {
                key: 'kerbWeight',
                label: 'Kerb Weight',
                getValue: (v) => v.specifications?.kerbWeight,
              },
              {
                key: 'seatHeight',
                label: 'Seat Height',
                getValue: (v) => v.specifications?.seatHeight,
              },
              {
                key: 'groundClearance',
                label: 'Ground Clearance',
                getValue: (v) => v.specifications?.groundClearance,
              },
              {
                key: 'fuelTank',
                label: 'Fuel Tank Capacity',
                getValue: (v) => v.specifications?.fuelTankCapacity,
              },
            ],
          },
          {
            id: 'braking',
            title: 'Braking & Suspension',
            rows: [
              {
                key: 'frontSuspension',
                label: 'Front Suspension',
                getValue: (v) => v.specifications?.frontSuspension,
              },
              {
                key: 'rearSuspension',
                label: 'Rear Suspension',
                getValue: (v) => v.specifications?.rearSuspension,
              },
              {
                key: 'frontBrake',
                label: 'Front Brake',
                getValue: (v) => v.specifications?.frontBrake,
              },
              {
                key: 'rearBrake',
                label: 'Rear Brake',
                getValue: (v) => v.specifications?.rearBrake,
              },
              {
                key: 'abs',
                label: 'ABS Configuration',
                getValue: (v) => v.specifications?.abs,
              },
            ],
          },
        ]
      : [
          {
            id: 'general',
            title: 'General Information',
            rows: [
              {
                key: 'manufacturer',
                label: 'Manufacturer',
                getValue: (v) => v.manufacturer,
              },
              {
                key: 'model',
                label: 'Model',
                getValue: (v) => v.model ?? v.name,
              },
              {
                key: 'bodyType',
                label: 'Body Type',
                getValue: (v) => v.specifications?.bodyType ?? v.category,
              },
              {
                key: 'variant',
                label: 'Variant',
                getValue: (v) => v.variant,
              },
              {
                key: 'seating',
                label: 'Seating Capacity',
                getValue: (v) =>
                  v.specifications?.seatingCapacity ??
                  (v.seatingCapacity ? `${v.seatingCapacity} Seater` : null),
              },
              {
                key: 'doors',
                label: 'Doors',
                getValue: (v) => v.specifications?.doors,
              },
            ],
          },
          {
            id: 'pricing',
            title: 'Pricing (INR · Sample)',
            rows: [
              {
                key: 'price',
                label: 'Starting Ex-Showroom',
                getValue: (v) => formatINR(v.price),
              },
              {
                key: 'price-gap',
                label: 'Difference vs Lowest',
                getValue: (v) => {
                  if (lowestPrice === null || typeof v.price !== 'number') {
                    return null;
                  }
                  const diff = v.price - lowestPrice;
                  return diff === 0
                    ? 'Lowest in selection'
                    : `+${formatINR(diff)}`;
                },
              },
            ],
          },
          {
            id: 'powertrain',
            title: 'Engine & Powertrain',
            rows: [
              {
                key: 'displacement',
                label: 'Engine Displacement',
                getValue: (v) => v.specifications?.displacement,
              },
              {
                key: 'fuelType',
                label: 'Fuel Type',
                getValue: (v) => v.specifications?.fuelType ?? v.fuelType,
              },
              {
                key: 'engine',
                label: 'Engine Configuration',
                getValue: (v) => v.specifications?.engine,
              },
              {
                key: 'maxPower',
                label: 'Maximum Power',
                getValue: (v) => v.specifications?.maxPower,
              },
              {
                key: 'maxTorque',
                label: 'Maximum Torque',
                getValue: (v) => v.specifications?.maxTorque,
              },
              {
                key: 'transmission',
                label: 'Transmission',
                getValue: (v) => v.specifications?.transmission ?? v.transmission,
              },
              {
                key: 'driveType',
                label: 'Drive Type',
                getValue: (v) => v.specifications?.driveType,
              },
            ],
          },
          {
            id: 'performance',
            title: 'Performance & Efficiency',
            rows: [
              {
                key: 'acceleration',
                label: 'Acceleration',
                getValue: (v) => v.specifications?.acceleration,
              },
              {
                key: 'topSpeed',
                label: 'Top Speed',
                getValue: (v) => v.specifications?.topSpeed,
              },
              {
                key: 'mileage',
                label: 'Claimed Mileage (ICE/Hybrid)',
                getValue: (v) =>
                  v.fuelType === 'Electric'
                    ? null
                    : v.specifications?.mileageOrRange,
              },
              {
                key: 'electricRange',
                label: 'Electric Range',
                getValue: (v) =>
                  v.fuelType === 'Electric'
                    ? v.specifications?.mileageOrRange
                    : null,
              },
              {
                key: 'batteryCapacity',
                label: 'Battery Capacity',
                getValue: (v) => v.specifications?.batteryCapacity,
              },
            ],
          },
          {
            id: 'dimensions',
            title: 'Dimensions',
            rows: [
              {
                key: 'length',
                label: 'Length',
                getValue: (v) =>
                  v.specifications?.length ??
                  parseDimensionsTuple(v.specifications?.dimensions).length,
              },
              {
                key: 'width',
                label: 'Width',
                getValue: (v) =>
                  v.specifications?.width ??
                  parseDimensionsTuple(v.specifications?.dimensions).width,
              },
              {
                key: 'height',
                label: 'Height',
                getValue: (v) =>
                  v.specifications?.height ??
                  parseDimensionsTuple(v.specifications?.dimensions).height,
              },
              {
                key: 'wheelbase',
                label: 'Wheelbase',
                getValue: (v) => v.specifications?.wheelbase,
              },
              {
                key: 'groundClearance',
                label: 'Ground Clearance',
                getValue: (v) => v.specifications?.groundClearance,
              },
              {
                key: 'bootCapacity',
                label: 'Boot Capacity',
                getValue: (v) => v.specifications?.bootCapacity,
              },
            ],
          },
          {
            id: 'safety',
            title: 'Safety & Features',
            rows: [
              {
                key: 'airbags',
                label: 'Airbags',
                getValue: (v) => v.specifications?.airbags,
              },
              {
                key: 'abs',
                label: 'ABS',
                getValue: (v) => v.specifications?.abs,
              },
              {
                key: 'stabilityControl',
                label: 'Stability Control',
                getValue: (v) => v.specifications?.stabilityControl,
              },
              {
                key: 'safetyEquipment',
                label: 'Safety Equipment',
                getValue: (v) => v.specifications?.safetyEquipment,
              },
            ],
          },
        ];

  return rawCategories
    .map((category) => {
      const populatedRows = category.rows
        .map((row) => {
          const rawValues = vehicles.map((v) => row.getValue(v));
          const hasAnyData = rawValues.some(
            (val) => val !== null && val !== undefined && val !== ''
          );
          if (!hasAnyData) return null;

          const values = rawValues.map(normalizeDisplayValue);
          return {
            key: row.key,
            label: row.label,
            values,
            isDifferent: hasRowDifference(values),
          };
        })
        .filter(Boolean);

      if (populatedRows.length === 0) return null;

      return {
        id: category.id,
        title: category.title,
        rows: populatedRows,
      };
    })
    .filter(Boolean);
}
