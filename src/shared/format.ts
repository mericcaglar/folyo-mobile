import type { Language } from '@/shared/settings';

/** 12.400 -> "12,4 B" / "12.4K" */
export function compact(value: number, language: Language) {
  if (value < 1000) return String(value);
  const [divisor, unit] = value < 1_000_000 ? [1000, language === 'tr' ? ' B' : 'K'] : [1_000_000, language === 'tr' ? ' Mn' : 'M'];
  const scaled = value / divisor;
  // Aşağı yuvarlanır: 999.999 "1000 B" değil "999 B" olur.
  const text = String(scaled < 100 ? Math.floor(scaled * 10) / 10 : Math.floor(scaled));
  return (language === 'tr' ? text.replace('.', ',') : text) + unit;
}

const DAY = 86_400_000;

/** "2 dk", "3 sa", "4 gün"; bir haftadan eskiyse tarih. */
export function ago(date: string, language: Language, now = Date.now()) {
  const passed = Math.max(0, now - Date.parse(date));
  const [minute, hour, day] = language === 'tr' ? [' dk', ' sa', ' gün'] : ['m', 'h', 'd'];
  if (passed < 3_600_000) return `${Math.max(1, Math.floor(passed / 60_000))}${minute}`;
  if (passed < DAY) return `${Math.floor(passed / 3_600_000)}${hour}`;
  if (passed < 7 * DAY) return `${Math.floor(passed / DAY)}${day}`;
  return new Date(date).toLocaleDateString(language, { day: 'numeric', month: 'short' });
}

/** Bildirim listesinin başlıkları; takvim gününe göre. */
export function dayGroup(date: string, now = new Date()): 'today' | 'week' | 'older' {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const time = new Date(date).getTime();
  if (time >= midnight) return 'today';
  return time >= midnight - 6 * 86_400_000 ? 'week' : 'older';
}
