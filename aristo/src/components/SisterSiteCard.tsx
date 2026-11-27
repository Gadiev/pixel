import { Icon } from "./Icon";
import { SISTER_SITE, SISTER_SITE_URL } from "../data/sisterSite";

/**
 * Тихая плашка «родственный проект» для подвала.
 * Ссылка задаётся в src/data/sisterSite.ts; без неё плашка отображается как «Скоро» и не кликабельна.
 */
export default function SisterSiteCard() {
  const url = SISTER_SITE_URL.trim();
  const active = url.length > 0;

  const base =
    "group flex items-center gap-4 rounded-[10px] border border-line bg-paper px-4 py-3.5 sm:px-5 transition duration-200";

  const body = (
    <>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-pine/10 text-pine">
        <Icon name="book" size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-bold tracking-[2.2px] text-gold">{SISTER_SITE.eyebrow}</span>
        <span className="mt-0.5 block font-display text-[22px] leading-tight text-pine">{SISTER_SITE.title}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-muted">{SISTER_SITE.description}</span>
      </span>
      {active ? (
        <span className="hidden shrink-0 items-center gap-2 text-xs font-bold text-pine sm:flex">
          {SISTER_SITE.action}
          <span className="transition duration-200 group-hover:translate-x-1">
            <Icon name="arrow" size={15} />
          </span>
        </span>
      ) : (
        <span className="shrink-0 rounded-full border border-line bg-sand px-3 py-1 text-[11px] font-bold text-muted">
          {SISTER_SITE.soon}
        </span>
      )}
    </>
  );

  if (!active) {
    return (
      <div className={`${base} opacity-90`} aria-disabled="true">
        {body}
      </div>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} hover:border-pine/40 hover:bg-cream hover:shadow-sm`}
      aria-label={`${SISTER_SITE.title} — ${SISTER_SITE.action}`}
    >
      {body}
    </a>
  );
}
