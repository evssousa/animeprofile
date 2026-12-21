// DO SITE: lê a matéria do banco do animeprofile e monta a EntradaSocial; escolhe o modelo de arte.
import { json } from "~/server/db.server";
import { htmlParaBlocos } from "./blocos.server";
import { SOCIAL } from "./config";
import { extrairPontos } from "./core/pontos";
import { query } from "./db";
import { versaoGrande } from "./render/imagem.server";
import type { EntradaSocial, LinhaSemana, Modelo, Oferta } from "./tipos";

/** Dados extras das compilações do módulo (o animeprofile não tem nenhuma; o tipo fica para o núcleo ser igual). */
export interface DicaSocial {
  semana?: { titulo: string; periodo: string; total: number; dias: LinhaSemana[] };
  ofertas?: { dia: string; total: number; itens: Oferta[] };
}

interface LinhaPost {
  uuid: string;
  post_type: string;
  slug: string;
  status: string;
  title: string;
  excerpt: string | null;
  focus_keyword: string | null;
  content_html: string;
  featured_image: string | null;
  anime: string | null;
  anime_status: string | null;
  start_date: string | null;
  studios: unknown;
  categoria: string | null;
}

/** Lê a matéria (`postId` = posts.num) e tudo o que os modelos usam. null se ela não existe. */
export async function lerEntrada(postId: number, dica?: DicaSocial): Promise<(EntradaSocial & { publicada: boolean }) | null> {
  const [p] = await query<LinhaPost>(
    `SELECT p.id AS uuid, p.post_type, p.slug, p.status, p.title, p.excerpt, p.focus_keyword, p.content_html, p.featured_image,
            a.title AS anime, a.status AS anime_status, DATE_FORMAT(a.start_date, '%Y-%m-%d') AS start_date, a.studios,
            (SELECT c.name FROM post_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.post_id = p.id ORDER BY c.name LIMIT 1) AS categoria
       FROM posts p LEFT JOIN anime_catalog a ON a.anilist_id = p.anilist_id WHERE p.num = ?`,
    [postId],
  );
  if (!p) return null;
  const tags = await query<{ name: string }>("SELECT t.name FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = ? ORDER BY t.name LIMIT 12", [p.uuid]);
  const corpo = htmlParaBlocos(p.content_html);
  // Data de estreia só de anime que ainda não estreou: dos outros, seria uma data antiga no meio da notícia.
  const estreia = p.anime_status === "NOT_YET_RELEASED" ? p.start_date : null;
  return {
    publicada: p.status === "published",
    postId,
    section: p.post_type === "article" ? "artigos" : "noticias",
    slug: p.slug,
    titulo: p.title,
    excerpt: p.excerpt ?? "",
    metaDescription: null,
    focusKeyword: p.focus_keyword,
    tags: tags.map((t) => t.name),
    plataformas: [],
    tag: p.categoria,
    // Artes usam a cópia grande da capa quando existe (o site continua com a de 1280).
    capa: p.featured_image ? { src: (await versaoGrande(p.featured_image)) ?? p.featured_image, credito: null } : null,
    corpo,
    jogoNome: p.anime,
    estudios: json<string[]>(p.studios, []).filter((x) => typeof x === "string"),
    lancamento: estreia ? `${estreia.slice(8, 10)}/${estreia.slice(5, 7)}` : null,
    lancamentoIso: estreia,
    semana: dica?.semana,
    ofertas: dica?.ofertas,
  };
}

/** Artigo com 3 ou mais pontos vira carrossel; o resto, a arte de notícia. */
export function escolherModelo(e: EntradaSocial): Modelo {
  return e.section === "artigos" && extrairPontos(e.corpo).length >= 3 ? "C-artigo" : "N";
}

export const modeloAtivo = (m: Modelo, ligados: Record<string, boolean>) => ligados[m === "N" ? "N" : m.startsWith("C") ? "C" : m.startsWith("P") ? "P" : "S"] !== false;

export const urlDaMateria = (e: Pick<EntradaSocial, "section" | "slug">) => `${SOCIAL.baseUrl}/${e.section}/${e.slug}`;

/** Número da matéria (posts.num) a partir do id do site. */
export async function numeroDoPost(uuid: string): Promise<number | null> {
  const [r] = await query<{ num: number }>("SELECT num FROM posts WHERE id = ?", [uuid]);
  return r ? Number(r.num) : null;
}
