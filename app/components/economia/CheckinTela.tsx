// Tela do check-in (layout do site antigo): título, "Seu progresso" com números e ciclo, cartão "Hoje", calendário dos 30 dias, mais XP e regras.
import { useEffect, useMemo, useState } from "react";
import { Link, useFetcher } from "react-router";
import { CalendarCheck, Check, ChevronDown, ChevronRight, Clock, Coins, Crown, Flame, Gem, Gift, Info, Loader2, Lock, Newspaper, Puzzle, Shield, Sparkles, Trophy } from "lucide-react";
import { recarregarViewer, useSistemas } from "~/components/layout/UserMenu";
import type { EstadoCheckin, ResultadoCheckin } from "~/server/economia/checkin.server";

const nf = new Intl.NumberFormat("pt-BR");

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
  const [regrasAbertas, setRegrasAbertas] = useState(false);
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
  const bonus30 = estado?.marco.coins30 || 500;
  function verBau() {
    setRegrasAbertas(true);
    setTimeout(() => document.getElementById("regras")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-8 pb-16 sm:px-6 sm:pt-10">
      <header>
        <p className="flex items-center gap-2 text-[0.78rem] font-bold tracking-[0.2em] text-brand uppercase dark:text-glow">
          <CalendarCheck className="size-4" aria-hidden /> Recompensa diária
        </p>
        <h1 className="mt-2 text-[2rem] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance sm:text-[2.8rem]">
          Volte todo dia, <span className="text-brand dark:text-glow">cresça mais rápido</span>
        </h1>
        <p className="mt-3 max-w-[62ch] text-[1rem] leading-relaxed text-ink-soft sm:text-[1.05rem]">
          Faça check-in todo dia para manter sua sequência e complete <b className="text-warn">30 dias</b> para ganhar <b className="text-warn">+{nf.format(bonus30)} AP Coins de bônus</b>. Todo check-in também abre um baú com uma recompensa extra.
          O dia vira {estado?.viradaHora === 12 || !estado ? "ao meio-dia" : `às ${estado.viradaHora} h`} (horário de Brasília).
        </p>
        <button type="button" onClick={verBau} className="mt-3 inline-flex items-center gap-1.5 text-[0.85rem] text-ink-soft hover:text-ink">
          <Info className="size-4" aria-hidden /> Ver prêmios do baú
        </button>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="lg:order-1">{estado ? <Progresso estado={estado} fetcher={fetcher} pedido={pedidoSave} resgatadoAgora={Boolean(resultado)} /> : <SemSessaoCartao />}</div>
        <div className="lg:order-2">
          <div className="rounded-2xl border border-brand/40 bg-surface p-5 shadow-[0_0_40px_-18px_var(--brand)] sm:p-6">
            {!estado ? <SemSessao /> : resultado ? <Resgatado r={resultado} /> : <Hoje estado={estado} agora={agora} enviando={enviando} fetcher={fetcher} erro={resp?.erro} />}
          </div>
        </div>
      </div>

      {estado && <Calendario estado={estado} resgatadoAgora={Boolean(resultado)} />}

      {estado && <MaisXp estado={estado} />}

      <Regras estado={estado} aberto={regrasAbertas} onAlternar={setRegrasAbertas} />
    </div>
  );
}

function SemSessaoCartao() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <h2 className="text-[1.3rem] font-bold">Seu progresso</h2>
      <p className="mt-1 text-[0.9rem] text-ink-soft">Entre para acompanhar sua sequência, seus ganhos e seus saves.</p>
    </div>
  );
}

function Estatistica({ icone: Icone, cor, rotulo, valor }: { icone: typeof Flame; cor: string; rotulo: string; valor: string }) {
  return (
    <div className="rounded-xl border border-line bg-sunken/50 p-3.5">
      <p className={`flex items-center gap-1.5 text-[0.68rem] font-bold tracking-[0.1em] uppercase ${cor}`}>
        <Icone className="size-3.5" aria-hidden /> {rotulo}
      </p>
      <p className="mt-2 text-[1.15rem] font-extrabold tabular-nums">{valor}</p>
    </div>
  );
}

function Progresso({ estado, fetcher, pedido, resgatadoAgora }: { estado: EstadoCheckin; fetcher: ReturnType<typeof useFetcher<Resposta>>; pedido: string; resgatadoAgora: boolean }) {
  const feitoAte = Math.max(0, estado.jaFeito || resgatadoAgora ? estado.diaCiclo : estado.diaCiclo - 1);
  const { tem, max } = estado.saves;
  const cheio = tem >= max;
  const sistema = useSistemas();
  const semRubi = estado.rubis < estado.custoSave;
  const motivo = cheio ? "No máximo do seu plano" : semRubi ? `Faltam ${estado.custoSave - estado.rubis} Rubis` : undefined;
  const comprando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "comprar-save";
  return (
    <section aria-labelledby="titulo-progresso" className="h-full rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-progresso" className="text-[1.3rem] font-bold">Seu progresso</h2>
          <p className="mt-1 text-[0.85rem] text-ink-soft">Acompanhe sua sequência, seus ganhos acumulados e seus saves.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-[0.8rem] font-bold tabular-nums" title="Um save cobre um dia que você faltou">
            <Shield className="size-4 text-ok" aria-hidden /> Saves: {tem}/{max}
          </span>
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="comprar-save" />
            <input type="hidden" name="pedido" value={pedido} />
            <button type="submit" disabled={Boolean(motivo) || comprando} title={motivo} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-brand/50 bg-brand-soft px-3 text-[0.8rem] font-bold text-brand hover:bg-brand-soft/70 disabled:opacity-50 dark:text-glow">
              <Gem className="size-4" aria-hidden /> Comprar save · {estado.custoSave}
            </button>
          </fetcher.Form>
        </div>
      </div>
      {motivo && <p className="mt-2 text-right text-[0.78rem] text-ink-soft">{motivo}</p>}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Estatistica icone={Flame} cor="text-orange-500 dark:text-orange-400" rotulo="Sequência atual" valor={`${nf.format(estado.sequencia)} ${estado.sequencia === 1 ? "dia" : "dias"}`} />
        <Estatistica icone={Trophy} cor="text-warn" rotulo="Maior sequência" valor={`${nf.format(estado.recorde)} ${estado.recorde === 1 ? "dia" : "dias"}`} />
        {sistema("loja").visivel && <Estatistica icone={Coins} cor="text-warn" rotulo="AP Coins" valor={nf.format(estado.apCoins)} />}
        <Estatistica icone={Sparkles} cor="text-info" rotulo="XP total" valor={nf.format(estado.xp)} />
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <div className="flex items-baseline justify-between">
          <h3 className="flex items-center gap-2 text-[0.85rem] font-bold tracking-[0.08em] uppercase">
            <Flame className="size-4 text-brand dark:text-glow" aria-hidden /> Sequência do ciclo
          </h3>
          <span className="text-[0.8rem] text-ink-soft tabular-nums">{feitoAte}/30 dias</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuemin={0} aria-valuemax={30} aria-valuenow={feitoAte} aria-label="Progresso do ciclo de 30 dias">
          <div className="h-full rounded-full bg-brand" style={{ width: `${(feitoAte / 30) * 100}%` }} />
        </div>
        <ul className="mt-2 flex justify-between text-[0.68rem] font-bold tracking-wide text-ink-soft uppercase" aria-hidden>
          {[1, 7, 14, 21, 30].map((d) => (
            <li key={d} className="flex items-center gap-1">
              Dia {d} {d === 30 && <Trophy className="size-3 text-warn" />}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[0.75rem] leading-relaxed text-ink-soft">
          Se você quebrar a sequência, o calendário recomeça do dia 1. Nos dias 7, 14 e 21 quem tem Premium ganha +1 save grátis. Um save cobre um dia que você faltou e mantém a sequência. Ao completar os 30 dias, você ganha +{nf.format(estado.marco.coins30 || 500)} AP Coins de bônus.
        </p>
      </div>
    </section>
  );
}

function MaisXp({ estado }: { estado: EstadoCheckin }) {
  const proximoDia = (estado.diaCiclo % 30) + 1;
  const amanha = Math.floor(estado.ciclo[proximoDia - 1].coins * estado.premio.mult);
  const itens = [
    { icone: Newspaper, titulo: "Leia notícias", acao: "Ler agora", to: "/noticias" },
    { icone: Puzzle, titulo: "Faça um quiz", acao: "Jogar agora", to: "/quiz" },
    { icone: Sparkles, titulo: "Abra pacotes", acao: "Ir para figurinhas", to: "/figurinhas" },
  ];
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-labelledby="titulo-xp" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h2 id="titulo-xp" className="flex items-center gap-2 text-[1rem] font-bold">
          <Sparkles className="size-4 text-brand dark:text-glow" aria-hidden /> Ganhe ainda mais XP hoje
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {itens.map(({ icone: Icone, titulo, acao, to }) => (
            <li key={to}>
              <Link to={to} className="block rounded-xl border border-line bg-sunken/50 p-4 hover:border-brand/40">
                <Icone className="size-5 text-brand dark:text-glow" aria-hidden />
                <span className="mt-3 block font-bold">{titulo}</span>
                <span className="mt-1 flex items-center gap-1 text-[0.68rem] font-bold tracking-wide text-ink-soft uppercase">
                  {acao} <ChevronRight className="size-3" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <Crown className="size-6 text-warn" aria-hidden />
        <p className="mt-3 font-bold">
          Amanhã você ganha <span className="text-warn">+{nf.format(amanha)} AP Coins</span>
        </p>
        <p className="mt-1 text-[0.85rem] text-ink-soft">Não quebre a sequência. Volte amanhã para garantir essa recompensa.</p>
      </section>
    </div>
  );
}

function SemSessao() {
  const loginAberto = useSistemas()("perfil").visivel;
  return (
    <div className="text-center">
      <Gift className="mx-auto size-10 text-brand dark:text-glow" aria-hidden />
      <p className="mt-3 font-bold">Entre para resgatar seu check-in</p>
      <p className="mt-1 text-[0.9rem] text-ink-soft">Com uma conta você ganha AP Coins e XP todo dia.</p>
      {loginAberto && (
        <Link to="/login?redirect=/check-in" className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-brand font-bold text-brand-ink">
          Entrar
        </Link>
      )}
    </div>
  );
}

function Hoje({ estado, agora, enviando, fetcher, erro }: { estado: EstadoCheckin; agora: number; enviando: boolean; fetcher: ReturnType<typeof useFetcher<Resposta>>; erro?: string }) {
  const { premio, marco, jaFeito } = estado;
  return (
    <div className="text-center">
      <span className="inline-block rounded-full bg-brand px-3 py-1 text-[0.68rem] font-extrabold tracking-[0.12em] text-brand-ink uppercase">Hoje · Dia {estado.diaCiclo}</span>
      <span className="mx-auto mt-5 grid size-[72px] place-items-center rounded-2xl bg-brand text-brand-ink shadow-[0_10px_30px_-8px_var(--brand)]">
        <Gift className="size-9" aria-hidden />
      </span>
      <p className="mt-4 text-[1.9rem] leading-none font-extrabold tabular-nums">
        +{nf.format(premio.coins)} <span className="text-warn">AP Coins</span>
      </p>
      <p className="mt-1.5 text-[0.85rem] text-ink-soft">+{nf.format(premio.xp)} XP de bônus</p>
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
        <p className="mt-3 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-left text-[0.85rem] text-warn" role="status">
          {estado.saves.perderia
            ? `Você ficou ${estado.faltou} ${estado.faltou === 1 ? "dia" : "dias"} fora e não tem saves suficientes: a sequência recomeça do dia 1.`
            : `Você ficou ${estado.faltou} ${estado.faltou === 1 ? "dia" : "dias"} fora. Ao resgatar, ${estado.saves.usariam} ${estado.saves.usariam === 1 ? "save será usado" : "saves serão usados"} e a sequência continua.`}
        </p>
      )}
      {erro && (
        <p role="alert" className="mt-3 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-left text-[0.9rem]">
          {erro}
        </p>
      )}
      {jaFeito ? (
        <>
          <button type="button" disabled className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sunken font-bold text-ink-soft">
            <Check className="size-[18px]" aria-hidden /> Resgatado hoje
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.8rem] text-ink-soft">
            <Clock className="size-4" aria-hidden /> Próximo em {falta(estado.proxima, agora)}
          </p>
        </>
      ) : (
        <>
          <fetcher.Form method="post" className="mt-5">
            <input type="hidden" name="intent" value="resgatar" />
            <button type="submit" disabled={enviando} aria-busy={enviando} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand font-bold text-brand-ink disabled:opacity-70">
              {enviando ? <Loader2 className="size-[18px] animate-spin motion-reduce:animate-none" aria-hidden /> : <Gift className="size-[18px]" aria-hidden />}
              {enviando ? "Resgatando…" : "Resgatar agora"}
            </button>
          </fetcher.Form>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.75rem] text-ink-soft">
            <Clock className="size-3.5" aria-hidden /> Disponível agora
          </p>
        </>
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

function Calendario({ estado, resgatadoAgora }: { estado: EstadoCheckin; resgatadoAgora: boolean }) {
  const feitoAte = estado.jaFeito || resgatadoAgora ? estado.diaCiclo : estado.diaCiclo - 1;
  return (
    <section aria-labelledby="titulo-ciclo" className="mt-12">
      <p className="text-[0.72rem] font-bold tracking-[0.2em] text-brand uppercase dark:text-glow">Ciclo de 30 dias</p>
      <h2 id="titulo-ciclo" className="mt-1 text-[1.6rem] font-extrabold tracking-[-0.02em] sm:text-[1.9rem]">Recompensas da sua sequência</h2>
      <p className="mt-1 text-[0.85rem] text-ink-soft">O calendário acompanha sua sequência em ciclos de 30 dias: o dia 31 vale como dia 1, o 32 como dia 2, e assim por diante. Se você quebrar a sequência, ele recomeça do dia 1.</p>
      <ol className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-10">
        {estado.ciclo.map((p, i) => {
          const d = i + 1;
          const feito = d <= feitoAte;
          const hoje = d === estado.diaCiclo && !(estado.jaFeito || resgatadoAgora);
          const marco = [7, 14, 21].includes(d);
          const bonus = d === 30;
          const borda = hoje ? "border-2 border-brand bg-brand-soft shadow-[0_0_24px_-10px_var(--brand)]" : bonus ? "border-2 border-fuchsia-500/70 bg-surface" : marco ? "border-2 border-ok/70 bg-surface" : feito ? "border-line bg-sunken" : "border-line bg-surface";
          const Icone = hoje ? Sparkles : feito ? Check : bonus ? Crown : marco ? Shield : Coins;
          const corIcone = hoje ? "bg-brand text-brand-ink" : feito ? "bg-ok-soft text-ok" : bonus ? "bg-fuchsia-500/15 text-fuchsia-500" : marco ? "bg-ok-soft text-ok" : "bg-sunken text-ink-soft";
          return (
            <li key={d} aria-current={hoje ? "date" : undefined} className={`relative rounded-2xl border px-2 pt-3 pb-2.5 text-center ${borda}`}>
              {(marco || bonus) && (
                <span className={`absolute -top-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[0.55rem] font-extrabold tracking-wider text-white uppercase ${bonus ? "bg-fuchsia-500" : "bg-ok"}`}>Marco</span>
              )}
              <p className="flex items-center justify-between text-[0.62rem] font-bold tracking-wide text-ink-soft uppercase">
                <span className="w-3" />
                Dia {d}
                {feito || hoje ? <span className="w-3" /> : <Lock className="size-3" aria-label="Ainda bloqueado" />}
              </p>
              <span className={`mx-auto mt-2 grid size-9 place-items-center rounded-full ${corIcone}`}>
                <Icone className="size-[18px]" aria-label={hoje ? "Hoje" : feito ? "Resgatado" : undefined} aria-hidden={!hoje && !feito} />
              </span>
              <p className="mt-2 text-[0.8rem] font-extrabold tabular-nums text-warn">+{nf.format(p.coins)} AP</p>
              <p className="text-[0.65rem] text-ink-soft tabular-nums">+{nf.format(p.xp)} XP</p>
              {marco && <p className="mt-1 text-[0.62rem] font-bold text-ok">+1 save</p>}
              {bonus && <p className="mt-1 text-[0.62rem] font-bold text-fuchsia-500">+{nf.format(estado.marco.coins30 || 500)} AP bônus</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Regras({ estado, aberto, onAlternar }: { estado: EstadoCheckin | null; aberto: boolean; onAlternar: (a: boolean) => void }) {
  return (
    <details id="regras" open={aberto} onToggle={(e) => onAlternar(e.currentTarget.open)} className="group mt-10 scroll-mt-24 rounded-2xl border border-line bg-surface p-5 sm:p-6">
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
