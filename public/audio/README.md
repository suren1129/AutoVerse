# AutoVerse Audio Assets Directory

This directory holds optional licensed audio files used by the Phase 1 Howler.js audio engine (`src/lib/audio/`).

## Directory Structure

- `public/audio/music/` — Ambient showroom / background loop track
- `public/audio/effects/` — Short UI & automotive interaction sound effects
- `public/audio/previews/` — Optional licensed acoustic preview recordings for the Vehicle Sound Studio (`engineIgnition`, `engineIdle`, `engineAcceleration`, `motorcycleEngine`, `exhaustNote`)

## Named Sound Registry (`src/lib/audio/audioConfig.js`)

When licensed audio files are added, place WebM/OGG/MP3 files here and register their verified paths in the `sources` array inside `src/lib/audio/audioConfig.js`:

### Background Music
- `ambientShowroom`: `/audio/music/ambient-showroom.mp3` (recommended: 45–90s seamless loop, `-18 LUFS` normalized)

### Sound Effects
- `uiClick`: `/audio/effects/ui-click.mp3` (recommended < 120ms, crisp tactile switch)
- `uiHover`: `/audio/effects/ui-hover.mp3` (recommended < 90ms, subtle low-gain tick)
- `cinematicWhoosh`: `/audio/effects/cinematic-whoosh.mp3` (transition sweep)
- `engineStart`: `/audio/effects/engine-start.mp3` (ignition sequence)
- `engineRev`: `/audio/effects/engine-rev.mp3` (throttle burst)
- `vehicleReveal`: `/audio/effects/vehicle-reveal.mp3` (showroom reveal accent)
- `wishlistSuccess`: `/audio/effects/wishlist-success.mp3` (soft harmonic chime)
- `notification`: `/audio/effects/notification.mp3` (alert chime)

> **Important:** Only use royalty-free, original, or properly licensed audio assets. Until `sources` are populated for a track or effect, AutoVerse runs silently without firing failing network requests.
