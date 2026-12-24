// Cartão "Hoje" do check-in: um foco só (prêmio + botão), com os estados de primeira vez, sequência guardada,
// disponível, em risco, resgatado agora, já resgatado e sem sessão (docs/plano-checkin-v2.md). Só texto e os
// componentes do site (sem ícones decorativos, sem ilustrações).
import { BotoesConta } from "~/components/conta/BotoesConta";
import type { ReactNode } from "react";
import { Link, type useFetcher } from "react-router";
import { BOTAO_MARCA, BOTAO_SECUNDARIO, BotaoMarca, CARTAO, Pilula } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import type { EstadoCheckin, PreviaCheckin, ResultadoCheckin } from "~/server/economia/checkin.server";
import { ESTILO_BAU, NOME_BAU, falta, nf, plural } from "./util";
import { useContagem, useReduzirMovimento } from "./useContagem";

export type Resposta = { ok?: true; intent?: "resgatar" | "comprar-save"; resultado?: ResultadoCheckin; estado?: EstadoCheckin; erro?: string };
type Fetcher = ReturnType<typeof useFetcher<Resposta>>;

const ROTULO = "text-[11px] font-bold tracking-[0.18em] uppercase";
const dias = (n: number) => `${nf.format(n)} ${plural(n, "dia", "dias")}`;
const textoBau = (b: { coins: number; xp: number }) => [b.coins > 0 && `+${nf.format(b.coins)} AP Coins`, b.xp > 0 && `+${nf.format(b.xp)} XP`].filter(Boolean).join(" · ");

export function HeroHoje({ estado, previa, agora, fetcher, pedido, resultado, erro }: { estado: EstadoCheckin | null; previa: PreviaCheckin | null; agora: number; fetcher: Fetcher; pedido: string; resultado?: ResultadoCheckin; erro?: string }) {
  const feito = Boolean(estado && (resultado || estado.jaFeito));
  return (
    <section aria-label="Check-in de hoje" className={`${CARTAO} p-5 sm:p-6`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
        <div className="flex flex-col justify-center">{!estado ? <SemSessao previa={previa} /> : resultado ? <ResgatadoAgora estado={estado} r={resultado} /> : estado.jaFeito ? <JaFeito estado={estado} /> : <Disponivel estado={estado} fetcher={fetcher} pedido={pedido} erro={erro} />}</div>
        <div className="flex flex-col border-t border-line pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          {!estado || estado.inicio === "nova" ? (
            <Passos />
          ) : (
            <div className={`flex flex-1 flex-col ${resultado ? "animate-[ap-subir_320ms_ease-out_both] motion-reduce:animate-none [animation-delay:1000ms]" : ""}`}>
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
    <div className="flex flex-1 flex-col justify-center">
      <p className={`${ROTULO} text-ink-soft`}>Como começa</p>
      <ol className="mt-3 space-y-3 text-sm">
        {[
          ["1 resgate por dia", "Volte todo dia para a sequência crescer."],
          ["O prêmio cresce até o dia 30", "Cada dia do ciclo paga mais AP Coins e XP."],
          ["Faltou? Um save cobre", "Ele mantém a sequência quando você perde um dia."],
        ].map(([titulo, texto], i) => (
          <li key={titulo} className="flex gap-3">
            <span className="font-display font-bold text-brand tabular-nums dark:text-glow">{i + 1}</span>
            <span>
              <b className="block">{titulo}</b>
              <span className="text-ink-soft">{texto}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Topo({ rotulo, tom, estado }: { rotulo: string; tom: string; estado?: EstadoCheckin }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
      <p className={`${ROTULO} ${tom}`}>{rotulo}</p>
      {estado && (
        <p className="text-right text-xs text-ink-soft tabular-nums" title="Um save cobre um dia que você faltou.">
          Sequência <b className="text-ink">{dias(estado.sequencia)}</b> · Saves <b className="text-ink">{estado.saves.tem}/{estado.saves.max}</b>
          {estado.recorde > 0 && <> · Recorde {dias(estado.recorde)}</>}
        </p>
      )}
    </div>
  );
}

function Premio({ coins, xp, plano, mult, opaco = false, contar = false }: { coins: number; xp: number; plano?: string | null; mult?: number; opaco?: boolean; contar?: boolean }) {
  const n = useContagem(coins, contar);
  const x = useContagem(xp, contar);
  return (
    <div className={`mt-4 ${opaco ? "opacity-60" : ""}`}>
      <p className="flex items-baseline gap-2">
        <span className="font-display text-5xl leading-none font-bold tabular-nums sm:text-6xl">+{nf.format(n)}</span>
        <span className="text-lg font-bold text-coin">AP Coins</span>
      </p>
      <p className="mt-2 text-sm text-ink-soft">
        <b className="text-info tabular-nums">+{nf.format(x)} XP</b> · e um baú surpresa
      </p>
      {plano && mult && mult > 1 && (
        <Pilula tom="coin" className="mt-2">
          Premium {plano[0].toUpperCase() + plano.slice(1)} · {mult}×
        </Pilula>
      )}
    </div>
  );
}

const Comunidade = ({ n }: { n: number }) => <p className="mt-3 text-xs text-ink-soft">{n === 0 ? "Seja a primeira pessoa a resgatar hoje" : n === 1 ? "1 pessoa já resgatou hoje" : `${nf.format(n)} pessoas já resgataram hoje`}</p>;

function Erro({ erro }: { erro?: string }) {
  if (!erro) return null;
  return (
    <p role="alert" className="mt-4 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-sm">
      {erro}
    </p>
  );
}

const Aviso = ({ children }: { children: ReactNode }) => (
  <p role="status" className="mt-4 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2.5 text-sm text-warn">
    {children}
  </p>
);

function Disponivel({ estado, fetcher, pedido, erro }: { estado: EstadoCheckin; fetcher: Fetcher; pedido: string; erro?: string }) {
  const { premio, marco, saves, inicio, faltou } = estado;
  const enviando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "resgatar";
  const comprando = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "comprar-save";
  const cobertura = faltou > 0 && !saves.perderia;
  const saldoSave = estado.moedaSave === "ap" ? estado.apCoins : estado.rubis;
  const podeComprar = saves.perderia && saves.salvavel !== null && saldoSave >= estado.custoSave;
  const ciclo = Math.floor(estado.sequencia / 30) + 1;
  const selo = inicio === "nova" ? "Comece sua jornada" : inicio === "guardada" ? "Bem-vindo de volta" : `Dia ${estado.diaCiclo} de 30${ciclo > 1 && estado.sequencia >= 30 ? ` · ciclo ${ciclo}` : ""}`;
  const botao = inicio === "nova" ? "Começar minha sequência" : inicio === "guardada" ? "Continuar minha sequência" : cobertura ? `Resgatar e usar ${saves.usariam} ${plural(saves.usariam, "save", "saves")}` : saves.perderia ? "Resgatar e recomeçar" : "Resgatar agora";
  return (
    <>
      <Topo rotulo={selo} tom="text-brand dark:text-glow" estado={inicio === "nova" ? undefined : estado} />
      {inicio === "nova" && <h2 className="mt-3 font-display text-2xl font-bold">Sua sequência começa no primeiro resgate</h2>}
      {inicio === "guardada" && (
        <p className="mt-3 text-base">
          Guardamos sua sequência de <b>{dias(estado.sequencia)}</b> do site antigo. Resgate para continuar no dia {estado.diaCiclo}.
        </p>
      )}
      <Premio coins={premio.coins} xp={premio.xp} plano={premio.plano} mult={premio.mult} opaco={enviando} />
      {(marco.coins30 > 0 || marco.coinsAno > 0 || marco.marco7) && (
        <p className={`mt-4 rounded-xl px-3 py-2 text-sm font-semibold ${marco.marco7 && !marco.save ? "border border-line bg-sunken text-ink-soft" : marco.save ? "bg-ok-soft text-ok" : "bg-coin-soft text-coin"}`}>
          {marco.coinsAno > 0 ? `365 dias seguidos: +${nf.format(marco.coinsAno)} AP Coins e um emblema` : marco.coins30 > 0 ? `Dia 30: bônus de +${nf.format(marco.coins30)} AP Coins` : marco.save ? "Marco de 7 dias: +1 save" : "Marco de 7 dias"}
        </p>
      )}
      {cobertura && (
        <Aviso>
          Você faltou {dias(faltou)}. {saves.usariam} {plural(saves.usariam, "save vai", "saves vão")} cobrir e sua sequência de {dias(estado.sequencia)} continua.
        </Aviso>
      )}
      {saves.perderia && (
        <Aviso>
          Você faltou {dias(faltou)} e tem {saves.tem} {plural(saves.tem, "save", "saves")}. Ao resgatar, a sequência recomeça do dia 1.
        </Aviso>
      )}
      <Erro erro={erro} />
      {podeComprar && (
        <fetcher.Form method="post" className="mt-5">
          <input type="hidden" name="intent" value="comprar-save" />
          <input type="hidden" name="pedido" value={pedido} />
          <button type="submit" disabled={comprando} className={`${BOTAO_SECUNDARIO} w-full sm:max-w-sm`}>
            Comprar save · {nf.format(estado.custoSave)} {estado.moedaSave === "ap" ? "AP Coins" : plural(estado.custoSave, "Rubi", "Rubis")}
            {saves.salvavel && saves.salvavel > 1 ? ` (faltam ${saves.salvavel})` : ""}
          </button>
        </fetcher.Form>
      )}
      <fetcher.Form method="post" className={podeComprar ? "mt-3" : "mt-5"}>
        <input type="hidden" name="intent" value="resgatar" />
        <BotaoMarca type="submit" carregando={enviando} className="h-12 w-full text-base sm:max-w-sm">
          {enviando ? "Resgatando…" : botao}
        </BotaoMarca>
      </fetcher.Form>
      <Comunidade n={estado.resgatesHoje} />
    </>
  );
}

function ResgatadoAgora({ estado, r }: { estado: EstadoCheckin; r: ResultadoCheckin }) {
  const reduz = useReduzirMovimento();
  const linhas: ReactNode[] = [];
  if (r.marcoCoins > 0) linhas.push(<b className="text-coin">Marco: +{nf.format(r.marcoCoins)} AP Coins de bônus{r.emblema ? " e um emblema novo" : ""}</b>);
  if (r.saveGanho > 0) linhas.push(<b className="text-ok">+1 save de sequência</b>);
  if (r.savesUsados > 0) linhas.push(<span>{r.savesUsados} {plural(r.savesUsados, "save usado", "saves usados")}: sua sequência continua.</span>);
  if (r.perdeu) linhas.push(<span>A sequência recomeçou do dia 1.</span>);
  if (r.nivel.depois > r.nivel.antes) linhas.push(<b className="text-info">Nível {r.nivel.depois}. Veja o prêmio nas notificações.</b>);
  linhas.push(<span>Você foi a pessoa nº {nf.format(r.ordem)} a resgatar hoje</span>);
  return (
    <div role="status">
      <Topo rotulo="Resgatado" tom="text-ok" estado={estado} />
      <Premio coins={r.coins} xp={r.xp} plano={estado.premio.plano} mult={r.mult} contar />
      <p className={`mt-4 inline-block rounded-full px-3 py-1.5 text-sm font-bold ${ESTILO_BAU[r.bau.nivel]} ${reduz ? "" : "animate-[ap-pop_280ms_ease-out_400ms_both]"}`}>
        Baú {NOME_BAU[r.bau.nivel]}: {textoBau(r.bau)}
      </p>
      <ul className="mt-3 space-y-1 text-sm text-ink-soft">
        {linhas.map((l, i) => (
          <li key={i} className="animate-[ap-subir_320ms_ease-out_both] motion-reduce:animate-none" style={{ animationDelay: `${reduz ? 0 : 700 + i * 80}ms` }}>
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
      <Topo rotulo={`Feito hoje · Dia ${estado.diaCiclo}`} tom="text-ok" estado={estado} />
      <p className="mt-4 font-display text-4xl leading-none font-bold tabular-nums sm:text-5xl">
        +{nf.format(estado.premio.coins)} <span className="text-lg text-coin">AP Coins</span>
      </p>
      <p className="mt-2 text-sm text-ink-soft">
        <b className="text-info tabular-nums">+{nf.format(estado.premio.xp)} XP</b>
      </p>
      {bau && <p className={`mt-3 inline-block rounded-full px-3 py-1.5 text-sm font-bold ${ESTILO_BAU[bau.nivel]}`}>Baú {NOME_BAU[bau.nivel]}: {textoBau(bau)}</p>}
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
          : `Não quebre a sequência de ${dias(sequencia)}.`;
  return (
    <div className="flex flex-1 flex-col justify-center">
      <p className={`${ROTULO} text-ink-soft`}>{feito ? "Amanhã" : "Amanhã, se você resgatar hoje"}</p>
      <p className="mt-2 font-display text-xl font-bold">
        Dia {amanha.diaCiclo}: <span className="text-coin tabular-nums">+{nf.format(amanha.coins)} AP Coins</span> · <span className="text-info tabular-nums">+{nf.format(amanha.xp)} XP</span>
      </p>
      {feito && <p className="mt-1 text-xs text-ink-soft">Libera em {falta(estado.proxima, agora)}</p>}
      <p className="mt-3 text-sm">{gancho}</p>
    </div>
  );
}

function SemSessao({ previa }: { previa: PreviaCheckin | null }) {
  const loginAberto = useSistemas()("perfil").visivel;
  const d1 = previa?.ciclo[0]?.coins ?? 60;
  const d30 = previa?.ciclo[29]?.coins ?? 350;
  return (
    <>
      <p className={`${ROTULO} text-brand dark:text-glow`}>Recompensa diária</p>
      <h2 className="mt-3 font-display text-2xl font-bold">Entre para começar sua sequência</h2>
      <p className="mt-2 text-sm text-ink-soft">
        +{nf.format(d1)} AP Coins no dia 1, até +{nf.format(d30)} no dia 30, e um baú surpresa todo dia.
      </p>
      {loginAberto ? (
        <div className="mt-5">
          <BotoesConta redirect="/check-in" className={`${BOTAO_MARCA} h-12 w-full text-base sm:w-auto sm:min-w-64`} />
        </div>
      ) : (
        <p className="mt-5 text-sm font-semibold">As contas abrem em breve.</p>
      )}
      {previa && <Comunidade n={previa.resgatesHoje} />}
    </>
  );
}
