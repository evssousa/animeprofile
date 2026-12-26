// Ao lado dos avisos: o prêmio (ou o que falta) de hoje e os próximos episódios de quem você segue. E os primeiros passos de quem ainda não tem avisos.
import { Link } from "react-router";
import { MessageCircle, Sofa, Tv, type LucideIcon } from "lucide-react";
import { useSistemas } from "~/components/layout/UserMenu";
import { textoDaFaixa } from "~/components/news/FaixaFim";
import { MiniPacote } from "~/components/pacotes/PelePacote";
import { BOTAO_OURO, Cena } from "~/components/recompensas/Bau";
import { diaDaSemana, ehHoje, horaBR } from "~/lib/notificacoes";
import type { SistemaId } from "~/lib/sistemas";
import type { SeuDiaDados } from "~/server/economia/dia.server";
import type { ProximoEpisodio } from "~/server/notificacoes/notificacoes.server";

export function PremioDeHoje({ dia, className = "" }: { dia: SeuDiaDados; className?: string }) {
  const t = textoDaFaixa({ ...dia, pacote: null });
  if (!t) return null;
  const pegar = Boolean(dia.missoes?.prontas);
  return (
    <Cena aria-label={t.titulo} className={`cena--lado flex items-center gap-4.5 rounded-[28px] p-5 ${className}`}>
      <span className="shrink-0 -rotate-6"><MiniPacote tipo="gratis" largura={78} /></span>
      <div className="min-w-0">
        <h2 className="font-display text-[1.4rem] leading-tight font-bold text-balance">{t.titulo}</h2>
        <p className="mt-1 mb-3 text-sm text-[#ffdcd2]">{t.texto}</p>
        <Link to={t.to} className={pegar ? `${BOTAO_OURO} h-11 rounded-2xl px-5` : "inline-flex h-11 items-center rounded-2xl bg-white px-5 font-display font-bold text-[#7d1f1b] hover:bg-[#ffe9e2]"}>{t.botao}</Link>
      </div>
    </Cena>
  );
}

export function ProximosEpisodios({ lista, agora, className = "" }: { lista: ProximoEpisodio[]; agora: number; className?: string }) {
  if (!lista.length) return null;
  const soHoje = lista.every((e) => ehHoje(e.quando, agora));
  return (
    <section aria-labelledby="h-proximos" className={className}>
      <h2 id="h-proximos" className="mb-1.5 font-display text-[1.4rem] leading-tight font-bold">{soHoje ? "Hoje ainda tem" : "Próximos episódios"}</h2>
      <ul>
        {lista.map((e) => (
          <li key={`${e.id}-${e.episodio}`}>
            <Link to={`/animes/${e.id}`} className="group flex items-center gap-3.5 py-2">
              {e.capa ? <img src={e.capa} alt="" loading="lazy" className="h-16 w-[46px] shrink-0 rounded-[11px] object-cover" /> : <span className="h-16 w-[46px] shrink-0 rounded-[11px] bg-sunken" />}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[0.95rem] leading-snug font-semibold group-hover:text-link">{e.titulo}</span>
                <span className="text-[0.8rem] text-ink-soft">Episódio {e.episodio}</span>
              </span>
              <time dateTime={e.quando} className="text-right font-display text-[1.05rem] leading-tight font-bold whitespace-nowrap">
                {!soHoje && <span className="block font-sans text-[0.8rem] font-medium text-ink-soft">{ehHoje(e.quando, agora) ? "hoje" : diaDaSemana(e.quando)}</span>}
                {horaBR(e.quando)}
              </time>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const PASSOS: { sistema: SistemaId; to: string; icone: LucideIcon; cor: string; titulo: string; texto: string }[] = [
  { sistema: "animes-listas", to: "/animes", icone: Tv, cor: "#d1457f", titulo: "Siga um anime", texto: "Avisamos quando sair episódio novo." },
  { sistema: "comentarios", to: "/noticias", icone: MessageCircle, cor: "#2f6fd6", titulo: "Comente nas notícias", texto: "Você fica sabendo quando responderem." },
  { sistema: "quarto", to: "/quarto", icone: Sofa, cor: "#7a4be0", titulo: "Visite um quarto", texto: "Quem recebe a visita pode retribuir." },
];

export function PrimeirosPassos() {
  const sistema = useSistemas();
  return (
    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
      {PASSOS.filter((p) => sistema(p.sistema).visivel).map((p) => (
        <li key={p.to}>
          <Link to={p.to} className="group flex h-full items-center gap-4 rounded-3xl bg-surface p-4 shadow-card lg:block lg:p-5.5">
            <span aria-hidden className="missao-fig size-13 shrink-0 place-items-center rounded-[17px]" style={{ "--cor": p.cor } as React.CSSProperties}><p.icone className="size-6" /></span>
            <span className="block lg:mt-4">
              <span className="block font-display text-lg leading-tight font-bold group-hover:text-link">{p.titulo}</span>
              <span className="mt-1 block text-sm text-ink-soft">{p.texto}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
