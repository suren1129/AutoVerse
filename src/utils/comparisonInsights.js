import { formatINR } from './formatters.js';

function parseFirstNumber(text, regex) {
  if (!text || typeof text !== 'string') return null;
  const match = text.match(regex);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isNaN(num) ? null : num;
}

function parseHorsepower(powerText) {
  if (!powerText || typeof powerText !== 'string') return null;
  // Avoid comparing approximate range strings ("260–300 bhp") inaccurately or mixing raw kW without unit check
  if (/\d+\s*[–-]\s*\d+/.test(powerText)) return null;
  const bhpMatch = powerText.match(/(\d+(?:\.\d+)?)\s*(?:bhp|hp)\b/i);
  if (bhpMatch) return Number(bhpMatch[1]);
  return null;
}

function parseTorqueNm(torqueText) {
  if (!torqueText || typeof torqueText !== 'string') return null;
  // Skip multi-motor split strings like "188 Nm (Engine) + 206 Nm (Motor)"
  if (torqueText.includes('+')) return null;
  return parseFirstNumber(torqueText, /(\d+(?:\.\d+)?)\s*Nm\b/i);
}

function parseDisplacementCc(vehicle) {
  if (typeof vehicle.displacementCc === 'number') {
    return vehicle.displacementCc;
  }
  const disp = vehicle.specifications?.displacement;
  return parseFirstNumber(disp, /(\d+(?:\.\d+)?)\s*cc\b/i);
}

function parseKerbWeightKg(bike) {
  return parseFirstNumber(
    bike.specifications?.kerbWeight,
    /(\d+(?:\.\d+)?)\s*kg\b/i
  );
}

/**
 * Generates deterministic, objective, data-driven comparison insights from
 * actual dataset fields without subjective judgements or AI calls.
 */
export function generateComparisonInsights(vehicles = []) {
  if (vehicles.length < 2) {
    return [];
  }

  const insights = [];

  // 1. Starting price comparison
  const priced = vehicles.filter((v) => typeof v.price === 'number');
  if (priced.length >= 2) {
    const sortedByPrice = [...priced].sort((a, b) => a.price - b.price);
    const lowest = sortedByPrice[0];
    const highest = sortedByPrice[sortedByPrice.length - 1];
    if (highest.price > lowest.price) {
      insights.push({
        id: 'insight-price',
        axis: 'Starting Price',
        title: `${lowest.name} has a lower stated starting price`,
        detail: `Listed at ${formatINR(lowest.price)} vs ${formatINR(highest.price)} for ${highest.name}—a stated gap of ${formatINR(highest.price - lowest.price)} (sample ex-showroom).`,
      });
    }
  }

  // 2. Maximum power (for vehicles with comparable hp/bhp figures)
  const powered = vehicles
    .map((v) => ({ vehicle: v, hp: parseHorsepower(v.specifications?.maxPower) }))
    .filter((entry) => entry.hp !== null);

  if (powered.length >= 2) {
    const sorted = [...powered].sort((a, b) => b.hp - a.hp);
    const top = sorted[0];
    const runnerUp = sorted[1];
    if (top.hp > runnerUp.hp) {
      insights.push({
        id: 'insight-power',
        axis: 'Maximum Power',
        title: `${top.vehicle.name} has a higher stated maximum power`,
        detail: `Rated at ${top.hp} hp/bhp (sample) compared with ${runnerUp.hp} hp/bhp on ${runnerUp.vehicle.name}.`,
      });
    }
  }

  // 3. Maximum torque (Nm)
  const torqued = vehicles
    .map((v) => ({ vehicle: v, nm: parseTorqueNm(v.specifications?.maxTorque) }))
    .filter((entry) => entry.nm !== null);

  if (torqued.length >= 2) {
    const sorted = [...torqued].sort((a, b) => b.nm - a.nm);
    const top = sorted[0];
    const lowest = sorted[sorted.length - 1];
    if (top.nm > lowest.nm) {
      insights.push({
        id: 'insight-torque',
        axis: 'Maximum Torque',
        title: `${top.vehicle.name} produces higher stated peak torque`,
        detail: `Stated at ${top.nm} Nm vs ${lowest.nm} Nm for ${lowest.vehicle.name}.`,
      });
    }
  }

  // 4. Engine displacement (for ICE vehicles with cc values)
  const displaced = vehicles
    .map((v) => ({ vehicle: v, cc: parseDisplacementCc(v) }))
    .filter((entry) => entry.cc !== null && entry.cc > 0);

  if (displaced.length >= 2) {
    const sorted = [...displaced].sort((a, b) => b.cc - a.cc);
    const top = sorted[0];
    const smallest = sorted[sorted.length - 1];
    if (top.cc > smallest.cc) {
      insights.push({
        id: 'insight-displacement',
        axis: 'Engine Displacement',
        title: `${top.vehicle.name} has a larger stated engine displacement`,
        detail: `${top.cc} cc compared with ${smallest.cc} cc on ${smallest.vehicle.name}.`,
      });
    }
  }

  // 5. Seating capacity (Cars)
  const seated = vehicles.filter((v) => typeof v.seatingCapacity === 'number');
  if (seated.length >= 2) {
    const sorted = [...seated].sort(
      (a, b) => b.seatingCapacity - a.seatingCapacity
    );
    const top = sorted[0];
    const lowest = sorted[sorted.length - 1];
    if (top.seatingCapacity > lowest.seatingCapacity) {
      insights.push({
        id: 'insight-seating',
        axis: 'Seating Capacity',
        title: `${top.name} accommodates more occupants`,
        detail: `Configured for ${top.seatingCapacity} occupants vs ${lowest.seatingCapacity} in ${lowest.name}.`,
      });
    }
  }

  // 6. Kerb weight (Motorcycles)
  const weighed = vehicles
    .map((v) => ({ vehicle: v, kg: parseKerbWeightKg(v) }))
    .filter((entry) => entry.kg !== null);

  if (weighed.length >= 2) {
    const sorted = [...weighed].sort((a, b) => a.kg - b.kg);
    const lightest = sorted[0];
    const heaviest = sorted[sorted.length - 1];
    if (heaviest.kg > lightest.kg) {
      insights.push({
        id: 'insight-weight',
        axis: 'Kerb Weight',
        title: `${lightest.vehicle.name} has a lower stated kerb weight`,
        detail: `Listed at ${lightest.kg} kg vs ${heaviest.kg} kg for ${heaviest.vehicle.name} (a ${(heaviest.kg - lightest.kg).toFixed(1).replace(/\.0$/, '')} kg difference).`,
      });
    }
  }

  // 7. Powertrain diversity note if fuel types differ
  const fuels = new Set(vehicles.map((v) => v.fuelType).filter(Boolean));
  if (fuels.size > 1) {
    insights.push({
      id: 'insight-fuel',
      axis: 'Powertrain Architecture',
      title: 'Selection spans multiple powertrain technologies',
      detail: `Comparing ${Array.from(fuels).join(', ')} architectures—consider charging/refueling access and running patterns alongside raw specs.`,
    });
  }

  return insights;
}
