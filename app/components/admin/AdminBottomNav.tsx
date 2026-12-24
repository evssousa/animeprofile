// Barra de baixo do painel no celular (abaixo de 1024 px): até 4 telas mais usadas e o Menu (gaveta). Some nos editores, que já têm uma barra
// de ações fixa. docs/plano-navegacao-celular.md, 3.7.
import { Link, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { adminAtivo, adminBottomNav, semBarra, type AdminNavGroup, type ContadoresMenu } from "~/lib/admin-nav";

export function AdminBottomNav({ grupos, contadores = {}, onMenu }: { grupos: AdminNavGroup[]; contadores?: ContadoresMenu; onMenu: () => void }) {
  const { pathname } = useLocation();
  if (semBarra(pathname)) return null;
  const itens = adminBottomNav(grupos);
  const naBarra = new Set(itens.map((i) => i.href));
  const avisoNoMenu = Object.keys(contadores).some((h) => !naBarra.has(h));
  const cel = "relative flex h-full flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold";
  return (
    <nav aria-label="Navegação rápida do painel" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="grid h-16" style={{ gridTemplateColumns: `repeat(${itens.length + 1}, minmax(0, 1fr))` }}>
        {itens.map((i) => {
          const ativo = adminAtivo(pathname, i);
          return (
            <li key={i.href}>
              <Link to={i.href} aria-current={ativo ? "page" : undefined} className={`${cel} ${ativo ? "text-ink" : "text-ink-soft"}`}>
                {ativo && <span aria-hidden className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-brand" />}
                <i.icon className={`size-[22px] ${ativo ? "text-link" : ""}`} aria-hidden />
                {i.label}
                {contadores[i.href] && (
                  <>
                    <span className="sr-only">, {contadores[i.href]!.texto}</span>
                    <span aria-hidden className={`absolute top-2 left-[calc(50%+6px)] size-2 rounded-full ring-2 ring-paper ${contadores[i.href]!.tipo === "alerta" ? "bg-warn" : "bg-brand"}`} />
                  </>
                )}
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" aria-haspopup="dialog" onClick={onMenu} className={`${cel} w-full text-ink-soft`}>
            <Menu className="size-[22px]" aria-hidden />
            Menu
            {avisoNoMenu && (
              <>
                <span className="sr-only"> (há avisos)</span>
                <span aria-hidden className="absolute top-2 left-[calc(50%+6px)] size-2 rounded-full bg-brand ring-2 ring-paper" />
              </>
            )}
          </button>
        </li>
      </ul>
    </nav>
  );
}
