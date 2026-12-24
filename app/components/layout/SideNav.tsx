// Menu lateral esquerdo (como no site antigo): 256 px com nomes, 72 px só com ícones. Docs: plano-sidebar-esquerda.md.
// A partir de 1280 px o visitante escolhe (botão no pé, salvo em localStorage "ap-sidebar"); de 1024 a 1279 px fica sempre
// recolhida; abaixo disso some e o menu abre na gaveta do topo. O servidor manda sempre o HTML expandido e um script no
// <head> aplica a escolha antes da primeira pintura (sem cookie, então o cache de 60 s da CDN não atrapalha).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV, isActive } from "~/lib/nav";
import { AUTORES, EQUIPE, podeVer, type Papel } from "~/lib/papeis";
import { useMarcador } from "~/lib/use-marcador";
import { Logo } from "./Logo";
import { SeloPrevia } from "./SeloPrevia";
import { useSistemas } from "./UserMenu";
import { RAIL_ITEM, RAIL_TEXTO, ROTULO_GRUPO, classeIcone, classeItem } from "./nav-estilo";
import { ThemeToggle } from "./ThemeToggle";

const KEY = "ap-sidebar";

/** Roda no <head>: aplica "recolhida" salvo, antes de a página aparecer. */
export const sidebarBootstrap = `(function(){try{if(localStorage.getItem("${KEY}")==="mini")document.documentElement.dataset.sidebar="mini"}catch(e){}})();`;

type Variant = "rail" | "drawer";

// Quem vê o quê vem do CSS (`data-logado`/`data-papeis` no <html>, postos antes da primeira pintura). As classes ficam escritas
// por extenso para o Tailwind enxergá-las.
const VISIVEL_LOGADO = "hidden logado:block";
const VISIVEL_EQUIPE = "hidden equipe:block";
const VISIVEL_AUTOR = "hidden papel-autor:block";
const VISIVEL_ADMIN = "hidden papel-admin:block";
const VISIVEL_COM_PAPEL = "hidden com-papel:block"; // grupo com itens de papéis diferentes: basta ter um papel

function classeVisibilidade(item: { auth?: true; papeis?: Papel[] }) {
  if (item.papeis) return item.papeis === EQUIPE ? VISIVEL_EQUIPE : item.papeis === AUTORES ? VISIVEL_AUTOR : VISIVEL_ADMIN;
  return item.auth ? VISIVEL_LOGADO : "";
}

/** O título do grupo aparece para quem vê pelo menos um item dele. */
function classeGrupo(items: { auth?: true; papeis?: Papel[] }[]) {
  if (!items.every((i) => i.auth)) return "";
  const classes = [...new Set(items.map(classeVisibilidade))];
  return classes.length === 1 ? classes[0] : items.every((i) => i.papeis) ? VISIVEL_COM_PAPEL : VISIVEL_LOGADO;
}

/** Os grupos do menu. Na lateral, os nomes somem quando recolhida; na gaveta aparecem sempre. */
export function NavGroups({ variant, onNavigate, ocultar = [] }: { variant: Variant; onNavigate?: () => void; ocultar?: string[] }) {
  const { pathname } = useLocation();
  const marcador = useMarcador();
  const sistema = useSistemas();
  const rail = variant === "rail";
  // `ocultar`: endereços que já aparecem em outro lugar (barra de baixo e atalhos da gaveta); sistema desligado também some; grupo que ficar vazio some
  const grupos = NAV.map((g) => ({ ...g, items: g.items.filter((i) => !ocultar.includes(i.to) && sistema(i.sistema).visivel) })).filter((g) => g.items.length > 0);
  return (
    <div className="flex flex-col gap-5">
      {grupos.map((group, gi) => (
        <div key={group.label} className={classeGrupo(group.items)}>
          <p className={`${ROTULO_GRUPO} ${rail ? RAIL_TEXTO : ""}`}>{group.label}</p>
          {rail && gi > 0 && <span aria-hidden className="mx-auto my-1 hidden h-px w-8 bg-line lg:block xl:hidden xl:mini:block" />}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const { label, to, icon: Icon, also } = item;
              const active = isActive(pathname, to, also);
              const classes = `${classeItem(active, variant === "drawer")} ${rail ? RAIL_ITEM : ""}`;
              const conteudo = (
                <>
                  <Icon className={classeIcone(active)} aria-hidden />
                  <span className={`min-w-0 truncate ${rail ? RAIL_TEXTO : ""}`}>{label}</span>
                  {sistema(item.sistema).previa && <SeloPrevia rail={rail} />}
                </>
              );
              // Itens só de logado: no HTML público saem como texto (sem href), para o Google não indexar links de páginas
              // que só o logado usa; viram link no navegador de quem está logado (e tem o papel).
              const link = !item.auth || (marcador.logado && podeVer(item.papeis, marcador.papeis));
              return (
                <li key={to} className={classeVisibilidade(item)}>
                  {link ? (
                    <NavLink to={to} onClick={onNavigate} title={label} aria-current={active ? "page" : undefined} className={classes}>
                      {conteudo}
                    </NavLink>
                  ) : (
                    <span aria-hidden="true" className={classes}>
                      {conteudo}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Tema e links pequenos (pé da lateral e fim da gaveta). */
export function MenuFooter({ variant }: { variant: Variant }) {
  const rail = variant === "rail";
  const small = `text-[0.8rem] text-ink-soft hover:text-ink hover:underline ${rail ? "py-1" : "inline-flex min-h-11 items-center px-1"}`;
  return (
    <>
      <div className={`flex h-11 items-center justify-between rounded-lg px-3 text-[0.8rem] text-ink-soft ${rail ? "border border-line" : "bg-sunken"} ${rail ? "lg:justify-center lg:px-0 xl:justify-between xl:px-3 xl:mini:justify-center xl:mini:px-0" : ""}`}>
        <span className={rail ? "lg:sr-only xl:not-sr-only xl:mini:sr-only" : ""}>Tema claro / escuro</span>
        <ThemeToggle className="text-coin hover-soft" />
      </div>
      <p className={`flex flex-wrap gap-x-3 ${rail ? "px-3" : "px-1"} ${rail ? "lg:hidden xl:flex xl:mini:hidden" : ""}`}>
        <Link to="/sobre" className={small}>
          Sobre
        </Link>
        <Link to="/contato" className={small}>
          Contato
        </Link>
        <Link to="/legal/privacidade" className={small}>
          Privacidade
        </Link>
      </p>
    </>
  );
}

/**
 * Rolagem do menu sem barra: as bordas desvanecem quando há mais itens para cima ou para baixo (some no fim).
 * A roda e o toque continuam rolando; o teclado também (os links recebem foco e a lista acompanha).
 */
export function FadeScroll({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const [edge, setEdge] = useState({ top: false, bottom: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setEdge({ top: el.scrollTop > 4, bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);
  const a = edge.top ? "transparent 0, #000 28px" : "#000 0, #000 0";
  const b = edge.bottom ? "#000 calc(100% - 36px), transparent 100%" : "#000 100%, #000 100%";
  const mask = `linear-gradient(to bottom, ${a}, ${b})`;
  return (
    <nav ref={ref} aria-label={label} style={{ maskImage: mask, WebkitMaskImage: mask }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {children}
    </nav>
  );
}

/** Preferência "menu recolhido" (compartilhada com o painel): lê o <html> depois de montar e salva em localStorage. */
export function useSidebarMini() {
  const [mini, setMini] = useState(false);
  useEffect(() => setMini(document.documentElement.dataset.sidebar === "mini"), []);
  function toggle() {
    const next = document.documentElement.dataset.sidebar === "mini" ? "full" : "mini";
    if (next === "mini") document.documentElement.dataset.sidebar = "mini";
    else delete document.documentElement.dataset.sidebar;
    setMini(next === "mini");
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // modo privado: vale só nesta visita
    }
  }
  return { mini, toggle };
}

export function SideNav() {
  const { mini, toggle } = useSidebarMini();
  return (
    <aside
      id="menu-lateral"
      className="sticky top-0 hidden h-dvh shrink-0 self-start border-r border-sidebar-line bg-sidebar lg:block lg:w-[72px] xl:w-[260px] xl:mini:w-[72px] motion-safe:transition-[width] motion-safe:duration-200"
    >
      <div className="z-20 flex h-full flex-col">
        <div className="flex h-[72px] shrink-0 items-center border-b border-sidebar-line px-3 xl:px-5 xl:mini:px-3">
          <Logo lateral className="w-full" />
        </div>
        <FadeScroll label="Menu principal">
          <NavGroups variant="rail" />
        </FadeScroll>
        <div className="flex flex-col gap-1 border-t border-sidebar-line px-3 py-3">
          <MenuFooter variant="rail" />
          <button
            type="button"
            onClick={toggle}
            aria-controls="menu-lateral"
            aria-expanded={!mini}
            aria-label={mini ? "Expandir menu" : "Recolher menu"}
            title={mini ? "Expandir menu" : "Recolher menu"}
            className="hidden h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-soft hover-soft hover:text-ink xl:flex xl:mini:justify-center xl:mini:px-0"
          >
            {mini ? <PanelLeftOpen className="size-5" aria-hidden /> : <PanelLeftClose className="size-5" aria-hidden />}
            <span className="xl:mini:sr-only">{mini ? "Expandir menu" : "Recolher menu"}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
