// Tela do Ranking: escolha do ranking, o pódio na cena das recompensas, a sua posição com quanto falta para subir,
// a lista do 4º em diante com busca e os caminhos para pontuar. Regras em lib/ranking.ts.
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, CalendarCheck, ChevronRight, Clock, Flame, Search, Sparkles, Trophy, Zap } from "lucide-react";
import { CARTAO, BOTAO_MARCA, Eyebrow } from "~/components/base";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useSistemas } from "~/components/layout/UserMenu";
import { useRegressiva } from "~/components/missoes/useRegressiva";
import { Cena } from "~/components/recompensas/Bau";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { PAGINA } from "~/lib/layout";
import { DICAS, faltaParaPassar, linkFiltros, temPeriodo, TITULOS, TOP, unidade, type Escopo, type Filtros, type Metrica, type Periodo } from "~/lib/ranking";
import type { VisualConta } from "~/server/loja/visual.server";
import type { MinhaPosicao } from "~/server/ranking/ranking.server";
import { Podio, type Linha } from "./Podio";

type Props = { f: Filtros; linhas: Linha[]; eu: MinhaPosicao | null; total: number; visuais: Record<string, VisualConta>; logado: boolean; seguirAberto: boolean; viradaSemana: string };

const nf = new Intl.NumberFormat("pt-BR");
/** Quantas linhas aparecem antes de "Ver todos". */
const PRIMEIRAS = 17;

const METRICAS: { id: Metrica; rotulo: string; icone: typeof Zap }[] = [
  { id: "xp", rotulo: "XP", icone: Zap },
  { id: "checkin", rotulo: "Check-in", icone: Flame },
  { id: "colecao", rotulo: "Coleção", icone: Sparkles },
];
const PERIODOS: { id: Periodo; rotulo: string }[] = [
  { id: "semana", rotulo: "Semana" },
  { id: "mes", rotulo: "Mês" },
  { id: "geral", rotulo: "Geral" },
];
const ESCOPOS: { id: Escopo; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "seguindo", rotulo: "Quem eu sigo" },
];

const CAMINHOS = [
  { sistema: "missoes", metrica: "xp", titulo: "Cumpra missões", texto: "Dão XP e AP todo dia", to: "/missoes", botao: "Ganhar XP nas missões", icone: Trophy, cor: "[--cor:#7a4be0]" },
  { sistema: "checkin", metrica: "checkin", titulo: "Faça o check-in", texto: "Um baú por dia, com XP", to: "/check-in", botao: "Fazer check-in", icone: CalendarCheck, cor: "[--cor:#d8453a]" },
  { sistema: "figurinhas", metrica: "colecao", titulo: "Complete álbuns", texto: "Raras e estrelas dão poder", to: "/figurinhas", botao: "Abrir pacotes", icone: Sparkles, cor: "[--cor:#0d8a82]" },
] as const;

function Pilulas<T extends string>({ rotulo, itens, ativo, para }: { rotulo: string; itens: { id: T; rotulo: string }[]; ativo: T; para: (id: T) => string }) {
  return (
    <nav aria-label={rotulo} className="flex gap-1.5">
      {itens.map((i) => (
        <Link
          key={i.id}
          to={para(i.id)}
          preventScrollReset
          aria-current={i.id === ativo ? "page" : undefined}
          className={`inline-flex min-h-9 items-center rounded-full border px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${i.id === ativo ? "border-transparent bg-ink text-paper" : "border-line bg-surface text-ink-soft hover:text-ink"}`}
        >
          {i.rotulo}
        </Link>
      ))}
    </nav>
  );
}

function SuaPosicao({ f, eu, logado }: { f: Filtros; eu: MinhaPosicao | null; logado: boolean }) {
  const sistema = useSistemas();
  const caminho = CAMINHOS.find((c) => c.metrica === f.metrica)!;
  if (!logado)
    return (
      <section className={`${CARTAO} rounded-3xl p-5`}>
        <h2 className="font-display text-xl font-bold">Quer aparecer aqui?</h2>
        <p className="mt-1 mb-4 text-sm text-ink-soft">Com uma conta você abre baús, cumpre missões e sobe no ranking.</p>
        <BotoesConta redirect="/ranking" className={BOTAO_MARCA} />
      </section>
    );
  const valor = eu?.valor ?? 0;
  const acima = eu?.acima;
  const falta = acima ? faltaParaPassar(valor, acima.valor) : 0;
  return (
    <section aria-labelledby="h-voce" className={`${CARTAO} rounded-3xl p-5`}>
      <h2 id="h-voce" className="text-[13px] font-semibold text-ink-soft">
        Sua posição
      </h2>
      {eu?.posicao ? (
        <>
          <p className="mt-0.5 flex items-baseline justify-between gap-3">
            <span className="font-display text-4xl leading-none font-extrabold">{nf.format(eu.posicao)}º</span>
            <span className="text-right text-sm font-semibold">
              {nf.format(valor)} {unidade(f.metrica, f.periodo, valor)}
            </span>
          </p>
          {eu.posicao === 1 ? (
            <p className="mt-3 rounded-2xl bg-coin-soft px-3.5 py-2.5 text-sm font-semibold text-coin">Você lidera! Continue assim para ninguém passar.</p>
          ) : (
            acima && (
              <>
                <div role="progressbar" aria-label={`Pontos para passar @${acima.username}`} aria-valuemin={0} aria-valuemax={acima.valor + 1} aria-valuenow={valor} className="mt-3.5 h-2.5 overflow-hidden rounded-full bg-sunken">
                  <div className="h-full rounded-full bg-linear-to-r from-[#ff8f2e] to-[#ffcf5c]" style={{ width: `${(valor / (acima.valor + 1)) * 100}%` }} />
                </div>
                <p className="mt-2 text-sm break-words text-ink-soft">
                  <b className="text-ink">
                    {nf.format(falta)} {unidade(f.metrica, f.periodo, falta)}
                  </b>{" "}
                  para passar @{acima.username}
                </p>
              </>
            )
          )}
          {eu.posicao > TOP && eu.corteTop != null && (
            <p className="mt-1 text-sm text-ink-soft">
              Faltam {nf.format(faltaParaPassar(valor, eu.corteTop))} para entrar no Top {TOP}.
            </p>
          )}
        </>
      ) : (
        <p className="mt-1 font-display text-xl leading-tight font-bold">Você ainda não pontuou{f.periodo === "semana" ? " nesta semana" : f.periodo === "mes" ? " neste mês" : ""}</p>
      )}
      {sistema(caminho.sistema).visivel && (
        <Link to={caminho.to} className={`${BOTAO_MARCA} mt-4 w-full`}>
          {caminho.botao} <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </section>
  );
}

function LinhaLista({ l, visual, un }: { l: Linha; visual?: VisualConta; un: string }) {
  return (
    <li>
      <Link to={`/u/${l.username}`} className={`flex min-h-16 items-center gap-3 rounded-[18px] px-2.5 py-2.5 transition-colors sm:px-3.5 ${l.voce ? "bg-brand-soft" : "hover:bg-sunken/70"}`}>
        <span className={`w-9 shrink-0 text-center font-display text-lg font-bold ${l.posicao <= 10 ? "" : "text-ink-soft"}`}>{l.posicao}</span>
        <AvatarMoldura src={l.avatar} nome={l.nome} tamanho={42} moldura={visual?.moldura} />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-2 text-[0.95rem] font-semibold">
            <NomeVisual nome={l.nome} visual={visual} tamanhoEmblema={15} />
          </span>
          <span className="block truncate text-[13px] text-ink-soft">{l.voce && <b className="text-link">Você · </b>}Nível {l.nivel}</span>
        </span>
        <span className="shrink-0 text-right leading-tight">
          <span className="block font-display text-lg font-bold">{nf.format(l.valor)}</span>
          <span className="block text-xs text-ink-soft">{un}</span>
        </span>
      </Link>
    </li>
  );
}

export function RankingTela({ f, linhas, eu, total, visuais, logado, seguirAberto, viradaSemana }: Props) {
  const [busca, setBusca] = useState("");
  const [todas, setTodas] = useState(false);
  const sistema = useSistemas();
  const reg = useRegressiva(viradaSemana);
  const com = (mudar: Partial<Filtros>) => linkFiltros({ ...f, ...mudar });
  const metricaLink = (m: Metrica) => com({ metrica: m, periodo: !temPeriodo(m) ? "geral" : f.metrica === "colecao" ? "semana" : f.periodo });
  const un = (n: number) => unidade(f.metrica, f.periodo, n);
  const q = busca.trim().toLowerCase().replace(/^@/, "");
  const casa = (l: Linha) => l.nome.toLowerCase().includes(q) || l.username.toLowerCase().includes(q);
  const resto = useMemo(() => linhas.slice(3).filter((l) => !q || casa(l)), [linhas, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const visiveis = q || todas ? resto : resto.slice(0, PRIMEIRAS);
  const noPodio = q && linhas.slice(0, 3).some(casa);
  const caminhos = CAMINHOS.filter((c) => sistema(c.sistema).visivel);

  return (
    <div className={`${PAGINA} relative flex flex-col gap-4 lg:gap-5`}>
      <BrilhoTopo />
      <header className="relative mb-2">
        <Eyebrow>Ranking</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold text-balance md:text-4xl">
          Quem reina no topo <span className="text-gradient-brand">da comunidade?</span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Veja quem mais ganhou XP, quem não larga o check-in e quem tem a coleção mais poderosa. A semana recomeça toda segunda-feira.</p>
      </header>

      <div className="relative flex flex-col gap-3">
        <nav aria-label="Tipo de ranking" className="flex gap-1 rounded-2xl border border-line bg-surface p-1">
          {METRICAS.map(({ id, rotulo, icone: Icone }) => (
            <Link
              key={id}
              to={metricaLink(id)}
              preventScrollReset
              aria-current={f.metrica === id ? "page" : undefined}
              className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${f.metrica === id ? "bg-sunken text-ink" : "text-ink-soft hover:text-ink"}`}
            >
              <Icone className={`size-4.5 max-[359px]:hidden ${f.metrica === id ? "text-coin" : ""}`} aria-hidden /> {rotulo}
            </Link>
          ))}
        </nav>
        {(temPeriodo(f.metrica) || seguirAberto) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {temPeriodo(f.metrica) && <Pilulas rotulo="Período" itens={PERIODOS} ativo={f.periodo} para={(periodo) => com({ periodo })} />}
            {seguirAberto && <Pilulas rotulo="Quem aparece" itens={ESCOPOS} ativo={f.escopo} para={(escopo) => com({ escopo })} />}
          </div>
        )}
      </div>

      <Cena aria-label={TITULOS[f.metrica][f.periodo]} className="cena--podio">
        <div className="px-5 pt-5 text-center sm:pt-7">
          <h2 className="font-display text-2xl leading-tight font-extrabold text-balance sm:text-3xl">{TITULOS[f.metrica][f.periodo]}</h2>
          <p className="mx-auto mt-1 max-w-[46ch] text-sm text-[#ffdcd2] text-pretty">
            {linhas.length > 0
              ? DICAS[f.metrica][f.periodo]
              : f.escopo === "seguindo"
                ? "Ninguém que você segue tem pontos neste ranking ainda."
                : f.periodo === "semana"
                  ? "A semana acabou de começar: ninguém pontuou ainda. Que tal ser a primeira pessoa?"
                  : "Ainda não há ninguém neste ranking. Seja a primeira pessoa!"}
          </p>
          {f.periodo === "semana" && reg && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1.5 text-[13px] font-semibold tabular-nums">
              <Clock className="size-3.5" aria-hidden /> Recomeça em {reg}
            </p>
          )}
        </div>
        <Podio linhas={linhas.slice(0, 3)} visuais={visuais} un={un} />
      </Cena>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-5">
        <div className="lg:col-start-2 lg:row-start-1">
          <SuaPosicao f={f} eu={eu} logado={logado} />
        </div>
        <section aria-labelledby="h-lista" className={`${CARTAO} min-w-0 rounded-3xl p-3 sm:p-4 lg:col-start-1 lg:row-span-2 lg:row-start-1`}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-1 pb-2">
            <h2 id="h-lista" className="font-display text-xl font-bold">
              Classificação
            </h2>
            <span className="text-sm text-ink-soft tabular-nums">
              {nf.format(total)} {total === 1 ? "pessoa" : "pessoas"}
            </span>
            {linhas.length > 10 && (
              <label className="relative w-full">
                <span className="sr-only">Buscar no ranking</span>
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
                <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pelo nome ou @" className="h-11 w-full rounded-2xl border border-line bg-paper pr-4 pl-10 text-base focus:border-brand/50 focus:outline-none sm:text-sm" />
              </label>
            )}
          </div>
          {resto.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-soft text-pretty">
              {q ? (noPodio ? "Essa pessoa já está no pódio, lá em cima!" : `Ninguém com esse nome no Top ${TOP}.`) : "Do 4º lugar em diante aparece aqui. Ainda tem vaga!"}
            </p>
          ) : (
            <ol className="flex flex-col gap-0.5">
              {visiveis.map((l) => (
                <LinhaLista key={l.username} l={l} visual={visuais[l.username]} un={un(l.valor)} />
              ))}
            </ol>
          )}
          {resto.length > visiveis.length && (
            <button type="button" onClick={() => setTodas(true)} className="mt-2 min-h-11 w-full rounded-2xl border border-line text-sm font-semibold transition-colors hover:bg-sunken">
              Ver todos até o {linhas.length}º
            </button>
          )}
        </section>
        {caminhos.length > 0 && (
          <section aria-labelledby="h-subir" className={`${CARTAO} rounded-3xl p-3 lg:col-start-2 lg:row-start-2`}>
            <h2 id="h-subir" className="px-2 pt-1 pb-2 font-display text-xl font-bold">
              Como subir
            </h2>
            <ul className="flex flex-col gap-0.5">
              {caminhos.map(({ titulo, texto, to, icone: Icone, cor }) => (
                <li key={to}>
                  <Link to={to} className="flex min-h-16 items-center gap-3 rounded-[18px] px-2 py-2 transition-colors hover:bg-sunken/70">
                    <span className={`missao-fig size-11 shrink-0 place-items-center rounded-[14px] ${cor}`} aria-hidden>
                      <Icone className="size-5.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.95rem] leading-tight font-semibold">{titulo}</span>
                      <span className="block text-[13px] text-ink-soft">{texto}</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
