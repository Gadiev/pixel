import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { Notice, btnOutline } from "./ui";
import { useStore } from "../store";
import {
  HIGH_LAT_THRESHOLD,
  PRAYERS,
  PRAYER_METHODS,
  PRESET_PLACES,
  formatCountdown,
  formatParam,
  methodById,
  nextPrayer,
  placeKey,
  placeLabel,
  searchPlaces,
  usePrayerTimes,
  type Place,
  type PrayerPrefs,
} from "../lib/prayer";

const selectCls = "h-10 w-full rounded-[4px] border border-line bg-paper px-3 text-[13px] text-ink";

export default function PrayerWidget() {
  const { prayer, setPrayer } = useStore();
  const { state, now, retry } = usePrayerTimes(prayer);

  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const update = (patch: Partial<PrayerPrefs>) => setPrayer({ ...prayer, ...patch });

  const places = PRESET_PLACES.some((p) => placeKey(p) === placeKey(prayer.place)) ? PRESET_PLACES : [prayer.place, ...PRESET_PLACES];

  const choosePlace = (p: Place) => {
    setPrayer({ ...prayer, place: p });
    setSearching(false);
    setResults(null);
    setQuery("");
  };

  const runSearch = async (e: FormEvent) => {
    e.preventDefault();
    setSearchBusy(true);
    setSearchError(null);
    try {
      const r = await searchPlaces(query);
      setResults(r);
    } catch (err) {
      setResults(null);
      setSearchError(err instanceof Error ? err.message : "Не удалось выполнить поиск");
    } finally {
      setSearchBusy(false);
    }
  };

  const locate = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("Браузер не поддерживает определение местоположения.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        choosePlace({
          name: "Моё местоположение",
          lat: Math.round(pos.coords.latitude * 1000) / 1000,
          lon: Math.round(pos.coords.longitude * 1000) / 1000,
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        }),
      () => setGeoError("Не удалось определить местоположение — проверьте разрешение в браузере."),
      { timeout: 10000 },
    );
  };

  // Сбрасываем подсказки об ошибках при смене места
  useEffect(() => setGeoError(null), [prayer.place]);

  const dateLabel = new Date(`${now.dateKey}T12:00:00Z`).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

  const next = state.status === "ready" ? nextPrayer(state.today, state.tomorrow, now.seconds) : null;
  const nextInfo = next ? PRAYERS.find((p) => p.key === next.key) : undefined;

  return (
    <section aria-label="Время намаза" className="rounded-[10px] border border-line bg-paper p-5 text-ink shadow-[0_18px_40px_-28px_rgba(6,78,59,.5)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[26px] leading-none text-pine">Время намаза</h2>
          <p className="mt-1.5 text-xs text-muted">
            {dateLabel} · {placeLabel(prayer.place)}
          </p>
        </div>
        <Icon name="clock" className="text-gold" />
      </div>

      {/* Место */}
      <div className="mt-4">
        <label htmlFor="prayer-place" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
          ГОРОД
        </label>
        <select
          id="prayer-place"
          className={selectCls}
          value={placeKey(prayer.place)}
          onChange={(e) => {
            if (e.target.value === "__search__") {
              setSearching(true);
              return;
            }
            const p = places.find((x) => placeKey(x) === e.target.value);
            if (p) choosePlace(p);
          }}
        >
          {places.map((p) => (
            <option key={placeKey(p)} value={placeKey(p)}>
              {placeLabel(p)}
            </option>
          ))}
          <option value="__search__">Найти другой город…</option>
        </select>
      </div>

      {searching && (
        <div className="mt-3 rounded-[6px] border border-line bg-sand/60 p-3">
          <form onSubmit={runSearch} className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Название города"
              aria-label="Название города"
              className="h-10 min-w-0 flex-1 rounded-[4px] border border-line bg-paper px-3 text-[13px]"
            />
            <button type="submit" disabled={searchBusy || query.trim().length < 2} className={`${btnOutline} !h-10 !px-4`}>
              {searchBusy ? "Поиск…" : "Найти"}
            </button>
          </form>
          <button type="button" onClick={locate} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-pine underline">
            <Icon name="locate" size={14} /> Использовать моё местоположение
          </button>
          {geoError && <p className="mt-2 text-xs text-[#8f3a28]">{geoError}</p>}
          {searchError && <p className="mt-2 text-xs text-[#8f3a28]">{searchError}</p>}
          {results && results.length === 0 && <p className="mt-2 text-xs text-muted">Ничего не найдено. Попробуйте другое написание.</p>}
          {results && results.length > 0 && (
            <ul className="mt-2 max-h-48 divide-y divide-line overflow-y-auto rounded-[4px] border border-line bg-paper">
              {results.map((r, i) => (
                <li key={`${placeKey(r)}-${i}`}>
                  <button type="button" onClick={() => choosePlace(r)} className="block w-full px-3 py-2 text-left text-[13px] hover:bg-sand">
                    {placeLabel(r)}
                    <span className="ml-2 text-[11px] text-muted">{r.tz}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => setSearching(false)} className="mt-2 block text-xs text-muted underline">
            Закрыть поиск
          </button>
        </div>
      )}

      {/* Время */}
      <div className="mt-5" aria-live="polite">
        {state.status === "loading" && <p className="py-8 text-center text-sm text-muted">Загружаем время намаза…</p>}
        {state.status === "error" && (
          <div className="py-2">
            <Notice tone="error">Не удалось получить время намаза. {state.message}</Notice>
            <button type="button" onClick={retry} className={`${btnOutline} mt-3 !h-10`}>
              <Icon name="refresh" size={15} /> Повторить
            </button>
          </div>
        )}
        {state.status === "ready" && next && nextInfo && (
          <>
            <div className="mb-3 rounded-[6px] bg-pine px-4 py-3 text-white">
              <div className="text-[11px] font-bold tracking-[1.6px] text-[#e8b55d]">БЛИЖАЙШИЙ НАМАЗ</div>
              <div className="mt-1 flex items-baseline justify-between gap-3">
                <span className="font-display text-[28px] leading-none">{nextInfo.name}</span>
                <span className="text-sm font-semibold">через {formatCountdown(next.remaining)}</span>
              </div>
            </div>
            <ul className="divide-y divide-line">
              {PRAYERS.map((p) => {
                const isNext = p.key === next.key;
                return (
                  <li key={p.key} className={`flex items-center justify-between py-2.5 ${isNext ? "font-bold text-pine" : ""}`}>
                    <span>
                      <span className="text-[14px]">{p.name}</span>
                      <span className="ml-2 text-[11px] font-normal text-muted">{p.sub}</span>
                    </span>
                    <span className={`tabular-nums text-[15px] ${p.obligatory ? "" : "text-muted"}`}>{state.today.times[p.key]}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[11px] text-muted">Время указано по часовому поясу города ({prayer.place.tz}).</p>
          </>
        )}
      </div>

      {/* Настройки расчёта */}
      <details className="mt-4 rounded-[6px] border border-line">
        <summary className="flex cursor-pointer items-center gap-2 px-3.5 py-2.5 text-[13px] font-semibold text-pine">
          <Icon name="settings" size={15} /> Метод расчёта и мазхаб
        </summary>
        <div className="space-y-3 border-t border-line px-3.5 py-3.5">
          <div>
            <label htmlFor="prayer-method" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
              МЕТОД РАСЧЁТА
            </label>
            <select id="prayer-method" className={selectCls} value={prayer.method} onChange={(e) => update({ method: Number(e.target.value) })}>
              {PRAYER_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.region}
                </option>
              ))}
            </select>
            {state.status === "ready" && (
              <p className="mt-1.5 text-[11px] text-muted">
                Углы солнца под горизонтом: Фаджр {formatParam(state.today.params.Fajr)}, Иша {formatParam(state.today.params.Isha)}. Значения взяты из ответа сервиса.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="prayer-school" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
              РАСЧЁТ АСРА
            </label>
            <select id="prayer-school" className={selectCls} value={prayer.school} onChange={(e) => update({ school: Number(e.target.value) as 0 | 1 })}>
              <option value={0}>Стандартный (шафииты, малики, ханбалиты)</option>
              <option value={1}>Ханафитский (Аср позже)</option>
            </select>
          </div>
          {Math.abs(prayer.place.lat) >= HIGH_LAT_THRESHOLD && (
            <div>
              <label htmlFor="prayer-highlat" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
                ВЫСОКИЕ ШИРОТЫ
              </label>
              <select id="prayer-highlat" className={selectCls} value={prayer.highLat} onChange={(e) => update({ highLat: Number(e.target.value) as 0 | 1 | 2 | 3 })}>
                <option value={0}>По умолчанию (как у выбранного метода)</option>
                <option value={3}>По углу</option>
                <option value={2}>Одна седьмая ночи</option>
                <option value={1}>Середина ночи</option>
              </select>
              <p className="mt-1.5 text-[11px] text-muted">Летом в северных городах солнце не опускается достаточно глубоко, и Фаджр с Ишей считаются по особым правилам.</p>
            </div>
          )}
          <p className="text-[11px] text-muted">Выбранный метод: {methodById(prayer.method).name}.</p>
        </div>
      </details>

      <p className="mt-4 text-[11px] leading-relaxed text-muted">
        Время рассчитывает сервис <strong>AlAdhan</strong> (Islamic Network); поиск городов — Open-Meteo / GeoNames. Это астрономический расчёт — в вашей мечети время может отличаться,
        ориентируйтесь на местный муфтият.{" "}
        <Link to="/sources" className="underline">
          Подробнее об источниках
        </Link>
      </p>
    </section>
  );
}
