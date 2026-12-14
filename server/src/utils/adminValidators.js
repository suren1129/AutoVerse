const ALLOWED_STATUSES = new Set(['draft', 'published', 'archived']);
const ALLOWED_VEHICLE_TYPES = new Set(['car', 'bike']);
const ALLOWED_CAMPAIGN_TYPES = new Set(['transactional', 'marketing']);
const ALLOWED_TEMPLATE_KEYS = new Set([
  'welcome',
  'new_vehicle',
  'new_feature',
  'platform_update',
  'account_notification',
]);
const ALLOWED_AUDIENCES = new Set([
  'opted_in_all',
  'topic_subscribers',
  'individual',
]);
const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const ALLOWED_AUDIO_MIME = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
]);
const ALLOWED_SOUND_PREVIEW_KEYS = new Set([
  'engineIgnition',
  'engineIdle',
  'engineAcceleration',
  'motorcycleEngine',
  'exhaustNote',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

export function slugifyText(input) {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function toSafeStringArray(input, maxItems = 25, maxItemLen = 60) {
  if (!Array.isArray(input)) return [];
  const clean = [];
  for (const raw of input.slice(0, maxItems)) {
    const val = String(raw || '').trim().slice(0, maxItemLen);
    if (val && !clean.includes(val)) clean.push(val);
  }
  return clean;
}

function isSafeAudioUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/audio/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSoundPreviews(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean = {};
  for (const key of ALLOWED_SOUND_PREVIEW_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
    const rawVal = raw[key];
    if (rawVal === null || rawVal === '') continue;
    const url = String(rawVal).trim().slice(0, 600);
    if (url && isSafeAudioUrl(url)) {
      clean[key] = url;
    }
  }
  return clean;
}

function sanitizeSpecObject(rawSpecs) {
  if (!rawSpecs || typeof rawSpecs !== 'object' || Array.isArray(rawSpecs)) {
    return {};
  }
  const clean = {};
  for (const [k, v] of Object.entries(rawSpecs).slice(0, 40)) {
    const key = String(k || '').trim().slice(0, 60);
    if (!key) continue;
    if (key === 'soundPreviews') {
      const sanitizedSounds = sanitizeSoundPreviews(v);
      if (Object.keys(sanitizedSounds).length > 0) {
        clean.soundPreviews = sanitizedSounds;
      }
      continue;
    }
    const val =
      v === null || v === undefined ? '' : String(v).trim().slice(0, 240);
    if (val) clean[key] = val;
  }
  return clean;
}

function isSafeImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateVehiclePayload(body, { isPartial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { isValid: false, errors: ['Vehicle payload must be a JSON object.'] };
  }

  const errors = [];
  const data = {};

  if (!isPartial || body.name !== undefined) {
    const name = String(body.name || '').trim();
    if (!name || name.length > 140) {
      errors.push('Vehicle name is required (max 140 characters).');
    } else {
      data.name = name;
    }
  }

  if (!isPartial || body.slug !== undefined) {
    const rawSlug = body.slug || body.name;
    const slug = slugifyText(rawSlug);
    if (!slug) {
      errors.push('A valid URL slug is required.');
    } else {
      data.slug = slug;
    }
  }

  if (!isPartial || body.manufacturerId !== undefined || body.manufacturer_id !== undefined) {
    const mfgId = String(body.manufacturerId ?? body.manufacturer_id ?? '').trim();
    if (!/^[0-9a-f-]{36}$/i.test(mfgId)) {
      errors.push('A valid manufacturer ID is required.');
    } else {
      data.manufacturer_id = mfgId;
    }
  }

  if (!isPartial || body.vehicleType !== undefined || body.vehicle_type !== undefined) {
    const vType = String(body.vehicleType ?? body.vehicle_type ?? '').trim().toLowerCase();
    if (!ALLOWED_VEHICLE_TYPES.has(vType)) {
      errors.push('Vehicle type must be either "car" or "bike".');
    } else {
      data.vehicle_type = vType;
    }
  }

  if (!isPartial || body.category !== undefined) {
    const category = String(body.category || '').trim();
    if (!category || category.length > 60) {
      errors.push('Category is required.');
    } else {
      data.category = category;
    }
  }

  if (!isPartial || body.fuelType !== undefined || body.fuel_type !== undefined) {
    const fuel = String(body.fuelType ?? body.fuel_type ?? '').trim();
    if (!fuel || fuel.length > 50) {
      errors.push('Primary fuel type is required.');
    } else {
      data.fuel_type = fuel;
    }
  }

  if (!isPartial || body.startingPrice !== undefined || body.starting_price !== undefined || body.price !== undefined) {
    const rawPrice = body.startingPrice ?? body.starting_price ?? body.price;
    const numPrice = Number(rawPrice);
    if (!Number.isFinite(numPrice) || numPrice < 0 || numPrice > 1_000_000_000) {
      errors.push('Starting price must be a non-negative INR figure.');
    } else {
      data.starting_price = Math.round(numPrice);
    }
  }

  if (body.model !== undefined) {
    data.model = String(body.model || '').trim().slice(0, 120) || null;
  } else if (!isPartial && data.name) {
    data.model = data.name;
  }

  if (body.variant !== undefined) {
    data.variant = String(body.variant || '').trim().slice(0, 120) || null;
  }

  if (body.description !== undefined) {
    data.description = String(body.description || '').trim().slice(0, 2000) || null;
  }

  if (body.transmission !== undefined) {
    data.transmission = String(body.transmission || '').trim().slice(0, 60) || null;
  }

  if (body.fuelOptions !== undefined || body.fuel_options !== undefined) {
    const list = toSafeStringArray(body.fuelOptions ?? body.fuel_options, 10, 40);
    data.fuel_options = list.length ? list : data.fuel_type ? [data.fuel_type] : [];
  } else if (!isPartial && data.fuel_type) {
    data.fuel_options = [data.fuel_type];
  }

  if (body.transmissionOptions !== undefined || body.transmission_options !== undefined) {
    const list = toSafeStringArray(body.transmissionOptions ?? body.transmission_options, 10, 40);
    data.transmission_options = list;
  } else if (!isPartial && data.transmission) {
    data.transmission_options = [data.transmission];
  }

  if (body.seatingCapacity !== undefined || body.seating_capacity !== undefined) {
    const rawSeat = body.seatingCapacity ?? body.seating_capacity;
    if (rawSeat === '' || rawSeat === null) {
      data.seating_capacity = null;
    } else {
      const seat = Number(rawSeat);
      if (!Number.isInteger(seat) || seat < 1 || seat > 12) {
        errors.push('Seating capacity must be an integer between 1 and 12.');
      } else {
        data.seating_capacity = seat;
      }
    }
  }

  if (body.displacementCc !== undefined || body.displacement_cc !== undefined) {
    const rawCc = body.displacementCc ?? body.displacement_cc;
    if (rawCc === '' || rawCc === null) {
      data.displacement_cc = null;
    } else {
      const cc = Number(rawCc);
      if (!Number.isFinite(cc) || cc < 0 || cc > 10_000) {
        errors.push('Engine displacement (cc) must be between 0 and 10,000.');
      } else {
        data.displacement_cc = Number(cc.toFixed(2));
      }
    }
  }

  if (body.engineBracket !== undefined || body.engine_bracket !== undefined) {
    const bracket = String(body.engineBracket ?? body.engine_bracket ?? '').trim().slice(0, 40);
    data.engine_bracket = bracket || null;
  }

  if (body.imageUrl !== undefined || body.image_url !== undefined || body.image !== undefined) {
    const img = String(body.imageUrl ?? body.image_url ?? body.image ?? '').trim();
    if (img && !isSafeImageUrl(img)) {
      errors.push('Primary image URL must be an https/http URL or /images/ path.');
    } else {
      data.image_url = img || null;
    }
  }

  if (body.gallery !== undefined) {
    if (!Array.isArray(body.gallery)) {
      errors.push('Gallery must be an array of image URLs.');
    } else {
      const validGallery = body.gallery
        .slice(0, 12)
        .map((url) => String(url || '').trim())
        .filter((url) => url && isSafeImageUrl(url));
      data.gallery = validGallery;
      if (!data.image_url && validGallery.length > 0) {
        data.image_url = validGallery[0];
      }
    }
  }

  if (body.specifications !== undefined || body.soundPreviews !== undefined || body.sound_previews !== undefined) {
    const baseSpecs =
      body.specifications !== undefined ? sanitizeSpecObject(body.specifications) : {};
    const rawSound = body.soundPreviews ?? body.sound_previews;
    if (rawSound !== undefined) {
      const sanitizedSounds = sanitizeSoundPreviews(rawSound);
      if (Object.keys(sanitizedSounds).length > 0) {
        baseSpecs.soundPreviews = sanitizedSounds;
      } else {
        delete baseSpecs.soundPreviews;
      }
    }
    data.specifications = baseSpecs;
  }

  if (body.keywords !== undefined) {
    data.keywords = toSafeStringArray(body.keywords, 30, 50).map((k) => k.toLowerCase());
  }

  if (body.isFeatured !== undefined || body.is_featured !== undefined) {
    data.is_featured = Boolean(body.isFeatured ?? body.is_featured);
  }
  if (body.isNew !== undefined || body.is_new !== undefined) {
    data.is_new = Boolean(body.isNew ?? body.is_new);
  }
  if (body.isDemoData !== undefined || body.is_demo_data !== undefined) {
    data.is_demo_data = Boolean(body.isDemoData ?? body.is_demo_data);
  }
  if (body.sourceNote !== undefined || body.source_note !== undefined) {
    data.source_note =
      String(body.sourceNote ?? body.source_note ?? '').trim().slice(0, 400) || null;
  }

  if (!isPartial || body.status !== undefined) {
    const nextStatus = String(body.status || 'draft').trim().toLowerCase();
    if (!ALLOWED_STATUSES.has(nextStatus)) {
      errors.push('Publication status must be draft, published, or archived.');
    } else {
      data.status = nextStatus;
      data.is_active = nextStatus === 'published';
      if (nextStatus === 'published') {
        data.published_at = new Date().toISOString();
        data.archived_at = null;
      } else if (nextStatus === 'archived') {
        data.archived_at = new Date().toISOString();
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data,
  };
}

export function validateManufacturerPayload(body, { isPartial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { isValid: false, errors: ['Manufacturer payload must be a JSON object.'] };
  }

  const errors = [];
  const data = {};

  if (!isPartial || body.name !== undefined) {
    const name = String(body.name || '').trim();
    if (!name || name.length > 80) {
      errors.push('Manufacturer name is required (max 80 characters).');
    } else {
      data.name = name;
    }
  }

  if (!isPartial || body.slug !== undefined) {
    const slug = slugifyText(body.slug || body.name);
    if (!slug) {
      errors.push('A valid manufacturer slug is required.');
    } else {
      data.slug = slug;
    }
  }

  if (body.country !== undefined) {
    data.country = String(body.country || '').trim().slice(0, 80) || null;
  }

  if (body.logoUrl !== undefined || body.logo_url !== undefined) {
    const logo = String(body.logoUrl ?? body.logo_url ?? '').trim();
    if (logo && !isSafeImageUrl(logo)) {
      errors.push('Logo URL must be a valid https/http URL or /images/ path.');
    } else {
      data.logo_url = logo || null;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data,
  };
}

/**
 * Validates raw uploaded image buffer via byte size, declared MIME type, and
 * actual binary magic signature so spoofed non-image files cannot be uploaded.
 */
export function validateUploadedImage(buffer, contentType, originalFilename = 'image.jpg') {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { isValid: false, error: 'Image file body cannot be empty.' };
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    return { isValid: false, error: 'Image file must not exceed 5 MB.' };
  }

  const normalizedMime = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIME.has(normalizedMime)) {
    return {
      isValid: false,
      error: 'Only JPEG, PNG, WebP, and AVIF images are allowed.',
    };
  }

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isPng =
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  const isAvif =
    buffer.length >= 12 &&
    buffer.subarray(4, 8).toString('ascii') === 'ftyp';

  if (!isJpeg && !isPng && !isWebp && !isAvif) {
    return {
      isValid: false,
      error: 'Uploaded binary content does not match a supported image format.',
    };
  }

  const extByMime = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
  };

  const baseName = String(originalFilename || 'vehicle')
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'vehicle';

  return {
    isValid: true,
    mimeType: normalizedMime,
    extension: extByMime[normalizedMime] || 'jpg',
    safeBaseName: baseName,
  };
}

/**
 * Validates raw uploaded audio buffer via size, declared MIME type, and
 * binary container/frame headers (WAV, MP3, OGG, WebM, M4A/AAC).
 */
export function validateUploadedAudio(buffer, contentType, originalFilename = 'engine-audio.mp3') {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { isValid: false, error: 'Audio file body cannot be empty.' };
  }
  if (buffer.length > MAX_AUDIO_BYTES) {
    return { isValid: false, error: 'Audio file must not exceed 10 MB.' };
  }

  const normalizedMime = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_AUDIO_MIME.has(normalizedMime)) {
    return {
      isValid: false,
      error: 'Only MP3, WAV, OGG, WebM, and M4A/AAC audio files are allowed.',
    };
  }

  const isWav =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE';
  const isOgg =
    buffer.length >= 4 &&
    buffer.subarray(0, 4).toString('ascii') === 'OggS';
  const isWebm =
    buffer.length >= 4 &&
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3;
  const isMp4 =
    buffer.length >= 12 &&
    buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  const isMp3 =
    buffer.length >= 3 &&
    ((buffer.subarray(0, 3).toString('ascii') === 'ID3') ||
      (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0));
  const isAacAdts =
    buffer.length >= 2 &&
    buffer[0] === 0xff &&
    (buffer[1] & 0xf0) === 0xf0;

  if (!isWav && !isOgg && !isWebm && !isMp4 && !isMp3 && !isAacAdts) {
    return {
      isValid: false,
      error: 'Uploaded binary content does not match a supported audio format.',
    };
  }

  const extByMime = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/wav': 'wav',
    'audio/wave': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
    'audio/webm': 'webm',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/aac': 'aac',
  };

  const baseName = String(originalFilename || 'vehicle-audio')
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'vehicle-audio';

  return {
    isValid: true,
    mimeType: normalizedMime,
    extension: extByMime[normalizedMime] || 'mp3',
    safeBaseName: baseName,
  };
}

export function validateEmailCampaignPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { isValid: false, errors: ['Email payload must be a JSON object.'] };
  }

  const errors = [];
  const subject = String(body.subject || '').trim();
  const templateKey = String(body.templateKey || '').trim();
  const campaignType = String(body.campaignType || 'marketing').trim().toLowerCase();
  const audienceType = String(body.audienceType || 'opted_in_all').trim();
  const bodyText = String(body.bodyText || '').trim();
  const headline = String(body.headline || '').trim();
  const ctaLabel = String(body.ctaLabel || '').trim();
  const ctaPath = String(body.ctaPath || '').trim();
  const topic = String(body.topic || '').trim();
  const recipientEmail = String(body.recipientEmail || '').trim().toLowerCase();
  const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 120);

  if (!subject || subject.length > 160) {
    errors.push('Email subject is required (max 160 characters).');
  }
  if (!ALLOWED_TEMPLATE_KEYS.has(templateKey)) {
    errors.push('Invalid email template selection.');
  }
  if (!ALLOWED_CAMPAIGN_TYPES.has(campaignType)) {
    errors.push('Campaign type must be marketing or transactional.');
  }
  if (!ALLOWED_AUDIENCES.has(audienceType)) {
    errors.push('Invalid recipient audience type.');
  }
  if (audienceType === 'individual') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipientEmail)) {
      errors.push('A valid recipient email address is required for individual sends.');
    }
  } else if (campaignType !== 'marketing') {
    errors.push('Bulk multi-user sends must use marketing campaign rules and consent checks.');
  }
  if (audienceType === 'topic_subscribers' && !topic) {
    errors.push('Select a communication topic to filter opted-in subscribers.');
  }
  if (!bodyText || bodyText.length > 6000) {
    errors.push('Email body message is required (max 6000 characters).');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      subject,
      templateKey,
      campaignType,
      audienceType,
      headline: headline.slice(0, 160),
      bodyText,
      ctaLabel: ctaLabel.slice(0, 60),
      ctaPath: ctaPath.slice(0, 200),
      topic,
      recipientEmail,
      idempotencyKey: idempotencyKey || null,
    },
  };
}
