import { SURAHS, surahById } from "../data/surahs";
import { TAJWEED_QUESTIONS } from "../data/tajweedQuiz";
import { loadSurah, normalizeArabic } from "./quran";

export interface Question {
  id: string;
  /** Тема (id урока) — для статистики по темам. */
  topic?: string;
  prompt: string;
  ar?: string;
  /** Подпись источника примера, например «1:7». */
  arRef?: string;
  options: string[];
  correct: number;
  /** Варианты — арабский текст (рисуются справа налево). */
  optionsAr?: boolean;
  explain?: string;
  audio?: { surah: number; ayah: number };
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function withShuffledOptions(q: Omit<Question, "options" | "correct"> & { options: string[] }): Question {
  const right = q.options[0];
  const options = shuffle(q.options);
  return { ...q, options, correct: options.indexOf(right) };
}

/* ---------- Таджвид ---------- */

export function tajweedQuestions(topic: string, n: number): Question[] {
  const pool = topic === "all" ? TAJWEED_QUESTIONS : TAJWEED_QUESTIONS.filter((q) => q.topic === topic);
  return shuffle(pool)
    .slice(0, n)
    .map((q, i) =>
      withShuffledOptions({
        id: `tj-${topic}-${i}-${q.topic}`,
        topic: q.topic,
        prompt: q.q,
        ar: q.ar,
        arRef: q.ref,
        options: [...q.options],
        explain: q.explain,
        audio: undefined,
      }),
    );
}

/* ---------- Следующий аят ---------- */

const wordCount = (s: string) => s.trim().split(/\s+/).length;

export async function nextAyahQuestions(surah: number, n: number, translation: string | null = null): Promise<Question[]> {
  const meta = surahById(surah);
  const { ayahs } = await loadSurah(surah, translation);
  if (ayahs.length < 3) throw new Error("В этой суре слишком мало аятов для такого теста. Выберите суру подлиннее.");
  const maxWords = 28;
  const idxs: number[] = [];
  for (let i = 0; i < ayahs.length - 1; i++) {
    if (wordCount(ayahs[i].ar) <= maxWords && wordCount(ayahs[i + 1].ar) <= maxWords) idxs.push(i);
  }
  const chosen = shuffle(idxs.length ? idxs : ayahs.slice(0, -1).map((_, i) => i)).slice(0, n);
  return chosen.map((i) => {
    const right = ayahs[i + 1];
    const seen = new Set([normalizeArabic(right.ar), normalizeArabic(ayahs[i].ar)]);
    const distractors: string[] = [];
    for (const a of shuffle(ayahs)) {
      const key = normalizeArabic(a.ar);
      if (seen.has(key) || wordCount(a.ar) > maxWords * 1.5) continue;
      seen.add(key);
      distractors.push(a.ar);
      if (distractors.length === 3) break;
    }
    return withShuffledOptions({
      id: `na-${surah}-${i}`,
      prompt: `Какой аят идёт следом? (сура «${meta.name}»)`,
      ar: ayahs[i].ar,
      arRef: `${surah}:${ayahs[i].n}`,
      options: [right.ar, ...distractors],
      optionsAr: true,
      explain: `Сура «${meta.name}»: за аятом ${ayahs[i].n} следует аят ${right.n}.`,
      audio: { surah, ayah: right.n },
    });
  });
}

/* ---------- Какая сура ---------- */

export type SurahScope = "juzamma" | "short";

export function scopePool(scope: SurahScope): number[] {
  if (scope === "juzamma") return SURAHS.filter((s) => s.id >= 78).map((s) => s.id);
  return SURAHS.filter((s) => s.total <= 30 && s.id !== 1).map((s) => s.id);
}

export async function whichSurahQuestions(scope: SurahScope, n: number): Promise<Question[]> {
  const pool = scopePool(scope);
  const picked = shuffle(pool).slice(0, n);
  const settled = await Promise.allSettled(picked.map((id) => loadSurah(id, null)));
  const loaded = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (!loaded.length) throw new Error("Не удалось загрузить текст сур. Проверьте подключение к интернету.");

  // Аяты, встречающиеся в нескольких загруженных сурах, не используем — ответ был бы неоднозначен.
  const owners = new Map<string, Set<number>>();
  for (const c of loaded) {
    for (const a of c.ayahs) {
      const k = normalizeArabic(a.ar);
      if (!owners.has(k)) owners.set(k, new Set());
      owners.get(k)!.add(c.surah);
    }
  }
  const out: Question[] = [];
  for (const c of loaded) {
    const ok = c.ayahs.filter((a) => owners.get(normalizeArabic(a.ar))!.size === 1);
    const long = ok.filter((a) => wordCount(a.ar) >= 4 && wordCount(a.ar) <= 25);
    const a = shuffle(long.length ? long : ok)[0];
    if (!a) continue;
    const meta = surahById(c.surah);
    const others = shuffle(pool.filter((id) => id !== c.surah)).slice(0, 3);
    out.push(
      withShuffledOptions({
        id: `ws-${c.surah}`,
        prompt: "Из какой суры этот аят?",
        ar: a.ar,
        options: [meta.name, ...others.map((id) => surahById(id).name)],
        explain: `Это аят ${a.n} суры «${meta.name}» (${c.surah}:${a.n}).`,
        audio: { surah: c.surah, ayah: a.n },
      }),
    );
  }
  return out;
}

/* ---------- Факты о сурах (без интернета) ---------- */

function numericOptions(correct: number, min: number, max: number): string[] {
  const set = new Set<number>([correct]);
  const spread = Math.max(2, Math.round(correct * 0.25));
  let guard = 0;
  while (set.size < 4 && guard++ < 200) {
    const v = correct + Math.floor(Math.random() * (spread * 2 + 1)) - spread;
    if (v >= min && v <= max) set.add(v);
  }
  let v = min;
  while (set.size < 4 && v <= max) set.add(v++);
  return [String(correct), ...[...set].filter((x) => x !== correct).map(String)];
}

export function surahFactQuestions(n: number): Question[] {
  const out: Question[] = [];
  const kinds = ["count", "number", "name", "place"] as const;
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const kind = kinds[out.length % kinds.length];
    const s = SURAHS[Math.floor(Math.random() * SURAHS.length)];
    if (kind === "count") {
      if (s.total < 4) continue;
      out.push(withShuffledOptions({ id: `sf-c-${s.id}`, prompt: `Сколько аятов в суре «${s.name}»?`, options: numericOptions(s.total, 1, 300), explain: `В суре «${s.name}» ${s.total} аятов.` }));
    } else if (kind === "number") {
      out.push(withShuffledOptions({ id: `sf-n-${s.id}`, prompt: `Какой по порядку в мусхафе является сура «${s.name}»?`, options: numericOptions(s.id, 1, 114), explain: `Сура «${s.name}» — ${s.id}-я.` }));
    } else if (kind === "name") {
      const others = shuffle(SURAHS.filter((x) => x.id !== s.id)).slice(0, 3);
      out.push(withShuffledOptions({ id: `sf-m-${s.id}`, prompt: `Как называется ${s.id}-я сура?`, options: [s.name, ...others.map((x) => x.name)], explain: `${s.id}-я сура — «${s.name}».` }));
    } else {
      if (s.disputed) continue;
      out.push(
        withShuffledOptions({
          id: `sf-p-${s.id}`,
          prompt: `Сура «${s.name}» — мекканская или мединская?`,
          options: [s.place, s.place === "Мекканская" ? "Мединская" : "Мекканская", "Нет единого мнения", "Часть — мекканская, часть — мединская"].slice(0, 2),
          explain: `Общепринятая классификация: ${s.place.toLowerCase()}. Суры, по которым у учёных расходятся мнения, в таких вопросах не используются.`,
        }),
      );
    }
  }
  return out;
}
