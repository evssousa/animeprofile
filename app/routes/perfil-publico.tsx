// Perfil público (/u/:username). O loader não lê a sessão (cacheável): o que é do dono ou de quem visita nasce no navegador.
// Visual do protótipo aprovado em 2026-12-25 (docs/design.md, "Perfil").
import { lazy, Suspense, useState } from "react";
import { data, Link } from "react-router";
import { Eye, ImagePlus, MessageCircle, Pencil } from "lucide-react";
import type { Route } from "./+types/perfil-publico";
import { useSistemas, useViewer } from "~/components/layout/UserMenu";
import { Rosto } from "~/components/mundo/social/apoio";
import { AbaQuarto, CartaoQuartoNoPerfil } from "~/components/mundo/social/QuartoPerfil";
import { FaixaFim } from "~/components/news/FaixaFim";
import { AbaAlbuns } from "~/components/perfil/AbaAlbuns";
import { AbasPerfil, type Aba } from "~/components/perfil/AbasPerfil";
import { BotaoCompartilhar } from "~/components/perfil/BotaoCompartilhar";
import { ACAO, ACAO_REDONDA, CabecalhoPerfil } from "~/components/perfil/CabecalhoPerfil";
import { CartaoCompartilhar } from "~/components/perfil/CartaoCompartilhar";
import { ColunaPerfil } from "~/components/perfil/ColunaPerfil";
import { AvisoVisitante, CartaoDono, PassosPerfil } from "~/components/perfil/FaixaDono";
import { AcabouDeChegar, BlogRecente, ConviteTop5, Favoritos, FavoritosEmGrade, FigurinhasDestaque, PrimeiroPacote, separarAnimes, Top5 } from "~/components/perfil/SecoesPerfil";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { ChipRelacao } from "~/components/social/ChipRelacao";
import { JanelaSeguidores } from "~/components/social/JanelaSeguidores";
import { MenuPerfilMais } from "~/components/social/MenuPerfilMais";
import { useRelacao } from "~/components/social/use-relacao";
import { EfeitoVisita } from "~/components/visual/EfeitoVisita";
import { PAGINA } from "~/lib/layout";
import { filtrarVisual } from "~/lib/loja/recursos";
import { listBlogPosts } from "~/server/blog/blog.server";
import { hasDatabase } from "~/server/db.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { visuaisDe } from "~/server/loja/visual.server";
import { nakamasDoPerfil } from "~/server/mundo/nakamas.server";
import { maisQuartos, quartoNoPerfil } from "~/server/mundo/social.server";
import { conquistasDoPerfil, gostoDoPerfil } from "~/server/perfil/conquistas.server";
import { perfilPublico } from "~/server/perfil/perfil.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import type { AbaLista, EstadoRelacao } from "~/server/social/seguir.server";

const CorpoDoBoneco = lazy(() => import("~/components/mundo/CorpoDoBoneco"));

export async function loader({ params, request }: Route.LoaderArgs) {
  await portaoSistema(request, "perfil");
  const username = params.username.toLowerCase();
  const perfil = hasDatabase() ? await perfilPublico(username) : null;
  if (!perfil) throw data("Perfil não encontrado", { status: 404 });
  const blog = await listBlogPosts({ authorSlug: perfil.username }, 1, 12).catch(() => ({ items: [], total: 0 }));
  // Visual da Loja: só os recursos abertos para quem pede (admin vê a prévia; a resposta dele é private, no-store).
  const abertos = hasDatabase() ? await recursosAbertos(request) : new Set<never>();
  const bruto = abertos.size ? ((await visuaisDe([perfil.id]).catch(() => null))?.[perfil.id] ?? null) : null;
  const visual = bruto ? filtrarVisual(bruto, abertos) : null;
  // Quarto Otaku: só dados públicos do dono (a página é cacheável); a aba e o cartão seguem o sistema no navegador.
  const [quarto, maisQ] = hasDatabase()
    ? await Promise.all([quartoNoPerfil(perfil.username).catch(() => null), maisQuartos(perfil.username, 4).catch(() => [])])
    : [null, []];
  // Uma parte que falhe some do perfil, sem derrubar a página.
  const [nakamas, conquistas, gosto] = hasDatabase()
    ? await Promise.all([nakamasDoPerfil(perfil.id).catch(() => []), conquistasDoPerfil(perfil.id).catch(() => []), gostoDoPerfil(perfil.id).catch(() => null)])
    : [[], [], null];
  return { perfil, posts: blog.items, totalPosts: blog.total, visual, quarto, maisQuartos: maisQ, nakamas, conquistas, gosto };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Perfil não encontrado | Anime Profile" }, { name: "robots", content: "noindex" }];
  return [
    { title: `${d.perfil.nome} (@${d.perfil.username}) | Anime Profile` },
    { name: "robots", content: "noindex, follow" },
    { property: "og:title", content: `${d.perfil.nome} no Anime Profile` },
    { name: "description", content: d.perfil.bio?.trim().slice(0, 150) || `Perfil de ${d.perfil.nome} no Anime Profile` },
    { property: "og:description", content: d.perfil.bio?.trim().slice(0, 150) || `Perfil de ${d.perfil.nome} no Anime Profile` },
    ...(d.perfil.avatar ? [{ property: "og:image", content: d.perfil.avatar }] : []),
  ];
}

/** "Beto, Lia e mais 2 que você segue". */
function EmComum({ e }: { e: EstadoRelacao["emComum"] }) {
  if (e.total < 1) return null;
  const [a, b] = e.nomes;
  const resto = e.total - (b ? 2 : 1);
  return (
    <p className="flex items-center gap-2 text-sm text-ink-soft max-[359px]:text-[0.8rem]">
      <span className="flex shrink-0 -space-x-2" aria-hidden>
        {e.nomes.map((n, i) => <Rosto key={i} url={n.retrato} nome={n.nome} tamanho="size-[26px]" className="border-2 border-paper" />)}
      </span>
      <span className="min-w-0">
        <b className="font-semibold text-ink">{a.nome.split(" ")[0]}</b>
        {b && <>{resto > 0 ? ", " : " e "}<b className="font-semibold text-ink">{b.nome.split(" ")[0]}</b></>}
        {resto > 0 && <> e mais {resto}</>} {e.total === 1 ? "também segue este perfil" : "que você segue"}
      </span>
    </p>
  );
}

type ChaveAba = "visao" | "quarto" | "album" | "blog";
const LADO_A_LADO = "grid grid-cols-1 gap-8.5 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]";

export default function PerfilPublico({ loaderData }: Route.ComponentProps) {
  const { perfil: p, posts, totalPosts, visual, quarto, maisQuartos: mais, nakamas, conquistas, gosto } = loaderData;
  const v = useViewer();
  const [comoVisitante, setComoVisitante] = useState(false);
  const [abaEscolhida, setAba] = useState<ChaveAba>("visao");
  const [lista, setLista] = useState<AbaLista | null>(null);
  const [cartao, setCartao] = useState(false);
  const [corpoNovo, setCorpoNovo] = useState<string | null>(null);
  // Cada aba pertence a um sistema; fechado, a aba e as seções somem (docs/plano-sistemas-interruptores.md).
  const sistema = useSistemas();
  const temFig = sistema("figurinhas").visivel;
  const temBlog = sistema("blog").visivel;
  const temQuarto = sistema("quarto").visivel && quarto !== null;
  const abas: Aba<ChaveAba>[] = [
    { chave: "visao", rotulo: "Visão geral" },
    ...(temQuarto ? [{ chave: "quarto" as const, rotulo: "Quarto" }] : []),
    ...(temFig ? [{ chave: "album" as const, rotulo: "Álbuns" }] : []),
    ...(temBlog ? [{ chave: "blog" as const, rotulo: "Blog" }] : []),
  ];
  const aba: ChaveAba = abas.some((a) => a.chave === abaEscolhida) ? abaEscolhida : "visao";
  const souDono = v.fase === "pronto" && v.username?.toLowerCase() === p.username;
  const dono = souDono && !comoVisitante;
  // Seguir e amigos: tudo no navegador; com o sistema fechado os números seguem como texto.
  const social = sistema("amigos").visivel;
  const vinculo = useRelacao(social && v.fase !== "carregando" && !souDono ? p.username : null);
  const vivo = vinculo.estado; // contagens frescas depois de seguir
  const comBotao = social && !souDono && v.fase !== "carregando";
  const comMensagem = comBotao && vinculo.logado && !vinculo.bloqueio && sistema("mensagens").visivel;
  const comCartao = dono && sistema("loja").visivel && sistema("p-cartao").visivel;
  const corpo = temQuarto ? (corpoNovo ?? quarto!.corpo) : null;
  /** Abre a aba e leva a tela até ela (vindo do topo ou de uma seção). */
  const irPara = (c: ChaveAba) => {
    setAba(c);
    requestAnimationFrame(() => document.getElementById("abas-perfil")?.scrollIntoView({ block: "start" }));
  };

  const { top, outros } = separarAnimes(p.animes);
  const semFig = p.figurinhas.total === 0;
  const novo = p.animes.length === 0 && (semFig || !temFig);
  // Ao lado do quarto: o Top 5 ou, sem ele, o que a pessoa já tem (ou o convite para o dono).
  const figAoLado = !top.length && !dono && !outros.length && temFig && p.vitrine.length > 0;
  const lado = top.length ? <Top5 top={top} dono={dono} />
    : dono ? (novo && temFig ? <PrimeiroPacote alto /> : <ConviteTop5 />)
    : outros.length ? <FavoritosEmGrade animes={outros} />
    : figAoLado ? <FigurinhasDestaque estreita itens={p.vitrine} aoVerAlbuns={() => irPara("album")} />
    : <AcabouDeChegar nome={p.nome.split(" ")[0]} boneco={quarto?.foto ? corpo : null} />;
  const resto = !top.length && !dono ? outros.slice(8) : outros;

  return (
    <>
    {visual?.visita && <EfeitoVisita key={p.username} chave={visual.visita.chave} />}
    <div data-cena className={`${PAGINA} max-lg:!pt-0`}>
      {souDono && comoVisitante && <AvisoVisitante onVoltar={() => setComoVisitante(false)} />}
      <CabecalhoPerfil
        p={vivo ? { ...p, seguidores: vivo.seguidores, seguindo: vivo.seguindo } : p}
        visual={visual}
        totalPosts={totalPosts}
        boneco={corpo}
        aoTocarBoneco={() => irPara("quarto")}
        figurinhas={temFig}
        blog={temBlog}
        chipRelacao={comBotao && vinculo.relacao === "te_segue" ? <ChipRelacao relacao="te_segue" /> : null}
        emComum={comBotao && vivo && vivo.emComum.total > 0 ? <EmComum e={vivo.emComum} /> : null}
        aoVerLista={social ? setLista : undefined}
        aoVerAlbuns={() => irPara("album")}
        sobreCapa={
          dono && !p.capa ? (
            <Link to="/configuracoes" className="absolute top-3 left-3 z-[2] inline-flex h-9 items-center gap-1.5 rounded-full bg-black/45 px-3.5 text-[0.82rem] font-semibold text-white hover:bg-black/65 lg:top-5 lg:left-5">
              <ImagePlus className="size-4" aria-hidden /> Adicionar capa
            </Link>
          ) : null
        }
        acoes={
          <>
            {comBotao && <BotaoSeguir largo v={vinculo} username={p.username} nome={p.nome} />}
            {comMensagem && (
              <Link to={`/mensagens/com/${p.username}`} aria-label="Mandar mensagem" title="Mensagem" className={`${ACAO_REDONDA} max-[359px]:hidden lg:flex lg:w-auto lg:gap-2 lg:px-5 lg:font-semibold lg:whitespace-nowrap`}>
                <MessageCircle className="size-[18px]" aria-hidden /> <span className="max-lg:hidden">Mensagem</span>
              </Link>
            )}
            {dono && (
              <>
                <Link to="/configuracoes" className={`${ACAO} max-lg:flex-1`}><Pencil className="size-[18px]" aria-hidden /> Editar perfil</Link>
                <button type="button" onClick={() => (setComoVisitante(true), window.scrollTo({ top: 0 }))} aria-label="Ver como visitante" title="Ver como visitante" className={ACAO_REDONDA}><Eye className="size-[18px]" aria-hidden /></button>
              </>
            )}
            <BotaoCompartilhar titulo={`${p.nome} no Anime Profile`} aoCartao={comCartao ? () => setCartao(true) : undefined} />
            {comBotao && <MenuPerfilMais v={vinculo} username={p.username} mensagem={comMensagem} />}
          </>
        }
      />
      {lista && <JanelaSeguidores username={p.username} nome={p.nome} abaInicial={lista} logado={v.fase === "pronto"} onFechar={() => setLista(null)} />}
      {comCartao && <CartaoCompartilhar aberto={cartao} onFechar={() => setCartao(false)} p={p} visual={visual} />}
      {/* Boneco salvo antes desta foto existir: o navegador do dono tira uma vez, em segundo plano. */}
      {souDono && temQuarto && !corpo && <Suspense fallback={null}><CorpoDoBoneco boneco={quarto!.boneco} onPronto={setCorpoNovo} /></Suspense>}
      <div className="mt-6 flex flex-col gap-6 lg:mt-7.5 lg:gap-7.5">
        {dono && <PassosPerfil p={p} comBoneco={temQuarto} />}
        {dono && <CartaoDono />}
        <div>
          {abas.length > 1 && <div id="abas-perfil" className="scroll-mt-20"><AbasPerfil abas={abas} ativa={aba} onMudar={setAba} className="mb-6 lg:mb-7.5" /></div>}
          <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`} tabIndex={0} className="focus-visible:outline-none">
            {aba === "visao" && (
              <div className="flex flex-col gap-8.5 lg:gap-13">
                {temQuarto && quarto ? (
                  <div className={`${LADO_A_LADO} lg:gap-7`}>
                    {!novo && lado}
                    <CartaoQuartoNoPerfil q={{ ...quarto, corpo }} nome={p.nome} username={p.username} dono={dono} aoAbrir={() => irPara("quarto")} />
                    {novo && lado}
                  </div>
                ) : (
                  <div className="lg:max-w-[680px]">{lado}</div>
                )}
                <Favoritos animes={resto} dono={dono} gerenciar={sistema("animes-listas").visivel} titulo={top.length || !dono ? "Outros favoritos" : "Animes favoritos"} />
                {temFig && !figAoLado && (p.vitrine.length > 0 ? <FigurinhasDestaque itens={p.vitrine} aoVerAlbuns={() => irPara("album")} /> : dono && !novo && <PrimeiroPacote />)}
                {temBlog && <BlogRecente resumo posts={posts} total={totalPosts} username={p.username} dono={dono} verTudo={() => irPara("blog")} />}
                <ColunaPerfil key={p.username} p={p} conquistas={conquistas} gosto={gosto} nakamas={temQuarto ? nakamas : null} retratoDono={quarto?.retrato ?? p.avatar} dono={dono} visitanteComConta={v.fase === "pronto" && !souDono} />
              </div>
            )}
            {aba === "quarto" && quarto && <AbaQuarto q={{ ...quarto, corpo }} nome={p.nome} username={p.username} dono={dono} mais={mais} />}
            {aba === "album" && <AbaAlbuns figurinhas={p.figurinhas} dono={dono} />}
            {aba === "blog" && <BlogRecente posts={posts} total={totalPosts} username={p.username} dono={dono} />}
          </div>
        </div>
        {!(dono && novo) && <div className="mt-4 lg:mt-6"><FaixaFim titulo="Monte o seu perfil também" texto="Crie a conta e ganhe um quarto, um boneco e figurinhas grátis para começar." /></div>}
      </div>
    </div>
    </>
  );
}
