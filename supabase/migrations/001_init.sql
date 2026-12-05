-- Hosur Railway Gate Dashboard — Initial Supabase Schema (001_init.sql)
-- Run this once in your Supabase Dashboard -> SQL Editor.

-- 1. Railway Level Crossings (Multi-gate ready; seeded with LC 104)
create table if not exists public.gates (
  id text primary key,
  code text not null,
  name_en text not null,
  name_ta text not null,
  landmark_en text not null,
  landmark_ta text not null,
  lat double precision not null,
  lng double precision not null,
  station_code text not null default 'HSRA',
  side_of_station text not null check (side_of_station in ('north', 'south')),
  approach_offset_min int not null default 3,
  depart_offset_min int not null default 3,
  closure_before_min int not null default 8,
  closure_after_min int not null default 4,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Curated HSRA Train Timetable
create table if not exists public.train_schedules (
  train_number text primary key,
  train_name_en text not null,
  train_name_ta text not null,
  train_type text not null check (train_type in ('VB', 'EXP', 'MEMU', 'PASS', 'SPL')),
  station_code text not null default 'HSRA',
  direction text not null check (direction in ('northbound', 'southbound')),
  origin_code text not null,
  destination_code text not null,
  scheduled_arrival text,       -- HH:MM in IST (24h), null if originates at HSRA
  scheduled_departure text,     -- HH:MM in IST (24h), null if terminates at HSRA
  runs_on_days smallint[] not null, -- ISO weekdays: 1=Mon .. 7=Sun
  terminates_at_station boolean not null default false,
  originates_at_station boolean not null default false,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 3. Cached Live Train Running Status (Smart-polled only ±45m around HSRA)
create table if not exists public.live_train_cache (
  train_number text not null,
  service_date date not null,
  delay_minutes int not null default 0,
  live_arrival_iso timestamptz,
  live_departure_iso timestamptz,
  current_location text,
  status_text text,
  is_cancelled boolean not null default false,
  provider text not null,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (train_number, service_date)
);

-- 4. Cached Traffic Flow Across Gate Corridor (TomTom, 3-min TTL)
create table if not exists public.traffic_cache (
  gate_id text primary key references public.gates(id) on delete cascade,
  current_speed_kmh double precision not null,
  free_flow_speed_kmh double precision not null,
  current_travel_time_sec int not null,
  free_flow_travel_time_sec int not null,
  congestion_ratio double precision not null,
  road_closure boolean not null default false,
  confidence double precision,
  provider text not null default 'tomtom',
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- 5. Cached Weather for Hosur (Open-Meteo, 15-min TTL)
create table if not exists public.weather_cache (
  location_key text primary key,
  temperature_c double precision not null,
  apparent_temp_c double precision not null,
  humidity_pct int not null,
  wind_speed_kmh double precision not null,
  weather_code int not null,
  precipitation_mm double precision not null default 0,
  hourly_forecast jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- 6. Zero-Login Crowdsourced Commuter Check-ins (15-min auto-expiry)
create table if not exists public.gate_reports (
  id uuid primary key default gen_random_uuid(),
  gate_id text not null references public.gates(id) on delete cascade,
  reported_status text not null check (reported_status in ('OPEN', 'CLOSED')),
  reason_tag text check (reason_tag in ('train_passing', 'freight_train', 'long_queue', 'just_opened')),
  reporter_hash text not null,
  near_gate boolean not null default false,
  distance_meters int,
  trust_weight double precision not null default 1.0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '15 minutes')
);

create index if not exists idx_gate_reports_active
  on public.gate_reports (gate_id, expires_at desc);

create index if not exists idx_gate_reports_rate_limit
  on public.gate_reports (reporter_hash, created_at desc);

-- Enable Row Level Security (RLS)
alter table public.gates enable row level security;
alter table public.train_schedules enable row level security;
alter table public.live_train_cache enable row level security;
alter table public.traffic_cache enable row level security;
alter table public.weather_cache enable row level security;
alter table public.gate_reports enable row level security;

-- Public read policies (for Publishable key / browser reads); writes happen server-side via SUPABASE_SECRET_KEY
drop policy if exists "Public read gates" on public.gates;
create policy "Public read gates" on public.gates
  for select using (is_active = true);

drop policy if exists "Public read train_schedules" on public.train_schedules;
create policy "Public read train_schedules" on public.train_schedules
  for select using (is_active = true);

drop policy if exists "Public read live_train_cache" on public.live_train_cache;
create policy "Public read live_train_cache" on public.live_train_cache
  for select using (true);

drop policy if exists "Public read traffic_cache" on public.traffic_cache;
create policy "Public read traffic_cache" on public.traffic_cache
  for select using (true);

drop policy if exists "Public read weather_cache" on public.weather_cache;
create policy "Public read weather_cache" on public.weather_cache
  for select using (true);

-- Note: gate_reports intentionally has NO public select policy on the raw table
-- so reporter_hash stays strictly server-side (read through Next.js API routes).

-- Seed LC 104 (Thally Road Level Crossing near Sishya School, Hosur)
insert into public.gates (
  id, code, name_en, name_ta, landmark_en, landmark_ta,
  lat, lng, station_code, side_of_station,
  approach_offset_min, depart_offset_min, closure_before_min, closure_after_min
) values (
  'lc-104-thally-road',
  'LC 104',
  'Thally Road Gate',
  'தளி ரோடு ரயில்வே கேட்',
  'Near Sishya School, Thally Road, Hosur',
  'சிஷ்யா பள்ளி அருகில், தளி ரோடு, ஓசூர்',
  12.7263,
  77.8145,
  'HSRA',
  'north',
  3,
  3,
  8,
  4
) on conflict (id) do update set
  name_en = excluded.name_en,
  name_ta = excluded.name_ta,
  landmark_en = excluded.landmark_en,
  landmark_ta = excluded.landmark_ta,
  lat = excluded.lat,
  lng = excluded.lng;
