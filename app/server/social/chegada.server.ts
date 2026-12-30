// O que a janela de boas-vindas mostra: animes conhecidos para favoritar e pessoas para seguir (docs/plano-pessoas.md).
import { umPorObra } from "~/lib/franquia";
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
const POR_LISTA = 12;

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
async function comVisual(lista: Sugestao[], abertos?: ReadonlySet<Recurso>, teSeguem: ReadonlySet<string> = new Set()): Promise<PessoaDaChegada[]> {
  const visuais: Record<string, VisualConta | undefined> = abertos?.size && lista.length ? await visuaisDe([...new Set(lista.map((p) => p.id))]).catch(() => ({})) : {};
  return lista.map((p) => ({
    nome: p.nome, username: p.username, foto: p.foto ?? null, motivo: p.motivo,
    relacao: p.motivo === "Te segue" || teSeguem.has(p.id) ? "te_segue" : "nenhuma",
    visual: visuais[p.id] ? filtrarVisual(visuais[p.id]!, abertos!) : null,
  }));
}

/** As duas listas de "Pessoas para conhecer". A mesma pessoa pode estar nas duas, cada uma com o seu motivo. */
export async function pessoasParaConhecer(eu: string, abertos?: ReadonlySet<Recurso>): Promise<{ combinam: PessoaDaChegada[]; novos: PessoaDaChegada[] }> {
  const [combinam, chegaram] = await Promise.all([sugestoesPara(eu), recemChegados(eu)]);
  const novos = chegaram.slice(0, POR_LISTA);
  const teSeguem = new Set(combinam.filter((p) => p.motivo === "Te segue").map((p) => p.id));
  const [a, b] = await Promise.all([comVisual(combinam.slice(0, POR_LISTA), abertos), comVisual(novos, abertos, teSeguem)]);
  return { combinam: a, novos: b };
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
