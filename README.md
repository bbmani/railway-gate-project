# Hosur Railway Gate Live — LC 104 (Thally Road / Sishya School)

A mobile-first, bilingual (**English / தமிழ்**) Progressive Web App (PWA) showing live status for the **Thally Road Railway Level Crossing (LC No. 104)** near Sishya School, Hosur (`HSRA` — Bengaluru–Salem line).

## Features
- **4-Signal Gate Status Fusion Engine:** Combines curated `HSRA` schedules, smart-polled live train running status (±45 min window), TomTom real-time traffic stall detection (catches unscheduled goods/freight trains), and zero-login crowdsourced commuter check-ins.
- **"Should I Leave Now?" Verdict & 6-Hour Safe Crossing Timeline:** Instant green/amber/red commute guidance and visual open vs. closed timeline bar.
- **Zero-Login Commuter Check-in:** One-tap `Gate Closed` / `Gate Open` reporting with 5-minute rate limiting, 15-minute auto-expiry, and optional GPS proximity verification (`≤ 1.5 km`).
- **Live Traffic Map & Hosur Weather:** Interactive Leaflet + TomTom Traffic Flow overlay centered on LC 104, plus Open-Meteo Hosur weather & 6-hour rain forecast.
- **Bilingual (English / தமிழ்) + Auto Dark/Light Mode:** Designed for quick glances in Hosur sunlight or night traffic.
- **Multi-Gate Ready:** Schema and config (`src/data/gates.ts`, `public.gates`) support adding additional Hosur railway crossings cleanly.

---

## Local Development (Isolated Conda Environment)

```bash
# 1. Create and activate the isolated Conda environment (Node.js 22)
conda env create -f environment.yml
conda activate hosur-gate

# 2. Install dependencies locally into ./node_modules
npm ci

# 3. Configure environment variables
cp .env.example .env.local
# Fill in your Supabase (Publishable + Secret), TomTom, and optional RapidAPI keys

# 4. Run unit tests & dev server
npm test
npm run dev
```

---

## Supabase Database Setup (One-Time)

1. Open your Supabase Dashboard → **SQL Editor**.
2. Copy and run [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql), followed by [`supabase/migrations/002_hosur_gates.sql`](supabase/migrations/002_hosur_gates.sql).
3. In **Project Settings → API Keys**, use the modern **Publishable** (`sb_publishable_...`) and **Secret** (`sb_secret_...`) keys (no legacy JWT keys required).

*(Note: Even before running the SQL migration, the app runs gracefully using an in-memory fallback store.)*

---

## Deploying to Vercel (\$0 Hobby Tier)

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import `bbmani/railway-gate-project`.
2. Add the following **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `TOMTOM_API_KEY`
   - `NEXT_PUBLIC_TOMTOM_API_KEY`
   - `RAIL_PROVIDER` (`rapidapi` or `static`)
   - `RAIL_API_KEY`
   - `RAIL_API_HOST` (`irctc1.p.rapidapi.com`)
   - `REPORT_HASH_SALT` (any random 32-char string)
3. Deploy — every push to `main` will auto-deploy.

---

## Calibrating LC 104 Crossing Timings
You can fine-tune LC 104's GPS pin, directional offsets (`approach_offset_min`, `depart_offset_min`), and closure buffers (`closure_before_min`, `closure_after_min`) in `src/data/gates.ts` and the `public.gates` table in Supabase based on field observations.
