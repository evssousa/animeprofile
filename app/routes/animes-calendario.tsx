// /animes/calendario: episódios dos próximos 7 dias, um dia por vez, no horário de Brasília.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/animes-calendario";
import { AdSlot } from "~/components/ads/AdSlot";
import { LinhaEpisodio, nomeEpisodio } from "~/components/anime";
import { AnimeTabs } from "~/components/AnimeTabs";
import { falta } from "~/components/economia/checkin/util";
import { Cabecalho } from "~/components/home/Cabecalho";
import { proximoNoAr } from "~/components/home/NoAr";
import { FaixaFim } from "~/components/news/FaixaFim";
import { PageHeader } from "~/components/PageHeader";
import { Cena } from "~/components/recompensas/Bau";
import { airTime, brDay, brDayLabel, juntarEpisodios } from "~/lib/anime";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { airingBetween, type AiringItem } from "~/server/anime/anime.server";

export type DiaCalendario = { key: string; nome: string; titulo: string; numero: number; total: number; items: AiringItem[] };

export async function loader() {
  const agora = Date.now();
  const start = new Date(`${brDay(new Date(agora))}T00:00:00-03:00`);
  const items = await airingBetween(start, new Date(start.getTime() + 7 * 86400_000));
  const days: DiaCalendario[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getTime() + i * 86400_000 + 12 * 3600_000);
    const key = brDay(d);
    const semana = brDayLabel(d).split(",")[0];
    days.push({ key, nome: i === 0 ? "Hoje" : semana.slice(0, 3), titulo: i === 0 ? "Hoje" : i === 1 ? "Amanhã" : semana, numero: Number(key.slice(8)), total: 0, items: [] });
  }
  for (const it of items) days.find((d) => d.key === brDay(it.airingAt))?.items.push(it);
  for (const d of days) {
    d.total = d.items.length;
    d.items = juntarEpisodios(d.items);
  }
  return { days, agora };
}

export function meta() {
  return seo({
    title: "Calendário de animes da semana",
    description: "Que horas sai o próximo episódio: os animes da semana, dia a dia, no horário de Brasília.",
    path: "/animes/calendario",
  });
}

export default function Calendario({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <PageHeader label="Animes" title="Calendário da semana" intro="Que horas sai cada episódio, no horário de Brasília.">
        <AnimeTabs />
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-6 sm:gap-8`}>
        <Semana dias={loaderData.days} agora={loaderData.agora} />
        <p className="text-sm text-ink-soft">O horário é o da exibição no Japão. No streaming, o episódio pode chegar algumas horas depois.</p>
        <AdSlot slot="list" />
        <FaixaFim />
      </div>
    </>
  );
}

const PILULA = "h-10 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors";

/** Os 7 dias vão todos no HTML (o Google lê); só o escolhido aparece. */
export function Semana({ dias, agora: doServidor }: { dias: DiaCalendario[]; agora: number }) {
  const [agora, setAgora] = useState(doServidor);
  const [escolhido, setDia] = useState(dias[0].key);
  const [soStreaming, setSoStreaming] = useState(false);
  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const dia = dias.some((d) => d.key === escolhido) ? escolhido : dias[0].key;
  const filtra = (itens: AiringItem[]) => (soStreaming ? itens.filter((i) => i.anime.streamers.length > 0) : itens);
  const deHoje = filtra(dias[0].items);
  const n = proximoNoAr(deHoje, agora);
  const prox = n === -1 ? null : deHoje[n];
  return (
    <>
      <div role="group" aria-label="Dia da semana" className="-mx-4 grid auto-cols-[minmax(74px,1fr)] grid-flow-col gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:gap-3 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {dias.map((d) => {
          const ativo = d.key === dia;
          const fraco = ativo ? "text-[#ffe3dd]" : "text-ink-soft";
          return (
            <button key={d.key} type="button" aria-pressed={ativo} onClick={() => setDia(d.key)} className={`cursor-pointer rounded-[18px] border px-1 py-2.5 text-center transition-colors sm:py-3.5 ${ativo ? "border-transparent bg-gradient-brand" : "border-line bg-surface hover:border-brand/40"}`}>
              <span className={`block text-xs font-semibold first-letter:uppercase sm:text-[13px] ${fraco}`}>{d.nome}</span>
              <span className="block font-display text-[26px] leading-tight font-bold sm:text-[32px]">{d.numero}</span>
              <span className={`block text-xs sm:text-[13px] ${fraco}`}>{d.total} ep.</span>
            </button>
          );
        })}
      </div>
      {dia === dias[0].key && prox && <Proximo item={prox} agora={agora} />}
      <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-2">
        {[false, true].map((v) => (
          <button key={String(v)} type="button" aria-pressed={soStreaming === v} onClick={() => setSoStreaming(v)} className={`${PILULA} ${soStreaming === v ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}>
            {v ? "Com streaming no Brasil" : "Todos"}
          </button>
        ))}
      </div>
      {dias.map((d, i) => {
        const itens = filtra(d.items);
        const corte = i ? 0 : n === -1 ? itens.length : n;
        const saiu = itens.slice(0, corte);
        const vem = itens.slice(corte).filter((it) => i > 0 || it !== prox);
        return (
          <div key={d.key} hidden={d.key !== dia} className="space-y-8">
            {(vem.length > 0 || !itens.length) && (
              <section aria-labelledby={`dia-${d.key}`}>
                <Cabecalho id={`dia-${d.key}`} titulo={i ? d.titulo.replace(/^./, (l) => l.toUpperCase()) : itens.length ? "Ainda hoje" : "Hoje"} />
                {vem.length > 0 ? <Linhas itens={vem} saiu={false} /> : <p className="text-ink-soft">{soStreaming && d.items.length ? "Nenhum episódio com streaming no Brasil neste dia." : "Nenhum episódio neste dia."}</p>}
              </section>
            )}
            {saiu.length > 0 && (
              <section aria-labelledby="ja-saiu">
                <Cabecalho id="ja-saiu" titulo="Já saiu hoje" />
                <Linhas itens={saiu} saiu />
              </section>
            )}
          </div>
        );
      })}
    </>
  );
}

const Linhas = ({ itens, saiu }: { itens: AiringItem[]; saiu: boolean }) => (
  <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-8 xl:gap-x-12">
    {itens.map((it) => (
      <LinhaEpisodio key={`${it.anime.id}-${it.episode}`} item={it} saiu={saiu} />
    ))}
  </ul>
);

/** Faixa vermelha com o próximo episódio de hoje (ou o que está passando). */
function Proximo({ item: it, agora }: { item: AiringItem; agora: number }) {
  const passando = Date.parse(it.airingAt) <= agora;
  return (
    <Cena aria-label="Próximo episódio" className="cena--lado group flex items-center gap-4 p-4 sm:gap-7 sm:py-5.5 sm:pr-10 sm:pl-7">
      {it.anime.cover && <img src={it.anime.cover} alt="" decoding="async" className="aspect-[2/3] w-26 shrink-0 rounded-[14px] object-cover shadow-[0_12px_26px_rgb(0_0_0/.45)] sm:w-32" />}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] text-[#ffcfc4] sm:text-lg">{passando ? "Passando agora" : `Próximo episódio, em ${falta(it.airingAt, agora)}`}</p>
        <h2 className="my-1 font-display text-[1.45rem] leading-[1.12] font-bold text-balance sm:text-3xl xl:text-4xl">
          <Link to={it.anime.url} className="line-clamp-4 after:absolute after:inset-0 group-hover:underline">
            {it.anime.title}
          </Link>
        </h2>
        <p className="text-sm text-[#ffdcd2] sm:text-base">
          {nomeEpisodio(it)}
          <span className="sm:hidden">, às {airTime(it.airingAt)}</span>
        </p>
      </div>
      <time dateTime={it.airingAt} className="font-display text-5xl leading-none font-extrabold tracking-tighter tabular-nums max-sm:hidden xl:text-[64px]">
        {airTime(it.airingAt)}
      </time>
    </Cena>
  );
}
