// Barra inferior do celular (abaixo de 1024 px), como a do site antigo: 5 itens, o último abre a gaveta do menu.
import { Link, useLocation, useNavigate } from "react-router";
import { Menu } from "lucide-react";
import { BOTTOM_NAV, isActive, VAGAS_BARRA } from "~/lib/nav";
import { useSistemas } from "./UserMenu";

export function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const sistema = useSistemas();
  const itens = BOTTOM_NAV.filter((i) => sistema(i.sistema).visivel).slice(0, VAGAS_BARRA);
  const item = "relative flex h-full flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold deitado:flex-row deitado:gap-2";
  return (
    <nav aria-label="Navegação rápida" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="grid h-16 deitado:h-11" style={{ gridTemplateColumns: `repeat(${itens.length + 1}, minmax(0, 1fr))` }}>
        {itens.map(({ label, to, icon: Icon, also }) => {
          const active = isActive(pathname, to, also);
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                onClick={(e) => {
                  // tocar no item da página em que já está: sobe ao topo; já no topo e em subpágina, vai para a raiz do item
                  if (!active) return;
                  if (window.scrollY > 8) {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } else if (pathname !== to) {
                    e.preventDefault();
                    navigate(to);
                  }
                }}
                className={`${item} ${active ? "text-ink" : "text-ink-soft"}`}>
                {active && <span aria-hidden className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-gradient-brand" />}
                <Icon className={`size-[22px] ${active ? "text-link" : ""}`} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => (document.getElementById("menu-gaveta") as HTMLDialogElement | null)?.showModal()}
            className={`${item} w-full text-ink-soft`}
          >
            <Menu className="size-[22px]" aria-hidden />
            Menu
          </button>
        </li>
      </ul>
    </nav>
  );
}
