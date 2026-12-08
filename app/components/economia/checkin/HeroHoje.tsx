// Cartão herói "Hoje" do check-in: um foco só (prêmio + botão), com os estados de primeira vez, sequência guardada,
// disponível, em risco, resgatando, resgatado agora, já resgatado e sem sessão (docs/plano-checkin-v2.md).
import { useEffect, useState, type ReactNode } from "react";
import { Link, type useFetcher } from "react-router";
import { AlertTriangle, CalendarCheck, Check, Clock, Coins, Crown, Flame, Gem, Gift, Shield, ShieldCheck, TrendingUp, Trophy, Users } from "lucide-react";
import { BOTAO_MARCA, BOTAO_SECUNDARIO, BotaoMarca, Pilula, Selo } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import type { EstadoCheckin, PreviaCheckin, ResultadoCheckin } from "~/server/economia/checkin.server";
import { Bau } from "./Bau";
import { ESTILO_BAU, NOME_BAU, falta, nf, plural } from "./util";
import { useContagem, useReduzirMovimento } from "./useContagem";

export type Resposta = { ok?: true; intent?: "resgatar" | "comprar-save"; resultado?: ResultadoCheckin; estado?: EstadoCheckin; erro?: string };
type Fetcher = ReturnType<typeof useFetcher<Resposta>>;

const SELO_MARCA = "bg-brand-soft text-brand dark:text-glow";
const SELO_OK = "bg-ok-soft text-ok";

export function HeroHoje({ estado, previa, agora, fetcher, pedido, resultado, erro }: { estado: EstadoCheckin | null; previa: PreviaCheckin | null; agora: number; fetcher: Fetcher; pedido: string; resultado?: ResultadoCheckin; erro?: string }) {
  const feito = Boolean(estado && (resultado || estado.jaFeito));
  return (
    <section aria-label="Check-in de hoje" className="relative overflow-hidden rounded-3xl border border-brand/30 bg-gradient-to-br from-brand/15 via-surface to-surface p-5 shadow-glow sm:p-6">
      <CalendarCheck className="pointer-events-none absolute -right-10 -bottom-10 size-56 text-brand/5" aria-hidden />
      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
        <div className="flex flex-col justify-center text-center sm:text-left">
          {!estado ? <SemSessao previa={previa} /> : resultado ? <ResgatadoAgora estado={estado} r={resultado} /> : estado.jaFeito ? <JaFeito estado={estado} /> : <Disponivel estado={estado} fetcher={fetcher} pedido={pedido} erro={erro} />}
        </div>
        <div className="flex flex-col border-t border-line/60 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          {!estado || estado.inicio === "nova" ? (
            <Passos />
          ) : (
            <div className={`flex flex-1 flex-col ${resultado ? "animate-[ap-subir_320ms_ease-out_both] motion-reduce:animate-none [animation-delay:1200ms]" : ""}`}>
              <Amanha estado={estado} agora={agora} feito={feito} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Passos() {
  return (
    <div className="flex flex-1 flex-col justify-center text-left">
      <p className="text-[11px] font-bold tracking-[0.18em] text-ink-soft uppercase">Como começa</p>
      <ul className="mt-3 space-y-3 text-sm">
        {[
          [CalendarCheck, "1 resgate por dia", "Volte todo dia para a sequência crescer."],
          [TrendingUp, "O prêmio cresce até o dia 30", "Cada dia do ciclo paga mais AP Coins e XP."],
          [Shield, "Faltou? Um save cobre", "Ele mantém a sequência quando você perde um dia."],
        ].map(([Icone, titulo, texto]) => {
          const I = Icone as typeof Shield;
          return (
            <li key={titulo as string} className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow">
                <I className="size-4" aria-hidden />
              </span>
              <span>
                <b className="block">{titulo as string}</b>
                <span className="text-ink-soft">{texto as string}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Sequencia({ estado }: { estado: EstadoCheckin }) {
  const { tem, max } = estado.saves;
  return (
    <div className="flex flex-col items-center gap-0.5 sm:items-end">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-display font-bold tabular-nums">
          <Flame className="size-[18px] text-orange-500 dark:text-orange-400" aria-hidden /> {nf.format(estado.sequencia)} {plural(estado.sequencia, "dia", "dias")}
        </span>
        <span className="inline-flex items-center gap-0.5" title={`Saves: ${tem} de ${max}. Um save cobre um dia que você faltou.`}>
          {Array.from({ length: Math.min(max, 6) }, (_, i) => (
            <Shield key={i} className={`size-4 ${i < tem ? "fill-ok/25 text-ok" : "text-ink-soft/40"}`} aria-hidden />
          ))}
          <span className="sr-only">
            Saves: {tem} de {max}
          </span>
        </span>
      </div>
      {estado.recorde > 0 && <p className="hidden text-xs text-ink-soft sm:block">Recorde {nf.format(estado.recorde)} {plural(estado.recorde, "dia", "dias")}</p>}
    </div>
  );
}

function Premio({ coins, xp, plano, mult, opaco = false, contar = false }: { coins: number; xp: number; plano?: string | null; mult?: number; opaco?: boolean; contar?: boolean }) {
  const n = useContagem(coins, contar);
  const x = useContagem(xp, contar);
  return (
    <div className={`mt-4 ${opaco ? "opacity-60" : ""}`}>
      <p className="flex items-baseline justify-center gap-2 sm:justify-start">
        <Coins className="size-7 self-center text-coin" aria-hidden />
        <span className="font-display text-5xl leading-none font-bold tabular-nums sm:text-6xl">+{nf.format(n)}</span>
        <span className="text-lg font-bold text-coin">AP Coins</span>
      </p>
      <p className="mt-2 flex items-center justify-center gap-2 text-sm sm:justify-start">
        <span className="font-bold text-info tabular-nums">+{nf.format(x)} XP</span>
        <span className="inline-flex items-center gap-1 text-ink-soft">
          · <Gift className="size-3.5" aria-hidden /> baú surpresa
        </span>
      </p>
      {plano && mult && mult > 1 && (
        <Pilula tom="coin" className="mt-2">
          Premium {plano[0].toUpperCase() + plano.slice(1)} · {mult}×
        </Pilula>
      )}
    </div>
  );
}

function Comunidade({ n }: { n: number }) {
  return (
    <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-soft sm:justify-start">
      <Users className="size-3.5" aria-hidden /> {n === 0 ? "Seja a primeira pessoa a resgatar hoje" : n === 1 ? "1 pessoa já resgatou hoje" : `${nf.format(n)} pessoas já resgataram hoje`}
    </p>
  );
}

function Erro({ erro }: { erro?: string }) {
  if (!erro) return null;
  return (
    <p role="alert" className="mt-4 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-left text-sm">
      {erro}
    </p>
  );
}

function Disponivel({ estado, fetcher, pedido, erro }: { estado: EstadoCheckin; fetcher: Fetcher; pedido: string; erro?: string }) {
  const { premio, marco, saves, inicio, faltou } = estado;
  const enviando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "resgatar";
  const comprando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "comprar-save";
  const cobertura = faltou > 0 && !saves.perderia;
  const podeComprar = saves.perderia && saves.salvavel !== null && estado.rubis >= estado.custoSave;
  const ciclo = Math.floor(estado.sequencia / 30) + 1;
  const selo = inicio === "nova" ? "Comece sua jornada" : inicio === "guardada" ? "Bem-vindo de volta" : `Dia ${estado.diaCiclo} de 30${ciclo > 1 && estado.sequencia >= 30 ? ` · ciclo ${ciclo}` : ""}`;
  const botao = inicio === "nova" ? "Começar minha sequência" : inicio === "guardada" ? "Continuar minha sequência" : cobertura ? `Resgatar e usar ${saves.usariam} ${plural(saves.usariam, "save", "saves")}` : saves.perderia ? "Resgatar e recomeçar" : "Resgatar agora";
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
        <Selo className={inicio === "guardada" ? SELO_OK : SELO_MARCA}>{selo}</Selo>
        {inicio !== "nova" && <Sequencia estado={estado} />}
      </div>

      {inicio === "nova" && <h2 className="mt-4 font-display text-2xl font-bold">Sua sequência começa no primeiro resgate</h2>}
      {inicio === "guardada" && (
        <p className="mt-4 flex items-start justify-center gap-2 text-base sm:justify-start">
          <Flame className="mt-0.5 size-5 shrink-0 text-orange-500 dark:text-orange-400" aria-hidden />
          <span>
            Guardamos sua sequência de <b>{nf.format(estado.sequencia)} {plural(estado.sequencia, "dia", "dias")}</b> do site antigo. Resgate para continuar no dia {estado.diaCiclo}.
          </span>
        </p>
      )}

      <Premio coins={premio.coins} xp={premio.xp} plano={premio.plano} mult={premio.mult} opaco={enviando} />

      {(marco.coins30 > 0 || marco.coinsAno > 0 || marco.marco7) && (
        <p className={`mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${marco.save ? "bg-ok-soft text-ok" : marco.marco7 ? "border border-line bg-sunken text-ink-soft" : "bg-coin-soft text-coin"}`}>
          {marco.coinsAno > 0 ? <Trophy className="size-4" aria-hidden /> : marco.coins30 > 0 ? <Crown className="size-4" aria-hidden /> : <Shield className="size-4" aria-hidden />}
          {marco.coinsAno > 0 ? `365 dias seguidos: +${nf.format(marco.coinsAno)} AP Coins e um emblema` : marco.coins30 > 0 ? `Dia 30: bônus de +${nf.format(marco.coins30)} AP Coins` : marco.save ? "Marco de 7 dias: +1 save" : "Marco de 7 dias!"}
        </p>
      )}

      {cobertura && (
        <p role="status" className="mt-4 flex gap-2 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2.5 text-left text-sm text-warn">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          Você faltou {faltou} {plural(faltou, "dia", "dias")}. {saves.usariam} {plural(saves.usariam, "save vai", "saves vão")} cobrir e sua sequência de {nf.format(estado.sequencia)} {plural(estado.sequencia, "dia continua", "dias continua")}.
        </p>
      )}
      {saves.perderia && (
        <p role="status" className="mt-4 flex gap-2 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2.5 text-left text-sm text-warn">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Você faltou {faltou} {plural(faltou, "dia", "dias")} e tem {saves.tem} {plural(saves.tem, "save", "saves")}. Ao resgatar, a sequência recomeça do dia 1.
        </p>
      )}

      <Erro erro={erro} />

      {podeComprar && (
        <fetcher.Form method="post" className="mt-5">
          <input type="hidden" name="intent" value="comprar-save" />
          <input type="hidden" name="pedido" value={pedido} />
          <button type="submit" disabled={comprando} className={`${BOTAO_SECUNDARIO} w-full sm:max-w-sm`}>
            <Gem className="size-4" aria-hidden /> Comprar save · {estado.custoSave} {plural(estado.custoSave, "Rubi", "Rubis")}
            {saves.salvavel && saves.salvavel > 1 ? ` (faltam ${saves.salvavel})` : ""}
          </button>
        </fetcher.Form>
      )}

      <fetcher.Form method="post" className={podeComprar ? "mt-3" : "mt-6"}>
        <input type="hidden" name="intent" value="resgatar" />
        <BotaoMarca type="submit" carregando={enviando} className="h-14 w-full text-base sm:max-w-sm">
          {!enviando && <Gift className="size-5" aria-hidden />}
          {enviando ? "Resgatando…" : botao}
        </BotaoMarca>
      </fetcher.Form>
      <Comunidade n={estado.resgatesHoje} />
    </>
  );
}

const MOEDAS = [-48, -28, -10, 10, 28, 48];

function ResgatadoAgora({ estado, r }: { estado: EstadoCheckin; r: ResultadoCheckin }) {
  const reduz = useReduzirMovimento();
  const [fase, setFase] = useState<"oculto" | "tremendo" | "aberto">("oculto");
  const [brilho, setBrilho] = useState(false);
  useEffect(() => {
    if (reduz) {
      setFase("aberto");
      return;
    }
    const a = setTimeout(() => setFase("tremendo"), 300);
    const b = setTimeout(() => setFase("aberto"), 800);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [reduz]);
  useEffect(() => {
    if (fase !== "aberto" || r.bau.nivel !== "lendario") return;
    setBrilho(true);
    const t = setTimeout(() => setBrilho(false), 1500);
    return () => clearTimeout(t);
  }, [fase, r.bau.nivel]);

  const linhas: ReactNode[] = [];
  if (r.marcoCoins > 0) linhas.push(<span className="font-semibold text-coin">Marco: +{nf.format(r.marcoCoins)} AP Coins de bônus{r.emblema ? " e um emblema novo" : ""}</span>);
  if (r.saveGanho > 0) linhas.push(<span className="font-semibold text-ok">+1 save de sequência</span>);
  if (r.savesUsados > 0) linhas.push(<span>{r.savesUsados} {plural(r.savesUsados, "save usado", "saves usados")}: sua sequência continua.</span>);
  if (r.perdeu) linhas.push(<span>A sequência recomeçou do dia 1.</span>);
  if (r.nivel.depois > r.nivel.antes) linhas.push(<span className="font-bold text-info">Nível {r.nivel.depois}! Veja o prêmio nas notificações.</span>);
  linhas.push(<span>Você foi a pessoa nº {nf.format(r.ordem)} a resgatar hoje</span>);
  const atraso = (i: number) => (reduz ? 0 : 1100 + i * 80);

  return (
    <div role="status" className={`rounded-2xl ${brilho ? "ring-2 ring-coin/60" : ""}`}>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
        <Selo className={SELO_OK}>Resgatado!</Selo>
        <Sequencia estado={estado} />
      </div>
      <Premio coins={r.coins} xp={r.xp} plano={estado.premio.plano} mult={r.mult} contar />
      <div className="relative mt-6 sm:max-w-sm">
        <button type="button" disabled className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ok-soft text-base font-bold text-ok">
          <Check className="size-5" aria-hidden /> Resgatado!
        </button>
        {!reduz && (
          <span className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-center" aria-hidden>
            {MOEDAS.map((dx, i) => (
              <span key={dx} className="absolute size-2.5 rounded-full bg-coin motion-reduce:hidden" style={{ ["--dx" as string]: `${dx}px`, animation: `ap-moeda 700ms ease-out ${i * 30}ms forwards` }} />
            ))}
          </span>
        )}
      </div>
      <div className="mt-6 flex min-h-20 flex-col items-center gap-2 sm:flex-row sm:gap-4">
        {fase !== "oculto" && <Bau nivel={r.bau.nivel} fase={fase === "tremendo" ? "tremendo" : "aberto"} />}
        {fase === "aberto" && (
          <p className={`inline-flex animate-[ap-pop_280ms_ease-out] items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold motion-reduce:animate-none ${ESTILO_BAU[r.bau.nivel]}`}>
            {r.bau.nivel === "lendario" && <Crown className="size-4" aria-hidden />}
            Baú {NOME_BAU[r.bau.nivel]}: {[r.bau.coins > 0 && `+${nf.format(r.bau.coins)} AP Coins`, r.bau.xp > 0 && `+${nf.format(r.bau.xp)} XP`].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
      <ul className="mt-4 space-y-1.5 text-sm text-ink-soft">
        {linhas.map((l, i) => (
          <li key={i} className="animate-[ap-subir_320ms_ease-out_both] motion-reduce:animate-none" style={{ animationDelay: `${atraso(i)}ms` }}>
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

function JaFeito({ estado }: { estado: EstadoCheckin }) {
  const bau = estado.hojeBau;
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
        <Selo className={SELO_OK}>Feito hoje · Dia {estado.diaCiclo}</Selo>
        <Sequencia estado={estado} />
      </div>
      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-ok-soft text-ok">
          <Check className="size-8" aria-hidden />
        </span>
        <div>
          <p className="font-display text-2xl font-bold tabular-nums">
            +{nf.format(estado.premio.coins)} AP Coins · +{nf.format(estado.premio.xp)} XP
          </p>
          {bau && (
            <p className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${ESTILO_BAU[bau.nivel]}`}>
              <Bau nivel={bau.nivel} fase="aberto" className="size-6" />
              Baú {NOME_BAU[bau.nivel]}: {[bau.coins > 0 && `+${nf.format(bau.coins)} AP Coins`, bau.xp > 0 && `+${nf.format(bau.xp)} XP`].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      </div>
      <Comunidade n={estado.resgatesHoje} />
    </>
  );
}

export function Amanha({ estado, agora, feito }: { estado: EstadoCheckin; agora: number; feito: boolean }) {
  const figurinhas = useSistemas()("figurinhas").visivel;
  const { amanha, metas, apCoins, sequencia } = estado;
  const gancho = !feito
    ? "Resgate hoje e volte amanhã para manter a sequência crescendo."
    : metas.marco.faltam === 1 && !metas.marco.save
      ? `Amanhã é o dia ${metas.marco.dia}: +${nf.format(metas.marco.coins)} AP de bônus.`
      : figurinhas && !metas.pacote.gratis && apCoins < metas.pacote.alvo && metas.pacote.alvo <= apCoins + amanha.coins
        ? `Com o resgate de amanhã você chega aos ${nf.format(metas.pacote.alvo)} AP de um pacote.`
        : metas.nivel.xpFalta > 0 && metas.nivel.xpFalta <= amanha.xp
          ? `Amanhã você sobe para o nível ${metas.nivel.proximo}.`
          : `Não quebre a sequência de ${nf.format(sequencia)} ${plural(sequencia, "dia", "dias")}.`;
  return (
    <div className="flex flex-1 flex-col justify-center text-left">
      <p className="text-[11px] font-bold tracking-[0.18em] text-ink-soft uppercase">{feito ? "Amanhã" : "Amanhã, se você resgatar hoje"}</p>
      <p className="mt-2 font-display text-xl font-bold">
        Dia {amanha.diaCiclo}: <b className="text-coin tabular-nums">+{nf.format(amanha.coins)} AP Coins</b> · <span className="text-info tabular-nums">+{nf.format(amanha.xp)} XP</span>
      </p>
      {feito && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-soft">
          <Clock className="size-3.5" aria-hidden /> Libera em {falta(estado.proxima, agora)}
        </p>
      )}
      <p className="mt-2 text-sm font-semibold">{gancho}</p>
    </div>
  );
}

function SemSessao({ previa }: { previa: PreviaCheckin | null }) {
  const loginAberto = useSistemas()("perfil").visivel;
  const d1 = previa?.ciclo[0]?.coins ?? 60;
  const d30 = previa?.ciclo[29]?.coins ?? 350;
  return (
    <>
      <Selo className={SELO_MARCA}>Recompensa diária</Selo>
      <h2 className="mt-4 font-display text-2xl font-bold">Entre para começar sua sequência</h2>
      <p className="mt-2 text-sm text-ink-soft">
        +{nf.format(d1)} AP Coins no dia 1, até +{nf.format(d30)} no dia 30, e um baú surpresa todo dia.
      </p>
      {loginAberto ? (
        <Link to="/login?redirect=/check-in" className={`${BOTAO_MARCA} mt-6 h-14 w-full text-base sm:max-w-sm`}>
          Entrar
        </Link>
      ) : (
        <p className="mt-6 text-sm font-semibold">As contas abrem em breve.</p>
      )}
      {previa && <Comunidade n={previa.resgatesHoje} />}
    </>
  );
}
