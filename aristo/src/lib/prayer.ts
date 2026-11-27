import { useEffect, useState } from "react";
import { addDays, pad2 } from "./dates";

/* ---------- Методы расчёта (идентификаторы AlAdhan API) ---------- */

export interface PrayerMethod {
  id: number;
  name: string;
  region: string;
}

export const PRAYER_METHODS: PrayerMethod[] = [
  { id: 14, name: "Духовное управление мусульман России", region: "Россия" },
  { id: 3, name: "Всемирная исламская лига (MWL)", region: "Европа, весь мир" },
  { id: 13, name: "Управление по делам религии (Диянет)", region: "Турция" },
  { id: 4, name: "Университет Умм аль-Кура, Мекка", region: "Саудовская Аравия" },
  { id: 5, name: "Египетское общее управление геодезии", region: "Египет, Ближний Восток" },
  { id: 2, name: "Исламское общество Северной Америки (ISNA)", region: "Северная Америка" },
  { id: 1, name: "Университет исламских наук, Карачи", region: "Пакистан, Бангладеш, Индия" },
  { id: 12, name: "Союз исламских организаций Франции (UOIF)", region: "Франция" },
  { id: 8, name: "Страны Персидского залива", region: "Государства Залива" },
  { id: 9, name: "Кувейт", region: "Кувейт" },
  { id: 10, name: "Катар", region: "Катар" },
  { id: 11, name: "Исламский совет Сингапура (MUIS)", region: "Сингапур" },
  { id: 17, name: "Джабатан Кемаджуан Ислам (JAKIM)", region: "Малайзия, Бруней" },
  { id: 20, name: "KEMENAG", region: "Индонезия" },
  { id: 23, name: "Иордания", region: "Иордания" },
  { id: 18, name: "Тунис", region: "Тунис" },
  { id: 19, name: "Алжир", region: "Алжир" },
  { id: 21, name: "Марокко", region: "Марокко" },
  { id: 22, name: "Исламская община Лиссабона", region: "Португалия" },
  { id: 7, name: "Институт геофизики Тегеранского университета", region: "Иран" },
  { id: 0, name: "Джафари (шииты-двунадесятники)", region: "Шиитские общины" },
];

export function methodById(id: number): PrayerMethod {
  return PRAYER_METHODS.find((m) => m.id === id) ?? PRAYER_METHODS[0];
}

/* ---------- Места ---------- */

export interface Place {
  name: string;
  region?: string;
  lat: number;
  lon: number;
  tz: string;
}

/** Координаты округлены (точность порядка километра — для времени намаза этого достаточно). */
export const PRESET_PLACES: Place[] = [
  { name: "Назрань", region: "Ингушетия", lat: 43.22, lon: 44.77, tz: "Europe/Moscow" },
  { name: "Магас", region: "Ингушетия", lat: 43.17, lon: 44.82, tz: "Europe/Moscow" },
  { name: "Грозный", region: "Чечня", lat: 43.32, lon: 45.69, tz: "Europe/Moscow" },
  { name: "Махачкала", region: "Дагестан", lat: 42.98, lon: 47.5, tz: "Europe/Moscow" },
  { name: "Нальчик", region: "Кабардино-Балкария", lat: 43.5, lon: 43.62, tz: "Europe/Moscow" },
  { name: "Владикавказ", region: "Северная Осетия", lat: 43.03, lon: 44.68, tz: "Europe/Moscow" },
  { name: "Москва", region: "Россия", lat: 55.76, lon: 37.62, tz: "Europe/Moscow" },
  { name: "Санкт-Петербург", region: "Россия", lat: 59.93, lon: 30.34, tz: "Europe/Moscow" },
  { name: "Казань", region: "Татарстан", lat: 55.79, lon: 49.12, tz: "Europe/Moscow" },
  { name: "Уфа", region: "Башкортостан", lat: 54.74, lon: 55.97, tz: "Asia/Yekaterinburg" },
  { name: "Хельсинки", region: "Финляндия", lat: 60.17, lon: 24.94, tz: "Europe/Helsinki" },
  { name: "Стамбул", region: "Турция", lat: 41.01, lon: 28.98, tz: "Europe/Istanbul" },
  { name: "Мекка", region: "Саудовская Аравия", lat: 21.39, lon: 39.86, tz: "Asia/Riyadh" },
  { name: "Медина", region: "Саудовская Аравия", lat: 24.47, lon: 39.61, tz: "Asia/Riyadh" },
];

export function placeKey(p: Place): string {
  return `${p.name}|${p.lat.toFixed(3)}|${p.lon.toFixed(3)}`;
}

export function placeLabel(p: Place): string {
  return p.region ? `${p.name}, ${p.region}` : p.name;
}

interface GeoResult {
  name?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  country?: string;
  admin1?: string;
}

/** Поиск города: Open-Meteo Geocoding API (данные GeoNames). */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({
    name: q,
    count: "8",
    language: "ru",
    format: "json",
  })}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Поиск вернул ошибку ${res.status}`);
  const json = (await res.json()) as { results?: GeoResult[] };
  const out: Place[] = [];
  for (const r of json.results ?? []) {
    if (r.name && typeof r.latitude === "number" && typeof r.longitude === "number" && r.timezone) {
      const region = [r.admin1, r.country].filter(Boolean).join(", ");
      out.push({ name: r.name, region: region || undefined, lat: r.latitude, lon: r.longitude, tz: r.timezone });
    }
  }
  return out;
}

/* ---------- Настройки ---------- */

export interface PrayerPrefs {
  place: Place;
  method: number;
  /** 0 — стандартный Аср (шафииты, малики, ханбалиты), 1 — ханафитский. */
  school: 0 | 1;
  /** Поправка для высоких широт: 0 — по умолчанию (параметр не передаётся), 1/2/3 — по API. */
  highLat: 0 | 1 | 2 | 3;
}

export const DEFAULT_PRAYER_PREFS: PrayerPrefs = {
  place: PRESET_PLACES[0],
  method: 14,
  school: 0,
  highLat: 0,
};

export function isValidPrefs(v: unknown): v is PrayerPrefs {
  if (!v || typeof v !== "object") return false;
  const p = v as PrayerPrefs;
  const pl = p.place;
  return (
    !!pl &&
    typeof pl.name === "string" &&
    typeof pl.lat === "number" &&
    typeof pl.lon === "number" &&
    typeof pl.tz === "string" &&
    Math.abs(pl.lat) <= 90 &&
    Math.abs(pl.lon) <= 180 &&
    PRAYER_METHODS.some((m) => m.id === p.method) &&
    (p.school === 0 || p.school === 1) &&
    [0, 1, 2, 3].includes(p.highLat)
  );
}

/* ---------- Намазы ---------- */

export type PrayerKey = "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export const PRAYERS: { key: PrayerKey; name: string; sub: string; gen: string; obligatory: boolean }[] = [
  { key: "Fajr", name: "Фаджр", sub: "Утренний", gen: "Фаджра", obligatory: true },
  { key: "Sunrise", name: "Восход", sub: "Шурук", gen: "восхода", obligatory: false },
  { key: "Dhuhr", name: "Зухр", sub: "Полуденный", gen: "Зухра", obligatory: true },
  { key: "Asr", name: "Аср", sub: "Послеполуденный", gen: "Асра", obligatory: true },
  { key: "Maghrib", name: "Магриб", sub: "Закатный", gen: "Магриба", obligatory: true },
  { key: "Isha", name: "Иша", sub: "Ночной", gen: "Иши", obligatory: true },
];

export interface DayTimings {
  /** Дата YYYY-MM-DD в часовом поясе места. */
  date: string;
  times: Record<PrayerKey, string>;
  methodName: string;
  params: { Fajr?: number | string; Isha?: number | string };
  tz: string;
}

export const HIGH_LAT_THRESHOLD = 48;

/* ---------- Время в часовом поясе места ---------- */

export interface ZoneNow {
  dateKey: string;
  seconds: number;
}

export function nowInZone(tz: string, now: Date = new Date()): ZoneNow {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
  }
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return {
    dateKey: `${g("year")}-${pad2(g("month"))}-${pad2(g("day"))}`,
    seconds: (g("hour") % 24) * 3600 + g("minute") * 60 + g("second"),
  };
}

export function timeToSeconds(hhmm: string): number {
  const m = /(\d{1,2}):(\d{2})/.exec(hhmm);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : 0;
}

export function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h} ч ${pad2(m)} мин` : `${m} мин ${pad2(r)} с`;
}

export function formatParam(v: number | string | undefined): string {
  if (v === undefined) return "—";
  return typeof v === "number" ? `${v}°` : String(v);
}

/** Ближайший обязательный намаз. Восход в расчёт не входит. */
export function nextPrayer(
  today: DayTimings,
  tomorrow: DayTimings | null,
  nowSec: number,
): { key: PrayerKey; remaining: number } | null {
  for (const p of PRAYERS) {
    if (!p.obligatory) continue;
    const t = timeToSeconds(today.times[p.key]);
    if (t > nowSec) return { key: p.key, remaining: t - nowSec };
  }
  const fajr = timeToSeconds((tomorrow ?? today).times.Fajr);
  return { key: "Fajr", remaining: 86400 - nowSec + fajr };
}

/* ---------- Запрос к AlAdhan API ---------- */

interface AladhanResponse {
  code: number;
  data?: {
    timings?: Record<string, string>;
    meta?: { method?: { name?: string; params?: { Fajr?: number | string; Isha?: number | string } } };
  };
}

const CACHE_KEY = "aristo:prayer-cache:v1";

function readCache(): Record<string, DayTimings> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DayTimings>) : {};
  } catch {
    return {};
  }
}

function writeCache(key: string, value: DayTimings, todayKey: string) {
  try {
    const all = readCache();
    all[key] = value;
    const keep = addDays(todayKey, -2);
    for (const k of Object.keys(all)) if (all[k].date < keep) delete all[k];
    localStorage.setItem(CACHE_KEY, JSON.stringify(all));
  } catch {
    /* хранилище недоступно — работаем без кэша */
  }
}

export async function fetchDayTimings(
  prefs: PrayerPrefs,
  dateKey: string,
  signal?: AbortSignal,
): Promise<DayTimings> {
  const { place, method, school, highLat } = prefs;
  const cacheKey = `${place.lat.toFixed(3)},${place.lon.toFixed(3)}|${place.tz}|${method}|${school}|${highLat}|${dateKey}`;
  const cached = readCache()[cacheKey];
  if (cached) return cached;

  const [y, m, d] = dateKey.split("-");
  const qs = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    method: String(method),
    school: String(school),
    timezonestring: place.tz,
  });
  if (highLat) qs.set("latitudeAdjustmentMethod", String(highLat));
  const res = await fetch(`https://api.aladhan.com/v1/timings/${d}-${m}-${y}?${qs}`, { signal });
  if (!res.ok) throw new Error(`Сервис времени намаза вернул ошибку ${res.status}`);
  const json = (await res.json()) as AladhanResponse;
  const t = json.data?.timings;
  if (json.code !== 200 || !t) throw new Error("Сервис времени намаза вернул неожиданный ответ");
  const times = {} as Record<PrayerKey, string>;
  for (const p of PRAYERS) {
    const v = t[p.key];
    if (!v || !/(\d{1,2}):(\d{2})/.test(v)) throw new Error(`В ответе нет времени для «${p.name}»`);
    const mm = /(\d{1,2}):(\d{2})/.exec(v)!;
    times[p.key] = `${pad2(Number(mm[1]))}:${mm[2]}`;
  }
  const day: DayTimings = {
    date: dateKey,
    times,
    methodName: json.data?.meta?.method?.name ?? "",
    params: json.data?.meta?.method?.params ?? {},
    tz: place.tz,
  };
  writeCache(cacheKey, day, dateKey);
  return day;
}

/* ---------- Хук ---------- */

export type PrayerState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; today: DayTimings; tomorrow: DayTimings | null };

export function usePrayerTimes(prefs: PrayerPrefs) {
  const tz = prefs.place.tz;
  const [now, setNow] = useState<ZoneNow>(() => nowInZone(tz));
  const [state, setState] = useState<PrayerState>({ status: "loading" });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setNow(nowInZone(tz));
    const id = setInterval(() => setNow(nowInZone(tz)), 1000);
    return () => clearInterval(id);
  }, [tz]);

  const dateKey = now.dateKey;
  const { lat, lon } = prefs.place;
  const { method, school, highLat } = prefs;

  useEffect(() => {
    const ac = new AbortController();
    setState({ status: "loading" });
    (async () => {
      try {
        const [today, tomorrow] = await Promise.all([
          fetchDayTimings(prefs, dateKey, ac.signal),
          fetchDayTimings(prefs, addDays(dateKey, 1), ac.signal).catch(() => null),
        ]);
        if (!ac.signal.aborted) setState({ status: "ready", today, tomorrow });
      } catch (e) {
        if (ac.signal.aborted) return;
        const offline = typeof navigator !== "undefined" && navigator.onLine === false;
        setState({
          status: "error",
          message: offline ? "Нет подключения к интернету." : e instanceof Error ? e.message : "Неизвестная ошибка",
        });
      }
    })();
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lon, tz, method, school, highLat, dateKey, reload]);

  return { state, now, retry: () => setReload((n) => n + 1) };
}
