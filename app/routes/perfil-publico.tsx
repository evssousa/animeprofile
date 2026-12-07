// Perfil público (/u/:username). Não lê a sessão (cacheável); "Editar perfil" só aparece no navegador do dono.
import { data, Link } from "react-router";
import { ImagePlus, Pencil } from "lucide-react";
import type { Route } from "./+types/perfil-publico";
import { useState } from "react";
import { useViewer } from "~/components/layout/UserMenu";
import { FaixaDono } from "~/components/perfil/FaixaDono";
import { CabecalhoPerfil } from "~/components/perfil/CabecalhoPerfil";
import { AnimesFavoritos, BlogRecente, Colecao } from "~/components/perfil/SecoesPerfil";
import { VitrineFigurinhas } from "~/components/perfil/VitrineFigurinhas";
import { listBlogPosts } from "~/server/blog/blog.server";
import { hasDatabase } from "~/server/db.server";
import { perfilPublico } from "~/server/perfil/perfil.server";

export async function loader({ params }: Route.LoaderArgs) {
  const username = params.username.toLowerCase();
  const perfil = hasDatabase() ? await perfilPublico(username) : null;
  if (!perfil) throw data("Perfil não encontrado", { status: 404 });
  const blog = await listBlogPosts({ authorSlug: perfil.username }, 1, 3).catch(() => ({ items: [], total: 0 }));
  return { perfil, posts: blog.items, totalPosts: blog.total };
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

export default function PerfilPublico({ loaderData }: Route.ComponentProps) {
  const { perfil: p, posts, totalPosts } = loaderData;
  const v = useViewer();
  const [comoVisitante, setComoVisitante] = useState(false);
  const souDono = v.fase === "pronto" && v.username?.toLowerCase() === p.username;
  const dono = souDono && !comoVisitante;
  const editar = dono ? (
    <Link to="/configuracoes" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold hover:bg-sunken">
      <Pencil className="size-4" aria-hidden /> Editar perfil
    </Link>
  ) : null;
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-4 pb-12 sm:pt-6">
      <CabecalhoPerfil
        p={p}
        totalPosts={totalPosts}
        acoesDono={editar}
        sobreCapa={
          dono && !p.capa ? (
            <Link to="/configuracoes" className="absolute right-3 bottom-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/55 px-3 text-[0.8rem] font-bold text-white backdrop-blur hover:bg-black/70">
              <ImagePlus className="size-4" aria-hidden /> Adicionar capa
            </Link>
          ) : null
        }
      />
      <FaixaDono p={p} comoVisitante={comoVisitante} onAlternar={() => setComoVisitante((c) => !c)} />
      <div className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="space-y-6">
          <VitrineFigurinhas itens={p.vitrine} />
          <Colecao figurinhas={p.figurinhas} dono={dono} />
          <BlogRecente posts={posts} total={totalPosts} username={p.username} dono={dono} />
        </div>
        <div className="space-y-6">
          <AnimesFavoritos animes={p.animes} />
        </div>
      </div>
    </div>
  );
}
