// Tela do Ranking (docs/plano-ranking.md), no formato do ranking do site antigo: título, 4 números, filtros, pódio do 1º ao 3º,
// lista do 4º ao 100º com busca, a sua linha quando você está fora do Top 100 e atalhos para subir.
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Award, CalendarDays, CalendarRange, Crown, Flame, Gem, Globe, Infinity as Infinito, Medal, Search, Sparkles, Target, Trophy, Users, Zap, type LucideIcon } from "lucide-react";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { BOTAO_MARCA, CARTAO, Eyebrow, Vazio } from "~/components/base";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { PAGINA } from "~/lib/layout";
import { DICAS, faltaParaPassar, linkFiltros, temPeriodo, TOP, unidade, type Escopo, type Filtros, type Metrica, type Periodo } from "~/lib/ranking";
import type { VisualConta } from "~/server/loja/visual.server";
import type { MinhaPosicao } from "~/server/ranking/ranking.server";

type Linha = { username: string; nome: string; avatar: string | null; nivel: number; valor: number; posicao: number; voce: boolean };
type Props = { f: Filtros; linhas: Linha[]; eu: MinhaPosicao | null; total: number; visuais: Record<string, VisualConta>; logado: boolean; seguirAberto: boolean };

const nf = new Intl.NumberFormat("pt-BR");

const METRICAS: { id: Metrica; rotulo: string; icone: LucideIcon }[] = [
  { id: "xp", rotulo: "XP", icone: Zap },
  { id: "checkin", rotulo: "Check-in", icone: Flame },
  { id: "colecao", rotulo: "Colecionador", icone: Gem },
];
const PERIODOS: { id: Periodo; rotulo: string; icone: LucideIcon }[] = [
  { id: "semana", rotulo: "Semana", icone: CalendarDays },
  { id: "mes", rotulo: "Mês", icone: CalendarRange },
  { id: "geral", rotulo: "Geral", icone: Infinito },
];

function Chip({ to, ativo, icone: Icone, children }: { to: string; ativo: boolean; icone: LucideIcon; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      preventScrollReset
      aria-current={ativo ? "page" : undefined}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[0.82rem] font-semibold transition ${ativo ? "bg-gradient-brand text-white shadow-glow" : "border border-line bg-surface text-ink-soft hover:bg-sunken hover:text-ink"}`}
    >
      <Icone className="size-3.5" aria-hidden /> {children}
    </Link>
  );
}

function Filtro({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-16 text-[0.68rem] font-bold tracking-wider text-ink-soft uppercase">{rotulo}</span>
      {children}
    </div>
  );
}

function Numero({ icone: Icone, rotulo, valor, tom }: { icone: LucideIcon; rotulo: string; valor: React.ReactNode; tom: string }) {
  return (
    <div className={`${CARTAO} min-w-0 px-4 py-3`}>
      <p className={`inline-flex items-center gap-1.5 text-[0.68rem] font-bold tracking-wider uppercase ${tom}`}>
        <Icone className="size-3.5" aria-hidden /> {rotulo}
      </p>
      <p className="mt-1 truncate font-display text-lg leading-tight font-bold">{valor}</p>
    </div>
  );
}

const PODIO = {
  1: { chip: "bg-coin text-white dark:text-[#1c1414]", borda: "border-coin/50 bg-gradient-to-b from-coin-soft to-surface", anel: "ring-coin", icone: Crown },
  2: { chip: "bg-ink-soft text-surface", borda: "border-line", anel: "ring-line", icone: Medal },
  3: { chip: "bg-brand text-brand-ink", borda: "border-line", anel: "ring-brand/50", icone: Medal },
} as const;

function Podio({ linhas, visuais, un }: { linhas: Linha[]; visuais: Props["visuais"]; un: string }) {
  // Ordem visual 2º, 1º, 3º; no celular os três cabem lado a lado.
  const ordem = [linhas[1], linhas[0], linhas[2]].filter(Boolean);
  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Pódio">
      {ordem.map((l) => {
        const lugar = (linhas.indexOf(l) + 1) as 1 | 2 | 3;
        const s = PODIO[lugar];
        const Icone = s.icone;
        const primeiro = lugar === 1;
        const v = visuais[l.username];
        return (
          <li key={l.username} className={`relative rounded-2xl border bg-surface px-2 pt-6 pb-4 text-center shadow-card sm:px-4 ${s.borda} ${primeiro ? "sm:pb-6" : ""} ${l.voce ? "ring-2 ring-brand/60" : ""}`}>
            <span className={`absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold ${s.chip}`}>
              <Icone className="size-3" aria-hidden /> {l.posicao}º
            </span>
            <Link to={`/u/${l.username}`} className="flex flex-col items-center">
              <AvatarMoldura src={l.avatar} nome={l.nome} tamanho={primeiro ? 80 : 60} moldura={v?.moldura} fotoClassName={`ring-4 ${s.anel}`} />
              <span className={`mt-2 flex w-full justify-center font-display font-bold ${primeiro ? "text-base sm:text-lg" : "text-[0.85rem] sm:text-base"}`}>
                <NomeVisual nome={l.nome} visual={v} tamanhoEmblema={16} />
              </span>
              <span className="w-full truncate text-[0.7rem] text-ink-soft">@{l.username} · Nv. {l.nivel}</span>
            </Link>
            <p className={`mt-2 font-display font-bold tabular-nums ${primeiro ? "text-xl text-coin sm:text-2xl" : "text-lg"}`}>{nf.format(l.valor)}</p>
            <p className="text-[0.65rem] tracking-wider text-ink-soft uppercase">{un}</p>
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
      <span className={`font-display font-bold tabular-nums ${l.posicao <= 10 ? "" : "text-ink-soft"}`}>#{l.posicao}</span>
      <Link to={`/u/${l.username}`} className="group flex min-w-0 items-center gap-3">
        <AvatarMoldura src={l.avatar} nome={l.nome} tamanho={40} moldura={v?.moldura} />
        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-2 text-[0.9rem] font-semibold group-hover:underline">
            <NomeVisual nome={l.nome} visual={v} tamanhoEmblema={15} />
            {l.voce && <span className="shrink-0 rounded bg-gradient-brand px-1.5 py-0.5 text-[0.6rem] font-bold tracking-wider text-white uppercase">Você</span>}
          </span>
          <span className="block truncate text-[0.72rem] text-ink-soft">@{l.username} · Nv. {l.nivel}</span>
        </span>
      </Link>
      <span className="text-right font-display font-bold whitespace-nowrap tabular-nums">{nf.format(l.valor)}</span>
    </li>
  );
}

const ATALHOS = [
  { icone: Flame, titulo: "Faça o check-in", texto: "Todo dia conta: sobe no ranking de check-in e rende XP.", to: "/check-in" },
  { icone: Award, titulo: "Cumpra missões", texto: "Missões diárias e semanais dão XP e AP Coins.", to: "/missoes" },
  { icone: Sparkles, titulo: "Complete álbuns", texto: "Figurinhas raras e com estrelas aumentam o poder da coleção.", to: "/figurinhas" },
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

  const falta = !eu?.posicao || eu.valor == null ? null : eu.posicao === 1 ? "Você lidera!" : eu.acima ? `${nf.format(faltaParaPassar(eu.valor, eu.acima.valor))} ${unidade(f.metrica, f.periodo, faltaParaPassar(eu.valor, eu.acima.valor))} para passar @${eu.acima.username}` : null;
  const escopos: { id: Escopo; rotulo: string; icone: LucideIcon }[] = [
    { id: "todos", rotulo: "Todos", icone: Globe },
    { id: "seguindo", rotulo: "Quem eu sigo", icone: Users },
  ];

  return (
    <div className={`${PAGINA} flex flex-col gap-8`}>
      <header>
        <Eyebrow icone={Trophy}>Ranking</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">
          Quem reina <span className="text-gradient-brand">no topo da comunidade?</span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Veja quem mais ganhou XP, quem não larga o check-in e quem tem a coleção mais poderosa. A semana recomeça toda segunda-feira.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero icone={Trophy} tom="text-brand dark:text-glow" rotulo="No ranking" valor={nf.format(total)} />
        <Numero icone={Crown} tom="text-coin" rotulo="Líder" valor={lider ? lider.nome : "—"} />
        <Numero icone={Zap} tom="text-brand dark:text-glow" rotulo="Sua posição" valor={!logado ? "Entre para ver" : eu?.posicao ? `#${nf.format(eu.posicao)}` : "Sem posição"} />
        <Numero icone={Target} tom="text-ok" rotulo="Para subir" valor={!logado ? "—" : (falta ?? (eu?.posicao ? "—" : "Comece hoje"))} />
      </div>

      <section aria-label="Filtros" className={`${CARTAO} flex flex-col gap-3 p-4`}>
        <Filtro rotulo="Ranking">
          {METRICAS.map((m) => (
            <Chip key={m.id} to={com({ metrica: m.id, periodo: !temPeriodo(m.id) ? "geral" : f.metrica === "colecao" ? "semana" : f.periodo })} ativo={f.metrica === m.id} icone={m.icone}>
              {m.rotulo}
            </Chip>
          ))}
        </Filtro>
        {temPeriodo(f.metrica) && (
          <Filtro rotulo="Período">
            {PERIODOS.map((p) => (
              <Chip key={p.id} to={com({ periodo: p.id })} ativo={f.periodo === p.id} icone={p.icone}>
                {p.rotulo}
              </Chip>
            ))}
          </Filtro>
        )}
        {seguirAberto && (
          <Filtro rotulo="Quem">
            {escopos.map((e) => (
              <Chip key={e.id} to={com({ escopo: e.id })} ativo={f.escopo === e.id} icone={e.icone}>
                {e.rotulo}
              </Chip>
            ))}
          </Filtro>
        )}
        <p className="text-[0.78rem] text-ink-soft">{DICAS[f.metrica][f.periodo]}</p>
      </section>

      {linhas.length === 0 ? (
        <Vazio icone={Trophy}>
          {f.escopo === "seguindo" ? "Ninguém que você segue tem pontos neste ranking ainda." : f.periodo === "semana" ? "A semana acabou de começar: ninguém pontuou ainda. Que tal ser o primeiro?" : "Ainda não há ninguém neste ranking. Seja o primeiro!"}
        </Vazio>
      ) : (
        <>
          <Podio linhas={podio} visuais={visuais} un={un} />

          {linhas.length > 3 && (
            <section aria-labelledby="h-lista">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 id="h-lista" className="font-display text-lg font-bold">
                  Do 4º ao {linhas.length < TOP ? `${linhas.length}º` : `${TOP}º`} lugar
                </h2>
                <label className="relative w-full sm:w-60">
                  <span className="sr-only">Buscar no ranking</span>
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
                  <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pelo nome ou @" className="h-10 w-full rounded-full border border-line bg-surface pr-3 pl-9 text-[0.85rem] focus:border-brand/50 focus:outline-none" />
                </label>
              </div>
              <div className={`${CARTAO} overflow-hidden`}>
                <div className="grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-3 border-b border-line bg-sunken/50 px-3 py-2.5 text-[0.65rem] font-bold tracking-wider text-ink-soft uppercase sm:grid-cols-[4rem_minmax(0,1fr)_10rem] sm:px-5">
                  <span>Pos.</span>
                  <span>Otaku</span>
                  <span className="text-right">{un}</span>
                </div>
                {resto.length === 0 ? (
                  <p className="px-5 py-8 text-center text-[0.88rem] text-ink-soft">{noPodio ? "Essa pessoa já está no pódio, lá em cima!" : "Ninguém com esse nome no Top 100."}</p>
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
        <div className={`${CARTAO} flex flex-wrap items-center gap-3 border-brand/30 bg-brand-soft px-4 py-3`}>
          <span className="font-display text-lg font-bold tabular-nums">#{nf.format(eu.posicao)}</span>
          <p className="min-w-0 flex-1 text-[0.88rem]">
            <b>Você</b> tem {nf.format(eu.valor)} {unidade(f.metrica, f.periodo, eu.valor)}.
            {eu.corteTop != null && ` Faltam ${nf.format(faltaParaPassar(eu.valor, eu.corteTop))} para entrar no Top ${TOP}.`}
          </p>
        </div>
      )}

      {!logado && (
        <section className={`${CARTAO} flex flex-wrap items-center gap-4 p-5`}>
          <Trophy className="size-7 shrink-0 text-coin" aria-hidden />
          <div className="min-w-0 flex-1 basis-60">
            <p className="font-display text-lg font-bold">Quer aparecer aqui?</p>
            <p className="text-[0.85rem] text-ink-soft">Com uma conta você faz check-in, cumpre missões e sobe no ranking.</p>
          </div>
          <BotoesConta redirect="/ranking" className={BOTAO_MARCA} />
        </section>
      )}

      <section aria-labelledby="h-subir">
        <h2 id="h-subir" className="mb-3 font-display text-lg font-bold">
          Como subir
        </h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {ATALHOS.map(({ icone: Icone, titulo, texto, to }) => (
            <li key={to}>
              <Link to={to} className={`${CARTAO} group flex h-full gap-3 p-4 transition hover:border-brand/40`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow" aria-hidden>
                  <Icone className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 font-display font-bold">
                    {titulo} <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" aria-hidden />
                  </span>
                  <span className="text-[0.82rem] text-ink-soft">{texto}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
