import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { Notice, btnOutline, btnPine } from "./ui";
import { SURAHS, surahById } from "../data/surahs";
import { ayahAudioUrl, loadSurah, translationById, type Ayah } from "../lib/quran";
import { shuffle } from "../lib/quizGen";
import { useStore } from "../store";

interface Item extends Ayah {
  surah: number;
}

/** Самопроверка памяти: показываем перевод, человек вспоминает аят, раскрывает его и сам оценивает ответ. */
export default function RecallTrainer({ initialHard = false }: { initialHard?: boolean }) {
  const { translation, recall, recordRecall, recordSession } = useStore();
  const tr = translationById(translation);

  const [surah, setSurah] = useState(1);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(7);
  const [hardOnly, setHardOnly] = useState(initialHard);
  const [random, setRandom] = useState(false);

  const [items, setItems] = useState<Item[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const saved = useRef(false);

  const meta = surahById(surah);
  const hardKeys = Object.entries(recall).filter(([, r]) => !r.lastCorrect).map(([k]) => k);

  useEffect(() => () => audioRef.current?.pause(), []);

  const changeSurah = (id: number) => {
    setSurah(id);
    setFrom(1);
    setTo(Math.min(surahById(id).total, 10));
  };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      let list: Item[];
      if (hardOnly) {
        const bySurah = new Map<number, number[]>();
        for (const k of hardKeys) {
          const [s, a] = k.split(":").map(Number);
          bySurah.set(s, [...(bySurah.get(s) ?? []), a]);
        }
        const loaded = await Promise.all([...bySurah.keys()].map((s) => loadSurah(s, translation)));
        list = loaded.flatMap((c) => c.ayahs.filter((a) => bySurah.get(c.surah)!.includes(a.n)).map((a) => ({ ...a, surah: c.surah })));
      } else {
        const c = await loadSurah(surah, translation);
        const lo = Math.max(1, Math.min(from, to));
        const hi = Math.min(meta.total, Math.max(from, to));
        list = c.ayahs.filter((a) => a.n >= lo && a.n <= hi).map((a) => ({ ...a, surah }));
      }
      if (!list.length) throw new Error("Нет аятов для проверки при выбранных параметрах.");
      setItems(random ? shuffle(list) : list);
      setIndex(0);
      setRevealed(false);
      setRight(0);
      setDone(false);
      saved.current = false;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить аяты");
    } finally {
      setBusy(false);
    }
  };

  const grade = (ok: boolean) => {
    if (!items) return;
    const cur = items[index];
    recordRecall(`${cur.surah}:${cur.n}`, ok);
    const newRight = right + (ok ? 1 : 0);
    setRight(newRight);
    audioRef.current?.pause();
    if (index + 1 >= items.length) {
      setDone(true);
      if (!saved.current) {
        saved.current = true;
        recordSession({ mode: "recall", label: hardOnly ? "Трудные аяты" : `Сура «${meta.name}»`, total: items.length, correct: newRight });
      }
    } else {
      setIndex(index + 1);
      setRevealed(false);
    }
  };

  const play = (cur: Item) => {
    audioRef.current?.pause();
    const a = new Audio(ayahAudioUrl(cur.surah, cur.n));
    audioRef.current = a;
    a.play().catch(() => undefined);
  };

  if (items && done) {
    return (
      <div className="rounded-[10px] border border-line bg-paper p-8 text-center">
        <p className="text-xs font-bold tracking-[2px] text-gold">ИТОГ ПРОВЕРКИ</p>
        <p className="mt-2 font-display text-[52px] leading-none text-pine">
          {right} из {items.length}
        </p>
        <p className="mt-2 text-sm text-muted">Это ваша самооценка. Аяты, в которых вы ошиблись, попадут в список «трудных» для повторения.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => setItems(null)} className={btnPine}>
            Новая проверка
          </button>
          <Link to="/progress" className={btnOutline}>
            Мой прогресс
          </Link>
        </div>
      </div>
    );
  }

  if (items) {
    const cur = items[index];
    return (
      <div className="rounded-[10px] border border-line bg-paper p-5 sm:p-8">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            Сура «{surahById(cur.surah).name}», аят {cur.n} · {index + 1} из {items.length}
          </span>
          <button type="button" onClick={() => setItems(null)} className="underline">
            Выйти
          </button>
        </div>
        <p className="mt-6 text-xs font-bold tracking-[2px] text-gold">ВСПОМНИТЕ АЯТ ПО ПЕРЕВОДУ</p>
        <p className="mt-2 text-[18px] leading-relaxed text-ink">{cur.tr}</p>
        <p className="mt-1 text-[11px] text-muted">Перевод: {tr.label}</p>

        {!revealed ? (
          <button type="button" onClick={() => setRevealed(true)} className={`${btnPine} mt-6`}>
            <Icon name="eye" size={16} /> Показать аят
          </button>
        ) : (
          <>
            <p lang="ar" dir="rtl" className="mt-6 rounded-[8px] bg-sand/70 p-5 font-display text-[32px] leading-[2.1] text-ink">
              {cur.ar}
            </p>
            <button type="button" onClick={() => play(cur)} className={`${btnOutline} mt-3 !h-10`}>
              <Icon name="volume" size={15} /> Послушать
            </button>
            <p className="mt-5 text-sm font-semibold text-ink">Вы прочитали аят без ошибок?</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" onClick={() => grade(true)} className={btnPine}>
                <Icon name="check" size={15} /> Вспомнил(а) верно
              </button>
              <button type="button" onClick={() => grade(false)} className={btnOutline}>
                Ошибся(лась) / не вспомнил(а)
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-[10px] border border-line bg-paper p-5 sm:p-8">
      <p className="text-[14px] leading-relaxed text-ink/85">
        Выберите суру и диапазон аятов. Приложение покажет перевод, вы вспоминаете аят вслух, затем раскрываете его и честно оцениваете себя. Результаты сохраняются, а аяты с ошибками
        попадают в список для повторения.
      </p>
      <div className={`mt-5 grid gap-4 sm:grid-cols-[1fr_120px_120px] ${hardOnly ? "opacity-50" : ""}`}>
        <div>
          <label htmlFor="recall-surah" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
            СУРА
          </label>
          <select id="recall-surah" disabled={hardOnly} value={surah} onChange={(e) => changeSurah(Number(e.target.value))} className="h-10 w-full rounded-[4px] border border-line bg-paper px-3 text-[13px]">
            {SURAHS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}. {s.name} ({s.total})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="recall-from" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
            С АЯТА
          </label>
          <input id="recall-from" type="number" min={1} max={meta.total} disabled={hardOnly} value={from} onChange={(e) => setFrom(Number(e.target.value) || 1)} className="h-10 w-full rounded-[4px] border border-line bg-paper px-3 text-[13px]" />
        </div>
        <div>
          <label htmlFor="recall-to" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
            ПО АЯТ
          </label>
          <input id="recall-to" type="number" min={1} max={meta.total} disabled={hardOnly} value={to} onChange={(e) => setTo(Number(e.target.value) || 1)} className="h-10 w-full rounded-[4px] border border-line bg-paper px-3 text-[13px]" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={random} onChange={(e) => setRandom(e.target.checked)} /> Вперемешку
        </label>
        <label className={`flex items-center gap-2 ${hardKeys.length ? "" : "opacity-50"}`}>
          <input type="checkbox" disabled={!hardKeys.length} checked={hardOnly} onChange={(e) => setHardOnly(e.target.checked)} /> Только трудные аяты ({hardKeys.length})
        </label>
      </div>
      {error && <Notice tone="error" className="mt-4">{error}</Notice>}
      <button type="button" disabled={busy} onClick={start} className={`${btnPine} mt-5`}>
        {busy ? "Загрузка…" : "Начать"}
      </button>
    </div>
  );
}
