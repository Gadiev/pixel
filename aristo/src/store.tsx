import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { computeStreak, localDateKey } from "./lib/dates";
import { DEFAULT_PRAYER_PREFS, isValidPrefs, type PrayerPrefs } from "./lib/prayer";
import { DEFAULT_TRANSLATION, TRANSLATIONS } from "./lib/quran";

export type QuizMode = "tajweed" | "nextAyah" | "whichSurah" | "surahFacts" | "recall";

export const MODE_LABELS: Record<QuizMode, string> = {
  tajweed: "Таджвид",
  nextAyah: "Следующий аят",
  whichSurah: "Из какой суры",
  surahFacts: "Факты о сурах",
  recall: "Вспомнить по памяти",
};

export interface QuizSession {
  id: number;
  at: number;
  mode: QuizMode;
  label: string;
  total: number;
  correct: number;
}

export interface Tally {
  answered: number;
  correct: number;
}

export interface RecallRecord {
  right: number;
  wrong: number;
  lastCorrect: boolean;
  last: number;
}

export interface State {
  lastRead: { surah: number; ayah: number; at: number } | null;
  completedLessons: string[];
  sessions: QuizSession[];
  modeStats: Record<QuizMode, Tally>;
  topicStats: Record<string, Tally>;
  recall: Record<string, RecallRecord>;
  activityDays: string[];
  translation: string;
  prayer: PrayerPrefs;
}

const KEY = "aristo:state:v2";
const OLD_KEYS = ["quran-hub:state:v1"];
const MODES: QuizMode[] = ["tajweed", "nextAyah", "whichSurah", "surahFacts", "recall"];

function emptyModeStats(): Record<QuizMode, Tally> {
  return Object.fromEntries(MODES.map((m) => [m, { answered: 0, correct: 0 }])) as Record<QuizMode, Tally>;
}

function defaultState(): State {
  return {
    lastRead: null,
    completedLessons: [],
    sessions: [],
    modeStats: emptyModeStats(),
    topicStats: {},
    recall: {},
    activityDays: [],
    translation: DEFAULT_TRANSLATION,
    prayer: DEFAULT_PRAYER_PREFS,
  };
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isTally = (v: unknown): v is Tally =>
  !!v && typeof v === "object" && isNum((v as Tally).answered) && isNum((v as Tally).correct);

function loadState(): State {
  const base = defaultState();
  try {
    for (const k of OLD_KEYS) localStorage.removeItem(k);
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<State>;
    const out: State = { ...base };
    if (p.lastRead && isNum(p.lastRead.surah) && isNum(p.lastRead.ayah) && isNum(p.lastRead.at)) out.lastRead = p.lastRead;
    if (Array.isArray(p.completedLessons)) out.completedLessons = p.completedLessons.filter((x) => typeof x === "string");
    if (Array.isArray(p.sessions)) {
      out.sessions = p.sessions
        .filter((s) => s && isNum(s.id) && isNum(s.at) && MODES.includes(s.mode) && isNum(s.total) && isNum(s.correct))
        .slice(-50);
    }
    if (p.modeStats) for (const m of MODES) if (isTally(p.modeStats[m])) out.modeStats[m] = p.modeStats[m];
    if (p.topicStats && typeof p.topicStats === "object") {
      for (const [k, v] of Object.entries(p.topicStats)) if (isTally(v)) out.topicStats[k] = v;
    }
    if (p.recall && typeof p.recall === "object") {
      for (const [k, v] of Object.entries(p.recall)) {
        if (/^\d+:\d+$/.test(k) && v && isNum(v.right) && isNum(v.wrong) && typeof v.lastCorrect === "boolean" && isNum(v.last)) out.recall[k] = v;
      }
    }
    if (Array.isArray(p.activityDays)) out.activityDays = p.activityDays.filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d));
    if (typeof p.translation === "string" && TRANSLATIONS.some((t) => t.id === p.translation)) out.translation = p.translation;
    if (isValidPrefs(p.prayer)) out.prayer = p.prayer;
    return out;
  } catch {
    return base;
  }
}

type Action =
  | { type: "set_last_read"; surah: number; ayah: number; day: string }
  | { type: "toggle_lesson"; id: string; day: string }
  | { type: "record_session"; session: QuizSession; topics: Record<string, Tally>; day: string }
  | { type: "record_recall"; key: string; correct: boolean; day: string }
  | { type: "touch"; day: string }
  | { type: "set_translation"; id: string }
  | { type: "set_prayer"; prefs: PrayerPrefs }
  | { type: "reset" };

function withDay(days: string[], day: string): string[] {
  return days.includes(day) ? days : [...days, day].slice(-400);
}

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "set_last_read":
      return { ...state, lastRead: { surah: a.surah, ayah: a.ayah, at: Date.now() }, activityDays: withDay(state.activityDays, a.day) };
    case "toggle_lesson": {
      const has = state.completedLessons.includes(a.id);
      return {
        ...state,
        completedLessons: has ? state.completedLessons.filter((x) => x !== a.id) : [...state.completedLessons, a.id],
        activityDays: has ? state.activityDays : withDay(state.activityDays, a.day),
      };
    }
    case "record_session": {
      const m = state.modeStats[a.session.mode];
      const topicStats = { ...state.topicStats };
      for (const [t, d] of Object.entries(a.topics)) {
        const cur = topicStats[t] ?? { answered: 0, correct: 0 };
        topicStats[t] = { answered: cur.answered + d.answered, correct: cur.correct + d.correct };
      }
      return {
        ...state,
        sessions: [...state.sessions, a.session].slice(-50),
        modeStats: { ...state.modeStats, [a.session.mode]: { answered: m.answered + a.session.total, correct: m.correct + a.session.correct } },
        topicStats,
        activityDays: withDay(state.activityDays, a.day),
      };
    }
    case "record_recall": {
      const cur = state.recall[a.key] ?? { right: 0, wrong: 0, lastCorrect: false, last: 0 };
      return {
        ...state,
        recall: {
          ...state.recall,
          [a.key]: { right: cur.right + (a.correct ? 1 : 0), wrong: cur.wrong + (a.correct ? 0 : 1), lastCorrect: a.correct, last: Date.now() },
        },
        activityDays: withDay(state.activityDays, a.day),
      };
    }
    case "touch":
      return { ...state, activityDays: withDay(state.activityDays, a.day) };
    case "set_translation":
      return { ...state, translation: a.id };
    case "set_prayer":
      return { ...state, prayer: a.prefs };
    case "reset":
      return { ...defaultState(), translation: state.translation, prayer: state.prayer };
  }
}

interface Store extends State {
  streak: number;
  setLastRead: (surah: number, ayah: number) => void;
  toggleLesson: (id: string) => void;
  recordSession: (s: Omit<QuizSession, "id" | "at">, topics?: Record<string, Tally>) => void;
  recordRecall: (key: string, correct: boolean) => void;
  touch: () => void;
  setTranslation: (id: string) => void;
  setPrayer: (p: PrayerPrefs) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* хранилище недоступно (приватный режим, переполнение) — работаем в памяти */
    }
  }, [state]);

  const setLastRead = useCallback((surah: number, ayah: number) => dispatch({ type: "set_last_read", surah, ayah, day: localDateKey() }), []);
  const toggleLesson = useCallback((id: string) => dispatch({ type: "toggle_lesson", id, day: localDateKey() }), []);
  const recordSession = useCallback(
    (s: Omit<QuizSession, "id" | "at">, topics: Record<string, Tally> = {}) =>
      dispatch({ type: "record_session", session: { ...s, id: Date.now(), at: Date.now() }, topics, day: localDateKey() }),
    [],
  );
  const recordRecall = useCallback((key: string, correct: boolean) => dispatch({ type: "record_recall", key, correct, day: localDateKey() }), []);
  const touch = useCallback(() => dispatch({ type: "touch", day: localDateKey() }), []);
  const setTranslation = useCallback((id: string) => dispatch({ type: "set_translation", id }), []);
  const setPrayer = useCallback((prefs: PrayerPrefs) => dispatch({ type: "set_prayer", prefs }), []);
  const reset = useCallback(() => dispatch({ type: "reset" }), []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      streak: computeStreak(state.activityDays),
      setLastRead,
      toggleLesson,
      recordSession,
      recordRecall,
      touch,
      setTranslation,
      setPrayer,
      reset,
    }),
    [state, setLastRead, toggleLesson, recordSession, recordRecall, touch, setTranslation, setPrayer, reset],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore вне StoreProvider");
  return v;
}
