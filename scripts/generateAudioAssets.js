import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const SAMPLE_RATE = 22050;

function encodeMonoWav(samples, sampleRate = SAMPLE_RATE) {
  const numSamples = samples.length;
  const byteLength = 44 + numSamples * 2;
  const buffer = Buffer.alloc(byteLength);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(byteLength - 8, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32); // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-0.98, Math.min(0.98, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buffer;
}

function synthSamples(durationSec, renderSample) {
  const count = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const t = i / SAMPLE_RATE;
    const norm = i / Math.max(1, count - 1);
    out[i] = renderSample(t, norm, i);
  }
  return out;
}

function createNoiseGenerator(seed = 1337) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

function generateAmbientShowroom() {
  const duration = 12.0;
  // Exact integer cycle counts ensure seamless zero-click loop boundaries
  const freqs = [
    Math.round(73.42 * duration) / duration, // D2
    Math.round(110.0 * duration) / duration, // A2
    Math.round(146.83 * duration) / duration, // D3
    Math.round(164.81 * duration) / duration, // E3
    Math.round(220.0 * duration) / duration, // A3
    Math.round(261.63 * duration) / duration, // C4
  ];

  return synthSamples(duration, (t, norm) => {
    const lfo = 0.68 + 0.32 * Math.sin(2 * Math.PI * (t / duration) * 2);
    const shimmerLfo = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t / duration) * 3);

    const bass =
      0.26 * Math.sin(2 * Math.PI * freqs[0] * t) +
      0.16 * Math.sin(2 * Math.PI * freqs[1] * t);
    const pad =
      0.14 * Math.sin(2 * Math.PI * freqs[2] * t) +
      0.11 * Math.sin(2 * Math.PI * freqs[3] * t) * lfo +
      0.08 * Math.sin(2 * Math.PI * freqs[4] * t) * lfo +
      0.045 * Math.sin(2 * Math.PI * freqs[5] * t) * shimmerLfo;

    // Gentle edge taper across first/last 20ms for seamless looping
    const edge = Math.min(1, Math.min(norm, 1 - norm) / 0.004);
    return (bass + pad) * edge * 0.68;
  });
}

function generateUiClick() {
  const noise = createNoiseGenerator(42);
  return synthSamples(0.055, (t, norm) => {
    const env = Math.exp(-norm * 10.5);
    const freq = 1150 - 780 * norm;
    const tone = Math.sin(2 * Math.PI * freq * t);
    const crisp = noise() * Math.exp(-norm * 24) * 0.25;
    return (tone * 0.55 + crisp) * env * 0.55;
  });
}

function generateUiHover() {
  return synthSamples(0.035, (t, norm) => {
    const env = Math.sin(Math.PI * norm) * Math.exp(-norm * 6);
    const tone = Math.sin(2 * Math.PI * (920 - 180 * norm) * t);
    return tone * env * 0.24;
  });
}

function generateCinematicWhoosh() {
  const noise = createNoiseGenerator(99);
  let lp = 0;
  return synthSamples(0.46, (t, norm) => {
    const env = Math.sin(Math.PI * Math.pow(norm, 0.72));
    const raw = noise();
    const alpha = 0.04 + 0.22 * Math.sin(Math.PI * norm);
    lp = lp + alpha * (raw - lp);
    const sub = Math.sin(2 * Math.PI * (65 + 40 * norm) * t) * 0.25;
    return (lp * 0.65 + sub) * env * 0.7;
  });
}

function generateVehicleReveal() {
  return synthSamples(0.65, (t, norm) => {
    const attack = Math.min(1, norm / 0.08);
    const decay = Math.exp(-norm * 4.2);
    const sub = Math.sin(2 * Math.PI * (110 - 52 * norm) * t) * 0.45;
    const harmonic =
      Math.sin(2 * Math.PI * 220 * t) * 0.22 +
      Math.sin(2 * Math.PI * 330 * t) * 0.14 +
      Math.sin(2 * Math.PI * 440 * t) * 0.08;
    return (sub + harmonic) * attack * decay * 0.72;
  });
}

function generateWishlistSuccess() {
  return synthSamples(0.42, (t, norm) => {
    const first =
      norm < 0.48
        ? Math.sin(2 * Math.PI * 440 * t) * Math.exp(-norm * 8) * 0.5
        : 0;
    const secondNorm = Math.max(0, (norm - 0.22) / 0.78);
    const second =
      norm >= 0.22
        ? (Math.sin(2 * Math.PI * 659.25 * t) * 0.6 +
            Math.sin(2 * Math.PI * 1318.5 * t) * 0.14) *
          Math.exp(-secondNorm * 5.2) *
          0.52
        : 0;
    const fadeIn = Math.min(1, norm / 0.03);
    return (first + second) * fadeIn * 0.65;
  });
}

function generateNotification() {
  return synthSamples(0.38, (t, norm) => {
    const pulse1 =
      Math.sin(2 * Math.PI * 587.33 * t) * Math.exp(-norm * 10) * 0.48;
    const p2 = Math.max(0, norm - 0.35);
    const pulse2 =
      norm >= 0.35
        ? Math.sin(2 * Math.PI * 880 * t) * Math.exp(-p2 * 9) * 0.45
        : 0;
    return (pulse1 + pulse2) * Math.min(1, norm / 0.03) * 0.6;
  });
}

function generateCombustionWaveform({
  durationSec,
  rpmFn,
  subWeight = 0.5,
  midWeight = 0.32,
  highWeight = 0.14,
  gritWeight = 0.12,
  fadeOutStart = 0.88,
}) {
  const noise = createNoiseGenerator(2026);
  let phase = 0;
  let lpNoise = 0;
  const dt = 1 / SAMPLE_RATE;

  return synthSamples(durationSec, (t, norm) => {
    const baseFreq = rpmFn(t, norm);
    phase += 2 * Math.PI * baseFreq * dt;

    const rawNoise = noise();
    lpNoise = lpNoise + 0.18 * (rawNoise - lpNoise);

    // Rich harmonic series resembling low-order engine resonance
    const fundamental = Math.sin(phase) * subWeight;
    const second = Math.sin(phase * 2) * midWeight;
    const third = Math.sin(phase * 3) * (midWeight * 0.55);
    const fourth = Math.sin(phase * 4) * highWeight;
    const grit = lpNoise * gritWeight * (0.65 + 0.35 * Math.sin(phase));

    const attack = Math.min(1, norm / 0.06);
    const tail =
      norm > fadeOutStart ? Math.max(0, 1 - (norm - fadeOutStart) / (1 - fadeOutStart)) : 1;

    return Math.tanh((fundamental + second + third + fourth + grit) * 1.15) * attack * tail * 0.68;
  });
}

function generateEngineIgnition() {
  return generateCombustionWaveform({
    durationSec: 2.2,
    rpmFn: (_t, norm) => {
      if (norm < 0.25) {
        // Starter cadence
        return 26 + 6 * Math.sin(norm * Math.PI * 24);
      }
      if (norm < 0.5) {
        // Catch & flare
        const p = (norm - 0.25) / 0.25;
        return 34 + 54 * Math.sin(p * Math.PI * 0.55);
      }
      // Settle to steady idle
      const p = (norm - 0.5) / 0.5;
      return 84 - 46 * Math.pow(p, 0.7);
    },
    subWeight: 0.54,
    midWeight: 0.34,
    highWeight: 0.16,
    gritWeight: 0.14,
  });
}

function generateEngineIdle() {
  return generateCombustionWaveform({
    durationSec: 2.8,
    rpmFn: (t) => 36 + 2.2 * Math.sin(2 * Math.PI * 1.8 * t),
    subWeight: 0.58,
    midWeight: 0.28,
    highWeight: 0.1,
    gritWeight: 0.1,
    fadeOutStart: 0.9,
  });
}

function generateEngineAcceleration() {
  return generateCombustionWaveform({
    durationSec: 3.0,
    rpmFn: (_t, norm) => {
      if (norm < 0.72) {
        const p = norm / 0.72;
        return 40 + 135 * Math.pow(p, 1.35);
      }
      const p = (norm - 0.72) / 0.28;
      return 175 - 110 * Math.pow(p, 0.75);
    },
    subWeight: 0.44,
    midWeight: 0.38,
    highWeight: 0.2,
    gritWeight: 0.16,
    fadeOutStart: 0.86,
  });
}

function generateMotorcycleEngine() {
  return generateCombustionWaveform({
    durationSec: 2.6,
    rpmFn: (_t, norm) => {
      if (norm < 0.45) {
        const p = norm / 0.45;
        return 58 + 165 * Math.sin(p * Math.PI * 0.5);
      }
      if (norm < 0.72) {
        const p = (norm - 0.45) / 0.27;
        return 223 - 115 * p;
      }
      const p = (norm - 0.72) / 0.28;
      return 108 + 72 * Math.sin(p * Math.PI);
    },
    subWeight: 0.36,
    midWeight: 0.4,
    highWeight: 0.26,
    gritWeight: 0.14,
    fadeOutStart: 0.88,
  });
}

function generateExhaustNote() {
  return generateCombustionWaveform({
    durationSec: 2.6,
    rpmFn: (_t, norm) => {
      if (norm < 0.38) {
        return 34 + 62 * Math.pow(norm / 0.38, 1.1);
      }
      // Overrun & deep resonance settle
      const p = (norm - 0.38) / 0.62;
      return 96 - 58 * Math.pow(p, 0.65) + 4 * Math.sin(p * Math.PI * 12);
    },
    subWeight: 0.65,
    midWeight: 0.3,
    highWeight: 0.08,
    gritWeight: 0.18,
    fadeOutStart: 0.88,
  });
}

async function writeWavAsset(relPath, samples) {
  const fullPath = path.join(repoRoot, 'public', 'audio', relPath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  const wav = encodeMonoWav(samples);
  await fs.writeFile(fullPath, wav);
  return { relPath, bytes: wav.length };
}

async function main() {
  const assets = [
    ['music/ambient-showroom.wav', generateAmbientShowroom()],
    ['effects/ui-click.wav', generateUiClick()],
    ['effects/ui-hover.wav', generateUiHover()],
    ['effects/cinematic-whoosh.wav', generateCinematicWhoosh()],
    ['effects/vehicle-reveal.wav', generateVehicleReveal()],
    ['effects/wishlist-success.wav', generateWishlistSuccess()],
    ['effects/notification.wav', generateNotification()],
    ['effects/engine-start.wav', generateEngineIgnition()],
    ['effects/engine-rev.wav', generateEngineAcceleration()],
    ['previews/engine-ignition.wav', generateEngineIgnition()],
    ['previews/engine-idle.wav', generateEngineIdle()],
    ['previews/engine-acceleration.wav', generateEngineAcceleration()],
    ['previews/motorcycle-engine.wav', generateMotorcycleEngine()],
    ['previews/exhaust-note.wav', generateExhaustNote()],
  ];

  const results = [];
  for (const [relPath, samples] of assets) {
    results.push(await writeWavAsset(relPath, samples));
  }
  console.log(`Generated ${results.length} original WAV audio assets:`);
  results.forEach((r) => {
    console.log(`  /audio/${r.relPath} (${(r.bytes / 1024).toFixed(1)} KB)`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
