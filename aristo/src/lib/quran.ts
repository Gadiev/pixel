import { SURAHS, surahById } from "../data/surahs";

const API = "https://api.alquran.cloud/v1";

export const BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

export interface Translation {
  id: string;
  label: string;
  translator: string;
  note: string;
}

/**
 * Русские переводы смыслов, доступные в каталоге AlQuran.cloud (api.alquran.cloud/v1/edition).
 * Имена переводчиков взяты из каталога; пояснения — только то, что удалось подтвердить.
 */
export const TRANSLATIONS: Translation[] = [
  {
    id: "ru.kuliev",
    label: "Э. Кулиев",
    translator: "Эльмир Кулиев",
    note: "Современный перевод смыслов.",
  },
  {
    id: "ru.osmanov",
    label: "М.-Н. О. Османов",
    translator: "Магомед-Нури Османович Османов",
    note: "Перевод конца XX века (по обзору Д. В. Мухетдинова в журнале «Ислам в современном мире»).",
  },
  {
    id: "ru.porokhova",
    label: "В. М. Порохова",
    translator: "В. М. Порохова",
    note: "Перевод конца XX века (по тому же обзору).",
  },
  {
    id: "ru.krachkovsky",
    label: "И. Ю. Крачковский",
    translator: "Игнатий Юлианович Крачковский",
    note: "Академический перевод арабиста; издан посмертно (1963). Язык — научный, местами устаревший.",
  },
  {
    id: "ru.sablukov",
    label: "Г. С. Саблуков",
    translator: "Гордий Семёнович Саблуков (1804–1880)",
    note: "Один из первых переводов с арабского оригинала (Казань, 1877–1879). Язык XIX века.",
  },
  {
    id: "ru.abuadel",
    label: "Абу Адель",
    translator: "Абу Адель",
    note: "Авторство указано по каталогу AlQuran.cloud; подробности издания не проверены.",
  },
  {
    id: "ru.muntahab",
    label: "Аль-Мунтахаб",
    translator: "Министерство вакфов Египта (Аль-Мунтахаб)",
    note: "Толковый перевод смыслов; авторство указано по каталогу AlQuran.cloud.",
  },
];

export const DEFAULT_TRANSLATION = "ru.kuliev";

export function translationById(id: string): Translation {
  return TRANSLATIONS.find((t) => t.id === id) ?? TRANSLATIONS[0];
}

export interface Ayah {
  n: number;
  ar: string;
  tr?: string;
}

export interface SurahContent {
  surah: number;
  translation: string | null;
  ayahs: Ayah[];
}

interface ApiAyah {
  numberInSurah: number;
  text: string;
}
interface ApiSurah {
  number: number;
  numberOfAyahs: number;
  ayahs: ApiAyah[];
}
interface ApiEnvelope<T> {
  code: number;
  data: T;
}

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

/** Убирает огласовки и приводит алиф-васль к обычному алифу — для сравнения слов. */
export function normalizeArabic(s: string): string {
  return s.replace(MARKS, "").replace(/\u0671/g, "\u0627");
}

/**
 * Издание quran-uthmani в AlQuran.cloud добавляет басмалу в начало первого аята каждой суры
 * (кроме 1 и 9). По счёту аятов басмала — отдельный элемент, а не часть аята, поэтому убираем её.
 * В суре «Аль-Фатиха» басмала — это сам первый аят, её не трогаем.
 */
export function stripBasmala(surah: number, n: number, text: string): string {
  if (n !== 1 || surah === 1 || surah === 9) return text;
  const words = text.trim().split(/\s+/);
  if (words.length > 4 && normalizeArabic(words[0]) === "بسم" && normalizeArabic(words[1]) === "الله") {
    return words.slice(4).join(" ");
  }
  return text;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Сервер вернул ошибку ${res.status}`);
  const env = (await res.json()) as ApiEnvelope<T>;
  if (env.code !== 200) throw new Error(`Сервер вернул код ${env.code}`);
  return env.data;
}

async function fetchSurah(surah: number, translation: string | null): Promise<SurahContent> {
  const total = surahById(surah).total;
  if (translation) {
    const [ar, tr] = await getJson<ApiSurah[]>(`${API}/surah/${surah}/editions/quran-uthmani,${translation}`);
    if (!ar || !tr || ar.ayahs.length !== total || tr.ayahs.length !== total) {
      throw new Error("Сервер вернул неполные данные суры");
    }
    const ayahs = ar.ayahs.map((a, i) => {
      if (tr.ayahs[i].numberInSurah !== a.numberInSurah) throw new Error("Нарушено соответствие аятов и перевода");
      return { n: a.numberInSurah, ar: stripBasmala(surah, a.numberInSurah, a.text), tr: tr.ayahs[i].text };
    });
    return { surah, translation, ayahs };
  }
  const ar = await getJson<ApiSurah>(`${API}/surah/${surah}/quran-uthmani`);
  if (ar.ayahs.length !== total) throw new Error("Сервер вернул неполные данные суры");
  return {
    surah,
    translation: null,
    ayahs: ar.ayahs.map((a) => ({ n: a.numberInSurah, ar: stripBasmala(surah, a.numberInSurah, a.text) })),
  };
}

const cache = new Map<string, Promise<SurahContent>>();

/** Загрузка суры (арабский текст + опционально перевод) с кэшем в памяти. */
export function loadSurah(surah: number, translation: string | null): Promise<SurahContent> {
  const key = `${surah}|${translation ?? "-"}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = fetchSurah(surah, translation).catch((e) => {
    cache.delete(key);
    throw e;
  });
  cache.set(key, p);
  return p;
}

/** Аудио аята: чтец Мишари Рашид аль-Афаси, EveryAyah.com. Для суры 1 аят 1 — басмала. */
export function ayahAudioUrl(surah: number, ayah: number): string {
  const p = (n: number) => String(n).padStart(3, "0");
  return `https://everyayah.com/data/Alafasy_128kbps/${p(surah)}${p(ayah)}.mp3`;
}

export const SURAH_COUNT = SURAHS.length;
