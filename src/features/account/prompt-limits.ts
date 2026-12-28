export type Limits = { perDay: number; minHoursBetween: number };
export const DEFAULT_LIMITS: Limits = { perDay: 2, minHoursBetween: 3 };

/** Gün, telefonun takvim günüdür. Saat geri alınırsa gelecekteki kayıtlar da sayılır. */
export function canPrompt(times: number[], now: number, { perDay, minHoursBetween }: Limits) {
  const today = new Date(now).toDateString();
  const last = Math.max(0, ...times);
  return times.filter((time) => new Date(time).toDateString() === today).length < perDay
    && Math.abs(now - last) >= minHoursBetween * 3_600_000;
}
