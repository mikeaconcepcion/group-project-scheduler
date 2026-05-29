export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatSlot(slot: number): string {
  const hour = Math.floor(slot / 2);
  const min = slot % 2 === 0 ? '00' : '30';
  return `${hour.toString().padStart(2, '0')}:${min}`;
}

export function slotKey(day: number, slot: number): string {
  return `${day}-${slot}`;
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

/** Returns the date of the most recent Sunday (or today if today is Sunday). */
export function getWeekStart(from: Date = new Date()): Date {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

/** Convert a UTC ISO date string to a { day, slot } pair. */
export function isoToSlot(iso: string): { day: number; slot: number } {
  const d = new Date(iso);
  const day = d.getUTCDay();
  const slot = d.getUTCHours() * 2 + Math.floor(d.getUTCMinutes() / 30);
  return { day, slot };
}
