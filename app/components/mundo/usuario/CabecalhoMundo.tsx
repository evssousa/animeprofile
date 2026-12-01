// Faixa escura do topo das telas "Meu quarto" e "Meu avatar" (visual do site público): título, texto e as abas entre as
// duas telas. O palco sobe sobre ela (-mt-12). docs/plano-quarto-otaku.md, entrega 5, "Design".
import { Link } from "react-router";
import { Home, Shirt } from "lucide-react";

export function CabecalhoMundo({ aba, linkQuarto, linkAvatar, emPainel = false }: { aba: "quarto" | "avatar"; linkQuarto: string; linkAvatar: string; emPainel?: boolean }) {
  const abas = [
    { id: "quarto", rotulo: "Meu quarto", href: linkQuarto, Icone: Home },
    { id: "avatar", rotulo: "Meu avatar", href: linkAvatar, Icone: Shirt },
  ] as const;
  return (
    <div
      className={`relative overflow-hidden bg-night px-5 pt-6 pb-16 text-night-ink shadow-[0_24px_50px_rgba(60,20,20,.16)] sm:px-8 sm:pt-8 sm:pb-20 ${emPainel ? "rounded-[18px]" : "rounded-b-[28px]"}`}
      style={{ backgroundImage: "radial-gradient(620px 320px at 85% 0%, rgba(194,53,43,.38), rgba(13,13,16,0) 70%)" }}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.85rem] font-bold text-glow">Quarto Otaku</p>
          <h1 className="text-[1.9rem] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[2.4rem]">{aba === "quarto" ? "Meu quarto" : "Meu avatar"}</h1>
          <p className="mt-2 max-w-[52ch] text-[0.95rem] text-white/75">
            {aba === "quarto" ? "Decore do seu jeito e passeie com o seu boneco." : "Monte o boneco que representa você no Anime Profile."}
          </p>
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
