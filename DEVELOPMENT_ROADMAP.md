# AutoVerse — Development Roadmap

This roadmap outlines the phased delivery plan for **AutoVerse**.

---

## Phase 1: Project Initialization, Architecture & Foundation (Completed)

- [x] Design research & visual reference synthesis via Inspo MCP
- [x] React + Vite + Tailwind CSS v4 + Framer Motion + React Router + Lucide React initialization
- [x] Modular directory architecture (`components/`, `pages/`, `layouts/`, `routes/`, `services/`, `styles/`, `utils/`, `constants/`)
- [x] Global CSS design tokens (`src/styles/tokens.css`) and base styles (`src/styles/global.css`)
- [x] Responsive `MainLayout`, sticky glassmorphic `Navbar`, `MobileDrawer`, `Footer`, and `ErrorBoundary`
- [x] Lazy-loaded routes (`/`, `/cars`, `/bikes`, `/compare`, `/advisor`, `/tools`, `/wishlist`, `/profile`, `*`)
- [x] Safe Supabase client initialization and environment validation (`src/services/supabase/`)
- [x] Project documentation (`README.md`, `PROJECT_ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md`, `.env.example`)

---

## Phase 2: Homepage Experience & Vehicle Catalogues (Cars & Bikes)

- Cinematic dark automotive homepage showcase (hero, featured vehicles, segment entry points)
- Supabase PostgreSQL schema design for makes, models, variants, and Indian city pricing
- Cars (`/cars`) and Bikes (`/bikes`) catalogue pages with multi-facet filtering (INR budget, fuel/powertrain, body style, displacement)
- Vehicle detail views with variant selector, gallery, and technical specification tables

---

## Phase 3: Comparison Engine & Ownership Financial Tools

- Side-by-side Vehicle Comparison (`/compare`) for up to 3 cars or bikes
- Difference-only spec highlighting, powertrain telemetry comparison, and shareable URLs
- Financial & Ownership Tools (`/tools`): INR EMI calculator, state-wise on-road price estimator, and EV vs ICE 5-year TCO calculator

---

## Phase 4: AI Vehicle Advisor

- Conversational buyer advisor (`/advisor`) powered by Supabase Edge Functions + LLM integration
- Grounded vehicle matching against verified AutoVerse catalogue specs and Indian road/usage profiles
- Direct comparison and calculator handoffs from AI recommendations

---

## Phase 5: Authentication, Wishlist & Personal Garage

- Supabase Authentication (Email/Password & OAuth) with RLS-protected user profiles (`/profile`)
- Persistent Wishlist / Shortlist (`/wishlist`) and saved comparison snapshots
- Production deployment pipeline optimization on GitHub & Vercel
