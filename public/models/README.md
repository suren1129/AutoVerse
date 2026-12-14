# AutoVerse 3D Vehicle Assets Directory

This directory holds optional verified `.glb` / `.gltf` 3D vehicle models for the Phase 4 interactive 3D showroom (`src/components/three/` and `src/lib/three/threeConfig.js`).

## Registration Rule

Only place optimized, properly licensed `.glb` or `.gltf` assets here (recommended Draco-compressed and `< 8 MB`), and register verified entries by vehicle `slug` in `VEHICLE_3D_MODELS` inside `src/lib/three/threeConfig.js`.

Until a verified `.glb`/`.gltf` model URL is registered for a vehicle slug, `Vehicle3DViewer` falls back cleanly to verified vehicle photography without making missing network requests or allocating WebGL contexts.
