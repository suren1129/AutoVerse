const ALLOWED_VEHICLE_TYPES = new Set(['car', 'bike', 'any', '']);
const ALLOWED_USAGES = new Set([
  'daily-commute',
  'family',
  'touring',
  'city',
  'performance',
  'mixed',
  '',
]);
const ALLOWED_FUELS = new Set([
  'Petrol',
  'Diesel',
  'CNG',
  'Electric',
  'Hybrid',
  'any',
  '',
]);
const ALLOWED_PRIORITIES = new Set([
  'mileage',
  'comfort',
  'performance',
  'safety',
  'technology',
  'low-maintenance',
  'range',
]);

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_TEXT_LENGTH = 1500;
const MAX_NOTES_LENGTH = 400;
const MAX_BUDGET_INR = 500_000_000;

function stripControlChars(str) {
  return Array.from(str, (ch) => {
    const code = ch.charCodeAt(0);
    return code < 32 || code === 127 ? ' ' : ch;
  })
    .join('')
    .trim();
}

/**
 * Validates and normalizes incoming POST /api/advisor/chat payloads.
 * Deliberately ignores any client-supplied vehicle dataset so the server
 * always grounds recommendations against its own trusted catalog.
 */
export function validateAdvisorRequest(body) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      isValid: false,
      errors: ['Request body must be a JSON object.'],
    };
  }

  // 1. User message
  if (typeof body.message !== 'string') {
    errors.push('Message must be a non-empty string.');
  } else {
    const cleanedMessage = stripControlChars(body.message);
    if (!cleanedMessage) {
      errors.push('Message cannot be empty.');
    } else if (cleanedMessage.length > MAX_MESSAGE_LENGTH) {
      errors.push(
        `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
      );
    }
  }

  // 2. Conversation history
  const sanitizedHistory = [];
  if (body.history !== undefined) {
    if (!Array.isArray(body.history)) {
      errors.push('History must be an array.');
    } else if (body.history.length > MAX_HISTORY_ITEMS) {
      errors.push(
        `History cannot exceed ${MAX_HISTORY_ITEMS} messages.`
      );
    } else {
      for (let i = 0; i < body.history.length; i += 1) {
        const entry = body.history[i];
        if (
          !entry ||
          typeof entry !== 'object' ||
          (entry.role !== 'user' && entry.role !== 'assistant') ||
          typeof entry.content !== 'string'
        ) {
          errors.push(`History item at index ${i} is invalid.`);
          break;
        }
        const cleaned = stripControlChars(entry.content);
        if (cleaned.length > MAX_HISTORY_TEXT_LENGTH) {
          errors.push(
            `History message at index ${i} exceeds ${MAX_HISTORY_TEXT_LENGTH} characters.`
          );
          break;
        }
        if (cleaned) {
          sanitizedHistory.push({
            role: entry.role,
            content: cleaned,
          });
        }
      }
    }
  }

  // 3. Optional guided preferences
  const rawPrefs = body.preferences ?? {};
  const sanitizedPreferences = {
    vehicleType: '',
    minBudget: null,
    maxBudget: null,
    usage: '',
    fuelPreference: '',
    priorities: [],
    additionalNotes: '',
  };

  if (
    body.preferences !== undefined &&
    (typeof rawPrefs !== 'object' || rawPrefs === null || Array.isArray(rawPrefs))
  ) {
    errors.push('Preferences must be an object.');
  } else {
    if (rawPrefs.vehicleType !== undefined) {
      if (
        typeof rawPrefs.vehicleType !== 'string' ||
        !ALLOWED_VEHICLE_TYPES.has(rawPrefs.vehicleType)
      ) {
        errors.push('Invalid vehicleType preference.');
      } else {
        sanitizedPreferences.vehicleType = rawPrefs.vehicleType;
      }
    }

    const parseBudget = (val, label) => {
      if (val === undefined || val === null || val === '') return null;
      const num = Number(val);
      if (!Number.isFinite(num) || num < 0 || num > MAX_BUDGET_INR) {
        errors.push(`${label} must be a valid non-negative INR amount.`);
        return null;
      }
      return num;
    };

    sanitizedPreferences.minBudget = parseBudget(rawPrefs.minBudget, 'minBudget');
    sanitizedPreferences.maxBudget = parseBudget(rawPrefs.maxBudget, 'maxBudget');

    if (
      sanitizedPreferences.minBudget !== null &&
      sanitizedPreferences.maxBudget !== null &&
      sanitizedPreferences.minBudget > sanitizedPreferences.maxBudget
    ) {
      errors.push('minBudget cannot exceed maxBudget.');
    }

    if (rawPrefs.usage !== undefined) {
      if (
        typeof rawPrefs.usage !== 'string' ||
        !ALLOWED_USAGES.has(rawPrefs.usage)
      ) {
        errors.push('Invalid usage preference.');
      } else {
        sanitizedPreferences.usage = rawPrefs.usage;
      }
    }

    if (rawPrefs.fuelPreference !== undefined) {
      if (
        typeof rawPrefs.fuelPreference !== 'string' ||
        !ALLOWED_FUELS.has(rawPrefs.fuelPreference)
      ) {
        errors.push('Invalid fuelPreference.');
      } else {
        sanitizedPreferences.fuelPreference = rawPrefs.fuelPreference;
      }
    }

    if (rawPrefs.priorities !== undefined) {
      if (!Array.isArray(rawPrefs.priorities)) {
        errors.push('Priorities must be an array.');
      } else {
        const invalidPriority = rawPrefs.priorities.find(
          (p) => typeof p !== 'string' || !ALLOWED_PRIORITIES.has(p)
        );
        if (invalidPriority !== undefined) {
          errors.push(`Unsupported priority value: ${String(invalidPriority)}.`);
        } else {
          sanitizedPreferences.priorities = Array.from(
            new Set(rawPrefs.priorities)
          );
        }
      }
    }

    if (rawPrefs.additionalNotes !== undefined) {
      if (typeof rawPrefs.additionalNotes !== 'string') {
        errors.push('additionalNotes must be a string.');
      } else {
        const notes = stripControlChars(rawPrefs.additionalNotes);
        if (notes.length > MAX_NOTES_LENGTH) {
          errors.push(
            `additionalNotes cannot exceed ${MAX_NOTES_LENGTH} characters.`
          );
        } else {
          sanitizedPreferences.additionalNotes = notes;
        }
      }
    }
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      errors,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: {
      message: stripControlChars(body.message),
      history: sanitizedHistory,
      preferences: sanitizedPreferences,
    },
  };
}
