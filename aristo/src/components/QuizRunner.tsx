import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { Notice, btnOutline, btnPine, refToHref } from "./ui";
import { ayahAudioUrl } from "../lib/quran";
import type { Question } from "../lib/quizGen";
import { useStore, type QuizMode, type Tally } from "../store";

export default function QuizRunner({
  questions,
  mode,
  label,
  onExit,
  onRestart,
}: {
  questions: Question[];
  mode: QuizMode;
  label: string;
  onExit: () => void;
  onRestart: () => void;
}) {
  const { recordSession } = useStore();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [topics, setTopics] = useState<Record<string, Tally>>({});
  const [finished, setFinished] = useState(false);
  const [showAr, setShowAr] = useState(true);
  const [audioErr, setAudioErr] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const saved = useRef(false);

  const q = questions[index];

  useEffect(
    () => () => {
      audioRef.current?.pause();
    },
    [],
  );

  const choose = (i: number) => {
    if (picked !== null || !q) return;
    const ok = i === q.correct;
    setPicked(i);
    if (ok) setCorrect((c) => c + 1);
    if (q.topic) {
      setTopics((t) => {
        const cur = t[q.topic!] ?? { answered: 0, correct: 0 };
        return { ...t, [q.topic!]: { answered: cur.answered + 1, correct: cur.correct + (ok ? 1 : 0) } };
      });
    }
  };

  const next = () => {
    audioRef.current?.pause();
    if (index + 1 >= questions.length) {
      setFinished(true);
      if (!saved.current) {
        saved.current = true;
        recordSession({ mode, label, total: questions.length, correct }, topics);
      }
    } else {
      setIndex(index + 1);
      setPicked(null);
      setShowAr(true);
      setAudioErr(false);
    }
  };

  const play = () => {
    if (!q?.audio) return;
    audioRef.current?.pause();
    const a = new Audio(ayahAudioUrl(q.audio.surah, q.audio.ayah));
    a.onerror = () => setAudioErr(true);
    audioRef.current = a;
    setAudioErr(false);
    a.play().catch(() => setAudioErr(true));
  };

  if (finished) {
    const pct = Math.round((correct / questions.length) * 100);
    return (
      <div className="rounded-[10px] border border-line bg-paper p-8 text-center">
        <p className="text-xs font-bold tracking-[2px] text-gold">РЕЗУЛЬТАТ</p>
        <p className="mt-2 font-display text-[56px] leading-none text-pine">
          {correct} из {questions.length}
        </p>
        <p className="mt-2 text-sm text-muted">{pct}% верных ответов · результат сохранён в вашем прогрессе</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onRestart} className={btnPine}>
            <Icon name="refresh" size={15} /> Ещё раз
          </button>
          <button type="button" onClick={onExit} className={btnOutline}>
            Другой тренажёр
          </button>
          <Link to="/progress" className={btnOutline}>
            Мой прогресс
          </Link>
        </div>
      </div>
    );
  }

  if (!q) return <Notice tone="warn">Нет вопросов для выбранных параметров.</Notice>;

  const href = q.arRef ? refToHref(q.arRef) : null;

  return (
    <div className="rounded-[10px] border border-line bg-paper p-5 sm:p-8">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          {label} · вопрос {index + 1} из {questions.length}
        </span>
        <button type="button" onClick={onExit} className="underline">
          Выйти без сохранения
        </button>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-sand" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + (picked !== null ? 1 : 0)}>
        <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((index + (picked !== null ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <h2 className="mt-6 text-[19px] font-bold text-ink">{q.prompt}</h2>

      {q.ar && (
        <div className="mt-4 rounded-[8px] bg-sand/70 p-5">
          <p lang="ar" dir="rtl" className={`font-display text-[32px] leading-[2.1] text-ink ${showAr ? "" : "blur-md select-none"}`}>
            {q.ar}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
            {q.arRef && (picked !== null || mode === "tajweed") && (
              <span>
                Источник примера:{" "}
                {href ? (
                  <Link to={href} className="font-semibold text-pine underline">
                    {q.arRef}
                  </Link>
                ) : (
                  q.arRef
                )}
              </span>
            )}
            {mode !== "tajweed" && (
              <button type="button" onClick={() => setShowAr((v) => !v)} className="inline-flex items-center gap-1 underline">
                <Icon name={showAr ? "eyeoff" : "eye"} size={14} /> {showAr ? "Скрыть" : "Показать"}
              </button>
            )}
          </div>
        </div>
      )}

      {q.audio && picked !== null && (
        <div className="mt-3">
          <button type="button" onClick={play} className={`${btnOutline} !h-10`}>
            <Icon name="volume" size={15} /> Послушать правильный аят
          </button>
          {audioErr && <span className="ml-3 text-xs text-[#8f3a28]">Аудио не загрузилось.</span>}
        </div>
      )}

      <div role="group" aria-label="Варианты ответа" className="mt-5 grid gap-3">
        {q.options.map((o, i) => {
          const isRight = picked !== null && i === q.correct;
          const isWrong = picked === i && i !== q.correct;
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null}
              onClick={() => choose(i)}
              lang={q.optionsAr ? "ar" : undefined}
              dir={q.optionsAr ? "rtl" : undefined}
              className={`rounded-[6px] border px-4 py-3 text-left text-[15px] transition ${
                q.optionsAr ? "font-display text-[24px] leading-[2]" : ""
              } ${
                isRight
                  ? "border-pine bg-[#e5f1ea] text-pine"
                  : isWrong
                    ? "border-[#b75945] bg-[#fbf1ef] text-[#8f3a28]"
                    : "border-line bg-cream hover:border-gold hover:bg-gold-soft/40 disabled:hover:border-line disabled:hover:bg-cream"
              }`}
            >
              {o}
              {isRight && <span className="sr-only"> — верно</span>}
              {isWrong && <span className="sr-only"> — неверно</span>}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div className="mt-5" aria-live="polite">
          <Notice tone={picked === q.correct ? "info" : "warn"}>
            <strong>{picked === q.correct ? "Верно." : "Не совсем."}</strong> {q.explain}
          </Notice>
          <button type="button" onClick={next} className={`${btnPine} mt-4`}>
            {index + 1 >= questions.length ? "Завершить" : "Дальше"} <Icon name="arrow" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
