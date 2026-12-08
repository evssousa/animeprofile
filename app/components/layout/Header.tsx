import { useEffect, useRef } from "react";
import { Form, Link, NavLink, useLocation, useNavigate } from "react-router";
import { ChevronLeft, Menu, Search, X } from "lucide-react";
import { useTopoEscondido } from "~/lib/use-topo-escondido";
import { HEADER_LINKS, isActive } from "~/lib/nav";
import { AcoesLogado } from "./AcoesLogado";
import { AgoraTopo } from "./AgoraTopo";
import { AtalhosVisitante } from "./AtalhosVisitante";
import { EconomiaTopo } from "./EconomiaTopo";
import { InstalarGaveta, InstalarTopo } from "./InstalarApp";
import { PainelEquipeTopo } from "./PainelEquipeTopo";
import { registrarApp } from "~/lib/pwa";
import { BuscaCelular, BuscaTopo } from "./BuscaTopo";
import { Logo } from "./Logo";
import { AtalhosGaveta, MenuFooter, NavGroups, OCULTAR_NA_GAVETA } from "./SideNav";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu, UserMenuDrawer, useSistemas } from "./UserMenu";

/**
 * Topo do site: faixa escura (a "night"), que continua no cabeçalho de cada página (PageHeader), como na capa
 * cinematográfica do layout escolhido. O menu principal fica na lateral esquerda (SideNav, como no site antigo); aqui
 * ficam o logo, um espaço para menus extras (HEADER_LINKS), a busca e a entrada. Abaixo de 1280 px o menu abre numa
 * gaveta (<dialog> nativo, foco preso, Esc fecha, sem biblioteca).
 */
export function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const oculto = useTopoEscondido();
  // Login faz parte do sistema Meu Perfil: com ele desligado para todos, "Entrar" some (o admin entra digitando /login).
  const loginAberto = useSistemas()("perfil").visivel;
  useEffect(registrarApp, []);
  return (
    <header className={`sticky top-0 z-30 border-b border-line bg-paper/95 text-ink backdrop-blur-md motion-safe:transition-transform motion-safe:duration-200 ${oculto ? "max-lg:-translate-y-full" : ""}`}>
      <div className="flex h-[60px] items-center gap-3 lg:h-[72px] px-4 sm:gap-5 sm:px-6 lg:px-5">
        {pathname !== "/" && (
          <button type="button" aria-label="Voltar" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} className="-ml-2 hidden size-11 place-items-center rounded-full hover-soft app:grid lg:app:hidden">
            <ChevronLeft className="size-6" aria-hidden />
          </button>
        )}
        <MobileMenu />
        <Logo className="lg:hidden" />
        {HEADER_LINKS.length > 0 && (
          <nav aria-label="Atalhos" className="hidden items-center gap-6 lg:flex">
            {HEADER_LINKS.map((item) => {
              const active = isActive(pathname, item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
                  aria-current={active ? "page" : undefined}
                  className={`border-b-2 py-2 text-[0.95rem] font-semibold ${active ? "border-brand text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
                >
                  {item.label}
                  {item.badge && <span className="ml-1.5 rounded-full bg-brand px-1.5 text-[0.65rem] font-bold text-brand-ink">{item.badge}</span>}
                </NavLink>
              );
            })}
          </nav>
        )}
        <AgoraTopo />
        <PainelEquipeTopo />
        <BuscaTopo />
        <div className="ml-auto flex items-center gap-1.5 sm:gap-3 lg:ml-0">
          <AtalhosVisitante />
          <InstalarTopo />
          <BuscaCelular />
          <ThemeToggle className="text-white/80 hover-soft hover:text-white max-lg:hidden lg:logado:hidden!" />
          {loginAberto && (
            <Link to="/login" className="inline-flex h-9 items-center rounded-full bg-brand px-4 text-sm font-bold text-brand-ink shadow-[0_4px_14px_rgba(194,53,43,.35)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link logado:hidden!">
              Entrar
            </Link>
          )}
          <AcoesLogado />
          <EconomiaTopo />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

function MobileMenu() {
  const ref = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const close = () => ref.current?.close();
  useEffect(close, [pathname]);
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        id="abrir-menu" className="-ml-2 hidden size-11 place-items-center rounded-full hover-soft lg:grid xl:hidden"
        aria-label="Abrir menu"
      >
        <Menu className="size-6" aria-hidden />
      </button>
      <dialog
        ref={ref}
        id="menu-gaveta"
        onClick={(e) => e.target === ref.current && close()}
        className="m-0 h-dvh max-h-none w-[min(21rem,88vw)] max-w-none bg-sidebar pb-[env(safe-area-inset-bottom)] text-ink backdrop:bg-black/60"
        aria-label="Menu"
      >
        <div className="flex h-[60px] items-center justify-between border-b border-sidebar-line px-4 lg:h-[72px]">
          <Logo lateral recolhivel={false} semFrase />
          <button type="button" onClick={close} autoFocus className="grid size-11 place-items-center rounded-full hover-soft" aria-label="Fechar menu">
            <X className="size-6" aria-hidden />
          </button>
        </div>
        <div className="flex h-[calc(100dvh-60px-env(safe-area-inset-bottom))] flex-col gap-5 overflow-y-auto px-4 py-5 lg:h-[calc(100dvh-72px-env(safe-area-inset-bottom))]">
          <UserMenuDrawer onNavigate={close} />
          <Form method="get" action="/busca" role="search" className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input
              type="search"
              name="q"
              placeholder="Buscar notícias, animes, quizzes..."
              aria-label="Buscar no site"
              className="h-11 w-full rounded-xl border border-transparent bg-sunken pr-4 pl-10 placeholder:text-ink-soft focus:border-line focus:bg-surface focus:outline-none"
            />
          </Form>
          <div className="lg:hidden">
            <AtalhosGaveta onNavigate={close} />
          </div>
          <nav aria-label="Menu completo" className="max-lg:[&>div]:gap-4">
            <div className="lg:hidden">
              <NavGroups variant="drawer" onNavigate={close} ocultar={OCULTAR_NA_GAVETA} />
            </div>
            <div className="hidden lg:block">
              <NavGroups variant="drawer" onNavigate={close} />
            </div>
          </nav>
          <InstalarGaveta onNavigate={close} />
          <div className="flex flex-col gap-1">
            <MenuFooter variant="drawer" />
          </div>
        </div>
      </dialog>
    </>
  );
}
