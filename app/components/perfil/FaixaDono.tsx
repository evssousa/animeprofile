// Faixa só do dono, desenhada no navegador depois de carregar (o HTML do servidor é igual para todos): check-in, saldos, nível,
// atalhos e a lista "Complete seu perfil". Para visitantes e para quem olha o perfil de outra pessoa, não renderiza nada.
import { Link } from "react-router";
import { CalendarCheck, Coins, EyeOff, Flame, Gem, Gift, PenSquare, Plus, Settings2, Shirt, Sofa, Sparkles } from "lucide-react";
import { useSistemas, useViewer } from "~/components/layout/UserMenu";
import type { SistemaId } from "~/lib/sistemas";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

const fmt = new Intl.NumberFormat("pt-BR");

// `sistema`: o atalho só aparece com o sistema dono dele aberto (Quarto Otaku, Blog, Figurinhas).
const ATALHOS: { label: string; to: string; icon: typeof Settings2; sistema?: SistemaId }[] = [
  { label: "Editar perfil", to: "/configuracoes", icon: Settings2 },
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

export function FaixaDono({ p, comoVisitante, onAlternar }: { p: PerfilPublico; comoVisitante: boolean; onAlternar: () => void }) {
  const v = useViewer();
  const sistema = useSistemas();
  if (v.fase !== "pronto" || v.username?.toLowerCase() !== p.username) return null;
  if (comoVisitante)
    return (
      <div className="mt-5 flex h-11 items-center justify-between rounded-full bg-sunken px-4 text-[0.85rem]">
        <span>Você está vendo seu perfil como um visitante</span>
        <button type="button" onClick={onAlternar} aria-pressed className="font-semibold text-link hover:underline">Voltar</button>
      </div>
    );
  const e = v.economia;
  const comCheckin = sistema("checkin").visivel;
  const comMoedas = sistema("loja").visivel || sistema("premium").visivel;
  const colunas = ["", "lg:grid-cols-[auto_1fr]", "lg:grid-cols-[auto_auto_1fr]"][[comCheckin, comMoedas].filter(Boolean).length];
  const { itens, feitos } = itensFaltando(p, sistema("figurinhas").visivel);
  const faltam = itens.filter((i) => !i.feito);
  const pct = e ? Math.min(100, Math.round((e.xp / Math.max(1, e.xpProximo)) * 100)) : 0;
  return (
    <section aria-labelledby="faixa-dono-titulo" className="mt-5 rounded-[20px] border border-line bg-sunken/70 p-4 motion-safe:animate-[ap-pop_150ms_ease-out] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="faixa-dono-titulo" className="flex items-center gap-1.5 text-[0.72rem] font-bold tracking-[0.12em] text-ink-soft uppercase">
          <EyeOff className="size-3.5" aria-hidden /> Só você vê esta parte
        </h2>
        <button type="button" onClick={onAlternar} aria-pressed={false} className="text-[0.8rem] font-semibold text-link hover:underline">Ver como visitante</button>
      </div>
      {e && (
        <div className={`mt-3 grid gap-3 lg:items-center ${colunas}`}>
          {comCheckin && (
          <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3">
            {e.checkinDisponivel ? (
              <>
                <Flame className="size-5 shrink-0 text-orange-500 dark:text-orange-400" aria-hidden />
                <div className="min-w-0">
                  <p className="font-extrabold tabular-nums">{e.sequencia > 0 ? `${e.sequencia} ${e.sequencia === 1 ? "dia" : "dias"}` : "Comece sua sequência"}</p>
                  <p className="text-[0.8rem] text-ink-soft">{e.sequencia > 0 ? "Seu check-in de hoje está esperando" : "Faça o check-in de hoje"}</p>
                </div>
                <Link to="/check-in" className="ml-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 text-[0.85rem] font-bold text-brand-ink">
                  <Gift className="size-4" aria-hidden /> Fazer check-in
                </Link>
              </>
            ) : (
              <>
                <CalendarCheck className="size-5 shrink-0 text-ok" aria-hidden />
                <p className="font-bold">Check-in feito · <span className="tabular-nums">{e.sequencia}</span> {e.sequencia === 1 ? "dia" : "dias"}</p>
                <Link to="/check-in" className="ml-auto text-[0.85rem] font-semibold text-link hover:underline">Ver</Link>
              </>
            )}
          </div>
          )}
          {comMoedas && <div className="flex flex-wrap gap-2">
            {sistema("loja").visivel && (
              <Link to="/figurinhas" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[0.85rem] font-bold tabular-nums">
                <Coins className="size-4 text-warn" aria-hidden /> {fmt.format(e.apCoins)} AP
              </Link>
            )}
            {sistema("premium").visivel && (
              <Link to="/loja" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[0.85rem] font-bold tabular-nums">
                <Gem className="size-4 text-brand dark:text-glow" aria-hidden /> {fmt.format(e.rubis)} Rubis
              </Link>
            )}
          </div>}
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-bold">Nível {e.nivel}</span>
              <span className="text-[0.8rem] text-ink-soft tabular-nums">{fmt.format(e.xp)} / {fmt.format(e.xpProximo)} XP</span>
            </p>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-info-soft" role="progressbar" aria-label={`Progresso para o nível ${e.nivel + 1}`} aria-valuemin={0} aria-valuemax={e.xpProximo} aria-valuenow={e.xp}>
              <div className="h-full rounded-full bg-info" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      )}
      <ul className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible" aria-label="Atalhos">
        {ATALHOS.filter((a) => !a.sistema || sistema(a.sistema).visivel).map(({ label, to, icon: Icon }) => (
          <li key={to} className="shrink-0">
            <Link to={to} className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.85rem] font-semibold hover:border-brand/40">
              <Icon className="size-4" aria-hidden /> {label}
            </Link>
          </li>
        ))}
      </ul>
      {faltam.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="text-[0.85rem] font-bold">Complete seu perfil · {feitos} de {itens.length}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full rounded-full bg-ok" style={{ width: `${(feitos / itens.length) * 100}%` }} />
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {faltam.map((i) => (
              <li key={i.chave}>
                <Link to={i.to} className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-line px-3 text-[0.8rem] font-semibold hover:bg-surface">
                  <Plus className="size-3.5" aria-hidden /> {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
