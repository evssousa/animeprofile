// Tela do Ranking (docs/plano-ranking.md), no padrão das outras páginas: PageHeader, abas em pílula, cartões só com texto
// (sem ícones decorativos nem gradientes). Números, pódio do 1º ao 3º, lista do 4º ao 100º com busca, a sua linha quando você
// está fora do Top 100 e "Como subir".
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Search } from "lucide-react";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { Abas, BOTAO_MARCA, CARTAO, Vazio } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { DICAS, faltaParaPassar, linkFiltros, temPeriodo, TOP, unidade, type Escopo, type Filtros, type Metrica, type Periodo } from "~/lib/ranking";
import type { VisualConta } from "~/server/loja/visual.server";
import type { MinhaPosicao } from "~/server/ranking/ranking.server";

type Linha = { username: string; nome: string; avatar: string | null; nivel: number; valor: number; posicao: number; voce: boolean };
type Props = { f: Filtros; linhas: Linha[]; eu: MinhaPosicao | null; total: number; visuais: Record<string, VisualConta>; logado: boolean; seguirAberto: boolean };

const nf = new Intl.NumberFormat("pt-BR");
const ROTULO = "text-[11px] font-bold tracking-[0.18em] text-ink-soft uppercase";

const METRICAS: { id: Metrica; rotulo: string }[] = [
  { id: "xp", rotulo: "XP" },
  { id: "checkin", rotulo: "Check-in" },
  { id: "colecao", rotulo: "Colecionador" },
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

function Numero({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) {
  return (
    <div className={`${CARTAO} min-w-0 px-4 py-3`}>
      <p className={ROTULO}>{rotulo}</p>
      <p className="mt-1 line-clamp-2 font-display text-base leading-tight font-bold break-words sm:truncate sm:text-lg">{valor}</p>
    </div>
  );
}

function Podio({ linhas, visuais, un }: { linhas: Linha[]; visuais: Props["visuais"]; un: string }) {
  // Ordem visual 2º, 1º, 3º; no celular os três cabem lado a lado.
  const ordem = [linhas[1], linhas[0], linhas[2]].filter(Boolean);
  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Pódio">
      {ordem.map((l) => {
        const primeiro = linhas.indexOf(l) === 0;
        const v = visuais[l.username];
        return (
          <li key={l.username} className={`${CARTAO} relative px-2 pt-6 pb-4 text-center sm:px-4 ${primeiro ? "border-coin/60 sm:pb-6" : ""} ${l.voce ? "ring-2 ring-brand/50" : ""}`}>
            <span className={`absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[0.72rem] font-bold tabular-nums ${primeiro ? "bg-coin text-white dark:text-[#1c1414]" : "border border-line bg-surface text-ink"}`}>{l.posicao}º</span>
            <Link to={`/u/${l.username}`} className="flex flex-col items-center">
              <AvatarMoldura src={l.avatar} nome={l.nome} tamanho={primeiro ? 80 : 60} moldura={v?.moldura} fotoClassName={primeiro ? "ring-4 ring-coin/70" : "ring-2 ring-line"} />
              <span className={`mt-2 flex w-full justify-center font-display font-bold ${primeiro ? "text-base sm:text-lg" : "text-[0.85rem] sm:text-base"}`}>
                <NomeVisual nome={l.nome} visual={v} tamanhoEmblema={16} empilhar />
              </span>
              <span className="w-full truncate text-[0.7rem] text-ink-soft">@{l.username} · Nv. {l.nivel}</span>
            </Link>
            <p className={`mt-2 font-display font-bold tabular-nums ${primeiro ? "text-xl sm:text-2xl" : "text-lg"}`}>{nf.format(l.valor)}</p>
            <p className="text-[0.7rem] tracking-wider text-ink-soft uppercase">{un}</p>
          </li>
        );
      })}
    </ol>
  );
}

function LinhaTabela({ l, visuais }: { l: Linha; visuais: Props["visuais"] }) {
  const v = visuais[l.username];
  return (
    <li className={`grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 sm:grid-cols-[4rem_minmax(0,1fr)_10rem] sm:px-5 ${l.voce ? "bg-brand-soft" : "hover:bg-sunken/60"}`}>
      <span className={`font-display font-bold tabular-nums ${l.posicao <= 10 ? "" : "text-ink-soft"}`}>{l.posicao}º</span>
      <Link to={`/u/${l.username}`} className="group flex min-w-0 items-center gap-3">
        <AvatarMoldura src={l.avatar} nome={l.nome} tamanho={40} moldura={v?.moldura} />
        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-2 text-[0.9rem] font-semibold group-hover:underline">
            <NomeVisual nome={l.nome} visual={v} tamanhoEmblema={15} />
            {l.voce && <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[0.7rem] font-bold text-brand-ink">Você</span>}
          </span>
          <span className="block truncate text-[0.72rem] text-ink-soft">@{l.username} · Nv. {l.nivel}</span>
        </span>
      </Link>
      <span className="text-right font-display font-bold whitespace-nowrap tabular-nums">{nf.format(l.valor)}</span>
    </li>
  );
}

const ATALHOS = [
  { titulo: "Faça o check-in", texto: "Todo dia conta: sobe no ranking de check-in e rende XP.", to: "/check-in", rotulo: "Fazer check-in" },
  { titulo: "Cumpra missões", texto: "Missões diárias e semanais dão XP e AP Coins.", to: "/missoes", rotulo: "Ver missões" },
  { titulo: "Complete álbuns", texto: "Figurinhas raras e com estrelas aumentam o poder da coleção.", to: "/figurinhas", rotulo: "Ver figurinhas" },
];

export function RankingTela({ f, linhas, eu, total, visuais, logado, seguirAberto }: Props) {
  const [busca, setBusca] = useState("");
  const un = unidade(f.metrica, f.periodo);
  const lider = linhas[0];
  const com = (mudar: Partial<Filtros>) => linkFiltros({ ...f, ...mudar });
  const q = busca.trim().toLowerCase();
  const podio = linhas.slice(0, 3);
  const resto = useMemo(() => linhas.slice(3).filter((l) => !q || l.nome.toLowerCase().includes(q) || l.username.toLowerCase().includes(q)), [linhas, q]);
  const noPodio = q && podio.some((l) => l.nome.toLowerCase().includes(q) || l.username.toLowerCase().includes(q));
  const euNaLista = linhas.some((l) => l.voce);

  const gap = eu?.valor != null && eu.acima ? faltaParaPassar(eu.valor, eu.acima.valor) : null;
  const falta = !eu?.posicao ? null : eu.posicao === 1 ? "Você lidera!" : gap != null && eu.acima ? `${nf.format(gap)} ${unidade(f.metrica, f.periodo, gap)} para passar @${eu.acima.username}` : null;
  const metricaLink = (m: Metrica) => com({ metrica: m, periodo: !temPeriodo(m) ? "geral" : f.metrica === "colecao" ? "semana" : f.periodo });

  return (
    <div>
      <PageHeader label="Ranking" title="Quem reina no topo" destaque="da comunidade?" intro="Veja quem mais ganhou XP, quem não larga o check-in e quem tem a coleção mais poderosa. A semana recomeça toda segunda-feira." />
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-8`}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Numero rotulo="No ranking" valor={nf.format(total)} />
          <Numero rotulo="Líder" valor={lider ? lider.nome : "—"} />
          <Numero rotulo="Sua posição" valor={!logado ? "Entre para ver" : eu?.posicao ? `${nf.format(eu.posicao)}º` : "Sem posição"} />
          <Numero rotulo="Para subir" valor={!logado ? "—" : (falta ?? (eu?.posicao ? "—" : "Comece hoje"))} />
        </div>

        <section aria-label="Filtros" className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <Abas rotulo="Ranking" itens={METRICAS.map((m) => ({ to: metricaLink(m.id), rotulo: m.rotulo }))} ativo={metricaLink(f.metrica)} />
            {temPeriodo(f.metrica) && <Abas rotulo="Período" itens={PERIODOS.map((p) => ({ to: com({ periodo: p.id }), rotulo: p.rotulo }))} ativo={com({})} />}
            {seguirAberto && <Abas rotulo="Quem" itens={ESCOPOS.map((e) => ({ to: com({ escopo: e.id }), rotulo: e.rotulo }))} ativo={com({})} />}
          </div>
          <p className="text-[0.85rem] text-ink-soft">{DICAS[f.metrica][f.periodo]}</p>
        </section>

        {linhas.length === 0 ? (
          <Vazio>
            {f.escopo === "seguindo" ? "Ninguém que você segue tem pontos neste ranking ainda." : f.periodo === "semana" ? "A semana acabou de começar: ninguém pontuou ainda. Que tal ser o primeiro?" : "Ainda não há ninguém neste ranking. Seja o primeiro!"}
          </Vazio>
        ) : (
          <>
            <Podio linhas={podio} visuais={visuais} un={un} />

            {linhas.length > 3 && (
              <section aria-labelledby="h-lista">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 id="h-lista" className="font-display text-xl font-bold">
                    {linhas.length === 4 ? "4º lugar" : `Do 4º ao ${Math.min(linhas.length, TOP)}º lugar`}
                  </h2>
                  <label className="relative w-full sm:w-64">
                    <span className="sr-only">Buscar no ranking</span>
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
                    <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pelo nome ou @" className="h-10 w-full rounded-full border border-line bg-surface pr-4 pl-10 text-[0.88rem] focus:border-brand/50 focus:outline-none" />
                  </label>
                </div>
                <div className={`${CARTAO} overflow-hidden`}>
                  <div className={`grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-3 border-b border-line bg-sunken px-3 py-2.5 sm:grid-cols-[4rem_minmax(0,1fr)_10rem] sm:px-5 ${ROTULO}`}>
                    <span>Pos.</span>
                    <span>Otaku</span>
                    <span className="text-right">{un}</span>
                  </div>
                  {resto.length === 0 ? (
                    <p className="px-5 py-8 text-center text-[0.9rem] text-ink-soft">{noPodio ? "Essa pessoa já está no pódio, lá em cima!" : `Ninguém com esse nome no Top ${TOP}.`}</p>
                  ) : (
                    <ol className="divide-y divide-line">
                      {resto.map((l) => (
                        <LinhaTabela key={l.username} l={l} visuais={visuais} />
                      ))}
                    </ol>
                  )}
                </div>
              </section>
            )}
          </>
        )}

        {logado && !euNaLista && eu?.posicao && eu.valor != null && !q && (
          <div className={`${CARTAO} flex flex-wrap items-center gap-3 px-4 py-3`}>
            <span className="font-display text-lg font-bold tabular-nums">{nf.format(eu.posicao)}º</span>
            <p className="min-w-0 flex-1 text-[0.9rem]">
              <b>Você</b> tem {nf.format(eu.valor)} {unidade(f.metrica, f.periodo, eu.valor)}.
              {eu.corteTop != null && ` Faltam ${nf.format(faltaParaPassar(eu.valor, eu.corteTop))} para entrar no Top ${TOP}.`}
            </p>
          </div>
        )}

        {!logado && (
          <section className={`${CARTAO} flex flex-wrap items-center gap-4 p-5 sm:p-6`}>
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="font-display text-xl font-bold">Quer aparecer aqui?</h2>
              <p className="mt-1 text-[0.9rem] text-ink-soft">Com uma conta você faz check-in, cumpre missões e sobe no ranking.</p>
            </div>
            <BotoesConta redirect="/ranking" className={BOTAO_MARCA} />
          </section>
        )}

        <section aria-labelledby="h-subir">
          <h2 id="h-subir" className="mb-4 font-display text-xl font-bold">
            Como subir
          </h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {ATALHOS.map(({ titulo, texto, to, rotulo }) => (
              <li key={to} className={`${CARTAO} flex flex-col p-5`}>
                <p className="font-display font-bold">{titulo}</p>
                <p className="mt-1 flex-1 text-[0.88rem] text-ink-soft">{texto}</p>
                <Link to={to} className="mt-2 py-1 text-[0.88rem] font-semibold text-brand hover:underline dark:text-glow">
                  {rotulo}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
