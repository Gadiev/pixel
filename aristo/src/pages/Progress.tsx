import { Link } from "react-router-dom";
import { Container, Notice, PageIntro, btnOutline } from "../components/ui";
import { Icon } from "../components/Icon";
import { SURAHS, surahById } from "../data/surahs";
import { TAJWEED, lessonById } from "../data/tajweed";
import { lastDays, localDateKey } from "../lib/dates";
import { MODE_LABELS, useStore, type QuizMode } from "../store";

const pct = (c: number, a: number) => (a ? Math.round((c / a) * 100) : null);

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[10px] border border-line bg-paper p-5">
      <p className="text-[11px] font-bold tracking-[1.6px] text-muted">{label}</p>
      <p className="mt-2 font-display text-[40px] leading-none text-pine">{value}</p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export default function Progress() {
  const s = useStore();
  const today = localDateKey();
  const days = lastDays(14, today);
  const active = new Set(s.activityDays);

  const lessonsDone = TAJWEED.filter((l) => s.completedLessons.includes(l.id)).length;
  const totals = Object.values(s.modeStats).reduce((t, m) => ({ answered: t.answered + m.answered, correct: t.correct + m.correct }), { answered: 0, correct: 0 });
  const acc = pct(totals.correct, totals.answered);
  const hard = Object.entries(s.recall).filter(([, r]) => !r.lastCorrect);
  const checked = Object.keys(s.recall).length;
  const topics = Object.entries(s.topicStats)
    .filter(([id, t]) => t.answered > 0 && lessonById(id))
    .sort((a, b) => a[1].correct / a[1].answered - b[1].correct / b[1].answered);
  const empty = s.activityDays.length === 0;

  const exportData = () => {
    const blob = new Blob([JSON.stringify(s, (k, v) => (typeof v === "function" ? undefined : v), 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aristo-progress-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    if (window.confirm("Удалить весь ваш прогресс на этом устройстве? Это действие нельзя отменить.")) s.reset();
  };

  return (
    <>
      <PageIntro eyebrow="ВАШИ ДАННЫЕ" title="Мой прогресс" subtitle="Здесь только то, что вы действительно сделали. Данные хранятся в этом браузере." />
      <Container className="space-y-8">
        {empty && (
          <Notice tone="info">
            Пока нет данных. Отметьте аят в разделе «Коран», изучите урок таджвида или пройдите тест — и здесь появится ваша статистика.
          </Notice>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="СЕРИЯ" value={`${s.streak}`} hint={s.streak > 0 ? "дней подряд с занятиями" : "занимайтесь каждый день"} />
          <Stat label="УРОКИ ТАДЖВИДА" value={`${lessonsDone}/${TAJWEED.length}`} hint="отмечено вами как изученные" />
          <Stat label="ОТВЕТЫ В ТЕСТАХ" value={`${totals.answered}`} hint={acc === null ? "тестов ещё не было" : `верных: ${acc}%`} />
          <Stat label="ПРОВЕРОК ПО ПАМЯТИ" value={`${checked}`} hint={checked ? `аятов с ошибками: ${hard.length}` : "аятов проверено"} />
        </div>

        <section className="rounded-[10px] border border-line bg-paper p-5">
          <h2 className="font-display text-[26px] text-pine">Занятия за 14 дней</h2>
          <div className="mt-3 flex flex-wrap gap-2" role="list" aria-label="Дни с занятиями">
            {days.map((d) => (
              <div key={d} role="listitem" title={d} className={`grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold ${active.has(d) ? "bg-pine text-white" : "bg-sand text-muted"} ${d === today ? "ring-2 ring-gold" : ""}`}>
                {Number(d.slice(8))}
                <span className="sr-only">{active.has(d) ? " — были занятия" : " — занятий не было"}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Занятием считается: отметка аята, отметка урока, завершённый тест или проверка по памяти.</p>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-[10px] border border-line bg-paper p-5">
            <h2 className="font-display text-[26px] text-pine">Чтение</h2>
            {s.lastRead ? (
              <p className="mt-3 text-sm">
                Последнее отмеченное место: сура «{surahById(s.lastRead.surah).name}», аят {s.lastRead.ayah} из {surahById(s.lastRead.surah).total}.{" "}
                <Link to={`/quran?surah=${s.lastRead.surah}&ayah=${s.lastRead.ayah}`} className="font-semibold text-pine underline">
                  Продолжить
                </Link>
              </p>
            ) : (
              <p className="mt-3 text-sm text-muted">Вы ещё не отмечали место чтения. Нажмите значок закладки у аята в разделе «Коран».</p>
            )}
          </section>

          <section className="rounded-[10px] border border-line bg-paper p-5">
            <h2 className="font-display text-[26px] text-pine">Тесты по режимам</h2>
            <table className="mt-3 w-full text-left text-[13px]">
              <tbody className="divide-y divide-line">
                {(Object.keys(MODE_LABELS) as QuizMode[]).map((m) => {
                  const t = s.modeStats[m];
                  const p = pct(t.correct, t.answered);
                  return (
                    <tr key={m}>
                      <td className="py-2 font-semibold">{MODE_LABELS[m]}</td>
                      <td className="py-2 text-muted">{t.answered ? `${t.correct} из ${t.answered}` : "—"}</td>
                      <td className="py-2 text-right font-semibold text-pine">{p === null ? "" : `${p}%`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>

        <section className="rounded-[10px] border border-line bg-paper p-5">
          <h2 className="font-display text-[26px] text-pine">Уроки таджвида</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {TAJWEED.map((l) => {
              const done = s.completedLessons.includes(l.id);
              return (
                <li key={l.id}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-[6px] border border-line px-3 py-2.5 text-[13px] hover:bg-sand/60">
                    <input type="checkbox" checked={done} onChange={() => s.toggleLesson(l.id)} />
                    <span className={done ? "text-pine" : ""}>{l.title}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        {topics.length > 0 && (
          <section className="rounded-[10px] border border-line bg-paper p-5">
            <h2 className="font-display text-[26px] text-pine">Точность по темам таджвида</h2>
            <p className="mt-1 text-xs text-muted">Сначала — темы, в которых больше ошибок. Если ответов по теме мало, цифры ненадёжны.</p>
            <ul className="mt-3 divide-y divide-line text-[13px]">
              {topics.map(([id, t]) => (
                <li key={id} className="flex items-center justify-between gap-3 py-2">
                  <span>{lessonById(id)!.title}</span>
                  <span className="flex items-center gap-3 text-muted">
                    {t.correct} из {t.answered}
                    <span className="w-10 text-right font-semibold text-pine">{pct(t.correct, t.answered)}%</span>
                    <Link to={`/practice?mode=tajweed&topic=${id}`} className="text-pine underline">
                      Повторить
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {hard.length > 0 && (
          <section className="rounded-[10px] border border-line bg-paper p-5">
            <h2 className="font-display text-[26px] text-pine">Аяты для повторения</h2>
            <p className="mt-1 text-xs text-muted">Аяты, в которых вы ошиблись при последней проверке по памяти.</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {hard.slice(0, 40).map(([k]) => {
                const [su, ay] = k.split(":");
                return (
                  <li key={k}>
                    <Link to={`/quran?surah=${su}&ayah=${ay}`} className="rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-pine hover:bg-gold-soft">
                      {SURAHS[Number(su) - 1]?.name} · {ay}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link to="/practice?mode=recall&hard=1" className={`${btnOutline} mt-4`}>
              Повторить трудные аяты
            </Link>
          </section>
        )}

        {s.sessions.length > 0 && (
          <section className="rounded-[10px] border border-line bg-paper p-5">
            <h2 className="font-display text-[26px] text-pine">Последние занятия</h2>
            <ul className="mt-3 divide-y divide-line text-[13px]">
              {[...s.sessions].reverse().slice(0, 10).map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {x.label}
                    <span className="ml-2 text-xs text-muted">{new Date(x.at).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </span>
                  <span className="font-semibold text-pine">
                    {x.correct} из {x.total}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-[10px] border border-line bg-sand/60 p-5">
          <h2 className="font-display text-[22px] text-pine">Ваши данные</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Прогресс хранится только в этом браузере (localStorage) и никуда не отправляется. При очистке данных браузера или смене устройства он будет потерян — сохраните копию.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={exportData} className={btnOutline}>
              <Icon name="external" size={15} /> Скачать копию (JSON)
            </button>
            <button type="button" onClick={reset} className={btnOutline}>
              <Icon name="trash" size={15} /> Удалить прогресс
            </button>
          </div>
        </section>
      </Container>
    </>
  );
}
