// Monta os blocos da barra lateral de cada página (docs/plano-sidebars.md). Consultas iguais para todo mundo passam por
// cache em memória de 5 a 10 min; a matéria aberta é tirada em JS depois (assim o cache serve todas as matérias).
import { SIDEBAR_PRESETS, type SideBlockData, type SideBlockSpec, type SidebarPage } from "~/lib/sidebar";
import { blogBestOfWeek, blogMostCommented, blogSidebar } from "./blog/blog.server";
import { cached } from "./cache.server";
import {
  mostRead,
  mostReadSince,
  relatedTags,
  trendingTags,
  type PostCard,
  type PostType,
} from "./content/posts.server";

const FIVE = 5 * 60_000;
const TEN = 10 * 60_000;

export type SidebarContext = {
  now: Date;
  /** Tipo da página (notícias, artigos) ou da matéria aberta. */
  type?: PostType;
  /** Matéria aberta: nunca aparece nas listas da lateral. */
  excludeId?: string;
  toc?: { id: string; text: string }[];
  categoryId?: string;
  tagId?: string;
};

const without = <T extends { id: string }>(items: T[], id?: string) => (id ? items.filter((i) => i.id !== id) : items);

async function build(spec: SideBlockSpec, ctx: SidebarContext): Promise<SideBlockData | null> {
  const limit = spec.limit ?? 5;
  const common = { key: spec.block, sticky: spec.sticky, mobile: spec.mobile };
  const typeKey = ctx.type ?? "todos";

  switch (spec.block) {
    case "destaque":
      return null; // o destaque pago é sorteado na rota
    case "indice":
      return ctx.toc && ctx.toc.length > 1 ? { ...common, kind: "toc", items: ctx.toc } : null;
    case "maisLidasMes": {
      const lidas = await cached(`lidas:${typeKey}`, FIVE, async () => {
        const month = await mostReadSince(30, limit + 1, ctx.type);
        return month.length >= 3 ? { month: true, items: month } : { month: false, items: await mostRead(limit + 1, ctx.type) };
      });
      const items = without(lidas.items, ctx.excludeId).slice(0, limit); // a mais: a matéria aberta sai da lista
      if (!items.length) return null;
      const word = ctx.type === "article" ? "lidos" : "lidas";
      return { ...common, kind: "posts", title: lidas.month ? `Mais ${word} do mês` : `Mais ${word}`, items };
    }
    case "assuntos": {
      const items = await cached("assuntos", FIVE, () => trendingTags(limit));
      return items.length ? { ...common, kind: "tags", title: "Assuntos do momento", items, hrefBase: "/tag/" } : null;
    }
    case "assuntosRelacionados": {
      if (!ctx.categoryId && !ctx.tagId) return null;
      const items = await cached(`relacionados:${ctx.categoryId ?? ""}:${ctx.tagId ?? ""}`, TEN, () =>
        relatedTags(ctx.categoryId ? { categoryId: ctx.categoryId } : { tagId: ctx.tagId }, limit, ctx.tagId ?? ""),
      );
      return items.length ? { ...common, kind: "tags", title: ctx.categoryId ? "Assuntos em alta aqui" : "Assuntos relacionados", items, hrefBase: "/tag/" } : null;
    }
    case "blogDestaquesSemana": {
      const items = await cached("blog-semana", FIVE, () => blogBestOfWeek(limit));
      return items.length ? { ...common, kind: "blog", title: "Destaques da semana", items } : null;
    }
    case "blogMaisLidos": {
      const side = await cached("blog-sidebar", FIVE, () => blogSidebar());
      return side.mostRead.length ? { ...common, kind: "blog", title: "Mais lidos", items: side.mostRead.slice(0, limit) } : null;
    }
    case "blogMaisComentados": {
      const items = await cached("blog-comentados", FIVE, () => blogMostCommented(limit));
      return items.length ? { ...common, kind: "blog", title: "Mais comentados", items, meta: items.map((p) => (p.comments === 1 ? "1 comentário" : `${p.comments} comentários`)) } : null;
    }
    case "blogTags": {
      const side = await cached("blog-sidebar", FIVE, () => blogSidebar());
      return side.tags.length ? { ...common, kind: "tags", title: "Tags em alta", items: side.tags.slice(0, limit), hrefBase: "/blog/tag/" } : null;
    }
    case "blogAutores": {
      const side = await cached("blog-sidebar", FIVE, () => blogSidebar());
      return side.authors.length ? { ...common, kind: "authors", title: "Quem mais escreve", items: side.authors.slice(0, limit) } : null;
    }
  }
}

/** Blocos da página, na ordem do preset, sem os vazios. */
export async function loadSidebar(page: SidebarPage, ctx: SidebarContext): Promise<SideBlockData[]> {
  const blocks = await Promise.all(SIDEBAR_PRESETS[page].map((spec) => build(spec, ctx).catch((err) => {
    console.error(`[sidebar] bloco ${spec.block} falhou:`, (err as Error).message);
    return null;
  })));
  return blocks.filter((b): b is SideBlockData => b !== null);
}

export type { PostCard };
