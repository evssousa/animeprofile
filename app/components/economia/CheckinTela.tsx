// Tela do check-in: pílulas na faixa escura, cartão "Hoje" (resgatar / resgatado / sem sessão), saves, calendário do ciclo e regras.
import { useEffect, useMemo, useState } from "react";
import { Link, useFetcher } from "react-router";
import { Check, ChevronDown, Clock, Coins, Crown, Flame, Gem, Gift, Loader2, Shield, Sofa, Sparkles, Trophy } from "lucide-react";
import { PageHeader } from "~/components/PageHeader";
import { recarregarViewer } from "~/components/layout/UserMenu";
import type { EstadoCheckin, ResultadoCheckin } from "~/server/economia/checkin.server";

const nf = new Intl.NumberFormat("pt-BR");
const pilula = "inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.08] px-3 text-[0.85rem] font-bold tabular-nums";

type Resposta = { ok?: true; intent?: "resgatar" | "comprar-save"; resultado?: ResultadoCheckin; estado?: EstadoCheckin; erro?: string };

const NOME_BAU = { comum: "comum", bom: "bom", incomum: "incomum", raro: "raro", lendario: "lendário" } as const;
const ESTILO_BAU = { comum: "bg-sunken text-ink-soft", bom: "bg-info-soft text-info", incomum: "bg-ok-soft text-ok", raro: "bg-[#efeafe] text-[#6d4fd6] dark:bg-[#2a2140] dark:text-[#c8b6ff]", lendario: "bg-warn-soft text-warn" } as const;

function falta(proxima: string, agora: number) {
  const min = Math.max(0, Math.ceil((Date.parse(proxima) - agora) / 60_000));
  return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min` : `${min} min`;
}

export function CheckinTela({ inicial }: { inicial: EstadoCheckin | null }) {
  const fetcher = useFetcher<Resposta>();
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const resp = fetcher.data;
  const estado = resp?.estado ?? inicial;
  const resultado = resp?.intent === "resgatar" ? resp.resultado : undefined;
  const enviando = fetcher.state !== "idle";
  const pedidoSave = useMemo(() => crypto.randomUUID(), [estado?.saves.tem]);
  useEffect(() => {
    if (resp?.ok) recarregarViewer();
  }, [resp]);

  return (
    <div>
      <PageHeader
        label="Check-in diário"
        title="Volte todo dia, cresça mais rápido"
        intro={`Resgate uma vez por dia. O dia vira ${estado?.viradaHora === 12 || !estado ? "ao meio-dia" : `às ${estado.viradaHora} h`} (horário de Brasília).`}
      >
        {estado && (
          <div className="mt-6 flex flex-wrap gap-2">
            <span className={pilula}>
              <Flame className="size-4 text-orange-400" aria-hidden /> {nf.format(estado.sequencia)} {estado.sequencia === 1 ? "dia" : "dias"}
            </span>
            <span className={pilula}>
              <Shield className="size-4 text-emerald-300" aria-hidden /> Saves {estado.saves.tem}/{estado.saves.max}
            </span>
            <span className={pilula}>
              <Trophy className="size-4 text-amber-300" aria-hidden /> Recorde {nf.format(estado.recorde)}
            </span>
          </div>
        )}
      </PageHeader>

      <div className="mx-auto grid max-w-[1328px] gap-8 px-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-14">
        <div className="lg:order-2 lg:-mt-16">
          <div className="-mt-8 rounded-[20px] border border-line bg-surface p-5 shadow-[0_18px_40px_-24px_rgba(60,20,20,.35)] lg:sticky lg:top-[calc(var(--altura-topo,72px)+16px)] lg:mt-0">
            {!estado ? (
              <SemSessao />
            ) : resultado ? (
              <Resgatado r={resultado} />
            ) : (
              <Hoje estado={estado} agora={agora} enviando={enviando} fetcher={fetcher} erro={resp?.erro} />
            )}
            {estado && <Saves estado={estado} fetcher={fetcher} pedido={pedidoSave} />}
          </div>
        </div>
        <div className="order-2 space-y-8 lg:order-1 lg:pt-8">
          {estado && <Calendario estado={estado} resgatadoAgora={Boolean(resultado)} />}
          <Regras estado={estado} />
          <div className="grid grid-cols-2 gap-3">
            <Link to="/figurinhas" className="rounded-[14px] border border-line bg-surface p-4 font-bold hover:border-brand/40">
              <Sparkles className="mb-2 size-5 text-brand dark:text-glow" aria-hidden /> Abrir pacotes
            </Link>
            <Link to="/quarto" className="rounded-[14px] border border-line bg-surface p-4 font-bold hover:border-brand/40">
              <Sofa className="mb-2 size-5 text-brand dark:text-glow" aria-hidden /> Meu quarto
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function SemSessao() {
  return (
    <div className="text-center">
      <Gift className="mx-auto size-10 text-brand dark:text-glow" aria-hidden />
      <p className="mt-3 font-bold">Entre para resgatar seu check-in</p>
      <p className="mt-1 text-[0.9rem] text-ink-soft">Com uma conta você ganha AP Coins e XP todo dia.</p>
      <Link to="/login?redirect=/check-in" className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-brand font-bold text-brand-ink">
        Entrar
      </Link>
    </div>
  );
}

function Hoje({ estado, agora, enviando, fetcher, erro }: { estado: EstadoCheckin; agora: number; enviando: boolean; fetcher: ReturnType<typeof useFetcher<Resposta>>; erro?: string }) {
  const { premio, marco, jaFeito } = estado;
  return (
    <div>
      <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[0.75rem] font-bold text-brand dark:text-glow">Dia {estado.diaCiclo} de 30</span>
      <p className="mt-4 flex items-center gap-2">
        <Coins className="size-[22px] text-warn" aria-hidden />
        <span className="text-[2rem] leading-none font-extrabold tabular-nums">+{nf.format(premio.coins)}</span>
        <span className="text-[0.95rem] font-bold text-warn">AP Coins</span>
      </p>
      <p className="mt-1 font-bold text-info">+{nf.format(premio.xp)} XP</p>
      {premio.plano && (
        <p className="mt-2 inline-block rounded-full bg-warn-soft px-2.5 py-0.5 text-[0.8rem] font-bold text-warn">
          Premium {premio.plano[0].toUpperCase() + premio.plano.slice(1)} · {premio.mult}×
        </p>
      )}
      {!jaFeito && (marco.coins30 > 0 || marco.coinsAno > 0 || marco.save) && (
        <p className="mt-3 rounded-xl bg-ok-soft px-3 py-2 text-[0.85rem] font-semibold text-ok">
          {marco.coinsAno > 0 ? `365 dias seguidos: +${nf.format(marco.coinsAno)} AP Coins e um emblema` : marco.coins30 > 0 ? `Dia 30: +${nf.format(marco.coins30)} AP Coins de bônus` : "Marco de 7 dias: +1 save (Premium)"}
        </p>
      )}
      {!jaFeito && estado.faltou > 0 && (
        <p className="mt-3 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-[0.85rem] text-warn" role="status">
          {estado.saves.perderia
            ? `Você ficou ${estado.faltou} ${estado.faltou === 1 ? "dia" : "dias"} fora e não tem saves suficientes: a sequência recomeça do dia 1.`
            : `Você ficou ${estado.faltou} ${estado.faltou === 1 ? "dia" : "dias"} fora. Ao resgatar, ${estado.saves.usariam} ${estado.saves.usariam === 1 ? "save será usado" : "saves serão usados"} e a sequência continua.`}
        </p>
      )}
      {erro && (
        <p role="alert" className="mt-3 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-[0.9rem]">
          {erro}
        </p>
      )}
      {jaFeito ? (
        <>
          <button type="button" disabled className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sunken font-bold text-ink-soft">
            <Check className="size-[18px]" aria-hidden /> Resgatado hoje
          </button>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[0.85rem] text-ink-soft">
            <Clock className="size-4" aria-hidden /> Próximo em {falta(estado.proxima, agora)}
          </p>
        </>
      ) : (
        <fetcher.Form method="post" className="mt-4">
          <input type="hidden" name="intent" value="resgatar" />
          <button type="submit" disabled={enviando} aria-busy={enviando} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand font-bold text-brand-ink disabled:opacity-70">
            {enviando ? <Loader2 className="size-[18px] animate-spin" aria-hidden /> : <Gift className="size-[18px]" aria-hidden />}
            {enviando ? "Resgatando…" : "Resgatar agora"}
          </button>
        </fetcher.Form>
      )}
    </div>
  );
}

function Resgatado({ r }: { r: ResultadoCheckin }) {
  return (
    <div className="text-center" role="status">
      <span className="mx-auto grid size-20 animate-[ap-pop_280ms_ease-out] place-items-center rounded-full bg-sunken motion-reduce:animate-none">
        <Gift className="size-12 text-brand dark:text-glow" aria-hidden />
      </span>
      <p className="mt-4 text-[1.15rem] font-bold">
        +{nf.format(r.coins)} AP Coins · +{nf.format(r.xp)} XP
      </p>
      <p className={`mx-auto mt-2 inline-flex w-fit animate-[ap-pop_280ms_ease-out] items-center gap-1.5 rounded-full px-3 py-1 text-[0.85rem] font-bold motion-reduce:animate-none ${ESTILO_BAU[r.bau.nivel]}`}>
        {r.bau.nivel === "lendario" && <Crown className="size-4" aria-hidden />}
        Baú {NOME_BAU[r.bau.nivel]}: {[r.bau.coins > 0 && `+${nf.format(r.bau.coins)} AP Coins`, r.bau.xp > 0 && `+${nf.format(r.bau.xp)} XP`].filter(Boolean).join(" · ")}
      </p>
      {r.mult > 1 && <p className="text-[0.85rem] text-warn">Bônus Premium {r.mult}× aplicado</p>}
      {r.marcoCoins > 0 && <p className="mt-2 rounded-xl bg-ok-soft px-3 py-2 text-[0.9rem] font-semibold text-ok">Marco: +{nf.format(r.marcoCoins)} AP Coins de bônus{r.emblema ? " e um emblema novo" : ""}</p>}
      {r.saveGanho > 0 && <p className="mt-2 text-[0.9rem] font-semibold text-ok">+1 save de sequência</p>}
      {r.savesUsados > 0 && <p className="mt-2 text-[0.9rem] text-ink-soft">{r.savesUsados} {r.savesUsados === 1 ? "save usado" : "saves usados"}: sua sequência continua.</p>}
      {r.perdeu && <p className="mt-2 text-[0.9rem] text-ink-soft">A sequência recomeçou do dia 1.</p>}
      {r.nivel.depois > r.nivel.antes && <p className="mt-2 font-bold text-info">Nível {r.nivel.depois}! Veja suas recompensas nas notificações.</p>}
      <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.85rem] text-ink-soft">
        <Check className="size-4 text-ok" aria-hidden /> Sequência: {r.sequencia} {r.sequencia === 1 ? "dia" : "dias"}
      </p>
    </div>
  );
}

function Saves({ estado, fetcher, pedido }: { estado: EstadoCheckin; fetcher: ReturnType<typeof useFetcher<Resposta>>; pedido: string }) {
  const { tem, max } = estado.saves;
  const cheio = tem >= max;
  const semRubi = estado.rubis < estado.custoSave;
  const motivo = cheio ? "No máximo do seu plano" : semRubi ? `Faltam ${estado.custoSave - estado.rubis} Rubis` : undefined;
  const comprando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "comprar-save";
  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="flex items-center gap-1 text-[0.9rem] font-bold">
        Saves {tem}/{max}
        <span className="ml-1 flex gap-0.5" aria-hidden>
          {Array.from({ length: max }, (_, i) => (
            <Shield key={i} className={`size-[18px] ${i < tem ? "fill-ok/20 text-ok" : "text-line"}`} />
          ))}
        </span>
      </p>
      <p className="mt-1 text-[0.8rem] text-ink-soft">Um save cobre um dia que você faltou.</p>
      <fetcher.Form method="post" className="mt-3">
        <input type="hidden" name="intent" value="comprar-save" />
        <input type="hidden" name="pedido" value={pedido} />
        <button type="submit" disabled={Boolean(motivo) || comprando} title={motivo} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-[0.85rem] font-semibold hover:bg-sunken disabled:opacity-50">
          <Gem className="size-4" aria-hidden /> Comprar save · {estado.custoSave} {estado.custoSave === 1 ? "Rubi" : "Rubis"}
        </button>
        {motivo && <span className="ml-2 text-[0.8rem] text-ink-soft">{motivo}</span>}
      </fetcher.Form>
    </div>
  );
}

function Calendario({ estado, resgatadoAgora }: { estado: EstadoCheckin; resgatadoAgora: boolean }) {
  const feitoAte = estado.jaFeito || resgatadoAgora ? estado.diaCiclo : estado.diaCiclo - 1;
  return (
    <section aria-labelledby="titulo-ciclo">
      <div className="flex items-baseline justify-between">
        <h2 id="titulo-ciclo" className="text-[1.15rem] font-bold">
          Ciclo de 30 dias
        </h2>
        <span className="text-[0.9rem] font-bold text-ink-soft tabular-nums">{Math.max(0, feitoAte)}/30</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuemin={0} aria-valuemax={30} aria-valuenow={Math.max(0, feitoAte)} aria-label="Progresso do ciclo">
        <div className="h-full rounded-full bg-brand" style={{ width: `${(Math.max(0, feitoAte) / 30) * 100}%` }} />
      </div>
      <ol className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-10">
        {estado.ciclo.map((p, i) => {
          const d = i + 1;
          const feito = d <= feitoAte;
          const hoje = d === estado.diaCiclo && !(estado.jaFeito || resgatadoAgora);
          const selo = d === 30 ? "bônus" : [7, 14, 21].includes(d) ? "save" : null;
          return (
            <li key={d} aria-current={hoje ? "date" : undefined} className={`min-h-[76px] rounded-[14px] border p-2 text-center text-[0.8rem] ${hoje ? "border-2 border-brand bg-brand-soft" : feito ? "border-line bg-sunken" : "border-line bg-surface"}`}>
              <span className="block text-[0.7rem] font-bold text-ink-soft">Dia {d}</span>
              {feito ? <Check className="mx-auto mt-1 size-4 text-ok" aria-label="Resgatado" /> : hoje ? <Sparkles className="mx-auto mt-1 size-4 text-brand" aria-label="Hoje" /> : (
                <span className="mt-1 block font-bold tabular-nums text-warn">
                  +{p.coins}
                </span>
              )}
              {!feito && <span className="block text-[0.7rem] text-ink-soft tabular-nums">+{p.xp} XP</span>}
              {selo && <span className={`mx-auto mt-1 block w-fit rounded-full px-1.5 text-[0.6rem] font-bold ${selo === "bônus" ? "bg-warn text-white" : "bg-sunken text-ink-soft"}`}>{selo === "bônus" ? "+500" : "Save"}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Regras({ estado }: { estado: EstadoCheckin | null }) {
  return (
    <details className="group rounded-[20px] border border-line bg-surface p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden">
        Como funciona
        <ChevronDown className="size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.9rem] text-ink-soft">
        <li>O dia vira {estado?.viradaHora === 12 || !estado ? "ao meio-dia" : `às ${estado.viradaHora} h`}, no horário de Brasília.</li>
        <li>Os prêmios crescem a cada dia do ciclo de 30 dias; depois do dia 30 o ciclo recomeça.</li>
        <li>Dia 30 do ciclo: bônus de AP Coins. Com 365 dias seguidos: um bônus grande e um emblema.</li>
        <li>Nos dias 7, 14 e 21 do ciclo, quem tem Premium ganha 1 save.</li>
        <li>Um save cobre um dia em que você faltou e mantém a sequência. Sem saves suficientes, a sequência recomeça.</li>
        <li>Premium multiplica os AP Coins do dia (não o XP).</li>
        <li>Cada resgate abre um baú surpresa (sem multiplicador). Chances:</li>
      </ul>
      {estado && (
        <table className="mt-2 w-full text-[0.85rem]">
          <tbody>
            {estado.bau.map((b) => (
              <tr key={b.nivel} className="border-t border-line">
                <td className="py-1.5 font-semibold">Baú {NOME_BAU[b.nivel]}</td>
                <td className="py-1.5 text-ink-soft tabular-nums">{(b.bp / 100).toLocaleString("pt-BR")}%</td>
                <td className="py-1.5 text-right tabular-nums">{[b.coins > 0 && `${nf.format(b.coins)} AP`, b.xp > 0 && `${nf.format(b.xp)} XP`].filter(Boolean).join(" + ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
}
