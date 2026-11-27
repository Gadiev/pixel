import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Icon } from "./Icon";
import { Container } from "./ui";
import SisterSiteCard from "./SisterSiteCard";
import { useStore } from "../store";

const nav = [
  { to: "/", label: "Главная", end: true },
  { to: "/quran", label: "Коран" },
  { to: "/tajweed", label: "Таджвид" },
  { to: "/practice", label: "Тренажёры" },
  { to: "/prayer", label: "Намаз" },
  { to: "/progress", label: "Прогресс" },
  { to: "/sources", label: "Источники" },
];

export default function Layout() {
  const { pathname, search } = useLocation();
  const { streak } = useStore();

  useEffect(() => {
    // При переходе на страницу — наверх; переход к аяту внутри /quran сам прокручивает страницу.
    if (!/ayah=/.test(search)) window.scrollTo(0, 0);
  }, [pathname, search]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur">
        <Container className="flex h-[68px] items-center gap-4 sm:gap-8">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 text-pine">
            <img src="/favicon.svg" alt="" className="h-10 w-10 shrink-0" />
            <span className="font-display text-[26px] leading-none">Aristo</span>
          </Link>
          <nav aria-label="Основная навигация" className="flex min-w-0 flex-1 items-center gap-5 overflow-x-auto text-[13px] font-semibold lg:gap-7">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `shrink-0 border-b-2 py-1 transition ${isActive ? "border-gold text-pine" : "border-transparent text-muted hover:text-pine"}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <Link
            to="/progress"
            className="hidden shrink-0 items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-pine transition hover:bg-sand sm:flex"
            title="Серия — число дней подряд, в которые вы занимались"
          >
            <Icon name="chart" size={15} />
            {streak > 0 ? `Серия: ${streak} дн.` : "Мой прогресс"}
          </Link>
        </Container>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-line bg-sand">
        <Container className="flex flex-col gap-3 py-8 text-xs leading-relaxed text-muted">
          <div className="mb-3">
            <SisterSiteCard />
          </div>
          <p>
            <strong className="text-pine">Aristo</strong> — учебный проект. Текст Корана, переводы, аудио и время намаза предоставляют сторонние
            сервисы; авторы и источники перечислены на странице{" "}
            <Link to="/sources" className="font-semibold text-pine underline">
              «Источники»
            </Link>
            .
          </p>
          <p>
            Перевод Корана — это перевод смыслов, а не сам Коран. Материалы по таджвиду не заменяют занятий с квалифицированным преподавателем.
            Время намаза расчётное; сверяйтесь с местной мечетью или муфтиятом.
          </p>
          <p>© {new Date().getFullYear()} Aristo</p>
        </Container>
      </footer>
    </div>
  );
}
