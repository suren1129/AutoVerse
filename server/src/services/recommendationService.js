import {
  formatIndianCurrency,
  getTrustedCatalog,
  loadActiveTrustedCatalog,
  toCompactGroundingVehicle,
} from './datasetService.js';

const USAGE_KEYWORDS = {
  'daily-commute': ['commute', 'office', 'daily', 'mileage', 'efficient', 'city'],
  family: ['family', 'parents', 'kids', '5 seater', 'five', '7 seater', 'seven', 'spacious', 'mpv'],
  touring: ['touring', 'highway', 'long distance', 'trip', 'ladakh', 'adventure', 'cruiser'],
  city: ['city', 'urban', 'traffic', 'compact', 'scooter'],
  performance: ['performance', 'fast', 'power', 'sport', 'track', 'quick', 'turbo', 'supersport'],
};

/**
 * Extracts structured buyer constraints from natural-language message + history
 * combined with optional guided preferences.
 */
export function extractBuyerIntent(message, history = [], preferences = {}) {
  const combinedText = [
    ...history.filter((h) => h.role === 'user').map((h) => h.content),
    message,
    preferences.additionalNotes || '',
  ]
    .join(' ')
    .toLowerCase();

  const currentMsgLower = `${message} ${preferences.additionalNotes || ''}`.toLowerCase();

  // 1. Vehicle Type (explicit preference > current message > history)
  let vehicleType =
    preferences.vehicleType && preferences.vehicleType !== 'any'
      ? preferences.vehicleType
      : null;

  const detectType = (text) => {
    const wantsBike =
      /\b(bike|bikes|motorcycle|motorcycles|scooter|scooters|two-wheeler|two wheeler|commuter bike|cruiser|sportbike)\b/.test(
        text
      );
    const wantsCar =
      /\b(car|cars|suv|suvs|sedan|sedans|hatchback|hatchbacks|mpv|coupe|four-wheeler|four wheeler|family of)\b/.test(
        text
      );
    if (wantsBike && !wantsCar) return 'bike';
    if (wantsCar && !wantsBike) return 'car';
    return null;
  };

  if (!vehicleType) {
    vehicleType = detectType(currentMsgLower) ?? detectType(combinedText);
  }

  // 2. Budget extraction (explicit guided maxBudget > NL Lakh/Crore > EMI inference)
  let minBudget = preferences.minBudget ?? null;
  let maxBudget = preferences.maxBudget ?? null;
  let emiBudgetNote = null;

  if (maxBudget === null) {
    // Match "under 15 lakh", "below ₹10L", "within 2.5 lakh", "under 1.5 crore", "budget 20 lakh"
    const lakhMatch = currentMsgLower.match(
      /(?:under|below|within|upto|up to|max|around|budget(?:\s+of)?)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|l)\b/i
    );
    const croreMatch = currentMsgLower.match(
      /(?:under|below|within|upto|up to|max|around|budget(?:\s+of)?)\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:crore|crores|cr)\b/i
    );
    const genericLakh = currentMsgLower.match(/₹?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac)\b/i);

    if (croreMatch) {
      maxBudget = Math.round(Number(croreMatch[1]) * 10_000_000);
    } else if (lakhMatch) {
      maxBudget = Math.round(Number(lakhMatch[1]) * 100_000);
    } else if (genericLakh && !/emi/i.test(currentMsgLower)) {
      maxBudget = Math.round(Number(genericLakh[1]) * 100_000);
    }
  }

  // Handle monthly EMI capacity queries like "₹20,000 monthly EMI"
  if (maxBudget === null) {
    const emiMatch = currentMsgLower.match(
      /₹?\s*(\d[\d,]*)\s*(?:monthly\s*)?emi\b|emi\s*(?:capacity|budget|of)?\s*₹?\s*(\d[\d,]*)/i
    );
    if (emiMatch) {
      const rawEmi = Number((emiMatch[1] || emiMatch[2]).replace(/,/g, ''));
      if (Number.isFinite(rawEmi) && rawEmi > 0) {
        // Indicative 5-year 9% p.a. reducing-balance loan + ~20% down payment estimate
        const r = 9 / 12 / 100;
        const n = 60;
        const factor = Math.pow(1 + r, n);
        const approxLoan = (rawEmi * (factor - 1)) / (r * factor);
        maxBudget = Math.round(approxLoan / 0.8);
        emiBudgetNote = `Interpreted ₹${rawEmi.toLocaleString('en-IN')}/month EMI capacity as an indicative vehicle budget up to ~${formatIndianCurrency(maxBudget)} (assuming 5 yrs @ ~9% p.a. and ~20% down payment; actual loan terms depend on your lender).`;
      }
    }
  }

  // 3. Fuel preference
  let fuelPreference =
    preferences.fuelPreference && preferences.fuelPreference !== 'any'
      ? preferences.fuelPreference
      : null;

  if (!fuelPreference) {
    if (/\b(electric|ev|evs|battery)\b/.test(currentMsgLower)) {
      fuelPreference = 'Electric';
    } else if (/\bcng\b/.test(currentMsgLower)) {
      fuelPreference = 'CNG';
    } else if (/\bhybrid\b/.test(currentMsgLower)) {
      fuelPreference = 'Hybrid';
    } else if (/\bdiesel\b/.test(currentMsgLower)) {
      fuelPreference = 'Diesel';
    } else if (/\bpetrol\b/.test(currentMsgLower)) {
      fuelPreference = 'Petrol';
    }
  }

  // 4. Usage & Priorities
  let usage = preferences.usage || '';
  if (!usage) {
    for (const [key, terms] of Object.entries(USAGE_KEYWORDS)) {
      if (terms.some((term) => currentMsgLower.includes(term))) {
        usage = key;
        break;
      }
    }
  }

  const priorities = new Set(preferences.priorities ?? []);
  if (/\b(mileage|fuel-efficient|fuel efficient|economy)\b/.test(combinedText)) {
    priorities.add('mileage');
  }
  if (/\b(comfort|comfortable|spacious|family)\b/.test(combinedText)) {
    priorities.add('comfort');
  }
  if (/\b(powerful|power|performance|fast|sport)\b/.test(combinedText)) {
    priorities.add('performance');
  }
  if (/\b(range|long range)\b/.test(combinedText)) {
    priorities.add('range');
  }
  if (/\b(low maintenance|reliable|affordable|budget)\b/.test(combinedText)) {
    priorities.add('low-maintenance');
  }

  const wantsSuv = /\bsuv\b/.test(currentMsgLower);
  const wantsSedan = /\bsedan\b/.test(currentMsgLower);
  const wantsHatchback = /\bhatchback\b/.test(currentMsgLower);
  const wantsScooter = /\bscooter\b/.test(currentMsgLower);
  const wantsFivePlusSeats = /\b(family of five|5 seater|five|6 seater|7 seater)\b/.test(
    currentMsgLower
  );

  const isBroadQuery =
    !vehicleType &&
    maxBudget === null &&
    !fuelPreference &&
    !usage &&
    priorities.size === 0 &&
    !/\bcompare|vs|versus|between\b/i.test(currentMsgLower) &&
    message.trim().split(/\s+/).length < 5;

  return {
    vehicleType,
    minBudget,
    maxBudget,
    emiBudgetNote,
    fuelPreference,
    usage,
    priorities: Array.from(priorities),
    rawMessageLower: currentMsgLower,
    bodyHint: wantsSuv
      ? 'SUV'
      : wantsSedan
        ? 'Sedan'
        : wantsHatchback
          ? 'Hatchback'
          : wantsScooter
            ? 'Electric'
            : null,
    minSeats: wantsFivePlusSeats ? 5 : null,
    isBroadQuery,
  };
}

function assignCategoryLabel(vehicle, intent) {
  if (vehicle.fuelType === 'Electric') return 'Best electric fit';
  if (intent.usage === 'touring' || vehicle.category === 'Adventure' || vehicle.category === 'Touring') {
    return 'Best touring fit';
  }
  if (
    intent.usage === 'family' ||
    vehicle.category === 'MPV' ||
    (vehicle.seatingCapacity && vehicle.seatingCapacity >= 6)
  ) {
    return 'Best family fit';
  }
  if (
    intent.usage === 'performance' ||
    intent.priorities.includes('performance') ||
    vehicle.category === 'Sport' ||
    vehicle.category === 'Coupe'
  ) {
    return 'Best performance fit';
  }
  if (
    intent.usage === 'daily-commute' ||
    intent.priorities.includes('mileage') ||
    vehicle.category === 'Commuter' ||
    vehicle.category === 'Hatchback'
  ) {
    return 'Best daily commuter fit';
  }
  return 'Best budget fit';
}

function scoreVehicleForIntent(vehicle, intent) {
  let score = 50; // Base compatibility when passing hard filters
  const reasons = [];

  if (intent.rawMessageLower) {
    const modelLower = String(vehicle.model || '').toLowerCase();
    const nameLower = String(vehicle.name || '').toLowerCase();
    const mfgLower = String(vehicle.manufacturer || '').toLowerCase();
    const tokens = modelLower.split(/\s+/).filter((t) => t.length >= 2);
    const matchesModel =
      (modelLower && intent.rawMessageLower.includes(modelLower)) ||
      (nameLower && intent.rawMessageLower.includes(nameLower)) ||
      tokens.some((tok) =>
        new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(
          intent.rawMessageLower
        )
      );

    if (matchesModel) {
      score += 35;
      reasons.unshift('Directly referenced in your comparison or query');
    } else if (mfgLower && intent.rawMessageLower.includes(mfgLower)) {
      score += 12;
    }
  }

  if (intent.maxBudget !== null) {
    const headroomRatio = (intent.maxBudget - vehicle.price) / intent.maxBudget;
    score += Math.round(Math.min(18, Math.max(4, headroomRatio * 20)));
    reasons.push(
      `Fits within your stated budget ceiling (${formatIndianCurrency(vehicle.price)} ex-showroom sample)`
    );
  } else {
    reasons.push(
      `Sample starting price of ${formatIndianCurrency(vehicle.price)} ex-showroom`
    );
  }

  if (intent.fuelPreference) {
    score += 15;
    reasons.push(`Matches your ${vehicle.fuelType} powertrain preference`);
  }

  if (intent.bodyHint && vehicle.category === intent.bodyHint) {
    score += 14;
    reasons.push(`Matches requested ${vehicle.category} configuration`);
  }

  if (intent.usage === 'family') {
    if (vehicle.category === 'SUV' || vehicle.category === 'MPV') score += 12;
    if (vehicle.seatingCapacity >= 5) {
      score += 6;
      reasons.push(`Configured with ${vehicle.seatingCapacity}-seat cabin layout`);
    }
  } else if (intent.usage === 'touring') {
    if (['Adventure', 'Touring', 'Cruiser', 'SUV', 'MPV'].includes(vehicle.category)) {
      score += 15;
      reasons.push(`Suited for highway/touring duty (${vehicle.category})`);
    }
  } else if (intent.usage === 'daily-commute' || intent.usage === 'city') {
    if (
      ['Commuter', 'Street', 'Electric', 'Hatchback', 'SUV'].includes(vehicle.category)
    ) {
      score += 12;
      reasons.push(`Practical for urban commuting (${vehicle.category})`);
    }
  } else if (intent.usage === 'performance') {
    if (['Sport', 'Street', 'Coupe', 'Sedan'].includes(vehicle.category)) {
      score += 14;
      reasons.push(`Focused on performance orientation (${vehicle.category})`);
    }
  }

  if (intent.priorities.includes('mileage') || intent.priorities.includes('low-maintenance')) {
    if (vehicle.specifications?.mileageOrRange) {
      score += 6;
      reasons.push(`Listed efficiency/range: ${vehicle.specifications.mileageOrRange}`);
    }
  }

  if (intent.priorities.includes('performance') && vehicle.specifications?.maxPower) {
    score += 6;
    reasons.push(`Stated output: ${vehicle.specifications.maxPower}`);
  }

  const boundedScore = Math.min(98, Math.max(52, score));

  return {
    vehicle,
    score: boundedScore,
    categoryLabel: assignCategoryLabel(vehicle, intent),
    reason: reasons.slice(0, 3).join('. ') + '.',
  };
}

/**
 * Filters the trusted dataset with hard constraints and returns ranked eligible
 * candidates for AI grounding and deterministic fallback.
 */
export function getGroundedCandidates(
  message,
  history = [],
  preferences = {},
  { catalog = getTrustedCatalog(), catalogSource = 'local-fallback' } = {}
) {
  const intent = extractBuyerIntent(message, history, preferences);

  const eligible = catalog.filter((vehicle) => {
    if (intent.vehicleType && vehicle.vehicleType !== intent.vehicleType) {
      return false;
    }

    if (intent.minBudget !== null && vehicle.price < intent.minBudget) {
      return false;
    }

    if (intent.maxBudget !== null && vehicle.price > intent.maxBudget) {
      return false;
    }

    if (intent.fuelPreference) {
      const fuels = vehicle.fuelOptions?.length
        ? vehicle.fuelOptions
        : [vehicle.fuelType];
      if (!fuels.includes(intent.fuelPreference)) {
        return false;
      }
    }

    if (
      intent.minSeats !== null &&
      vehicle.vehicleType === 'car' &&
      (vehicle.seatingCapacity ?? 0) < intent.minSeats
    ) {
      return false;
    }

    return true;
  });

  const ranked = eligible
    .map((v) => scoreVehicleForIntent(v, intent))
    .sort((a, b) => b.score - a.score);

  return {
    intent,
    catalogSource,
    eligibleVehicles: eligible,
    compactGroundingList: ranked.slice(0, 12).map((entry) =>
      toCompactGroundingVehicle(entry.vehicle)
    ),
    deterministicTop: ranked.slice(0, 4),
  };
}

export async function getGroundedCandidatesAsync(
  message,
  history = [],
  preferences = {},
  options = {}
) {
  const { catalog, catalogSource } = await loadActiveTrustedCatalog(options);
  return getGroundedCandidates(message, history, preferences, {
    catalog,
    catalogSource,
  });
}

/**
 * Validates AI recommendations against the eligible trusted vehicles list.
 * Rejects any unknown/hallucinated slugs or vehicles violating hard constraints.
 */
export function buildGroundedResponse({
  mode,
  aiPayload,
  groundingResult,
}) {
  const { intent, catalogSource, eligibleVehicles, deterministicTop } = groundingResult;
  const eligibleMap = new Map(eligibleVehicles.map((v) => [v.slug, v]));
  const eligibleIdMap = new Map(eligibleVehicles.map((v) => [v.id, v]));

  const verifiedRecommendations = [];
  const seenSlugs = new Set();
  const rejectedIdentifiers = [];

  if (aiPayload && Array.isArray(aiPayload.recommendations)) {
    for (const rec of aiPayload.recommendations) {
      if (!rec || typeof rec !== 'object') continue;
      const key = String(rec.slug || rec.id || '').trim();
      const matched = eligibleMap.get(key) || eligibleIdMap.get(key);

      if (!matched) {
        if (key) rejectedIdentifiers.push(key);
        continue;
      }

      if (seenSlugs.has(matched.slug)) continue;
      seenSlugs.add(matched.slug);

      const deterministicInfo =
        deterministicTop.find((d) => d.vehicle.slug === matched.slug) ||
        scoreVehicleForIntent(matched, intent);

      verifiedRecommendations.push({
        slug: matched.slug,
        id: matched.id,
        vehicleType: matched.vehicleType,
        categoryLabel:
          typeof rec.categoryLabel === 'string' && rec.categoryLabel.trim()
            ? rec.categoryLabel.trim()
            : deterministicInfo.categoryLabel,
        matchReason:
          typeof rec.reason === 'string' && rec.reason.trim()
            ? rec.reason.trim()
            : deterministicInfo.reason,
        compatibilityEstimate: deterministicInfo.score,
        vehicle: matched,
      });
    }
  }

  // If demo mode or AI provider returned 0 valid grounded IDs while eligible vehicles exist, use deterministic top picks
  if (verifiedRecommendations.length === 0 && deterministicTop.length > 0) {
    for (const entry of deterministicTop.slice(0, 3)) {
      verifiedRecommendations.push({
        slug: entry.vehicle.slug,
        id: entry.vehicle.id,
        vehicleType: entry.vehicle.vehicleType,
        categoryLabel: entry.categoryLabel,
        matchReason: entry.reason,
        compatibilityEstimate: entry.score,
        vehicle: entry.vehicle,
      });
    }
  }

  let reply = aiPayload?.reply?.trim() || '';
  if (!reply) {
    if (eligibleVehicles.length === 0) {
      reply =
        'No vehicles in the current AutoVerse demonstration dataset match all of your active constraints (such as budget, category, or fuel type). Try widening your budget or relaxing one preference so I can suggest practical options.';
    } else if (intent.isBroadQuery) {
      reply = `Here are initial options from the AutoVerse demonstration dataset. To tailor these recommendations further, share your target INR budget, preferred body/bike style, or daily driving distance.`;
    } else {
      const prefix = intent.emiBudgetNote ? `${intent.emiBudgetNote} ` : '';
      reply = `${prefix}Based on your stated requirements, here are ${verifiedRecommendations.length} matching vehicle${verifiedRecommendations.length === 1 ? '' : 's'} grounded in the AutoVerse demonstration dataset.`;
    }
  } else if (intent.emiBudgetNote && !reply.includes('EMI')) {
    reply = `${intent.emiBudgetNote}\n\n${reply}`;
  }

  const clarifyingQuestion =
    aiPayload?.clarifyingQuestion?.trim() ||
    (intent.isBroadQuery
      ? 'What is your approximate budget range in INR, and are you leaning toward a car or a motorcycle?'
      : null);

  return {
    mode,
    isDemoFallback: mode !== 'live',
    catalogSource: catalogSource || 'local-fallback',
    reply,
    clarifyingQuestion,
    recommendations: verifiedRecommendations.slice(0, 4),
    appliedConstraints: {
      vehicleType: intent.vehicleType,
      maxBudget: intent.maxBudget,
      minBudget: intent.minBudget,
      fuelPreference: intent.fuelPreference,
      usage: intent.usage || null,
      eligibleCount: eligibleVehicles.length,
    },
    rejectedIdentifiersCount: rejectedIdentifiers.length,
    disclaimer:
      'Recommendations are informational and grounded strictly in AutoVerse demonstration records (which do not cover every model sold in India). Verify official specifications, on-road pricing, and finance terms with authorized dealers.',
  };
}
