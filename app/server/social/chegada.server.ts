// O que a janela de boas-vindas mostra: animes conhecidos para favoritar e pessoas para seguir (docs/plano-pessoas.md).
import { umPorObra } from "~/lib/franquia";
import { levelForXp } from "~/lib/nivel";
import { filtrarVisual, type Recurso } from "~/lib/loja/recursos";
import type { Relacao } from "~/lib/social/relacoes";
import { procurarAnimes } from "../anime/anime.server";
import { listaFavoritos } from "../anime/listas.server";
import { cached } from "../cache.server";
import { query } from "../db.server";
import { visuaisDe, type VisualConta } from "../loja/visual.server";
import type { Sugestao } from "~/lib/social/sugestoes";
import { recemChegados, sugestoesPara } from "./sugestoes.server";

export type AnimeParaEscolher = { id: number; titulo: string; capa: string | null };
export type PessoaDaChegada = { nome: string; username: string; foto: string | null; motivo: string; relacao: Relacao; visual: VisualConta | null };

export const ANIMES_NA_TELA = 15;
const PESSOAS_NA_TELA = 6;
const POR_LISTA = 40;

/** Os mais conhecidos do catálogo, um por obra (sem a 2ª, a 3ª temporada...). Iguais para todos. */
const conhecidos = () =>
  cached("boas-vindas:animes", 3600_000, async () => {
    const linhas = await query<{ anilist_id: number; title: string; cover_url: string }>(
      "SELECT anilist_id, title, cover_url FROM anime_catalog WHERE is_adult = 0 AND cover_url IS NOT NULL ORDER BY popularity DESC LIMIT 80",
    );
    return umPorObra(linhas, (l) => l.title, ANIMES_NA_TELA).map((l): AnimeParaEscolher => ({ id: Number(l.anilist_id), titulo: l.title, capa: l.cover_url }));
  });

export async function animesParaEscolher(userId: string): Promise<{ animes: AnimeParaEscolher[]; escolhidos: AnimeParaEscolher[] }> {
  const [animes, favoritos] = await Promise.all([conhecidos(), listaFavoritos(userId)]);
  return { animes, escolhidos: favoritos.map((f) => ({ id: f.id, titulo: f.titulo, capa: f.capa })) };
}

export async function procurarParaEscolher(q: string): Promise<AnimeParaEscolher[]> {
  if (q.length < 2) return [];
  return (await procurarAnimes(q, 1, ANIMES_NA_TELA)).items.map((a) => ({ id: a.id, titulo: a.title, capa: a.cover }));
}

/** Junta a moldura, a cor do nome e os emblemas de cada pessoa. */
async function comVisual(lista: Sugestao[], abertos?: ReadonlySet<Recurso>): Promise<PessoaDaChegada[]> {
  const visuais: Record<string, VisualConta | undefined> = abertos?.size && lista.length ? await visuaisDe([...new Set(lista.map((p) => p.id))]).catch(() => ({})) : {};
  return lista.map((p) => ({
    nome: p.nome, username: p.username, foto: p.foto ?? null, motivo: p.motivo,
    relacao: p.motivo === "Te segue" ? "te_segue" : "nenhuma",
    visual: visuais[p.id] ? filtrarVisual(visuais[p.id]!, abertos!) : null,
  }));
}

/** Quem combina e quem acabou de chegar, numa lista só e em outra ordem a cada pedido. */
async function sortear(eu: string): Promise<Sugestao[]> {
  const [combinam, chegaram] = await Promise.all([sugestoesPara(eu, POR_LISTA), recemChegados(eu)]);
  const jaTem = new Set(combinam.map((p) => p.id));
  const lista = [...combinam, ...chegaram.filter((p) => !jaTem.has(p.id))];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j]!, lista[i]!];
  }
  return lista.slice(0, POR_LISTA);
}

/** "Pessoas para conhecer" na página inicial. */
export const pessoasParaConhecer = async (eu: string, abertos?: ReadonlySet<Recurso>): Promise<PessoaDaChegada[]> => comVisual(await sortear(eu), abertos);

export type PessoaCompleta = PessoaDaChegada & { nivel: number; bio: string | null; capa: string | null; animes: { id: number; titulo: string; capa: string }[] };
const ANIMES_NO_CARTAO = 4;

/** A página Pessoas: as mesmas sugestões com o que o perfil já mostra a todos. */
export async function pessoasComDetalhes(eu: string, abertos?: ReadonlySet<Recurso>): Promise<PessoaCompleta[]> {
  const lista = await sortear(eu);
  if (!lista.length) return [];
  const ids = lista.map((p) => p.id);
  const [pessoas, perfis, favoritos] = await Promise.all([
    comVisual(lista, abertos),
    query<{ id: string; bio: string | null; cover_url: string | null; level: number | null; xp: number | null }>("SELECT p.id, p.bio, p.cover_url, w.level, w.xp FROM profiles p LEFT JOIN wallets w ON w.user_id = p.id WHERE p.id IN (?)", [ids]),
    query<{ user_id: string; anime_id: number; title: string; cover_image: string }>("SELECT user_id, anime_id, title, cover_image FROM anime_favorites WHERE user_id IN (?) AND cover_image IS NOT NULL ORDER BY pinned_position IS NULL, pinned_position, created_at DESC", [ids]),
  ]);
  const perfil = new Map(perfis.map((p) => [p.id, p]));
  return pessoas.map((p, i) => {
    const d = perfil.get(ids[i]!);
    return {
      ...p,
      nivel: d?.level ? Number(d.level) : levelForXp(Number(d?.xp ?? 0)),
      bio: d?.bio?.trim() || null,
      capa: d?.cover_url ?? null,
      animes: favoritos.filter((f) => f.user_id === ids[i]).slice(0, ANIMES_NO_CARTAO).map((f) => ({ id: Number(f.anime_id), titulo: f.title, capa: f.cover_image })),
    };
  });
}

/** Até 6: quem combina primeiro, com até 2 lugares para quem acabou de chegar. */
export async function pessoasDaChegada(eu: string, abertos?: ReadonlySet<Recurso>): Promise<PessoaDaChegada[]> {
  const [combinam, novos] = await Promise.all([sugestoesPara(eu), recemChegados(eu)]);
  const jaTem = new Set(combinam.slice(0, PESSOAS_NA_TELA - 2).map((p) => p.id));
  const chegaram = novos.filter((p) => !jaTem.has(p.id)).slice(0, 2);
  const doisNovos = new Set(chegaram.map((p) => p.id));
  const lista = [...combinam.filter((p) => !doisNovos.has(p.id)).slice(0, PESSOAS_NA_TELA - chegaram.length), ...chegaram];
  return comVisual(lista, abertos);
}
