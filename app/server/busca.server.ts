// Busca do site (/busca): matérias, animes, álbuns de figurinhas e pessoas. Só do banco, nunca do AniList.
import type { AlbumCard } from "~/lib/stickers";
import { maisParecido, simples } from "~/lib/parecido";
import { type AnimeAchado, nomesDeAnimes, procurarAnimes, trendingAnimes } from "./anime/anime.server";
import { cached } from "./cache.server";
import { contarBusca, listPosts, mostReadSince, trendingTags } from "./content/posts.server";
import { buscarPessoas } from "./perfil/busca.server";
import { sistemasPublicos } from "./sistemas/sistemas.server";
import { listAlbums } from "./stickers/stickers.server";

export const ABAS = ["noticias", "artigos", "animes", "albuns", "pessoas"] as const;
export type Aba = "tudo" | (typeof ABAS)[number];
export const lerAba = (v: string | null): Aba => ABAS.find((a) => a === v) ?? "tudo";

const POR_PAGINA = 24;
const NA_ABA_TUDO = { materias: 8, animes: 6, albuns: 3, pessoas: 5 };
const MAX_PESSOAS = 48;

/** Álbum cujo nome tem todas as palavras, ou que é do anime em destaque. */
async function procurarAlbuns(q: string, animeId?: number): Promise<AlbumCard[]> {
  if (!(await sistemasPublicos()).includes("figurinhas")) return [];
  const palavras = simples(q).split(" ").filter(Boolean);
  if (!palavras.length) return [];
  const albuns = await cached("busca:albuns", 60_000, () => listAlbums());
  return albuns.filter((a) => (animeId != null && a.anilistId === animeId) || palavras.every((p) => simples(a.name).includes(p)));
}

/** O anime que a pessoa quase certamente procura: o nome dele começa pelo que ela digitou. */
export function escolherDestaque(q: string, animes: AnimeAchado[]): AnimeAchado | null {
  const alvo = simples(q);
  if (alvo.length < 3) return null;
  return animes.find((a) => [a.title, a.titleEnglish].some((t) => t && `${simples(t)} `.startsWith(`${alvo} `))) ?? null;
}

export async function buscar(q: string, aba: Aba, pagina: number) {
  const materias = aba === "noticias" || aba === "artigos" ? { page: pagina, n: POR_PAGINA } : { page: 1, n: NA_ABA_TUDO.materias };
  const tipo = aba === "noticias" ? ("news" as const) : aba === "artigos" ? ("article" as const) : undefined;
  const [porTipo, posts, animes, pessoas] = await Promise.all([
    contarBusca(q),
    aba === "tudo" || tipo ? listPosts({ search: q, type: tipo, patrocinadas: "incluir" }, materias.page, materias.n) : null,
    procurarAnimes(q, aba === "animes" ? pagina : 1, aba === "animes" ? POR_PAGINA : NA_ABA_TUDO.animes + 1),
    buscarPessoas(q, MAX_PESSOAS).catch(() => []),
  ]);
  const destaque = aba === "tudo" ? escolherDestaque(q, animes.items) : null;
  const albuns = await procurarAlbuns(q, destaque?.id);
  const total = { noticias: porTipo.news, artigos: porTipo.article, animes: animes.total, albuns: albuns.length, pessoas: pessoas.length };
  const lista = aba === "animes" ? animes : tipo ? posts : null;
  return {
    total,
    destaque,
    albumDoDestaque: destaque ? (albuns.find((a) => a.anilistId === destaque.id || simples(a.name) === simples(destaque.title)) ?? null) : null,
    posts: posts?.items ?? [],
    animes: aba === "animes" ? animes.items : aba === "tudo" ? animes.items.filter((a) => a.id !== destaque?.id).slice(0, NA_ABA_TUDO.animes) : [],
    albuns: aba === "albuns" ? albuns : aba === "tudo" ? albuns.slice(0, NA_ABA_TUDO.albuns) : [],
    pessoas: aba === "pessoas" ? pessoas : aba === "tudo" ? pessoas.slice(0, NA_ABA_TUDO.pessoas) : [],
    pagina: lista?.page ?? 1,
    paginas: lista?.pages ?? 1,
  };
}
export type Resultado = Awaited<ReturnType<typeof buscar>>;

/** Nome certo para uma busca que não achou nada ("one peice" → "ONE PIECE"). */
export async function quisDizer(q: string): Promise<string | null> {
  const nomes = await cached("busca:nomes", 30 * 60_000, () => nomesDeAnimes(4000));
  return maisParecido(q, nomes);
}

/** O que mostrar sem busca, ou quando ela não acha nada. */
export const descobrir = () =>
  cached("busca:descobrir", 5 * 60_000, async () => {
    const [emAlta, lidas, animes] = await Promise.all([trendingTags(10), mostReadSince(7, 6), trendingAnimes(6)]);
    return { emAlta: emAlta.map((t) => ({ nome: t.name, slug: t.slug })), lidas, animes };
  });
export type Descobrir = Awaited<ReturnType<typeof descobrir>>;
