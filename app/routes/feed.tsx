// Feed da comunidade (/feed, docs/plano-feed.md). O HTML é igual para todos e cabe no cache; o que é de cada um chega por /api/feed.
// Filtros no endereço: ?ver=seguindo, ?ver=pergunta e ?anime=<id>.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { MessagesSquare } from "lucide-react";
import type { Route } from "./+types/feed";
import { BOTAO_MARCA } from "~/components/base";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { CaixaPublicar } from "~/components/feed/CaixaPublicar";
import { BOTAO_CLARO, Publicacao } from "~/components/feed/Publicacao";
import { LateralFeed, ParaComemorar, Pergunta } from "~/components/feed/Quadros";
import { useFeed } from "~/components/feed/usar-feed";
import { useViewer } from "~/components/layout/UserMenu";
import { LinhaFiltros } from "~/components/news/Listas";
import { PageHeader } from "~/components/PageHeader";
import { visaoDe } from "~/lib/feed";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { useMarcador } from "~/lib/use-marcador";
import { animePorId, animesNoPapo, listarFeed } from "~/server/feed/feed.server";
import { momentos } from "~/server/feed/momentos.server";
import { perguntaDoDia } from "~/server/feed/pergunta.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

/** Com menos que isto a página fica fora do Google (quase vazia). */
const MINIMO_GOOGLE = 5;

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "feed");
  const sp = new URL(request.url).searchParams;
  const visao = visaoDe(sp.get("ver"));
  const n = Number(sp.get("anime"));
  const anime = Number.isSafeInteger(n) && n > 0 ? await animePorId(n) : null;
  const [lista, pergunta, comemorar, animes] = await Promise.all([
    listarFeed({ visao, anime: anime?.id, abertos: await recursosAbertos(request) }), perguntaDoDia(), momentos(), animesNoPapo(),
  ]);
  return { visao, anime, animes, agora: Date.now(), inicial: { ...lista, pergunta, momentos: comemorar } };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return seo({
    title: "Feed: o papo do dia sobre anime",
    description: "A pergunta de hoje, o que a comunidade está assistindo, figurinhas, quartos e conquistas. Leia sem conta e entre para participar.",
    path: "/feed",
    noindex: !d || d.visao !== "tudo" || Boolean(d.anime) || d.inicial.itens.length < MINIMO_GOOGLE,
  });
}

export default function Feed({ loaderData: d }: Route.ComponentProps) {
  const { logado } = useMarcador();
  const v = useViewer();
  const [agora, setAgora] = useState(d.agora);
  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const filtro = useMemo(() => ({ visao: d.visao, anime: d.anime?.id ?? null }), [d.visao, d.anime?.id]);
  const f = useFeed(d.inicial, filtro, logado);
  const nome = v.fase === "pronto" ? v.nome : "Você";
  const aqui = d.anime ? `/feed?anime=${d.anime.id}` : d.visao === "tudo" ? "/feed" : `/feed?ver=${d.visao}`;
  const esperando = f.fase === "carregando" && f.itens.length === 0;
  return (
    <>
      <PageHeader label="Feed da comunidade" title="O papo" destaque="do dia" intro="Conte o que está vendo, mostre sua coleção e responda à pergunta de hoje." />
      <div className={`${PAGINA_SEM_TOPO} grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]`}>
        <div className="grid min-w-0 grid-cols-1 gap-4.5">
          {f.pergunta && <Pergunta p={f.pergunta} eu={f.eu} logado={logado} onResponder={(texto, spoiler) => f.publicar({ texto, pergunta: "1", spoiler: spoiler ? "1" : null })} />}
          <CaixaPublicar eu={f.eu} nome={nome} avatar={v.fase === "pronto" ? (v.avatar ?? null) : null} logado={logado} onPublicar={f.publicar} />
          <LinhaFiltros parado rotulo="Filtrar o Feed" atual={aqui} aVista={3} fixos={[{ to: "/feed", nome: "Tudo" }, { to: "/feed?ver=seguindo", nome: "Quem eu sigo" }, { to: "/feed?ver=pergunta", nome: "Pergunta de hoje" }]} itens={d.anime ? [{ to: aqui, nome: d.anime.titulo }] : []} />
          {f.itens.map((p, i) => (
            <div key={p.id} className="contents">
              {i === 1 && d.visao === "tudo" && !d.anime && <ParaComemorar c={f.comemorar} logado={logado} onParabens={f.parabens} />}
              <Publicacao p={p} agora={agora} acoes={f.acoes} voltar={aqui} />
            </div>
          ))}
          {f.itens.length < 2 && d.visao === "tudo" && !d.anime && <ParaComemorar c={f.comemorar} logado={logado} onParabens={f.parabens} />}
          {esperando && <p role="status" className="rounded-3xl bg-sunken p-8 text-center text-ink-soft">Carregando…</p>}
          {f.fase === "erro" && (
            <p role="alert" className="flex flex-wrap items-center justify-center gap-3 rounded-3xl bg-sunken p-6">
              Não deu para carregar agora. <button type="button" onClick={f.denovo} className={BOTAO_CLARO}>Tentar de novo</button>
            </p>
          )}
          {f.itens.length === 0 && f.fase === "pronto" && <SemNada visao={d.visao} anime={d.anime?.titulo ?? null} logado={logado} />}
          {f.mais && <button type="button" disabled={f.fase === "carregando"} onClick={() => void f.verMais()} className={`${BOTAO_CLARO} mx-auto min-h-11 px-6`}>{f.fase === "carregando" ? "Carregando…" : "Ver mais publicações"}</button>}
        </div>
        <LateralFeed animes={d.animes} sugestoes={f.sugestoes} />
      </div>
    </>
  );
}

function SemNada({ visao, anime, logado }: { visao: string; anime: string | null; logado: boolean }) {
  const [titulo, texto] = anime
    ? [`Ninguém falou de ${anime} ainda`, "Toque em Anime na caixa de publicar e comece o assunto."]
    : visao === "seguindo"
      ? logado ? ["Nada de quem você segue por enquanto", "Siga mais gente para encher esta lista."] : ["Entre para ver quem você segue", "Esta lista junta as publicações das pessoas que você escolheu."]
      : visao === "pergunta" ? ["Ninguém respondeu hoje ainda", "A primeira resposta pode ser a sua."] : ["O Feed está começando", "Publique a primeira: um texto, uma foto, uma figurinha ou o seu quarto."];
  return (
    <section className="grid place-items-center gap-2 rounded-3xl border border-dashed border-line px-6 py-12 text-center">
      <MessagesSquare className="size-10 text-link" aria-hidden />
      <h2 className="font-display text-xl font-bold">{titulo}</h2>
      <p className="max-w-md text-ink-soft">{texto}</p>
      {visao === "seguindo" && !anime && <div className="mt-3">{logado ? <Link to="/quartos" className={BOTAO_MARCA}>Conhecer pessoas</Link> : <BotoesConta redirect="/feed?ver=seguindo" className={BOTAO_MARCA} />}</div>}
    </section>
  );
}
