export interface Source {
  id: string;
  title: string;
  author: string;
  url?: string;
  note?: string;
}

/** Реестр источников. Уроки и страница «Источники» ссылаются на записи по id. */
export const SOURCES: Record<string, Source> = {
  jazari: {
    id: "jazari",
    title: "«Аль-Мукаддима фима яджибу аля кариихи ан я’ляму» («Аль-Джазарийя»)",
    author: "Шамсуддин Ибн аль-Джазари (ум. 833 г. х.)",
    note: "Классическое изложение правил таджвида в стихах. Рецензия, по которой составлены уроки, — Хафс от Асыма.",
  },
  surahquran: {
    id: "surahquran",
    title: "Справочник «Tajweed Rules» (правила таджвида)",
    author: "surahquran.com",
    url: "https://surahquran.com/Tajweed/tajweed-index-en.html",
    note: "Современный справочник; использован для сверки определений, классификации, знаков остановки и примеров с указанием аятов.",
  },
  qalqala: {
    id: "qalqala",
    title: "Калькаля: определение, буквы и степени",
    author: "surahquran.com",
    url: "https://surahquran.com/Tajweed/qalqalah-en.html",
  },
  madd: {
    id: "madd",
    title: "Виды мадда и степени удлинения",
    author: "surahquran.com",
    url: "https://surahquran.com/Tajweed/almodood-en.html",
  },
  waqf: {
    id: "waqf",
    title: "Знаки остановки в мусхафе",
    author: "surahquran.com",
    url: "https://surahquran.com/Tajweed/waqf-quran-en.html",
  },
  quran73: {
    id: "quran73",
    title: "Коран, 73:4",
    author: "Священный Коран",
    url: "https://alquran.cloud/surah/73",
  },
};
