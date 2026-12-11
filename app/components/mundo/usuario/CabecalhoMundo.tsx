// Faixa escura do topo das telas do Quarto Otaku (início, decorar, avatar): título, texto e as abas entre as telas. O palco
// sobe sobre ela (-mt-12). docs/plano-quarto-otaku.md, entrega 5, "Design"; aba Início em docs/plano-quarto-otaku-social.md.
import { Link } from "react-router";
import { Home, Paintbrush, Shirt } from "lucide-react";

type Aba = "inicio" | "quarto" | "avatar";

const TITULO: Record<Aba, { h1: React.ReactNode; texto: string }> = {
  inicio: { h1: <>Seu canto. <span className="text-gradient-brand">Sua vibe.</span></>, texto: "Decore o quarto, vista o seu boneco e interaja com a galera: abraço, toca aqui, cutucada e muito mais." },
  quarto: { h1: "Decorar meu quarto", texto: "Decore do seu jeito e passeie com o seu boneco." },
  avatar: { h1: "Meu avatar", texto: "Monte o boneco que representa você no Anime Profile." },
};

export function CabecalhoMundo({ aba, linkQuarto, linkAvatar, linkInicio, emPainel = false }: { aba: Aba; linkQuarto: string; linkAvatar: string; linkInicio?: string; emPainel?: boolean }) {
  const abas = [
    ...(linkInicio ? [{ id: "inicio" as const, rotulo: "Início", href: linkInicio, Icone: Home }] : []),
    { id: "quarto" as const, rotulo: linkInicio ? "Decorar" : "Meu quarto", href: linkQuarto, Icone: linkInicio ? Paintbrush : Home },
    { id: "avatar" as const, rotulo: linkInicio ? "Avatar" : "Meu avatar", href: linkAvatar, Icone: Shirt },
  ];
  const t = TITULO[aba];
  return (
    <div
      className={`relative overflow-hidden bg-night px-5 pt-6 pb-16 text-night-ink shadow-[0_24px_50px_rgba(60,20,20,.16)] sm:px-8 sm:pt-8 sm:pb-20 ${emPainel ? "rounded-[18px]" : "rounded-b-[28px]"}`}
      style={{ backgroundImage: "radial-gradient(620px 320px at 85% 0%, rgba(194,53,43,.38), rgba(13,13,16,0) 70%), radial-gradient(420px 240px at 0% 100%, rgba(255,194,51,.10), rgba(13,13,16,0) 70%)" }}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-[0.22em] text-glow uppercase">Quarto Otaku</p>
          <h1 className="mt-1 text-[1.9rem] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[2.4rem]">{aba === "quarto" && !linkInicio ? "Meu quarto" : t.h1}</h1>
          <p className="mt-2 max-w-[56ch] text-[0.95rem] text-white/75">{t.texto}</p>
        </div>
        <nav aria-label="Quarto Otaku" className="inline-flex self-start rounded-full bg-white/10 p-1 sm:self-auto">
          {abas.map(({ id, rotulo, href, Icone }) => (
            <Link
              key={id}
              to={href}
              aria-current={aba === id ? "page" : undefined}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.85rem] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:outline-none ${aba === id ? "bg-white text-[#1c1414]" : "text-white/80 hover:bg-white/10"}`}
            >
              <Icone className="size-4" aria-hidden /> {rotulo}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
