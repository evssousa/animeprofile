// Perfil público (/u/:username). Não lê a sessão (cacheável); "Editar perfil" só aparece no navegador do dono.
import { data, Link } from "react-router";
import { Album, ImagePlus, LayoutGrid, Pencil, PenSquare, Sofa } from "lucide-react";
import type { Route } from "./+types/perfil-publico";
import { useState } from "react";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { ChipRelacao } from "~/components/social/ChipRelacao";
import { JanelaSeguidores } from "~/components/social/JanelaSeguidores";
import { MenuPerfilMais } from "~/components/social/MenuPerfilMais";
import { useRelacao } from "~/components/social/use-relacao";
import { Rosto } from "~/components/mundo/social/apoio";
import type { AbaLista, EstadoRelacao } from "~/server/social/seguir.server";
import { useSistemas, useViewer } from "~/components/layout/UserMenu";
import { BarraXp } from "~/components/perfil/BarraXp";
import { AbasPerfil, type Aba } from "~/components/perfil/AbasPerfil";
import { FaixaDono } from "~/components/perfil/FaixaDono";
import { CabecalhoPerfil } from "~/components/perfil/CabecalhoPerfil";
import { AlbunsResumo, AnimesFavoritos, BlogRecente, Colecao, SobreMim } from "~/components/perfil/SecoesPerfil";
import { VitrineFigurinhas } from "~/components/perfil/VitrineFigurinhas";
import { listBlogPosts } from "~/server/blog/blog.server";
import { hasDatabase } from "~/server/db.server";
import { perfilPublico } from "~/server/perfil/perfil.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { filtrarVisual } from "~/lib/loja/recursos";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { visuaisDe } from "~/server/loja/visual.server";
import { PAGINA } from "~/lib/layout";
import { EfeitoVisita } from "~/components/visual/EfeitoVisita";
import { AbaQuarto, CartaoQuartoNoPerfil } from "~/components/mundo/social/QuartoPerfil";
import { maisQuartos, quartoNoPerfil } from "~/server/mundo/social.server";
import { NakamasPerfil } from "~/components/mundo/social/NakamasPerfil";
import { nakamasDoPerfil } from "~/server/mundo/nakamas.server";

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
  const nakamas = hasDatabase() ? await nakamasDoPerfil(perfil.id).catch(() => []) : [];
  return { perfil, posts: blog.items, totalPosts: blog.total, visual, quarto, maisQuartos: maisQ, nakamas };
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

/** "Seguida por Ana, Beto e mais 2 que você conhece". */
function EmComum({ e }: { e: EstadoRelacao["emComum"] }) {
  if (e.total < 1) return null;
  const [a, b] = e.nomes;
  const resto = e.total - (b ? 2 : 1);
  return (
    <p className="mt-2 flex items-center justify-center gap-2 text-[0.8rem] text-ink-soft lg:justify-start">
      <span className="flex shrink-0 -space-x-1.5" aria-hidden>
        {e.nomes.map((n, i) => <Rosto key={i} url={n.retrato} nome={n.nome} tamanho="size-5" />)}
      </span>
      <span>
        Quem você segue e segue este perfil: <strong className="text-ink">{a.nome}</strong>
        {b && <>{resto > 0 ? ", " : " e "}<strong className="text-ink">{b.nome}</strong></>}
        {resto > 0 && <> e mais {resto}</>}
      </span>
    </p>
  );
}

type ChaveAba = "visao" | "quarto" | "album" | "blog";

export default function PerfilPublico({ loaderData }: Route.ComponentProps) {
  const { perfil: p, posts, totalPosts, visual, quarto, maisQuartos: mais, nakamas } = loaderData;
  const v = useViewer();
  const [comoVisitante, setComoVisitante] = useState(false);
  const [abaEscolhida, setAba] = useState<ChaveAba>("visao");
  // Cada aba pertence a um sistema (Figurinhas, Blog); fechado, a aba e as seções somem (ver docs/plano-sistemas-interruptores.md).
  const sistema = useSistemas();
  const temFig = sistema("figurinhas").visivel;
  const temBlog = sistema("blog").visivel;
  const temQuarto = sistema("quarto").visivel && quarto !== null;
  const abas: Aba<ChaveAba>[] = [
    { chave: "visao", rotulo: "Visão geral", icone: LayoutGrid },
    ...(temQuarto ? [{ chave: "quarto" as const, rotulo: "Quarto Otaku", icone: Sofa }] : []),
    ...(temFig ? [{ chave: "album" as const, rotulo: "Álbum", icone: Album }] : []),
    ...(temBlog ? [{ chave: "blog" as const, rotulo: "Blog", icone: PenSquare }] : []),
  ];
  const aba: ChaveAba = abas.some((a) => a.chave === abaEscolhida) ? abaEscolhida : "visao";
  const souDono = v.fase === "pronto" && v.username?.toLowerCase() === p.username;
  const dono = souDono && !comoVisitante;
  // Seguir e amigos: tudo no navegador; com o sistema fechado os números seguem como texto.
  const social = sistema("amigos").visivel;
  const vinculo = useRelacao(social && v.fase !== "carregando" && !souDono ? p.username : null);
  const [lista, setLista] = useState<AbaLista | null>(null);
  const vivo = vinculo.estado; // contagens frescas depois de seguir
  const comBotao = social && !souDono && v.fase !== "carregando";
  const editar = dono ? (
    <Link to="/configuracoes" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold hover:bg-sunken">
      <Pencil className="size-4" aria-hidden /> Editar perfil
    </Link>
  ) : null;
  return (
    <div className={PAGINA}>
      {visual?.visita && <EfeitoVisita key={p.username} chave={visual.visita.chave} />}
      <CabecalhoPerfil
        p={vivo ? { ...p, seguidores: vivo.seguidores, seguindo: vivo.seguindo } : p}
        visual={visual}
        totalPosts={totalPosts}
        figurinhas={temFig}
        blog={temBlog}
        acoesDono={editar}
        acoesVisitante={comBotao ? (<><BotaoSeguir v={vinculo} username={p.username} nome={p.nome} /><MenuPerfilMais v={vinculo} username={p.username} /></>) : null}
        chipRelacao={comBotao && vinculo.relacao === "te_segue" ? <ChipRelacao relacao="te_segue" className="lg:drop-shadow-none" /> : null}
        emComum={comBotao && vivo ? <EmComum e={vivo.emComum} /> : null}
        aoVerLista={social ? setLista : undefined}
        barraXp={dono ? <BarraXp username={p.username} /> : null}
        sobreCapa={
          dono && !p.capa ? (
            <Link to="/configuracoes" className="absolute right-3 bottom-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/55 px-3 text-[0.8rem] font-bold text-white backdrop-blur hover:bg-black/70">
              <ImagePlus className="size-4" aria-hidden /> Adicionar capa
            </Link>
          ) : null
        }
      />
      {lista && <JanelaSeguidores username={p.username} nome={p.nome} abaInicial={lista} logado={v.fase === "pronto"} onFechar={() => setLista(null)} />}
      <FaixaDono p={p} visual={visual} comoVisitante={comoVisitante} onAlternar={() => setComoVisitante((c) => !c)} />
      {abas.length > 1 && <AbasPerfil abas={abas} ativa={aba} onMudar={setAba} />}
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`} tabIndex={0} className={`focus-visible:outline-none ${abas.length <= 1 && !souDono ? "mt-6" : ""}`}>
        {aba === "visao" && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <AnimesFavoritos animes={p.animes} nome={p.nome} dono={dono} gerenciar={sistema("animes-listas").visivel} />
              <SobreMim html={p.sobreHtml} local={p.local} desde={p.desde} aniversario={p.aniversario} genero={p.genero} />
              {temFig && <VitrineFigurinhas itens={p.vitrine} verTudo={() => setAba("album")} />}
            </div>
            {(temFig || temBlog || temQuarto) && (
              <div className="space-y-6">
                {temQuarto && quarto && <CartaoQuartoNoPerfil q={quarto} nome={p.nome} username={p.username} dono={dono} />}
                {temQuarto && <NakamasPerfil nakamas={nakamas} retratoDono={p.avatar} nomeDono={p.nome} dono={dono} />}
                {temFig && <AlbunsResumo figurinhas={p.figurinhas} vitrine={p.vitrine} dono={dono} verTudo={() => setAba("album")} />}
                {temBlog && <BlogRecente posts={posts} total={totalPosts} username={p.username} dono={dono} resumo verTudo={() => setAba("blog")} />}
              </div>
            )}
          </div>
        )}
        {aba === "quarto" && quarto && <AbaQuarto q={quarto} nome={p.nome} username={p.username} dono={dono} mais={mais} />}
        {aba === "album" && (
          <div className="space-y-6">
            <VitrineFigurinhas itens={p.vitrine} />
            <Colecao figurinhas={p.figurinhas} dono={dono} />
          </div>
        )}
        {aba === "blog" && <BlogRecente posts={posts} total={totalPosts} username={p.username} dono={dono} />}
      </div>
    </div>
  );
}
