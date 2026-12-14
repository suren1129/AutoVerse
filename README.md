# AutoVerse

**AutoVerse** is an Indian-market automotive discovery, specification, comparison, financial calculator, and AI advisor platform for cars and motorcycles.

> **Current Stage:** Phase 7 — Supabase Backend, PostgreSQL Database & User Account Integration.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, JavaScript (ES Modules), Tailwind CSS v4, Framer Motion, Recharts, React Router DOM v7, Lucide React
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), `@supabase/supabase-js`
- **AI Advisor Backend:** Node.js, Express, `@google/genai` (Google Gemini SDK), CORS, dotenv
- **Tooling:** ESLint 9 (flat config), Node built-in test runner (`node --test`)

---

## Prerequisites

- **Node.js:** v20+ (verified on v24.19.0)
- **npm:** v10+ (verified on v11.17.0)
- **Supabase Project:** Required for persistent catalog, authentication, profiles, wishlists, and saved comparisons (otherwise local fallback mode operates automatically).

---

## 1. Supabase Project Setup & Environment Configuration

### Frontend (`.env.local`)
```bash
npm install
cp .env.example .env.local
```

Configure `.env.local` (browser-safe public credentials only):
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_public_anon_or_publishable_key
VITE_API_BASE_URL=
```

### Backend (`server/.env`)
```bash
cd server
npm install
cp .env.example .env
```

Configure `server/.env` (server-only secrets):
```env
PORT=5001
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
CLIENT_ORIGIN=http://localhost:5173,http://localhost:5174
REQUEST_TIMEOUT_MS=20000
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=25
```

> **Security Rule:** Never place `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` inside any `VITE_*` variable, browser bundle, or Git commit.

---

## 2. Applying SQL Migrations & RLS Policies

Apply the migrations in numerical order via the Supabase SQL Editor or Supabase CLI (`supabase db push`):

1. [001_initial_schema.sql](./supabase/migrations/001_initial_schema.sql) — `pgcrypto` extension & `set_updated_at()` trigger
2. [002_vehicle_catalog.sql](./supabase/migrations/002_vehicle_catalog.sql) — `manufacturers` & `vehicles` tables
3. [003_user_profiles.sql](./supabase/migrations/003_user_profiles.sql) — `profiles` table & `on_auth_user_created` trigger
4. [004_user_wishlist.sql](./supabase/migrations/004_user_wishlist.sql) — `wishlists` table with `(user_id, vehicle_id)` uniqueness
5. [005_saved_comparisons.sql](./supabase/migrations/005_saved_comparisons.sql) — `saved_comparisons` & `saved_comparison_vehicles` with max-3 and same-type triggers
6. [006_user_preferences.sql](./supabase/migrations/006_user_preferences.sql) — `user_preferences` table
7. [007_rls_policies.sql](./supabase/migrations/007_rls_policies.sql) — Mandatory Row Level Security policies across all 7 tables
8. [008_indexes_and_constraints.sql](./supabase/migrations/008_indexes_and_constraints.sql) — Lookup & GIN keyword indexes

### Public vs. Authenticated Access Boundaries
- **Public (`anon` / `authenticated`):** Read-only access to `manufacturers` and `vehicles` where `is_active = true`. Public browsing, vehicle details, comparison matrix, financial calculators, and guest local wishlist/comparisons work without signing in.
- **Authenticated (`auth.uid()`):** Strict owner-only CRUD on `profiles`, `wishlists`, `saved_comparisons`, `saved_comparison_vehicles`, and `user_preferences`.
- **Server-Only (`service_role`):** Administrative seeding (`scripts/seedVehicles.js`) and privileged backend catalog reads.

---

## 3. Validating & Seeding Vehicle Records

1. Validate local datasets (`src/data/cars.js`, `src/data/bikes.js`, `src/data/manufacturers.js`):
   ```bash
   npm run seed:validate
   ```
2. Idempotently upsert manufacturers and vehicles into Supabase (requires `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` in `server/.env` or root `.env`; never deletes or truncates existing rows):
   ```bash
   npm run seed:vehicles
   ```

---

## 4. Authentication & Email Verification Setup

1. In your Supabase Dashboard, open **Authentication → Providers → Email** and ensure Email signups are enabled.
2. Under **Authentication → URL Configuration**, add `http://localhost:5173/profile` (and your production URL) to **Redirect URLs** for email confirmation and password recovery links.
3. Unverified email states and password recovery flows are handled directly on `/profile` and in `AuthModal`.

---

## 5. Starting the Application

**Terminal 1 — Backend API (`http://localhost:5001`):**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
npm run dev
```

---

## 6. Local Fallback Behavior

- **Unconfigured / Unreachable Supabase:** Vehicle discovery pages (`CarsPage`, `BikesPage`, `VehicleDetailsPage`) and the AI Advisor backend automatically fall back to the local demonstration datasets (`src/data/cars.js`, `src/data/bikes.js`), clearly labeled as **Local Fallback**—never silently mixing local and database records.
- **Unconfigured `GEMINI_API_KEY`:** The Advisor backend switches cleanly to **Local Grounded Demo Mode**.
- **Guest Mode:** Guests can use `localStorage` wishlist and comparison slots freely, and merge guest wishlist items into their account upon signing in.

---

## 7. Verification Commands & Troubleshooting

| Scope | Command | Description |
| :--- | :--- | :--- |
| Seed Validation | `npm run seed:validate` | Validates 23 manufacturers & 32 vehicle records locally |
| Seed Database | `npm run seed:vehicles` | Safe idempotent upsert into Supabase |
| Linting | `npm run lint` | Runs ESLint across `src/`, `server/`, and `scripts/` |
| Production Build | `npm run build` | Builds frontend bundle into `dist/` |
| Backend Tests | `cd server && npm test` | Runs grounding, API validation, rate-limit, and Supabase fallback tests |

- **Supabase shows "Local Fallback" on `/cars` or `/bikes`:** Confirm `.env.local` has valid `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, migrations `001`–`008` are applied, and `npm run seed:vehicles` has been run.
- **Sign-in fails with "Email not confirmed":** Click the confirmation link sent to your email or use **Resend** on `/profile`.
- **Guest wishlist merge shows an error:** Ensure the vehicle catalog has been seeded into Supabase so guest slugs resolve to database UUIDs; guest items remain safe in `localStorage` until merge succeeds.

---

## Related Documentation

- [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md)
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)
