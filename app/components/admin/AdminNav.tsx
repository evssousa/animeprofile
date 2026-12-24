// Barra lateral do painel /admin (formato do site antigo: grupos com título, item ativo em destaque, cartão da conta no pé).
// Específica do animeprofile; o módulo copiável app/visitas/ não depende dela.
import { Link, NavLink, useLocation } from "react-router";
import { ChevronDown, Hammer, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { FadeScroll, useSidebarMini } from "~/components/layout/SideNav";
import { RAIL_ITEM, RAIL_TEXTO, ROTULO_GRUPO, classeIcone, classeItem } from "~/components/layout/nav-estilo";
import { adminAtivo, formatarContador, separarEmConstrucao, type AdminNavGroup, type AdminNavItem, type ContadorMenu, type ContadoresMenu } from "~/lib/admin-nav";

export type AdminConta = { nome: string; inicial: string };

function Contador({ c, ativo, rail }: { c: ContadorMenu; ativo: boolean; rail: boolean }) {
  const ponto = c.tipo === "alerta" ? "bg-warn" : ativo ? "bg-white" : "bg-brand";
  const anel = ativo ? "ring-brand" : "ring-sidebar";
  return (
    <>
      <span className="sr-only">, {c.texto}</span>
      {c.tipo === "alerta" ? (
        <span aria-hidden className={`ml-auto size-2 shrink-0 rounded-full bg-warn ${rail ? "lg:hidden xl:inline-block xl:mini:hidden" : ""}`} />
      ) : (
        <span
          aria-hidden
          className={`ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.7rem] font-bold tabular-nums ${
            ativo ? "bg-surface text-brand dark:text-glow" : c.tipo === "acao" ? "bg-gradient-brand" : "bg-sunken text-ink-soft"
          } ${rail ? "lg:hidden xl:inline-flex xl:mini:hidden" : ""}`}
        >
          {formatarContador(c.n)}
        </span>
      )}
      {rail && <span aria-hidden className={`absolute top-2 left-[calc(50%+4px)] hidden size-2 rounded-full ring-2 ${ponto} ${anel} lg:block xl:hidden xl:mini:block`} />}
    </>
  );
}

function ItemMenu({ item, rail, toque, obra, contador, onNavigate }: { item: AdminNavItem; rail: boolean; toque: boolean; obra?: boolean; contador?: ContadorMenu; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const ativo = adminAtivo(pathname, item);
  const Icon = item.icon;
  return (
    <li>
      <NavLink
        to={item.href}
        end={item.exact}
        onClick={onNavigate}
        title={item.label}
        aria-current={ativo ? "page" : undefined}
        className={`${classeItem(ativo, toque)} ${rail ? RAIL_ITEM : ""} ${obra && !ativo ? "text-ink-soft" : ""}`}
      >
        <Icon className={`${classeIcone(ativo)} ${obra && !ativo ? "opacity-70" : ""}`} aria-hidden />
        <span className={`min-w-0 truncate ${rail ? RAIL_TEXTO : ""}`}>{item.label}</span>
        {contador && <Contador c={contador} ativo={ativo} rail={rail} />}
      </NavLink>
    </li>
  );
}

/** Os grupos prontos e, no fim, a seção recolhida "Em construção". Na lateral os nomes somem quando recolhida; na gaveta aparecem sempre. */
function Grupos({ grupos, rail, contadores, onNavigate }: { grupos: AdminNavGroup[]; rail: boolean; contadores: ContadoresMenu; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { prontos, construcao } = separarEmConstrucao(grupos);
  const aberto = construcao.some((i) => adminAtivo(pathname, i));
  return (
    <div className="flex flex-col gap-5">
      {prontos.map((g, gi) => (
        <div key={g.label}>
          <p className={`${ROTULO_GRUPO} ${rail ? RAIL_TEXTO : ""}`}>{g.label}</p>
          {rail && gi > 0 && <span aria-hidden className="mx-auto my-1 hidden h-px w-8 bg-line lg:block xl:hidden xl:mini:block" />}
          <ul className="flex flex-col gap-0.5">
            {g.items.map((item) => (
              <ItemMenu key={item.href} item={item} rail={rail} toque={!rail} contador={contadores[item.href]} onNavigate={onNavigate} />
            ))}
          </ul>
        </div>
      ))}
      {construcao.length > 0 && (
        <details key={String(aberto)} open={aberto} className={`group/obra border-t border-line pt-3 ${rail ? "lg:hidden xl:block xl:mini:hidden" : ""}`}>
          <summary className={`flex h-9 cursor-pointer list-none items-center gap-2 rounded-xl hover:text-ink [&::-webkit-details-marker]:hidden ${ROTULO_GRUPO}`}>
            <Hammer className="size-3.5" aria-hidden />
            Em construção
            <span className="ml-auto rounded-full bg-sunken px-1.5 tracking-normal tabular-nums">{construcao.length}</span>
            <ChevronDown className="size-3.5 motion-safe:transition-transform group-open/obra:rotate-180" aria-hidden />
          </summary>
          <ul className="flex flex-col gap-0.5">
            {construcao.map((item) => (
              <ItemMenu key={item.href} item={item} rail={rail} toque={!rail} obra onNavigate={onNavigate} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Conta({ conta, rail }: { conta: AdminConta; rail: boolean }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl bg-sunken/60 p-2 ${rail ? "lg:justify-center xl:justify-start xl:mini:justify-center" : ""}`}>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-brand font-display font-bold" aria-hidden>
        {conta.inicial}
      </span>
      <div className={`min-w-0 ${rail ? "lg:hidden xl:block xl:mini:hidden" : ""}`}>
        <p className="truncate text-[0.9rem] font-bold">{conta.nome}</p>
        <p className="text-[0.75rem] text-ink-soft">Equipe Anime Profile</p>
      </div>
    </div>
  );
}

/** Lateral fixa (a partir de 1024 px), recolhível como o menu do site. */
export function AdminNav({ grupos, conta, contadores = {} }: { grupos: AdminNavGroup[]; conta: AdminConta; contadores?: ContadoresMenu }) {
  const { mini, toggle } = useSidebarMini();
  return (
    <aside id="menu-painel" className="hidden shrink-0 border-r border-sidebar-line bg-sidebar lg:block lg:w-[72px] xl:w-64 xl:mini:w-[72px] motion-safe:transition-[width] motion-safe:duration-200">
      <div className="sticky top-14 z-20 flex h-[calc(100dvh-56px)] flex-col">
        <FadeScroll label="Menu do painel">
          <Grupos grupos={grupos} rail contadores={contadores} />
        </FadeScroll>
        <div className="flex flex-col gap-1 border-t border-sidebar-line px-3 py-3">
          <Conta conta={conta} rail />
          <button
            type="button"
            onClick={toggle}
            aria-controls="menu-painel"
            aria-expanded={!mini}
            aria-label={mini ? "Expandir menu" : "Recolher menu"}
            title={mini ? "Expandir menu" : "Recolher menu"}
            className="hidden h-11 items-center gap-3 rounded-xl px-3 text-[0.9rem] font-semibold text-ink-soft hover-soft hover:text-ink xl:flex xl:mini:justify-center xl:mini:px-0"
          >
            {mini ? <PanelLeftOpen className="size-5" aria-hidden /> : <PanelLeftClose className="size-5" aria-hidden />}
            <span className="xl:mini:sr-only">{mini ? "Expandir menu" : "Recolher menu"}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Conteúdo da gaveta (celular e telas médias): grupos, conta e atalho para o site. */
export function AdminNavGaveta({ grupos, conta, contadores = {}, onNavigate }: { grupos: AdminNavGroup[]; conta: AdminConta; contadores?: ContadoresMenu; onNavigate: () => void }) {
  return (
    <div className="flex h-[calc(100dvh-56px-env(safe-area-inset-bottom))] flex-col">
      <FadeScroll label="Menu do painel">
        <Grupos grupos={grupos} rail={false} contadores={contadores} onNavigate={onNavigate} />
      </FadeScroll>
      <div className="flex flex-col gap-2 border-t border-sidebar-line px-3 py-3">
        <Conta conta={conta} rail={false} />
        <Link to="/" onClick={onNavigate} className="flex h-10 items-center rounded-xl px-3 text-[0.9rem] font-semibold text-ink-soft hover-soft hover:text-ink">
          Ver o site
        </Link>
      </div>
    </div>
  );
}
