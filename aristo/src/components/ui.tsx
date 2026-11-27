import type { ReactNode } from "react";

/* Общие классы кнопок из макета */
const btn =
  "inline-flex h-[47px] items-center justify-center gap-3 rounded-[4px] px-[22px] text-xs font-bold transition duration-200 hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-50";
export const btnGold = `${btn} bg-gold text-white hover:bg-[#bd6504]`;
export const btnGhostLight = `${btn} border border-white/30 bg-transparent text-white hover:bg-white/10`;
export const btnPine = `${btn} bg-pine text-white hover:bg-pine-2`;
export const btnOutline = `${btn} border border-line bg-transparent text-pine hover:bg-sand`;

/** Золотая надпись с линией слева («ПУТЬ К ЗНАНИЮ»). */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`flex items-center gap-[9px] text-[10px] font-bold tracking-[2.2px] text-gold ${className}`}
    >
      <span className="h-px w-[25px] bg-current" />
      {children}
    </span>
  );
}

/** Центрированный контейнер основного содержимого страницы. */
export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mx-auto w-full max-w-[1380px] px-3.5 sm:px-6 min-[1428px]:px-0 ${className}`}>
      {children}
    </div>
  );
}

/** Шапка страницы: eyebrow + заголовок + подзаголовок + произвольный блок справа. */
export function PageIntro({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-[1500px] flex-col items-start justify-between gap-6 px-5 pt-[58px] pb-8 sm:px-[clamp(24px,6vw,96px)] md:flex-row md:items-end">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-2 font-display text-[38px] leading-none font-normal text-pine sm:text-[46px]">
          {title}
        </h1>
        <p className="mt-[11px] text-[13px] text-muted">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

/** Информационная плашка: info / warn / error. */
export function Notice({
  tone = "info",
  children,
  className = "",
}: {
  tone?: "info" | "warn" | "error";
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-pine bg-[#eef5f1] text-pine",
    warn: "border-gold bg-[#fbf3e4] text-[#7a4a05]",
    error: "border-[#b75945] bg-[#fbf1ef] text-[#8f3a28]",
  } as const;
  return (
    <div role={tone === "error" ? "alert" : "note"} className={`rounded-[4px] border-l-[3px] px-4 py-3 text-xs leading-relaxed ${tones[tone]} ${className}`}>
      {children}
    </div>
  );
}

/** Ссылка «сура:аят» на раздел чтения. Для «—» возвращает просто текст. */
export function refToHref(ref: string): string | null {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(ref);
  return m ? `/quran?surah=${m[1]}&ayah=${m[2]}` : null;
}
