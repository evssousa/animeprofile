// Faixa só do dono, desenhada no navegador depois de carregar (o HTML do servidor é igual para todos): check-in, saldos,
// atalhos e a lista "Complete seu perfil". Para visitantes e para quem olha o perfil de outra pessoa, não renderiza nada.
import { apVisivel, destinoAp } from "~/lib/economia/visibilidade";
import { useState } from "react";
import { Link } from "react-router";
import { CartaoCompartilhar } from "./CartaoCompartilhar";
import type { VisualConta } from "~/server/loja/visual.server";
import { Award, CalendarCheck, Coins, Flame, Gem, Gift, ImageDown, Palette, PenSquare, Plus, Settings2, Shirt, Sofa, Sparkles } from "lucide-react";
import { useSistemas, useViewer } from "~/components/layout/UserMenu";
import type { SistemaId } from "~/lib/sistemas";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

const fmt = new Intl.NumberFormat("pt-BR");

// `sistema`: o atalho só aparece com o sistema dono dele aberto (Quarto Otaku, Blog, Figurinhas).
const ATALHOS: { label: string; to: string; icon: typeof Settings2; sistema?: SistemaId }[] = [
  { label: "Editar perfil", to: "/configuracoes", icon: Settings2 },
  { label: "Personalizar", to: "/loja?ver=meus", icon: Palette, sistema: "loja" },
  { label: "Meu avatar", to: "/quarto/avatar", icon: Shirt, sistema: "quarto" },
  { label: "Meu quarto", to: "/quarto", icon: Sofa, sistema: "quarto" },
  { label: "Meu blog", to: "/blog/dashboard", icon: PenSquare, sistema: "blog" },
  { label: "Abrir pacotes", to: "/figurinhas", icon: Sparkles, sistema: "figurinhas" },
];

export function itensFaltando(p: Pick<PerfilPublico, "avatar" | "capa" | "bio" | "vitrine" | "figurinhas">, comFigurinhas = true) {
  const itens = [
    { chave: "foto", label: "Foto de perfil", to: "/configuracoes", feito: !!p.avatar },
    { chave: "capa", label: "Capa", to: "/configuracoes", feito: !!p.capa },
    { chave: "sobre", label: "Sobre você", to: "/configuracoes", feito: !!p.bio?.trim() },
  ];
  if (comFigurinhas && p.figurinhas.total > 0) itens.push({ chave: "fixar", label: "Fixe uma figurinha", to: "/figurinhas", feito: p.vitrine.some((f) => f.fixada) });
  return { itens, feitos: itens.filter((i) => i.feito).length };
}

export function FaixaDono({ p, comoVisitante, onAlternar, visual }: { p: PerfilPublico; comoVisitante: boolean; onAlternar: () => void; visual?: VisualConta | null }) {
  const [cartao, setCartao] = useState(false);
  const v = useViewer();
  const sistema = useSistemas();
  if (v.fase !== "pronto" || v.username?.toLowerCase() !== p.username) return null;
  if (comoVisitante)
    return (
      <div className="mt-5 mb-6 flex h-11 items-center justify-between rounded-full bg-sunken px-4 text-[0.85rem]">
        <span>Você está vendo seu perfil como um visitante</span>
        <button type="button" onClick={onAlternar} aria-pressed className="py-1.5 font-semibold text-link hover:underline">Voltar</button>
      </div>
    );
  const e = v.economia;
  const comCheckin = sistema("checkin").visivel;
  const { itens, feitos } = itensFaltando(p, sistema("figurinhas").visivel);
  const faltam = itens.filter((i) => !i.feito);
  const pill = "inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[0.85rem] font-semibold hover:border-brand/40";
  return (
    <section aria-label="Atalhos do seu perfil" className="mt-4 mb-6 motion-safe:animate-[ap-pop_150ms_ease-out]">
      <ul className="flex flex-wrap items-center gap-2">
        {e && comCheckin && (
          <li>
            {e.checkinDisponivel ? (
              <Link to="/check-in" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-brand px-4 text-[0.85rem] font-bold shadow-glow">
                <Gift className="size-4" aria-hidden /> {e.sequencia === 0 ? "Começar sequência" : "Check-in de hoje"}
                {e.sequencia > 0 && <span className="inline-flex items-center gap-0.5 opacity-90"><Flame className="size-3.5" aria-hidden />{e.sequencia}</span>}
              </Link>
            ) : (
              <Link to="/check-in" className={pill}>
                <CalendarCheck className="size-4 text-ok" aria-hidden /> Check-in feito · {e.sequencia} {e.sequencia === 1 ? "dia" : "dias"}
              </Link>
            )}
          </li>
        )}
        {e && sistema("missoes").visivel && (
          <li>
            <Link to="/missoes" className={pill}>
              <Award className="size-4 text-coin" aria-hidden /> Missões
              {e.missoesProntas > 0 && (
                <span className="ml-0.5 grid size-5 place-items-center rounded-full bg-coin text-[0.7rem] font-bold text-white dark:text-black" aria-label={`${e.missoesProntas} para resgatar`}>
                  {e.missoesProntas}
                </span>
              )}
            </Link>
          </li>
        )}
        {e && apVisivel((id) => sistema(id).visivel) && (
          <li>
            <Link to={destinoAp((id) => sistema(id).visivel)} className={`${pill} tabular-nums`}>
              <Coins className="size-4 text-warn" aria-hidden /> {fmt.format(e.apCoins)} AP
            </Link>
          </li>
        )}
        {e && sistema("premium").visivel && (
          <li>
            <Link to="/premium" className={`${pill} tabular-nums`}>
              <Gem className="size-4 text-brand dark:text-glow" aria-hidden /> {fmt.format(e.rubis)} Rubis
            </Link>
          </li>
        )}
        {ATALHOS.filter((a) => !a.sistema || sistema(a.sistema).visivel).map(({ label, to, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className={pill}>
              <Icon className="size-4" aria-hidden /> {label}
            </Link>
          </li>
        ))}
        {sistema("loja").visivel && sistema("p-cartao").visivel && (
          <li>
            <button type="button" onClick={() => setCartao(true)} className={pill}>
              <ImageDown className="size-4" aria-hidden /> Cartão para compartilhar
            </button>
          </li>
        )}
        <li className="ml-auto">
          <button type="button" onClick={onAlternar} aria-pressed={false} className="py-1.5 text-[0.8rem] font-semibold text-link hover:underline">Ver como visitante</button>
        </li>
      </ul>
      {sistema("loja").visivel && sistema("p-cartao").visivel && <CartaoCompartilhar aberto={cartao} onFechar={() => setCartao(false)} p={p} visual={visual} />}
      {faltam.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 text-[0.85rem] text-ink-soft">
          <span className="font-semibold text-ink">Complete seu perfil ({feitos}/{itens.length}):</span>
          {faltam.map((i) => (
            <Link key={i.chave} to={i.to} className="inline-flex items-center gap-1 py-1.5 font-semibold text-link hover:underline">
              <Plus className="size-3.5" aria-hidden /> {i.label}
            </Link>
          ))}
        </p>
      )}
    </section>
  );
}
