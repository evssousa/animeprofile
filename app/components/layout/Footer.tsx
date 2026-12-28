import { Link } from "react-router";
import { Music2 } from "lucide-react";
import { FOOTER_LINKS, INSTITUTIONAL, LEGAL_LINKS, SOCIAL } from "~/lib/nav";
import { SITE } from "~/lib/site";
import type { SistemaId } from "~/lib/sistemas";
import { CookiePrefsButton } from "./CookieConsent";
import { Logo } from "./Logo";
import { useSistemas } from "./UserMenu";

function Column({ title, links }: { title: string; links: { label: string; to: string }[] }) {
  return (
    <div>
      <h2 className="mb-3 text-xs font-bold tracking-[0.18em] text-ink uppercase">{title}</h2>
      <ul className="flex flex-col gap-0.5">
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className="inline-block py-1.5 text-sm text-ink-soft transition-colors hover:text-link">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Icone = (p: { className?: string; "aria-hidden"?: boolean }) => React.ReactNode;
const tracos = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Instagram: Icone = (p) => (
  <svg {...tracos} {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <path d="M17.5 6.5h.01" />
  </svg>
);
const XIcone: Icone = (p) => (
  <svg {...tracos} {...p}>
    <path d="M4 4l16 16M20 4L4 20" />
  </svg>
);
export const ICONES_REDES: Record<string, Icone> = { Instagram, "X (Twitter)": XIcone, TikTok: Music2 };

/** O rodapé é igual para todos: sem os itens só de logado (e sem grupos que ficam vazios). */
const publico = <T extends { items: { auth?: true; sistema?: SistemaId }[] }>(groups: T[], aberto: (id?: SistemaId) => { visivel: boolean; previa: boolean }) =>
  groups.map((g) => ({ ...g, items: g.items.filter((i) => !i.auth && aberto(i.sistema).visivel && !aberto(i.sistema).previa) })).filter((g) => g.items.length > 0);

export function Footer() {
  const sistema = useSistemas();
  return (
    <footer className="relative mt-20 border-t border-line bg-sidebar">
      <div className="mx-auto grid max-w-[1328px] grid-cols-2 gap-x-6 gap-y-8 px-6 py-12 md:grid-cols-4 md:gap-8 lg:grid-cols-6 lg:px-14">
        <div className="col-span-2">
          <Logo lateral recolhivel={false} />
          <p className="mt-4 max-w-sm text-sm text-ink-soft">Notícias, coleção de figurinhas e comunidade para quem vive anime, mangá e cultura otaku.</p>
          <ul className="mt-5 flex gap-3">
            {SOCIAL.map((s) => {
              const Icone = ICONES_REDES[s.label] ?? Instagram;
              return (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid size-11 place-items-center rounded-full border border-line bg-surface transition hover:border-brand/50 hover:text-link">
                    <Icone className="size-4" aria-hidden />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        {publico(FOOTER_LINKS, sistema).map((g) => (
          <Column key={g.label} title={g.label} links={g.items} />
        ))}
        <Column title="Anime Profile" links={INSTITUTIONAL.filter((i) => sistema(i.sistema).visivel && !sistema(i.sistema).previa)} />
        <Column title="Políticas" links={LEGAL_LINKS} />
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1328px] flex-col gap-1 px-4 py-5 text-xs text-ink-soft md:flex-row md:items-center md:justify-between lg:px-14">
          <p>© {new Date().getFullYear()} Anime Profile. Imagens de animes pertencem aos seus detentores.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>{SITE.name} faz parte da Rede Kest</span>
            <CookiePrefsButton className="py-1.5 hover:text-ink hover:underline" />
            <a href={`mailto:${SITE.email}`} className="py-1.5 hover:text-ink hover:underline">
              {SITE.email}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
