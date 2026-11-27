import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import { Container, Notice, PageIntro, btnOutline, btnPine, refToHref } from "../components/ui";
import { LESSON_GROUPS, TAJWEED, type TajweedLesson } from "../data/tajweed";
import { SOURCES } from "../data/sources";
import { useStore } from "../store";

export default function Tajweed() {
  const { completedLessons } = useStore();
  const [open, setOpen] = useState<string | null>(TAJWEED[0].id);
  const done = TAJWEED.filter((l) => completedLessons.includes(l.id)).length;

  return (
    <>
      <PageIntro eyebrow="УРОКИ" title="Таджвид" subtitle={`${TAJWEED.length} уроков · изучено ${done} из ${TAJWEED.length}. Рецензия — Хафс от Асыма.`}>
        <Link to="/practice?mode=tajweed" className={btnPine}>
          Проверить знания
        </Link>
      </PageIntro>
      <Container className="space-y-8">
        <Notice tone="warn">
          Таджвид передаётся от учителя к ученику. Уроки — это краткий справочник по общепринятым правилам; они не заменяют занятий с преподавателем, который проверит ваше произношение. Источники
          каждого урока указаны внизу карточки.
        </Notice>
        {LESSON_GROUPS.map((g) => {
          const lessons = TAJWEED.filter((l) => l.group === g);
          return (
            <section key={g}>
              <h2 className="mb-3 font-display text-[28px] text-pine">{g}</h2>
              <div className="space-y-3">
                {lessons.map((l) => (
                  <LessonCard key={l.id} lesson={l} open={open === l.id} onToggle={() => setOpen(open === l.id ? null : l.id)} />
                ))}
              </div>
            </section>
          );
        })}
      </Container>
    </>
  );
}

function LessonCard({ lesson, open, onToggle }: { lesson: TajweedLesson; open: boolean; onToggle: () => void }) {
  const { completedLessons, toggleLesson } = useStore();
  const done = completedLessons.includes(lesson.id);
  return (
    <article className="rounded-[10px] border border-line bg-paper">
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={`lesson-${lesson.id}`} className="flex w-full items-center gap-4 px-5 py-4 text-left">
        <span className="grid h-12 min-w-12 shrink-0 place-items-center rounded-full bg-sand px-2 font-display text-[22px] text-pine" lang="ar" dir="rtl">
          {lesson.symbol}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold text-ink">{lesson.title}</span>
          <span className="block text-xs text-muted">
            {lesson.summary} · {lesson.minutes} мин
          </span>
        </span>
        {done && (
          <span className="flex items-center gap-1 rounded-full bg-pine px-2.5 py-1 text-[11px] font-bold text-white">
            <Icon name="check" size={12} /> Изучено
          </span>
        )}
        <Icon name="chevron" className={`shrink-0 text-muted transition ${open ? "rotate-90" : ""}`} />
      </button>
      <div id={`lesson-${lesson.id}`} hidden={!open} className="space-y-5 border-t border-line px-5 py-5">
        <p className="text-[14px] leading-relaxed text-ink/90">{lesson.intro}</p>
        {lesson.rules.map((r) => (
          <div key={r.title}>
            <h3 className="text-[14px] font-bold text-pine">{r.title}</h3>
            <p className="mt-1 text-[14px] leading-relaxed text-ink/85">{r.text}</p>
            {r.examples && (
              <ul className="mt-2 space-y-2">
                {r.examples.map((ex) => {
                  const href = refToHref(ex.ref);
                  return (
                    <li key={ex.ar + ex.ref} className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] bg-sand/70 px-4 py-2.5">
                      <span lang="ar" dir="rtl" className="font-display text-[26px] leading-[1.9] text-ink">
                        {ex.ar}
                      </span>
                      <span className="text-xs text-muted">
                        {ex.note}
                        {href ? (
                          <>
                            {" · "}
                            <Link to={href} className="font-semibold text-pine underline">
                              {ex.ref}
                            </Link>
                          </>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => toggleLesson(lesson.id)} aria-pressed={done} className={done ? btnOutline : btnPine}>
            <Icon name="check" size={15} /> {done ? "Снять отметку «изучено»" : "Отметить изученным"}
          </button>
          <Link to={`/practice?mode=tajweed&topic=${lesson.id}`} className={btnOutline}>
            Тест по этой теме
          </Link>
        </div>
        <div className="border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
          <strong>Источники:</strong>
          <ul className="mt-1 list-disc pl-4">
            {lesson.sources.map((id) => {
              const s = SOURCES[id];
              return (
                <li key={id}>
                  {s.title} — {s.author}
                  {s.url && (
                    <>
                      {" "}
                      <a href={s.url} target="_blank" rel="noreferrer" className="underline">
                        ссылка
                      </a>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </article>
  );
}
