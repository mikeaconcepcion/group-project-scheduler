export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatSlot(slot: number): string {
  const hour = Math.floor(slot / 2);
  const min = slot % 2 === 0 ? '00' : '30';
  return `${hour.toString().padStart(2, '0')}:${min}`;
}

/** "YYYY-MM-DD" key used for availability map lookups */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** "Jun 1" display format */
export function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Returns the Sunday that starts the week containing `from`. */
export function getWeekStart(from: Date = new Date()): Date {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

/** Returns array of 7 Date objects for Sun–Sat of the given week. */
export function getWeekDates(weekStart: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
}

/** Interpolates red → green based on ratio 0..1 */
export function heatColor(freeCount: number, totalCount: number): string {
  if (totalCount === 0) return 'hsl(0,0%,93%)';
  if (freeCount === 0) return 'hsl(0,80%,62%)';
  const ratio = freeCount / totalCount;
  const hue = Math.round(ratio * 120);
  const lightness = Math.round(62 - ratio * 17);
  return `hsl(${hue},80%,${lightness}%)`;
}

/** Convert a UTC ISO timestamp to { date: "YYYY-MM-DD", slot } in the given IANA timezone.
 *  Uses sv-SE locale which natively formats dates as YYYY-MM-DD. */
export function isoToLocalDateSlot(
  iso: string,
  timezone: string
): { date: string; slot: number } {
  const d = new Date(iso);
  // sv-SE locale reliably produces YYYY-MM-DD
  const date = d.toLocaleDateString('sv-SE', { timeZone: timezone });
  // h23 guarantees 00-23, never 24
  const timeParts = d.toLocaleTimeString('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const [h, m] = timeParts.split(':').map(Number);
  const slot = h * 2 + Math.floor(m / 30);
  return { date, slot };
}

/** "YYYY-MM-DD" for a Date in a given IANA timezone. */
export function toLocalISODate(date: Date, timezone: string): string {
  return date.toLocaleDateString('sv-SE', { timeZone: timezone });
}
