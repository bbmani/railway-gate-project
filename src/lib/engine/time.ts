const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export interface IstDateInfo {
  serviceDate: string; // YYYY-MM-DD in IST
  isoWeekday: number; // 1 (Mon) .. 7 (Sun)
  hours: number;
  minutes: number;
}

/**
 * Returns IST calendar date and ISO weekday for any UTC Date.
 */
export function getIstDateInfo(date: Date): IstDateInfo {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const jsDay = shifted.getUTCDay(); // 0=Sun .. 6=Sat
  const isoWeekday = jsDay === 0 ? 7 : jsDay;

  return {
    serviceDate: `${year}-${month}-${day}`,
    isoWeekday,
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
  };
}

/**
 * Adds deltaDays to an IST YYYY-MM-DD date string and returns the new date + ISO weekday.
 */
export function shiftIstServiceDate(
  serviceDate: string,
  deltaDays: number
): { serviceDate: string; isoWeekday: number } {
  const base = new Date(`${serviceDate}T12:00:00+05:30`);
  const target = new Date(base.getTime() + deltaDays * 24 * 60 * 60 * 1000);
  const info = getIstDateInfo(target);
  return { serviceDate: info.serviceDate, isoWeekday: info.isoWeekday };
}

/**
 * Parses an IST service date (YYYY-MM-DD) and HH:MM clock string into a Date.
 */
export function istTimeToDate(serviceDate: string, hhmm: string): Date {
  const [h, m] = hhmm.split(':');
  const hh = h.padStart(2, '0');
  const mm = m.padStart(2, '0');
  return new Date(`${serviceDate}T${hh}:${mm}:00+05:30`);
}

/**
 * Formats an ISO timestamp in IST as a concise 12-hour clock string (e.g., "3:05 PM").
 */
export function formatIstClock(iso: string): string {
  const d = new Date(iso);
  const shifted = new Date(d.getTime() + IST_OFFSET_MS);
  const h24 = shifted.getUTCHours();
  const min = String(shifted.getUTCMinutes()).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${min} ${period}`;
}

/**
 * Calculates great-circle distance in meters between two WGS84 coordinates.
 */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}
