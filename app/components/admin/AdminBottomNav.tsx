// Barra de baixo do painel no celular (abaixo de 1024 px): até 4 telas mais usadas e o Menu (gaveta). Some nos editores, que já têm uma barra
// de ações fixa. docs/plano-navegacao-celular.md, 3.7.
import { Link, useLocation } from "react-router";
import { Menu } from "lucide-react";
import { adminAtivo, adminBottomNav, semBarra, type AdminNavGroup } from "~/lib/admin-nav";

export function AdminBottomNav({ grupos, onMenu }: { grupos: AdminNavGroup[]; onMenu: () => void }) {
  const { pathname } = useLocation();
  if (semBarra(pathname)) return null;
  const itens = adminBottomNav(grupos);
  const cel = "relative flex h-full flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold";
  return (
    <nav aria-label="Navegação rápida do painel" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="grid h-16" style={{ gridTemplateColumns: `repeat(${itens.length + 1}, minmax(0, 1fr))` }}>
        {itens.map((i) => {
          const ativo = adminAtivo(pathname, i);
          return (
            <li key={i.href}>
              <Link to={i.href} aria-current={ativo ? "page" : undefined} className={`${cel} ${ativo ? "text-brand dark:text-glow" : "text-ink-soft"}`}>
                {ativo && <span aria-hidden className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-brand" />}
                <i.icon className="size-[22px]" aria-hidden />
                {i.label}
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" aria-haspopup="dialog" onClick={onMenu} className={`${cel} w-full text-ink-soft`}>
            <Menu className="size-[22px]" aria-hidden />
            Menu
          </button>
        </li>
      </ul>
    </nav>
  );
}
