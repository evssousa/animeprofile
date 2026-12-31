// NÚCLEO (copiar igual para outro site)
// Memória de vídeos, canais e animes que já tiveram reivindicação com bloqueio no YouTube (docs/plano-reivindicacoes.md, passo 4)
// e a escolha de um vídeo alternativo na busca do YouTube. Regra do dono (2026-12-31): vídeo sempre tem vídeo; nunca só imagens.
// Puro.

export type Bloqueia = "imagem" | "som" | "tudo";

export interface Bloqueio {
  id: number;
  youtubeId: string | null;
  canal: string | null;
  animeId: number | null;
  bloqueia: Bloqueia;
  motivo: string | null;
}

/** Nome de canal comparável: minúsculas, sem acento nem símbolos ("Aniplex USA" → "aniplexusa"). */
export const normCanal = (c: string) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]/g, "");

const pegaImagem = (b: Bloqueia) => b === "imagem" || b === "tudo";
const pegaSom = (b: Bloqueia) => b === "som" || b === "tudo";

/** Um canal bloqueado vale para os que contêm o nome dele ("aniplex" pega "Aniplex USA" e "Aniplex Inc."). */
export const canalBate = (regra: string, canal: string) => {
  const r = normCanal(regra);
  return r.length >= 3 && normCanal(canal).includes(r);
};

/** O que a memória diz de um vídeo: a imagem dele bloqueia? o som? E por quê (para o log e o painel). */
export function bloqueioDoVideo(lista: Bloqueio[], v: { youtubeId?: string | null; canal?: string | null }): { imagem: boolean; som: boolean; motivo?: string } {
  let imagem = false;
  let som = false;
  let motivo: string | undefined;
  for (const b of lista) {
    const porVideo = !!v.youtubeId && b.youtubeId === v.youtubeId;
    // Regra de canal: linha só com canal (sem vídeo). A linha de um vídeo bloqueado não condena o canal inteiro.
    const porCanal = !b.youtubeId && !!b.canal && !!v.canal && canalBate(b.canal, v.canal);
    if (!porVideo && !porCanal) continue;
    if (pegaImagem(b.bloqueia)) imagem = true;
    if (pegaSom(b.bloqueia)) som = true;
    motivo ??= porVideo ? `vídeo já bloqueado${b.motivo ? ` (${b.motivo})` : ""}` : `canal ${b.canal} bloqueia${b.motivo ? ` (${b.motivo})` : ""}`;
  }
  return { imagem, som, ...(motivo ? { motivo } : {}) };
}

/** Vídeos diferentes deste anime que já bloquearam a imagem: com 2 ou mais, trocar de vídeo não resolve (o dono das cenas bloqueia). */
export function videosBloqueadosDoAnime(lista: Bloqueio[], animeId: number | null | undefined): number {
  if (!animeId) return 0;
  return new Set(lista.filter((b) => b.animeId === animeId && pegaImagem(b.bloqueia) && b.youtubeId).map((b) => b.youtubeId)).size;
}

export interface EntradaBusca {
  id: string;
  titulo: string;
  canal: string | null;
  duracao: number | null;
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Palavras do nome que identificam o anime (4 letras ou mais, sem palavras comuns de título). */
const COMUNS = new Set(["the", "movie", "season", "part", "trailer", "official", "anime", "temporada", "filme", "with", "from", "kara", "wo", "no"]);
export const chavesDoNome = (nome: string) => semAcento(nome).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !COMUNS.has(w));

/**
 * Candidatos da busca do YouTube que servem de trailer, na ordem da busca: o título cita o anime (alguma palavra-chave de um
 * dos nomes), dura de 20 s a 8 min, não é um vídeo a evitar e nem o vídeo nem o canal estão bloqueados para a imagem.
 */
export function alternativas(entradas: EntradaBusca[], o: { nomes: string[]; bloqueios: Bloqueio[]; evitar?: string[] }): EntradaBusca[] {
  const chaves = [...new Set(o.nomes.flatMap(chavesDoNome))];
  const evitar = new Set(o.evitar ?? []);
  return entradas.filter((e) => {
    if (!/^[\w-]{11}$/.test(e.id) || evitar.has(e.id)) return false;
    if (e.duracao !== null && (e.duracao < 20 || e.duracao > 480)) return false;
    const t = semAcento(e.titulo);
    if (chaves.length && !chaves.some((k) => t.includes(k))) return false;
    if (/\b(reaction|react|reacao|reagindo|review|analise|amv|edit|explained|explicado|ending explained)\b/.test(t)) return false;
    return !bloqueioDoVideo(o.bloqueios, { youtubeId: e.id, canal: e.canal }).imagem;
  });
}
