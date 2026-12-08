// Ícone de cada rede do perfil (só o ícone, para a fileira não quebrar de linha). Traço simples, igual ao resto do site.
import type { ReactNode } from "react";
import { MessageCircle, Music2 } from "lucide-react";
import type { RedeId } from "~/lib/perfil/redes";

const traco = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const Texto = ({ t }: { t: string }) => <span className="text-[0.62rem] leading-none font-extrabold tracking-tight">{t}</span>;

const ICONES: Record<RedeId, (c: string) => ReactNode> = {
  instagram: (c) => (
    <svg {...traco} className={c}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </svg>
  ),
  x: (c) => (
    <svg {...traco} className={c}>
      <path d="M4 4l16 16M20 4L4 20" />
    </svg>
  ),
  tiktok: (c) => <Music2 className={c} aria-hidden />,
  youtube: (c) => (
    <svg {...traco} className={c}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.5l5 2.5-5 2.5z" />
    </svg>
  ),
  twitch: (c) => (
    <svg {...traco} className={c}>
      <path d="M4 3h16v11l-4 4h-4l-3 3v-3H4z" />
      <path d="M15 8v3M10.5 8v3" />
    </svg>
  ),
  discord: (c) => <MessageCircle className={c} aria-hidden />,
  myanimelist: () => <Texto t="MAL" />,
  anilist: () => <Texto t="AL" />,
};

export function IconeRede({ rede, className = "size-[18px]" }: { rede: RedeId; className?: string }) {
  return <>{ICONES[rede](className)}</>;
}
