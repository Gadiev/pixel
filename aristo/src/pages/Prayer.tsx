import PrayerWidget from "../components/PrayerWidget";
import { Container, Notice, PageIntro } from "../components/ui";
import { PRAYER_METHODS } from "../lib/prayer";

export default function Prayer() {
  return (
    <>
      <PageIntro eyebrow="РАСПИСАНИЕ" title="Время намаза" subtitle="Выберите город и метод расчёта — расписание рассчитывается на сегодняшний день." />
      <Container className="grid gap-8 lg:grid-cols-[minmax(0,460px)_1fr]">
        <PrayerWidget />
        <div className="space-y-6 text-[14px] leading-relaxed">
          <Notice tone="warn">
            Это астрономический расчёт. Времена в мечетях и муфтиятах могут отличаться на несколько минут из-за выбранного метода и местных поправок. Для
            определения времени ориентируйтесь на ваш муфтият или мечеть.
          </Notice>
          <div>
            <h2 className="font-display text-[26px] text-pine">Почему методы дают разное время</h2>
            <p className="mt-2 text-ink/80">
              Начало Фаджра и Иши определяется углом погружения солнца под горизонт. Разные организации принимают разные углы, поэтому одни и те же города получают разное
              время. Фактические углы выбранного метода показаны в настройках виджета — они берутся из ответа сервиса, а не из этого текста.
            </p>
            <p className="mt-2 text-ink/80">
              Время Асра зависит от мазхаба: по мнению шафиитов, маликитов и ханбалитов тень предмета равна его длине, по ханафитам — удвоенной длине, поэтому ханафитский
              Аср наступает позже.
            </p>
            <p className="mt-2 text-ink/80">
              В высоких широтах (начиная примерно с 48° с. ш.) летом бывают ночи без полной темноты. В таких случаях Фаджр и Иша рассчитываются по специальным поправкам, и
              результат зависит от выбранной поправки.
            </p>
          </div>
          <div>
            <h2 className="font-display text-[26px] text-pine">Доступные методы</h2>
            <p className="mt-2 text-xs text-muted">Названия и регионы приведены по справочнику AlAdhan. Метод по умолчанию в Aristo — Духовное управление мусульман России.</p>
            <div className="mt-3 overflow-x-auto rounded-[6px] border border-line bg-paper">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-sand text-[11px] tracking-wide text-muted">
                  <tr>
                    <th className="px-3 py-2">МЕТОД</th>
                    <th className="px-3 py-2">РЕГИОН</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {PRAYER_METHODS.map((m) => (
                    <tr key={m.id}>
                      <td className="px-3 py-2">{m.name}</td>
                      <td className="px-3 py-2 text-muted">{m.region}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}
