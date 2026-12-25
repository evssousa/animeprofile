// Topo da prévia do quarto no painel (ficha do usuário): título e as duas telas. As páginas públicas usam TopoQuarto.
import { Link } from "react-router";
import { Home, Shirt } from "lucide-react";
import { Eyebrow } from "~/components/base";

type Aba = "quarto" | "avatar";
const TITULO: Record<Aba, { h1: string; texto: string }> = {
  quarto: { h1: "Meu quarto", texto: "Decore do seu jeito e passeie com o seu boneco." },
  avatar: { h1: "Meu avatar", texto: "Monte o boneco que representa você no Anime Profile." },
};

export function CabecalhoMundo({ aba, linkQuarto, linkAvatar }: { aba: Aba; linkQuarto: string; linkAvatar: string }) {
  const abas = [{ id: "quarto", rotulo: "Meu quarto", href: linkQuarto, Icone: Home }, { id: "avatar", rotulo: "Meu avatar", href: linkAvatar, Icone: Shirt }] as const;
  return (
    <header className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <Eyebrow>Quarto Otaku</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">{TITULO[aba].h1}</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">{TITULO[aba].texto}</p>
      </div>
      <nav aria-label="Quarto Otaku" className="inline-flex gap-1.5 self-start sm:self-auto">
        {abas.map(({ id, rotulo, href, Icone }) => (
          <Link key={id} to={href} aria-current={aba === id ? "page" : undefined} className={`inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${aba === id ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}>
            <Icone className="size-4" aria-hidden /> {rotulo}
          </Link>
        ))}
      </nav>
    </header>
  );
}
