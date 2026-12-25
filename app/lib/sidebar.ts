// Barras laterais: tipos e a tabela de blocos por página (valem no servidor e no navegador, sem nada de servidor).
import type { BlogCardData } from "~/lib/blog";
import type { PostCard } from "~/server/content/posts.server";

/** "há 3 h" fixo no servidor (sem diferença de hidratação): o texto vem calculado no loader. */
export type Labeled<T> = T & { ago: string };

export type SidebarPage = "materia" | "central" | "taxonomia" | "blog";

export type BlockKind =
  | "destaque" // só pago: entra na rota, não nos presets
  | "indice"
  | "maisLidasMes"
  | "assuntos"
  | "assuntosRelacionados"
  | "blogDestaquesSemana"
  | "blogMaisLidos"
  | "blogMaisComentados"
  | "blogTags"
  | "blogAutores";

export type SideBlockSpec = { block: BlockKind; limit?: number; sticky?: boolean; mobile?: "show" | "hide" };

/** Os blocos de cada página, na ordem. Bloco sem itens some (nunca aparece "sem dados ainda"). */
export const SIDEBAR_PRESETS: Record<SidebarPage, SideBlockSpec[]> = {
  // No celular a lateral mostra no máximo 2 blocos (docs/plano-navegacao-celular.md, I7): os demais ficam só a partir de `lg`.
  // Lateral curta e sem miniaturas repetidas: o índice e as mais lidas acompanham a leitura.
  materia: [
    { block: "indice", sticky: true, mobile: "hide" },
    { block: "maisLidasMes", limit: 5, sticky: true, mobile: "hide" },
  ],
  central: [
    { block: "maisLidasMes", limit: 5, sticky: true },
    { block: "assuntos", limit: 12, sticky: true },
  ],
  taxonomia: [
    { block: "maisLidasMes", limit: 5, sticky: true },
    { block: "assuntosRelacionados", limit: 12, sticky: true },
  ],
  blog: [
    { block: "blogDestaquesSemana", limit: 5 },
    { block: "blogMaisLidos", limit: 5 },
    { block: "blogMaisComentados", limit: 5, mobile: "hide" },
    { block: "blogTags", limit: 12, mobile: "hide" },
    { block: "blogAutores", limit: 5, mobile: "hide" },
  ],
};

export type SideLink = { to: string; text: string };

type Common = { key: BlockKind; sticky?: boolean; mobile?: "show" | "hide" };

export type SideBlockData = Common &
  (
    | { kind: "publi"; post: PostCard }
    | { kind: "posts"; title: string; items: PostCard[] }
    | { kind: "toc"; items: { id: string; text: string }[] }
    | { kind: "tags"; title: string; items: { name: string; slug: string }[]; hrefBase: string }
    | { kind: "blog"; title: string; items: BlogCardData[]; more?: SideLink; meta?: string[] }
    | { kind: "authors"; title: string; items: { name: string; slug: string; avatarUrl: string | null; total: number }[] }
  );
