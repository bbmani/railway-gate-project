-- Additional Hosur Corridor Railway Level Crossings (002_hosur_gates.sql)
-- Idempotent seed for multi-gate switcher across HSRA north & south corridors.

insert into public.gates (
  id, code, name_en, name_ta, landmark_en, landmark_ta,
  lat, lng, station_code, side_of_station,
  approach_offset_min, depart_offset_min, closure_before_min, closure_after_min
) values
(
  'lc-102-mathigiri-rd',
  'LC 102',
  'Mathigiri / Sevaganapalli Gate',
  'மத்திகிரி / சேவகனப்பள்ளி கேட்',
  'North Hosur Corridor (towards Anekal Rd)',
  'வடக்கு ஓசூர் வழித்தடம் (ஆனேக்கல் நோக்கி)',
  12.7378,
  77.798,
  'HSRA',
  'north',
  6,
  6,
  8,
  4
),
(
  'lc-107-kelamangalam-rd',
  'LC 107',
  'Kelamangalam Road Gate',
  'கேளமங்கலம் ரோடு கேட்',
  'South of Hosur Station (towards Kelamangalam)',
  'ஓசூர் நிலையத்தின் தெற்கு (கேளமங்கலம் நோக்கி)',
  12.7075,
  77.8325,
  'HSRA',
  'south',
  4,
  4,
  8,
  4
)
on conflict (id) do update set
  name_en = excluded.name_en,
  name_ta = excluded.name_ta,
  landmark_en = excluded.landmark_en,
  landmark_ta = excluded.landmark_ta,
  lat = excluded.lat,
  lng = excluded.lng;
