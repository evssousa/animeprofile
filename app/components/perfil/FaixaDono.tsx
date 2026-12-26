// O que só o dono vê no próprio perfil, desenhado no navegador (o HTML do servidor é igual para todos): o aviso de "ver como visitante",
// os passos para montar o perfil e o cartão com o nível e os atalhos.
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { CalendarCheck, Camera, Check, Crown, Image, MessageCircle, PackageOpen, Paintbrush, Palette, PenSquare, Shirt, type LucideIcon } from "lucide-react";
import { CARTAO } from "~/components/base";
import { useSistemas, useViewer } from "~/components/layout/UserMenu";
import { Cena } from "~/components/recompensas/Bau";
import type { SistemaId } from "~/lib/sistemas";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

const fmt = new Intl.NumberFormat("pt-BR");

// `sistema`: o atalho só aparece com o sistema dono dele aberto.
const ATALHOS: { rotulo: string; to: string; icone: LucideIcon; cor: string; sistema: SistemaId }[] = [
  { rotulo: "Check-in", to: "/check-in", icone: CalendarCheck, cor: "#d8453a", sistema: "checkin" },
  { rotulo: "Pacotes", to: "/figurinhas", icone: PackageOpen, cor: "#7a4be0", sistema: "figurinhas" },
  { rotulo: "Quarto", to: "/quarto/decorar", icone: Paintbrush, cor: "#22935a", sistema: "quarto" },
  { rotulo: "Boneco", to: "/quarto/avatar", icone: Shirt, cor: "#3f74e0", sistema: "quarto" },
  { rotulo: "Visual", to: "/loja?ver=meus", icone: Palette, cor: "#c23f7f", sistema: "loja" },
  { rotulo: "Blog", to: "/blog/dashboard", icone: PenSquare, cor: "#c97e08", sistema: "blog" },
];

/** Os quatro passos de um perfil montado. */
export function itensFaltando(p: Pick<PerfilPublico, "avatar" | "capa" | "bio" | "animes">) {
  const itens = [
    { chave: "foto", rotulo: "Pôr uma foto", icone: Camera, to: "/configuracoes", feito: !!p.avatar },
    { chave: "capa", rotulo: "Escolher a capa", icone: Image, to: "/configuracoes", feito: !!p.capa },
    { chave: "sobre", rotulo: "Falar de você", icone: MessageCircle, to: "/configuracoes#identidade", feito: !!p.bio?.trim() },
    { chave: "top", rotulo: "Montar o Top 5", icone: Crown, to: "/configuracoes#top-animes", feito: p.animes.some((a) => a.posicao != null) },
  ];
  return { itens, feitos: itens.filter((i) => i.feito).length };
}

export const AvisoVisitante = ({ onVoltar }: { onVoltar: () => void }) => (
  <div role="status" className="mt-3.5 mb-3.5 flex items-center justify-between gap-3 rounded-full bg-ink py-[5px] pr-1.5 pl-4.5 text-sm text-paper lg:mt-0 lg:mb-5">
    <span>É assim que os outros veem</span>
    <button type="button" onClick={onVoltar} className="h-9 rounded-full bg-paper px-4 font-semibold text-ink">Voltar</button>
  </div>
);

/** Aparece enquanto faltarem dois passos ou mais; com um só, o próprio lugar vazio convida. */
export function PassosPerfil({ p, comBoneco }: { p: PerfilPublico; comBoneco: boolean }) {
  const { itens, feitos } = itensFaltando(p);
  if (feitos > 2) return null;
  return (
    <Cena aria-label="Monte o seu perfil" className="px-4.5 py-5.5 [--raio-x:80%] [--raio-y:20%] lg:px-8.5 lg:py-8">
      <h2 className="font-display text-[1.65rem] leading-[1.1] font-bold text-balance lg:text-[2.1rem]">Deixe o perfil com a sua cara</h2>
      <p className="mt-1.5 mb-4 text-[#ffdcd2]">{feitos === 0 ? "Quatro passos rápidos." : `${feitos} de 4 ${feitos === 1 ? "feito" : "feitos"}.`}{comBoneco && " O boneco já está pronto."}</p>
      <ul className="grid grid-cols-2 gap-[9px] lg:grid-cols-4 lg:gap-3.5">
        {itens.map(({ chave, rotulo, icone: Icone, to, feito }) => (
          <li key={chave}>
            <Link to={to} className={`flex h-full min-h-23 flex-col justify-between gap-3 rounded-[18px] p-3.5 font-semibold transition-colors lg:min-h-[118px] lg:p-4.5 ${feito ? "bg-white/6 text-[#ffdcd2]" : "bg-white/13 hover:bg-white/20"}`}>
              {feito ? <Check className="size-5 text-[#7fe0a4]" aria-label="Feito" /> : <Icone className="size-5" aria-hidden />}
              {rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </Cena>
  );
}

export function CartaoDono() {
  const v = useViewer();
  const sistema = useSistemas();
  const e = v.fase === "pronto" ? v.economia : undefined;
  const atalhos = ATALHOS.filter((a) => sistema(a.sistema).visivel);
  if (!e && !atalhos.length) return null;
  const pct = e ? Math.min(100, Math.round((e.xp / Math.max(1, e.xpProximo)) * 100)) : 0;
  return (
    <section aria-label="Seu progresso e atalhos" className={`${CARTAO} grid grid-cols-1 gap-4 !rounded-3xl p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:px-7 lg:py-5`}>
      {e && (
        <div>
          <p className="flex items-baseline justify-between gap-2.5 whitespace-nowrap">
            <b className="font-display text-[1.06rem] font-bold lg:text-[1.375rem]">Nível {e.nivel}</b>
            <span className="text-[0.82rem] text-ink-soft tabular-nums lg:text-sm">{fmt.format(Math.max(0, e.xpProximo - e.xp))} XP para o nível {e.nivel + 1}</span>
          </p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label={`Progresso para o nível ${e.nivel + 1}`} aria-valuemin={0} aria-valuemax={e.xpProximo} aria-valuenow={e.xp}>
            <div className="h-full rounded-full bg-linear-to-r from-[#ff8f2e] to-[#ffcf5c]" style={{ width: `${Math.max(pct, e.xp > 0 ? 4 : 0)}%` }} />
          </div>
        </div>
      )}
      <ul className="grid gap-1 lg:gap-3.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, atalhos.length)}, minmax(0, 1fr))` }}>
        {atalhos.map(({ rotulo, to, icone: Icone, cor }) => {
          const pronto = to === "/check-in" && e?.checkinDisponivel;
          return (
            <li key={to}>
              <Link to={to} className="group grid justify-items-center gap-[7px] text-center text-xs font-semibold whitespace-nowrap max-[359px]:text-[11px] lg:min-w-19 lg:text-[0.82rem]">
                <span className={`missao-fig relative size-[50px] place-items-center rounded-[17px] transition-transform group-hover:scale-105 motion-reduce:transition-none lg:!size-[54px] ${atalhos.length > 5 ? "!size-10 max-[359px]:!size-9" : "max-[359px]:size-11"}`} style={{ "--cor": cor } as CSSProperties}>
                  <Icone className="size-5.5" aria-hidden />
                  {pronto && <i className="absolute -top-1 -right-1 size-[17px] rounded-full border-[3px] border-surface bg-[#ffc83f]" />}
                </span>
                {rotulo}
                {pronto && <span className="sr-only"> disponível</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
