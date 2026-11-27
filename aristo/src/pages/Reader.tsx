import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Icon } from "../components/Icon";
import { Container, Notice, PageIntro, btnOutline, btnPine } from "../components/ui";
import { useAyahPlayer } from "../hooks/useAyahPlayer";
import { BASMALA, TRANSLATIONS, loadSurah, translationById, type SurahContent } from "../lib/quran";
import { SURAHS, surahById, type SurahMeta } from "../data/surahs";
import { useStore } from "../store";

type Filter = "all" | "Мекканская" | "Мединская";

export default function Reader() {
  const [params, setParams] = useSearchParams();
  const { translation, setTranslation, lastRead } = useStore();
  const panelRef = useRef<HTMLDivElement>(null);

  const selected = surahById(Number(params.get("surah")) || 1);
  const targetAyah = Number(params.get("ayah")) || null;

  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return SURAHS.filter((x) => (filter === "all" || x.place === filter) && (!s || x.name.toLowerCase().includes(s) || x.arabic.includes(s) || String(x.id) === s));
  }, [filter, q]);

  const choose = (id: number) => {
    setParams({ surah: String(id) }, { replace: true });
    if (window.matchMedia("(max-width: 1023px)").matches) {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const last = lastRead ? surahById(lastRead.surah) : null;

  return (
    <>
      <PageIntro eyebrow="ЧТЕНИЕ" title="Священный Коран" subtitle="Арабский текст, перевод смыслов и аудио. Нажмите закладку у аята, чтобы запомнить место чтения.">
        <div className="flex flex-wrap items-center gap-3">
          {lastRead && last && (
            <Link to={`/quran?surah=${lastRead.surah}&ayah=${lastRead.ayah}`} className={btnOutline}>
              <Icon name="bookmark" size={16} /> Продолжить: {last.name}, аят {lastRead.ayah}
            </Link>
          )}
          <div>
            <label htmlFor="translation" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
              ПЕРЕВОД
            </label>
            <select id="translation" value={translation} onChange={(e) => setTranslation(e.target.value)} className="h-[47px] rounded-[4px] border border-line bg-paper px-3 text-[13px]">
              {TRANSLATIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </PageIntro>

      <Container className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="rounded-[10px] border border-line bg-paper">
          <div className="space-y-3 border-b border-line p-4">
            <div className="relative">
              <Icon name="search" size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Название или номер суры"
                aria-label="Поиск суры"
                className="h-10 w-full rounded-[4px] border border-line bg-cream pr-3 pl-9 text-[13px]"
              />
            </div>
            <div className="flex gap-1.5" role="group" aria-label="Фильтр по месту ниспослания">
              {(["all", "Мекканская", "Мединская"] as Filter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={`h-8 flex-1 rounded-full text-xs font-semibold transition ${filter === f ? "bg-pine text-white" : "bg-sand text-pine hover:bg-gold-soft"}`}
                >
                  {f === "all" ? "Все" : f === "Мекканская" ? "Мекканские" : "Мединские"}
                </button>
              ))}
            </div>
          </div>
          <ul className="max-h-[420px] overflow-y-auto lg:max-h-[calc(100vh-260px)]">
            {list.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => choose(s.id)}
                  aria-current={s.id === selected.id ? "true" : undefined}
                  className={`flex w-full items-center gap-3 border-b border-line/70 px-4 py-3 text-left transition ${s.id === selected.id ? "bg-gold-soft" : "hover:bg-sand"}`}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-xs font-bold text-pine">{s.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink">{s.name}</span>
                    <span className="block text-[11px] text-muted">
                      {s.place}
                      {s.disputed ? "*" : ""} · {s.total} ая.
                    </span>
                  </span>
                  <span className="font-display text-[22px] text-pine" lang="ar" dir="rtl">
                    {s.arabic}
                  </span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="p-6 text-center text-sm text-muted">Ничего не найдено.</li>}
          </ul>
          <p className="border-t border-line px-4 py-2.5 text-[11px] leading-relaxed text-muted">
            * Место ниспослания указано по каталогу AlQuran.cloud; у учёных по этой суре есть расхождения во мнениях.
          </p>
        </aside>

        <div ref={panelRef} className="scroll-mt-24">
          <SurahPanel key={`${selected.id}|${translation}`} meta={selected} translationId={translation} targetAyah={targetAyah} />
        </div>
      </Container>
    </>
  );
}

type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: SurahContent };

function SurahPanel({ meta, translationId, targetAyah }: { meta: SurahMeta; translationId: string; targetAyah: number | null }) {
  const { lastRead, setLastRead, touch } = useStore();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const player = useAyahPlayer(meta.id, meta.total, touch);
  const tr = translationById(translationId);

  useEffect(() => {
    let alive = true;
    setLoad({ status: "loading" });
    loadSurah(meta.id, translationId)
      .then((data) => alive && setLoad({ status: "ready", data }))
      .catch((e: unknown) => alive && setLoad({ status: "error", message: e instanceof Error ? e.message : "Неизвестная ошибка" }));
    return () => {
      alive = false;
    };
  }, [meta.id, translationId, attempt]);

  useEffect(() => {
    if (load.status === "ready" && targetAyah) {
      document.getElementById(`ayah-${targetAyah}`)?.scrollIntoView({ block: "center" });
    }
  }, [load.status, targetAyah]);

  return (
    <section className="rounded-[10px] border border-line bg-paper">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line p-5 sm:p-7">
        <div>
          <h2 className="font-display text-[34px] leading-none text-pine">
            {meta.id}. {meta.name}
          </h2>
          <p className="mt-2 text-xs text-muted">
            {meta.place}
            {meta.disputed ? "*" : ""} сура · {meta.total} ая.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-display text-[44px] leading-none text-pine" lang="ar" dir="rtl">
            {meta.arabic}
          </span>
          <button type="button" onClick={player.toggleSurah} className={btnPine} aria-pressed={player.queue && player.playing}>
            <Icon name={player.queue && player.playing ? "pause" : "play"} size={16} />
            {player.queue && player.playing ? "Пауза" : "Слушать суру"}
          </button>
        </div>
      </header>

      {player.error && (
        <div className="px-5 pt-4 sm:px-7">
          <Notice tone="error">Не удалось загрузить аудио. Проверьте подключение к интернету.</Notice>
        </div>
      )}

      {load.status === "loading" && <p className="p-10 text-center text-sm text-muted">Загружаем суру…</p>}
      {load.status === "error" && (
        <div className="space-y-3 p-6 sm:p-7">
          <Notice tone="error">Не удалось загрузить текст суры. {load.message}</Notice>
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className={btnOutline}>
            <Icon name="refresh" size={15} /> Повторить
          </button>
        </div>
      )}

      {load.status === "ready" && (
        <>
          {meta.id !== 1 && meta.id !== 9 && (
            <p className="px-5 pt-7 text-center font-display text-[30px] text-pine sm:px-7" lang="ar" dir="rtl">
              {BASMALA}
            </p>
          )}
          <ol>
            {load.data.ayahs.map((a) => {
              const active = player.current === a.n;
              const isLast = lastRead?.surah === meta.id && lastRead.ayah === a.n;
              return (
                <li key={a.n} id={`ayah-${a.n}`} className={`scroll-mt-28 border-b border-line/70 px-5 py-5 transition sm:px-7 ${active ? "bg-gold-soft/60" : ""}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex shrink-0 flex-col items-center gap-2">
                      <span className="grid h-8 w-8 place-items-center rounded-full border border-line text-xs font-bold text-pine">{a.n}</span>
                      <button
                        type="button"
                        onClick={() => player.toggleVerse(a.n)}
                        aria-label={`${active && player.playing ? "Пауза" : "Слушать"}: аят ${a.n}`}
                        className="grid h-8 w-8 place-items-center rounded-full bg-sand text-pine transition hover:bg-gold-soft"
                      >
                        <Icon name={active && player.playing ? "pause" : "play"} size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setLastRead(meta.id, a.n)}
                        aria-pressed={isLast}
                        aria-label={`Отметить аят ${a.n} как последний прочитанный`}
                        title="Отметить как последний прочитанный"
                        className={`grid h-8 w-8 place-items-center rounded-full transition ${isLast ? "bg-gold text-white" : "bg-sand text-pine hover:bg-gold-soft"}`}
                      >
                        <Icon name="bookmark" size={14} />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p lang="ar" dir="rtl" className="font-display text-[30px] leading-[2.1] text-ink sm:text-[34px]">
                        {a.ar}
                      </p>
                      {a.tr && <p className="mt-2 text-[15px] leading-relaxed text-ink/85">{a.tr}</p>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <footer className="space-y-1.5 p-5 text-[11px] leading-relaxed text-muted sm:p-7">
            <p>
              <strong>Арабский текст:</strong> AlQuran.cloud (Islamic Network), издание «Uthmani»; среди источников сервис указывает Tanzil.net.
            </p>
            <p>
              <strong>Перевод смыслов:</strong> {tr.translator} (издание {tr.id}). {tr.note} Это перевод смыслов, а не сам Коран.
            </p>
            <p>
              <strong>Аудио:</strong> Мишари Рашид аль-Афаси, файлы EveryAyah.com.{" "}
              <Link to="/sources" className="underline">
                Все источники
              </Link>
            </p>
          </footer>
        </>
      )}
    </section>
  );
}
