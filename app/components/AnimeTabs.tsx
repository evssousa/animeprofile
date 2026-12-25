// Abas do menu Animes, dentro do PageHeader: Temporada, Calendário, Favoritos e Seguindo.
// Favoritos e Seguindo só aparecem para quem está logado e com o sistema "Favoritar e seguir animes" aberto.
import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router";
import { Bell, Calendar, Heart, Sparkles, type LucideIcon } from "lucide-react";
import { useSistemas } from "~/components/layout/UserMenu";
import { useMarcador } from "~/lib/use-marcador";

type Aba = { to: string; label: string; icon: LucideIcon; end?: boolean; conta?: true };
const TABS: Aba[] = [
  { to: "/animes", label: "Temporada", icon: Sparkles, end: true },
  { to: "/animes/calendario", label: "Calendário", icon: Calendar },
  { to: "/animes/favoritos", label: "Favoritos", icon: Heart, conta: true },
  { to: "/animes/seguindo", label: "Seguindo", icon: Bell, conta: true },
];

export function AnimeTabs() {
  const { logado } = useMarcador();
  const listas = useSistemas()("animes-listas").visivel && logado;
  const abas = TABS.filter((t) => !t.conta || listas);
  // Celular: as 4 abas não cabem na largura; a aberta rola para dentro da tela.
  const lista = useRef<HTMLUListElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const ul = lista.current;
    const ativa = ul?.querySelector<HTMLElement>("[aria-current=page]");
    if (ul && ativa) ul.scrollLeft += Math.max(0, ativa.getBoundingClientRect().right - ul.getBoundingClientRect().right + 16);
  }, [pathname, listas]);
  return (
    <nav aria-label="Seções de animes" className="mt-5 -mb-2 sm:mt-6">
      <ul ref={lista} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {abas.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="shrink-0">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex h-11 items-center gap-2 rounded-full px-4 text-[0.9rem] font-semibold whitespace-nowrap transition-colors ${
                  isActive ? "bg-gradient-brand" : "bg-sunken hover:text-link"
                }`
              }
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
