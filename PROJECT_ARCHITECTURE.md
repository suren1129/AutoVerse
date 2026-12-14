# AutoVerse — Project Architecture

This document defines the technical architecture established during **Phase 1** to support scalable growth across upcoming phases.

---

## 1. Directory Structure

```text
autoverse/
├── public/
│   ├── favicon.svg              # Vector monogram mark
│   ├── fonts/                   # Self-hosted font assets (if added offline)
│   └── images/                  # Static public images / OpenGraph previews
├── src/
│   ├── assets/
│   │   ├── fonts/               # Bundled local fonts
│   │   ├── icons/               # Custom SVG automotive badges
│   │   └── images/              # Vite-processed visual assets
│   ├── components/
│   │   ├── common/              # BrandMark, ErrorBoundary, LoadingScreen, PagePlaceholder
│   │   ├── layout/              # Container, Section
│   │   ├── navigation/          # Navbar, MobileDrawer, Footer
│   │   ├── ui/                  # Reusable primitives (Button, Badge)
│   │   └── vehicles/            # Vehicle domain UI components (Phase 2+)
│   ├── constants/
│   │   ├── navigation.js        # Canonical route paths & nav item arrays
│   │   └── theme.js             # Brand metadata & shared motion easing
│   ├── context/
│   │   └── AppProviders.jsx     # Top-level providers (MotionConfig; future Auth/Garage)
│   ├── data/
│   │   └── index.js             # Seed datasets / Indian spec catalogs (Phase 2+)
│   ├── hooks/
│   │   ├── useDocumentTitle.js  # Per-route document title management
│   │   └── useScrollPosition.js # Scroll threshold detection for sticky glass header
│   ├── layouts/
│   │   └── MainLayout.jsx       # Sticky header, skip link, <main> Outlet, footer
│   ├── pages/
│   │   ├── Advisor/
│   │   ├── Bikes/
│   │   ├── Cars/
│   │   ├── Compare/
│   │   ├── Home/
│   │   ├── NotFound/
│   │   ├── Profile/
│   │   ├── Tools/
│   │   └── Wishlist/
│   ├── routes/
│   │   └── AppRouter.jsx        # Lazy-loaded route tree wrapped in Suspense
│   ├── services/
│   │   ├── api/                 # Domain API wrappers & Edge Function callers
│   │   └── supabase/
│   │       ├── config.js        # Env variable validation (public keys only)
│   │       └── client.js        # Lazy singleton Supabase client
│   ├── styles/
│   │   ├── tokens.css           # CSS custom properties (surfaces, accents, type, spacing)
│   │   └── global.css           # Tailwind v4 @import, @theme mapping, base & glass rules
│   ├── utils/
│   │   ├── cn.js                # Class-name helper
│   │   └── formatters.js        # Indian Rupee (₹ Lakh / Crore) currency formatter
│   ├── App.jsx
│   └── main.jsx
├── .env.example                 # Template for public Supabase env vars
├── eslint.config.js             # Flat ESLint configuration
├── index.html                   # Google Fonts (Sora, Inter, JetBrains Mono) + root mount
├── package.json
└── vite.config.js               # React, Tailwind v4 plugin, `@/` alias, chunk splitting
```

---

## 2. Design System & Visual Tokens

AutoVerse follows a dark automotive-luxury and technical-precision visual direction informed by real-world automotive showroom and comparison references:

- **Surfaces:** Deep void black (`#06070a`), obsidian primary (`#090b10`), charcoal panels (`#0e1118`), and elevated surfaces (`#141822`).
- **Accents:** Electric blue primary (`#2563eb` / `#3b82f6`) and violet secondary (`#7c3aed` / `#8b5cf6`).
- **Typography:**
  - Display: `Sora` (tight tracking `-0.03em`)
  - Body / UI: `Inter`
  - Technical / Telemetry: `JetBrains Mono`
- **Spacing & Geometry:**
  - 4px base scale, centered `1440px` max container width (`--av-container-max`) with symmetric inline padding (`--av-gutter-inline`) and generous vertical section rhythm (`--av-section-rhythm`).
  - Sharp architectural radii (`2px`–`10px`) paired with hairline `1px` borders (`rgba(255, 255, 255, 0.07)`).
  - Selective glassmorphism (`av-glass`) reserved for elevated sticky navigation and overlays.

---

## 3. Routing & Performance Strategy

- All page modules in `src/pages/` are code-split using `React.lazy()` in `src/routes/AppRouter.jsx` and rendered inside `<Suspense fallback={<LoadingScreen />}>`.
- `vite.config.js` defines explicit `manualChunks` separating `vendor` (`react`, `react-dom`, `react-router-dom`), `motion` (`framer-motion`), and `supabase` (`@supabase/supabase-js`) for predictable caching.
- `ErrorBoundary` wraps the entire application tree at `src/App.jsx`.

---

## 4. Supabase Client Architecture

- Configuration lives in `src/services/supabase/config.js` and accepts only browser-safe public credentials (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, with fallback support for `VITE_SUPABASE_PUBLISHABLE_KEY`).
- `validateSupabaseConfig()` checks URL validity and missing keys without throwing at import time.
- `getSupabaseClient()` returns `null` if environment variables are unconfigured, preventing local startup crashes while logging a clear dev-only warning.
- Database schemas, Row-Level Security (RLS) policies, and authentication flows are deferred to later phases.
