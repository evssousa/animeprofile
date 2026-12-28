// Uma publicação do Feed (/feed/post/:id) com as respostas, que são os mesmos comentários das matérias. Fora do Google (texto curto).
import { useEffect, useState } from "react";
import { data, Link, useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import type { Route } from "./+types/feed-post";
import { Comentarios } from "~/components/comentarios/Comentarios";
import { Publicacao } from "~/components/feed/Publicacao";
import { lerFeed, useFeed } from "~/components/feed/usar-feed";
import { publicacaoUrl, tituloDaPublicacao, type Publicacao as P } from "~/lib/feed";
import { timeAgo } from "~/lib/format";
import { PAGINA } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { useMarcador } from "~/lib/use-marcador";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { publicacaoPorId } from "~/server/feed/feed.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export async function loader({ request, params }: Route.LoaderArgs) {
  await portaoSistema(request, "feed");
  const abertos = await recursosAbertos(request);
  const item = /^[0-9a-f-]{36}$/i.test(params.id) ? await publicacaoPorId(params.id, { abertos }) : null;
  if (!item) throw data(null, { status: 404 });
  const lista = await comentariosDaMateria(item.id, abertos);
  const agora = new Date();
  const com = <T extends { criadoEm: string }>(c: T) => ({ ...c, ago: timeAgo(c.criadoEm, agora) });
  return { item, agora: agora.getTime(), lista: { total: lista.total, raizes: lista.raizes.map((r) => ({ ...com(r), respostas: r.respostas.map(com) })) } };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Publicação não encontrada | Anime Profile" }, { name: "robots", content: "noindex" }];
  const p = d.item;
  return seo({
    title: `${p.autor.nome} no Feed: ${tituloDaPublicacao(p)}`,
    description: p.pergunta ? `Resposta à pergunta “${p.pergunta}”` : "Publicação da comunidade do Anime Profile.",
    path: publicacaoUrl(p.id),
    image: p.fotos[0]?.url ?? (p.peca?.tipo === "quarto" ? p.peca.imagem : null),
    noindex: true,
  });
}

const SEM_QUADROS = { itens: [], dados: [], minha: null };
export default function FeedPost({ loaderData: d }: Route.ComponentProps) {
  return <Conteudo key={d.item.id} {...d} />;
}

function Conteudo({ item, agora, lista }: { item: P; agora: number; lista: Route.ComponentProps["loaderData"]["lista"] }) {
  const { logado } = useMarcador();
  const navegar = useNavigate();
  const [inicial] = useState({ itens: [item], mais: false, pergunta: null, momentos: SEM_QUADROS });
  const f = useFeed(inicial, { visao: "tudo", anime: null }, logado, lerUma(item.id));
  const p = f.itens[0];
  useEffect(() => {
    if (!p && f.fase === "pronto") navegar("/feed", { replace: true });
  }, [p, f.fase, navegar]);
  const url = publicacaoUrl(item.id);
  return (
    <div className={PAGINA}>
      <div className="mx-auto max-w-3xl">
        <Link to="/feed" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:underline"><ArrowLeft className="size-4" aria-hidden /> Voltar ao Feed</Link>
        <h1 className="sr-only">Publicação de {item.autor.nome}</h1>
        {p && <div className="mt-2"><Publicacao p={p} agora={agora} acoes={f.acoes} voltar={url} naPagina /></div>}
        {p && <Comentarios lista={lista} postId={item.id} url={url} nome={["resposta", "respostas"]} />}
      </div>
    </div>
  );
}

/** A versão de quem está logado desta publicação só (bloqueio = some da tela). */
const lerUma = (id: string) => async () => {
  const j = await lerFeed({ post: id });
  return j.ok && j.item ? { ...j, itens: [j.item], mais: false } : j.erro === "Publicação não encontrada." ? { ok: true, itens: [], mais: false, eu: null } : j;
};
