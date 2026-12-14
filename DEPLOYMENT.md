# AutoVerse Production Deployment Guide

This guide documents the recommended production deployment topology for AutoVerse:
- **Frontend**: Vercel (React 19 + Vite 6 static SPA build)
- **Database & Authentication**: Supabase (PostgreSQL + Supabase Auth + Row Level Security)
- **Backend API**: Persistent Node.js host (`server/` Express API)

> Replace `<YOUR_VERCEL_DOMAIN>` and `<YOUR_BACKEND_DOMAIN>` placeholders with your assigned production hostnames before going live.

---

## 1. Frontend Hosting (Vercel)

`vercel.json` is preconfigured for Vite SPA routing and security headers.

1. Connect the repository to Vercel and select the repository **root** directory (`.`).
2. Verify build settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Configure Vercel Environment Variables (Production & Preview):
   - `VITE_SUPABASE_URL` *(required)*: Your Supabase project URL (`https://<project-ref>.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY` *(required)*: Your Supabase publishable/anon public key (never use `service_role`)
   - `VITE_API_BASE_URL` *(required for AI Advisor)*: Full HTTPS origin of your deployed Express backend (`https://<YOUR_BACKEND_DOMAIN>`)
   - `VITE_SITE_URL` *(optional)*: `https://<YOUR_VERCEL_DOMAIN>`
4. Update SEO domain placeholders after your domain is assigned:
   - Update `public/robots.txt` `Sitemap:` line to `https://<YOUR_VERCEL_DOMAIN>/sitemap.xml`
   - Regenerate `public/sitemap.xml` with:
     ```bash
     VITE_SITE_URL=https://<YOUR_VERCEL_DOMAIN> npm run generate:sitemap
     ```

---

## 2. Backend Hosting Recommendation (`server/`)

### Why Persistent Node.js Hosting Is Recommended Over Vercel Serverless
The Express service in `server/src/` is designed as a persistent Node.js API:
- Uses stateful in-memory per-IP sliding-window rate limiting (`RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`), which assumes a long-lived process rather than ephemeral serverless invocations.
- Executes startup environment validation (`validateServerEnvironment()`) and attaches graceful `SIGINT`/`SIGTERM` shutdown handlers.
- Keeps NVIDIA Nemotron (`NVIDIA_API_KEY`) and privileged Supabase (`SUPABASE_SERVICE_ROLE_KEY`) credentials isolated server-side.

**Recommended Hosting Strategy**: Deploy `server/` as a standard Node.js web service (e.g., Render, Railway, Fly.io, or a VPS behind Nginx/TLS).

1. Set the service root directory to `server` (or run from repo root with `server/` dependencies installed).
2. Install & start commands:
   - **Install Command**: `npm install --omit=dev`
   - **Start Command**: `npm start` (runs `node src/server.js`)
   - **Health Check Path**: `/api/health`
3. Configure Backend Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5001` *(or platform-injected port)*
   - `TRUST_PROXY=1` *(required behind reverse proxies so `req.ip` rate limiting uses client IP)*
   - `SUPABASE_URL` *(required for live catalog grounding)*
   - `SUPABASE_SERVICE_ROLE_KEY` *(required for live catalog grounding — server-only)*
   - `AI_PROVIDER=nvidia`
   - `NVIDIA_API_KEY` *(required for live AI Advisor; if unset, server stays in demo fallback mode)*
   - `NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1`
   - `NVIDIA_MODEL=<your-selected-nvidia-model-id>` *(required alongside `NVIDIA_API_KEY`)*
   - `CLIENT_ORIGIN=https://<YOUR_VERCEL_DOMAIN>` *(comma-separated allowed HTTPS frontend origins, no trailing slash)*
   - `REQUEST_TIMEOUT_MS=20000`
   - `RATE_LIMIT_WINDOW_MS=60000`
   - `RATE_LIMIT_MAX_REQUESTS=25`
   - `RESEND_API_KEY=<your-resend-api-key>` *(server-only; required for `/admin/emails` campaigns)*
   - `RESEND_FROM_EMAIL=AutoVerse <noreply@<YOUR_VERIFIED_DOMAIN>>` *(verified sender domain in Resend)*
   - `PUBLIC_APP_URL=https://<YOUR_VERCEL_DOMAIN>` *(used in Resend CTA & `/unsubscribe` links)*

### Promoting an Initial Administrator (Trusted Server CLI)
Do not set admin roles in editable customer profile rows. Promote a registered account safely from the server using `SUPABASE_SERVICE_ROLE_KEY`:
```bash
npm run admin:grant -- --email you@example.com
```
Ensure migrations `010_admin_roles_and_cms.sql`, `011_email_and_audit_logs.sql`, and `012_storage_vehicle_images.sql` have been applied in order.

*(Alternative: If you later decide to host the API on Vercel Serverless, refactor `server/src/app.js` into `api/[...path].js` and replace the in-memory `rateLimiter.js` map with an external store such as Upstash Redis.)*

---

## 3. Supabase Production Authentication & Security Settings

Keep email confirmation and all Row Level Security policies **enabled**.

In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**:
  `https://<YOUR_VERCEL_DOMAIN>`
- **Additional Redirect URLs** (add all applicable origins):
  - `https://<YOUR_VERCEL_DOMAIN>/auth/callback`
  - `https://<YOUR_VERCEL_DOMAIN>/profile`
  - `https://<YOUR_VERCEL_DOMAIN>/reset-password`
  - `https://<YOUR_VERCEL_DOMAIN>/**` *(optional if preview deployments are used, or add explicit Vercel preview pattern `https://*-<team>.vercel.app/**`)*
  - `http://localhost:5173/auth/callback` *(local development email confirmation)*
  - `http://localhost:5173/profile` *(local development)*
  - `http://localhost:5173/reset-password` *(local password recovery)*
  - `http://localhost:5174/auth/callback` *(local Vite fallback port email confirmation)*
  - `http://localhost:5174/profile` *(local Vite fallback port)*
  - `http://localhost:5174/reset-password` *(local Vite fallback port recovery)*

### Optional: Enabling Google OAuth Later
Google OAuth is currently **disabled** (`external.google = false`) on the Supabase project. To enable it in the future:
1. Create a Web Application OAuth 2.0 Client ID in Google Cloud Console.
2. Add the Supabase callback URL as an Authorized Redirect URI:
   `https://<project-ref>.supabase.co/auth/v1/callback`
3. In **Supabase Dashboard → Authentication → Providers → Google**, toggle Google **Enabled** and paste the Google Client ID and Client Secret.
4. Wire `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/profile` } })` in `AuthContext.jsx` and add the Google button to `LoginForm.jsx` / `RegisterForm.jsx`.

Verify in **Supabase Dashboard → Authentication → Providers → Email**:
- **Confirm email**: Enabled
- **Minimum password length**: `>= 8` characters (matches frontend registration validation)

Verify Database Migrations & Grants:
- Migrations `001` through `009` applied in order
- `anon` / `authenticated` have `SELECT` only on active `vehicles` and `manufacturers`
- Private tables (`profiles`, `wishlists`, `saved_comparisons`, `user_preferences`) enforce `auth.uid() = user_id` / `auth.uid() = id` RLS policies

---

## 4. Pre-Launch Verification Checklist

1. `npm run lint` passes with 0 warnings/errors.
2. `npm run build` succeeds with 0 secrets in `dist/`.
3. `cd server && npm test` passes all tests.
4. `GET https://<YOUR_BACKEND_DOMAIN>/api/health` returns `{"status":"ok","service":"autoverse-advisor-api"}`.
5. `GET https://<YOUR_BACKEND_DOMAIN>/api/advisor/status` shows `"provider":"nvidia"`, `"apiKeyConfigured":true`, `"liveAvailable":true`, and `"supabaseConfigured":true` (when live keys are configured).
6. Direct loads & hard browser refreshes succeed (HTTP 200, no 404) on `/`, `/cars`, `/cars/tata-nexon`, `/bikes`, `/bikes/royal-enfield-himalayan-450`, `/compare`, `/tools`, `/tools/emi-calculator`, `/advisor`, `/wishlist`, `/profile`.
7. Authentication signup email confirmation, sign-in, password reset recovery email -> `/profile`, wishlist persistence, and saved comparisons work end-to-end.
