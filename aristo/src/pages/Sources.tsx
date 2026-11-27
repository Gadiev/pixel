import type { ReactNode } from "react";
import { Container, Notice, PageIntro } from "../components/ui";
import { SOURCES } from "../data/sources";
import { TRANSLATIONS } from "../lib/quran";

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-pine underline">
      {children}
    </a>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[10px] border border-line bg-paper p-5 sm:p-6">
      <h2 className="font-display text-[28px] text-pine">{title}</h2>
      <div className="mt-3 space-y-2 text-[14px] leading-relaxed text-ink/90">{children}</div>
    </section>
  );
}

export default function Sources() {
  return (
    <>
      <PageIntro eyebrow="ПРОЗРАЧНОСТЬ" title="Источники и авторы" subtitle="Aristo ничего не выдаёт за собственную работу: ниже — откуда взято каждое данное и кому принадлежит." />
      <Container className="space-y-6">
        <Notice tone="warn">
          Aristo — учебный проект, а не религиозный авторитет. Переводы — это перевод смыслов, а не сам Коран. Правила таджвида нужно проверять у квалифицированного преподавателя, а
          время намаза — по местному муфтияту или мечети.
        </Notice>

        <Section title="Текст Корана">
          <p>
            Арабский текст загружается из <A href="https://alquran.cloud">AlQuran.cloud</A> (Islamic Network), издание «Uthmani» (quran-uthmani). Среди источников своих изданий сервис называет{" "}
            <A href="https://tanzil.net">Tanzil.net</A>; текст шрифта и Unicode-версии Корана — работа Халеда Хосни (Khaled Hosny). Aristo не изменяет текст, кроме отделения басмалы от
            первого аята сур (в данных сервиса она приклеена к первому аяту).
          </p>
          <p>Условия использования текста определяются первоисточниками (AlQuran.cloud и Tanzil.net) — при публикации сайта ознакомьтесь с ними.</p>
          <p className="text-xs text-muted">
            Число аятов и место ниспослания каждой суры сверены с каталогом AlQuran.cloud. По ряду сур у учёных нет единого мнения о месте ниспослания — такие суры помечены звёздочкой и не используются в
            вопросах тренажёра.
          </p>
        </Section>

        <Section title="Переводы смыслов">
          <p>Тексты переводов загружаются из AlQuran.cloud. Мы не редактируем их. Список переводчиков и сведения о них:</p>
          <ul className="space-y-2">
            {TRANSLATIONS.map((t) => (
              <li key={t.id} className="rounded-[6px] bg-sand/60 px-4 py-2.5">
                <strong>{t.translator}</strong> <span className="text-xs text-muted">({t.id})</span>
                <br />
                <span className="text-[13px] text-ink/80">{t.note}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">
            Что проверено: имена переводчиков сопоставлены с каталогом AlQuran.cloud, а для Саблукова, Крачковского, Пороховой и Османова — ещё и с научными обзорами истории русских переводов
            Корана (например, обзор Д. В. Мухетдинова в журнале «Ислам в современном мире»). Сам текст переводов построчно не сверялся — при сомнениях сравните несколько переводов и обратитесь к тафсирам.
            Права на современные переводы принадлежат их авторам и правообладателям.
          </p>
        </Section>

        <Section title="Аудио">
          <p>
            Чтец — Мишари Рашид аль-Афаси (Mishary Rashid Alafasy). Файлы аятов размещены на <A href="https://everyayah.com">EveryAyah.com</A>.
          </p>
        </Section>

        <Section title="Время намаза">
          <p>
            Время рассчитывает открытый сервис <A href="https://aladhan.com/prayer-times-api">AlAdhan Prayer Times API</A> (Islamic Network): мы передаём координаты, часовой пояс, метод расчёта и
            мазхаб для Асра и показываем полученные значения без изменений. Названия методов и их регионы — по справочнику AlAdhan; фактические углы выбранного метода берутся из ответа сервиса.
          </p>
          <p>
            Поиск городов — <A href="https://open-meteo.com/en/docs/geocoding-api">Open-Meteo Geocoding API</A> на основе данных GeoNames (лицензия CC BY 4.0). Координаты предустановленных городов
            округлены до сотых долей градуса.
          </p>
          <p className="text-xs text-muted">
            Для метода Духовного управления мусульман России углы Фаджра и Иши — 16° и 15° (по справочнику praytimes.org). Расчёт астрономический: в мечети время может отличаться.
          </p>
        </Section>

        <Section title="Таджвид">
          <ul className="space-y-2">
            {Object.values(SOURCES).map((s) => (
              <li key={s.id}>
                <strong>{s.title}</strong> — {s.author}.{" "}
                {s.url && (
                  <>
                    <A href={s.url}>Ссылка</A>.{" "}
                  </>
                )}
                {s.note}
              </li>
            ))}
          </ul>
          <p>
            Тексты уроков — пересказ общепринятых правил, составленный для Aristo; авторство правил принадлежит учёным-кираатистам. В классификации калькали и в длительности некоторых видов мадда
            у школ и чтецов есть расхождения; уроки следуют рецензии Хафса от Асыма. Если ваш преподаватель учит иначе — следуйте преподавателю.
          </p>
        </Section>

        <Section title="Шрифты и значки">
          <p>
            Арабский и заголовочный шрифт — <A href="https://fonts.google.com/specimen/Amiri">Amiri</A>, автор Халед Хосни (SIL Open Font License). Основной шрифт —{" "}
            <A href="https://fonts.google.com/specimen/Manrope">Manrope</A>, автор Михаил Шаранда (SIL Open Font License). Стиль значков — Feather Icons (Cole Bemis, лицензия MIT).
          </p>
        </Section>

        <Section title="Что уходит на сторонние серверы">
          <p>
            При работе сайт обращается к AlQuran.cloud (текст), EveryAyah.com (аудио), AlAdhan (время намаза — передаются координаты выбранного города), Open-Meteo (поиск города) и Google Fonts (шрифты).
            Эти сервисы видят ваш IP-адрес. Ваш прогресс хранится только в браузере и не отправляется никуда.
          </p>
        </Section>
      </Container>
    </>
  );
}
