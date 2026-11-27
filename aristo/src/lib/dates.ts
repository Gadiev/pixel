export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Дата YYYY-MM-DD в локальной зоне устройства. */
export function localDateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Календарная арифметика над строкой YYYY-MM-DD. */
export function addDays(key: string, delta: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return localDateKey(new Date(y, m - 1, d + delta));
}

/** Серия дней подряд. Считается до сегодня; если сегодня занятий ещё не было — до вчера. */
export function computeStreak(days: string[], today: string = localDateKey()): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

/** Последние n дат (от старой к новой), включая сегодня. */
export function lastDays(n: number, today: string = localDateKey()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
}
