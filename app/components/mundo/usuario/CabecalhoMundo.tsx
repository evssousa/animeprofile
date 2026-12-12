// Topo das telas do Quarto Otaku (início, decorar, avatar): título, texto e as abas entre as telas, no mesmo padrão dos
// outros menus (sem faixa de fundo). docs/plano-quarto-otaku.md, entrega 5; aba Início em docs/plano-quarto-otaku-social.md.
import { Link } from "react-router";
import { Home, Paintbrush, Shirt, Users } from "lucide-react";
import { useSistemas } from "~/components/layout/UserMenu";
import { Eyebrow } from "~/components/base";

type Aba = "inicio" | "amigos" | "quarto" | "avatar";

const TITULO: Record<Aba, { h1: React.ReactNode; texto: string }> = {
  inicio: { h1: <>Seu canto. <span className="text-gradient-brand">Sua vibe.</span></>, texto: "Decore o quarto, vista o seu boneco e interaja com a galera: abraço, toca aqui, cutucada e muito mais." },
  quarto: { h1: "Decorar meu quarto", texto: "Decore do seu jeito e passeie com o seu boneco." },
  amigos: { h1: "Amigos", texto: "Quem você segue, quem segue você e gente nova para conhecer." },
  avatar: { h1: "Meu avatar", texto: "Monte o boneco que representa você no Anime Profile." },
};

export function CabecalhoMundo({ aba, linkQuarto, linkAvatar, linkInicio, emPainel = false }: { aba: Aba; linkQuarto: string; linkAvatar: string; linkInicio?: string; emPainel?: boolean }) {
  // "Amigos" só nas telas do próprio usuário (com Início) e com o sistema aberto
  const social = useSistemas()("amigos").visivel;
  const abas = [
    ...(linkInicio ? [{ id: "inicio" as const, rotulo: "Início", href: linkInicio, Icone: Home }] : []),
    ...(linkInicio && social ? [{ id: "amigos" as const, rotulo: "Amigos", href: "/quarto/amigos", Icone: Users }] : []),
    { id: "quarto" as const, rotulo: linkInicio ? "Decorar" : "Meu quarto", href: linkQuarto, Icone: linkInicio ? Paintbrush : Home },
    { id: "avatar" as const, rotulo: linkInicio ? "Avatar" : "Meu avatar", href: linkAvatar, Icone: Shirt },
  ];
  const t = TITULO[aba];
  return (
    <header className={`flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between ${emPainel ? "" : "pt-8 sm:pt-10"}`}>
      <div>
        <Eyebrow>Quarto Otaku</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">{aba === "quarto" && !linkInicio ? "Meu quarto" : t.h1}</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">{t.texto}</p>
      </div>
      <nav aria-label="Quarto Otaku" className="inline-flex self-start rounded-full border border-line bg-surface p-1 sm:self-auto">
        {abas.map(({ id, rotulo, href, Icone }) => (
          <Link
            key={id}
            to={href}
            aria-current={aba === id ? "page" : undefined}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.85rem] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:outline-none ${aba === id ? "bg-gradient-brand text-white shadow-glow" : "text-ink-soft hover:bg-sunken"}`}
          >
            <Icone className="size-4" aria-hidden /> {rotulo}
          </Link>
        ))}
      </nav>
    </header>
  );
}
