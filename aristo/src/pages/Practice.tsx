import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import QuizRunner from "../components/QuizRunner";
import RecallTrainer from "../components/RecallTrainer";
import { Container, Notice, PageIntro, btnPine } from "../components/ui";
import { SURAHS } from "../data/surahs";
import { LESSON_GROUPS, TAJWEED } from "../data/tajweed";
import { TAJWEED_QUESTIONS } from "../data/tajweedQuiz";
import { nextAyahQuestions, surahFactQuestions, tajweedQuestions, whichSurahQuestions, type Question, type SurahScope } from "../lib/quizGen";
import { MODE_LABELS, type QuizMode } from "../store";

const DESCRIPTIONS: Record<QuizMode, string> = {
  tajweed: "Вопросы по правилам таджвида с примерами из Корана и пояснениями.",
  nextAyah: "Вам показывают аят — выберите, какой идёт следом. Тренирует порядок аятов.",
  whichSurah: "Определите, из какой суры показанный аят. Тренирует узнавание сур.",
  surahFacts: "Число аятов, порядковый номер, название и место ниспослания суры. Работает без интернета.",
  recall: "Вспомните аят по переводу и оцените себя. Подходит для заучивания.",
};

const MODES: QuizMode[] = ["tajweed", "nextAyah", "whichSurah", "surahFacts", "recall"];
const selectCls = "h-10 w-full rounded-[4px] border border-line bg-paper px-3 text-[13px]";

export default function Practice() {
  const [params] = useSearchParams();
  const initialMode = MODES.includes(params.get("mode") as QuizMode) ? (params.get("mode") as QuizMode) : "tajweed";
  const [mode, setMode] = useState<QuizMode>(initialMode);

  return (
    <>
      <PageIntro eyebrow="ПРАКТИКА" title="Тренажёры" subtitle="Проверьте знание таджвида, порядок аятов и память. Результаты сохраняются в вашем прогрессе." />
      <Container className="space-y-6">
        <div role="tablist" aria-label="Тренажёры" className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`h-10 rounded-full px-4 text-[13px] font-semibold transition ${mode === m ? "bg-pine text-white" : "bg-sand text-pine hover:bg-gold-soft"}`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">{DESCRIPTIONS[mode]}</p>
        {mode === "recall" ? <RecallTrainer initialHard={params.get("hard") === "1"} /> : <QuizSetup key={mode} mode={mode} initialTopic={params.get("topic") ?? "all"} />}
      </Container>
    </>
  );
}

function QuizSetup({ mode, initialTopic }: { mode: Exclude<QuizMode, "recall">; initialTopic: string }) {
  const [topic, setTopic] = useState(TAJWEED.some((l) => l.id === initialTopic) ? initialTopic : "all");
  const [surah, setSurah] = useState(1);
  const [scope, setScope] = useState<SurahScope>("juzamma");
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("");

  const build = async () => {
    setBusy(true);
    setError(null);
    try {
      let qs: Question[];
      let lab: string;
      if (mode === "tajweed") {
        qs = tajweedQuestions(topic, count);
        lab = topic === "all" ? "Таджвид — все темы" : `Таджвид — ${TAJWEED.find((l) => l.id === topic)?.title ?? ""}`;
      } else if (mode === "nextAyah") {
        qs = await nextAyahQuestions(surah, count, null);
        lab = `Следующий аят — ${SURAHS[surah - 1].name}`;
      } else if (mode === "whichSurah") {
        qs = await whichSurahQuestions(scope, Math.min(count, 12));
        lab = scope === "juzamma" ? "Из какой суры — Джуз Амма" : "Из какой суры — короткие суры";
      } else {
        qs = surahFactQuestions(count);
        lab = "Факты о сурах";
      }
      if (!qs.length) throw new Error("Не удалось составить вопросы. Попробуйте другие параметры.");
      setQuestions(qs);
      setLabel(lab);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось составить вопросы");
    } finally {
      setBusy(false);
    }
  };

  if (questions) {
    return (
      <QuizRunner
        key={questions[0].id + questions.length + label}
        questions={questions}
        mode={mode}
        label={label}
        onExit={() => setQuestions(null)}
        onRestart={() => {
          setQuestions(null);
          void build();
        }}
      />
    );
  }

  const tajweedPoolSize = mode === "tajweed" ? (topic === "all" ? TAJWEED_QUESTIONS.length : TAJWEED_QUESTIONS.filter((q) => q.topic === topic).length) : 0;

  return (
    <div className="rounded-[10px] border border-line bg-paper p-5 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "tajweed" && (
          <div>
            <label htmlFor="q-topic" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
              ТЕМА
            </label>
            <select id="q-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={selectCls}>
              <option value="all">Все темы</option>
              {LESSON_GROUPS.map((g) => (
                <optgroup key={g} label={g}>
                  {TAJWEED.filter((l) => l.group === g).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        )}
        {mode === "nextAyah" && (
          <div>
            <label htmlFor="q-surah" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
              СУРА
            </label>
            <select id="q-surah" value={surah} onChange={(e) => setSurah(Number(e.target.value))} className={selectCls}>
              {SURAHS.filter((s) => s.total >= 4).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.name} ({s.total})
                </option>
              ))}
            </select>
          </div>
        )}
        {mode === "whichSurah" && (
          <div>
            <label htmlFor="q-scope" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
              СУРЫ
            </label>
            <select id="q-scope" value={scope} onChange={(e) => setScope(e.target.value as SurahScope)} className={selectCls}>
              <option value="juzamma">Джуз Амма (суры 78–114)</option>
              <option value="short">Короткие суры (до 30 аятов)</option>
            </select>
          </div>
        )}
        <div>
          <label htmlFor="q-count" className="mb-1 block text-[11px] font-bold tracking-wide text-muted">
            ЧИСЛО ВОПРОСОВ
          </label>
          <select id="q-count" value={count} onChange={(e) => setCount(Number(e.target.value))} className={selectCls}>
            {[5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>
      {mode === "tajweed" && tajweedPoolSize < count && (
        <p className="mt-3 text-xs text-muted">В выбранной теме {tajweedPoolSize} вопр. — будут заданы все.</p>
      )}
      {(mode === "nextAyah" || mode === "whichSurah") && (
        <p className="mt-3 text-xs text-muted">Текст аятов загружается из AlQuran.cloud — нужен интернет.</p>
      )}
      {error && <Notice tone="error" className="mt-4">{error}</Notice>}
      <button type="button" disabled={busy} onClick={() => void build()} className={`${btnPine} mt-5`}>
        {busy ? "Готовим вопросы…" : "Начать"}
      </button>
    </div>
  );
}
