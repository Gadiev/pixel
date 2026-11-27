import { Link } from "react-router-dom";
import PrayerWidget from "../components/PrayerWidget";
import { Icon } from "../components/Icon";
import { Container, Eyebrow, btnGold, btnGhostLight, btnOutline } from "../components/ui";
import { surahById } from "../data/surahs";
import { TAJWEED } from "../data/tajweed";
import { MODE_LABELS, useStore } from "../store";

export default function Home() {
  const s = useStore();
  const lessonsDone = TAJWEED.filter((l) => s.completedLessons.includes(l.id)).length;
  const nextLesson = TAJWEED.find((l) => !s.completedLessons.includes(l.id));
  const percent = Math.round((lessonsDone / TAJWEED.length) * 100);
  const totals = Object.values(s.modeStats).reduce((t, m) => ({ a: t.a + m.answered, c: t.c + m.correct }), { a: 0, c: 0 });
  const lastSession = s.sessions[s.sessions.length - 1];
  const last = s.lastRead ? surahById(s.lastRead.surah) : null;

  return (
    <>
      <section className="bg-pine text-white">
        <div className="mx-auto grid w-full max-w-[1500px] gap-10 px-5 py-14 sm:px-[clamp(24px,6vw,96px)] lg:grid-cols-[1fr_440px] lg:items-center">
          <div>
            <Eyebrow>УЧИСЬ · ЧИТАЙ · ПОВТОРЯЙ</Eyebrow>
            <h1 className="mt-4 font-display text-[44px] leading-[1.05] sm:text-[60px]">Aristo — ваш путь к Корану</h1>
            <p className="mt-5 max-w-[560px] text-[15px] leading-relaxed text-white/85">
              Читайте Коран с переводом и аудио, изучайте правила таджвида, проверяйте память тренажёрами и следите за временем намаза. Каждый источник указан, а ваш прогресс — только реальный.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/quran" className={btnGold}>
                Читать Коран <Icon name="arrow" size={16} />
              </Link>
              <Link to="/tajweed" className={btnGhostLight}>
                Уроки таджвида
              </Link>
            </div>
          </div>
          <PrayerWidget />
        </div>
      </section>

      <Container className="mt-12 space-y-10">
        <div>
          <Eyebrow>ВАШ ПРОГРЕСС</Eyebrow>
          <div className="mt-4 grid gap-5 lg:grid-cols-3">
            <article className="rounded-[10px] border border-line bg-paper p-6">
              <p className="text-[11px] font-bold tracking-[1.6px] text-muted">ЧТЕНИЕ</p>
              {last && s.lastRead ? (
                <>
                  <h2 className="mt-2 font-display text-[28px] text-pine">
                    {last.name}, аят {s.lastRead.ayah}
                  </h2>
                  <p className="mt-1 text-xs text-muted">Последнее отмеченное место (из {last.total} аятов)</p>
                  <Link to={`/quran?surah=${s.lastRead.surah}&ayah=${s.lastRead.ayah}`} className={`${btnOutline} mt-5`}>
                    Продолжить чтение
                  </Link>
                </>
              ) : (
                <>
                  <h2 className="mt-2 font-display text-[28px] text-pine">Начните с «Аль-Фатихи»</h2>
                  <p className="mt-1 text-xs text-muted">Нажмите закладку у аята, и здесь появится место, где вы остановились.</p>
                  <Link to="/quran?surah=1" className={`${btnOutline} mt-5`}>
                    Открыть суру
                  </Link>
                </>
              )}
            </article>

            <article className="rounded-[10px] border border-line bg-paper p-6">
              <p className="text-[11px] font-bold tracking-[1.6px] text-muted">ТАДЖВИД</p>
              <div className="mt-2 flex items-center gap-4">
                <div
                  className="grid h-16 w-16 shrink-0 place-items-center rounded-full"
                  style={{ background: `conic-gradient(var(--color-gold) ${percent * 3.6}deg, var(--color-sand) 0)` }}
                  role="img"
                  aria-label={`Изучено уроков: ${lessonsDone} из ${TAJWEED.length}`}
                >
                  <span className="grid h-[50px] w-[50px] place-items-center rounded-full bg-paper text-sm font-bold text-pine">
                    {lessonsDone}/{TAJWEED.length}
                  </span>
                </div>
                <div>
                  <h2 className="font-display text-[24px] leading-tight text-pine">{nextLesson ? nextLesson.title : "Все уроки изучены"}</h2>
                  <p className="mt-1 text-xs text-muted">{nextLesson ? "Следующий урок" : "Закрепляйте знания тестами"}</p>
                </div>
              </div>
              <Link to="/tajweed" className={`${btnOutline} mt-5`}>
                {nextLesson ? "К уроку" : "К урокам"}
              </Link>
            </article>

            <article className="rounded-[10px] border border-line bg-paper p-6">
              <p className="text-[11px] font-bold tracking-[1.6px] text-muted">ТРЕНАЖЁРЫ</p>
              {lastSession ? (
                <>
                  <h2 className="mt-2 font-display text-[28px] text-pine">
                    {lastSession.correct} из {lastSession.total}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Последний результат: {MODE_LABELS[lastSession.mode]}. Всего ответов: {totals.a}, верных: {Math.round((totals.c / Math.max(totals.a, 1)) * 100)}%
                  </p>
                </>
              ) : (
                <>
                  <h2 className="mt-2 font-display text-[28px] text-pine">Проверьте себя</h2>
                  <p className="mt-1 text-xs text-muted">Тестов пока не было. Результаты появятся здесь после первого прохождения.</p>
                </>
              )}
              <Link to="/practice" className={`${btnOutline} mt-5`}>
                К тренажёрам
              </Link>
            </article>
          </div>
        </div>

        <p className="rounded-[6px] bg-sand px-5 py-4 text-xs leading-relaxed text-muted">
          Текст Корана, переводы, аудио и время намаза предоставляют сторонние сервисы — подробности и авторы на странице{" "}
          <Link to="/sources" className="font-semibold text-pine underline">
            «Источники»
          </Link>
          . Прогресс хранится только в вашем браузере.
        </p>
      </Container>
    </>
  );
}
