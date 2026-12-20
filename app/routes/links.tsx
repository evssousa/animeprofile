// "Link na bio" do Instagram (/links): as matérias citadas nos posts e as mais recentes do site. noindex, fora do sitemap e dos menus.
import type { Route } from "./+types/links";
import { Link } from "react-router";
import { PageHeader } from "~/components/PageHeader";
import { PostHorizontal } from "~/components/posts";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { getPost, latestPosts, type PostCard } from "~/server/content/posts.server";
import { query } from "~/server/db.server";
import { SOCIAL } from "~/social/config";

const CITADAS = 12;
const RECENTES = 8;

/** Só o que o cartão usa (a matéria inteira não vai para a página). */
const cartao = (p: PostCard): PostCard => ({
  id: p.id, type: p.type, slug: p.slug, url: p.url, title: p.title, excerpt: p.excerpt, image: p.image, imageWidth: p.imageWidth,
  publishedAt: p.publishedAt, readingMinutes: p.readingMinutes, category: p.category, author: p.author, patrocinador: p.patrocinador,
});

export async function loader() {
  const slugs = await query<{ slug: string }>(
    `SELECT m.slug, MAX(s.published_at) AS em FROM social_posts s JOIN social_materias m ON m.id = s.post_id
      WHERE s.network = 'instagram' AND s.status = 'published' AND m.status = 'published' GROUP BY m.slug ORDER BY em DESC LIMIT ${CITADAS}`,
  ).catch(() => []); // sem a tabela ou sem post ainda: mostra só as recentes
  const citadas = (await Promise.all(slugs.map((s) => getPost(s.slug)))).filter((p) => p !== null).map(cartao);
  const recentes = await latestPosts({ excludeIds: citadas.map((p) => p.id) }, RECENTES);
  return { citadas, recentes };
}

export const meta = () => seo({ title: "Links", description: `Matérias citadas no Instagram do ${SOCIAL.site}.`, path: "/links", noindex: true });

const comUtm = (p: PostCard): PostCard => ({ ...p, url: `${p.url}?${SOCIAL.utm}` });

function Lista({ id, titulo, posts }: { id: string; titulo: string; posts: PostCard[] }) {
  if (!posts.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 font-display text-xl font-bold">{titulo}</h2>
      <div className="flex flex-col gap-3">
        {posts.map((p) => <PostHorizontal key={p.id} post={comUtm(p)} />)}
      </div>
    </section>
  );
}

export default function Links({ loaderData }: Route.ComponentProps) {
  const { citadas, recentes } = loaderData;
  return (
    <>
      <PageHeader label={`@${SOCIAL.handle}`} title="Veio do" destaque="Instagram?" intro="As matérias dos nossos posts e as novidades mais recentes do site.">
        <Link to={`/?${SOCIAL.utm}`} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-gradient-brand px-6 font-semibold shadow-glow hover:opacity-90">
          Ir para o site
        </Link>
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10`}>
        <Lista id="citadas" titulo="Citadas no Instagram" posts={citadas} />
        <Lista id="recentes" titulo="Últimas do site" posts={recentes} />
      </div>
    </>
  );
}
