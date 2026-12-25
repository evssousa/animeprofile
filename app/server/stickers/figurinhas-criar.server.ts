// Painel Figurinhas, parte que cria: álbum (criar, editar, publicar, excluir rascunho) e figurinha (enviar, trocar imagem, excluir).
// Álbum novo nasce em rascunho (draft = 1): não aparece no site e as figurinhas ficam fora do sorteio (active = 0). Publicar liga tudo.
// Quem tem uma figurinha nunca a perde: só dá para excluir a que ninguém tem.
import { createHash, randomUUID } from "node:crypto";
import { access, mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { slugDoTexto } from "~/lib/blog-regras";
import { RARITIES, type Rarity } from "~/lib/stickers";
import { isImageBytes } from "~/server/content/media-import.server";
import { mediaDir } from "../../../server-paths.mjs";
import { exec, query } from "../db.server";

type Feito = { ok: true } | { ok: false; erro: string };

export const registrarAcaoFigurinhas = (acao: string, detalhe: object) =>
  exec("INSERT INTO admin_log (admin_id, target_user_id, action, detail) VALUES (NULL, NULL, ?, ?)", [acao, JSON.stringify(detalhe)]).catch(() => {});

// ------------------------------------------------------------------------------------------------- álbuns

export type DadosAlbum = { nome: string; descricao: string; anilist: string };

function lerAlbum(d: DadosAlbum) {
  const nome = d.nome.trim().replace(/\s+/g, " ").slice(0, 120);
  if (nome.length < 2) return { ok: false as const, erro: "Dê um nome ao álbum." };
  const a = d.anilist.trim();
  // Aceita o número ou o endereço da página do anime (no site ou no AniList).
  const m = a.match(/^(\d{1,9})$/) ?? a.match(/anime\w*\/(\d{1,9})/);
  if (a && !m) return { ok: false as const, erro: "Anime: cole o endereço da página dele ou só o número." };
  return { ok: true as const, nome, descricao: d.descricao.trim().slice(0, 1000) || null, anilist: m ? Number(m[1]) : null };
}

export async function criarAlbum(d: DadosAlbum): Promise<{ ok: true; id: string } | { ok: false; erro: string }> {
  const v = lerAlbum(d);
  if (!v.ok) return v;
  const base = slugDoTexto(v.nome, 100) || "album";
  const usados = new Set((await query<{ slug: string }>("SELECT slug FROM sticker_albums WHERE slug = ? OR slug LIKE ?", [base, `${base}-%`])).map((r) => r.slug));
  let slug = base;
  for (let i = 2; usados.has(slug); i++) slug = `${base}-${i}`;
  const id = randomUUID();
  const [o] = await query<{ n: number }>("SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM sticker_albums");
  await exec(
    "INSERT INTO sticker_albums (id, slug, name, description, anilist_id, sort_order, draft, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
    [id, slug, v.nome, v.descricao, v.anilist, Number(o.n)],
  );
  return { ok: true, id };
}

/** Nome, descrição e anime. O endereço (slug) não muda, para não quebrar links. */
export async function editarAlbum(id: string, d: DadosAlbum): Promise<Feito> {
  const v = lerAlbum(d);
  if (!v.ok) return v;
  await exec("UPDATE sticker_albums SET name = ?, description = ?, anilist_id = ?, updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [v.nome, v.descricao, v.anilist, id]);
  return { ok: true };
}

/** O álbum aparece no site e todas as figurinhas com imagem entram no sorteio. */
export async function publicarAlbum(id: string): Promise<Feito> {
  const [a] = await query<{ draft: number; n: number }>("SELECT a.draft, (SELECT COUNT(*) FROM sticker_catalog s WHERE s.album_id = a.id AND s.image_url IS NOT NULL) n FROM sticker_albums a WHERE a.id = ?", [id]);
  if (!a) return { ok: false, erro: "Álbum não encontrado." };
  if (!Number(a.draft)) return { ok: false, erro: "Este álbum já está publicado." };
  if (!Number(a.n)) return { ok: false, erro: "Envie pelo menos uma figurinha antes de publicar." };
  // Um comando só, com a trava no próprio rascunho: publicar duas vezes não religa figurinha tirada do sorteio depois.
  await exec(
    `UPDATE sticker_albums a JOIN sticker_catalog s ON s.album_id = a.id
        SET s.active = (s.image_url IS NOT NULL), s.updated_at = UTC_TIMESTAMP(3), a.draft = 0, a.created_at = UTC_TIMESTAMP(3), a.updated_at = UTC_TIMESTAMP(3)
      WHERE a.id = ? AND a.draft = 1`,
    [id],
  );
  return { ok: true };
}

/** Só rascunho: álbum publicado não se apaga. */
export async function excluirRascunho(id: string): Promise<Feito> {
  const [a] = await query<{ draft: number }>("SELECT draft FROM sticker_albums WHERE id = ?", [id]);
  if (!Number(a?.draft)) return { ok: false, erro: "Só dá para excluir álbum em rascunho." };
  await exec("DELETE FROM sticker_catalog WHERE album_id = ? AND id NOT IN (SELECT sticker_id FROM user_stickers)", [id]);
  await exec("DELETE FROM sticker_albums WHERE id = ? AND draft = 1", [id]);
  return { ok: true };
}

export const trocarCapa = async (id: string, url: string) => (await exec("UPDATE sticker_albums SET cover_url = ?, updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [url, id])).affected;

// --------------------------------------------------------------------------------------- figurinhas e imagens

const MAX_ENVIO = 12 * 1024 * 1024;
const LARGURA_MINIMA = 400;
export type ImagemFigurinha = { url: string; thumb: string; largura: number; altura: number };

/** Grava em /media/figurinhas a arte (até 1200 px de largura) e a miniatura de 400 px, em WebP. O nome vem do conteúdo. */
export async function salvarImagemFigurinha(arquivo: unknown): Promise<({ ok: true } & ImagemFigurinha) | { ok: false; erro: string; status: number }> {
  const falha = (erro: string, status = 400) => ({ ok: false as const, erro, status });
  if (!(arquivo instanceof File) || !arquivo.size) return falha("Escolha uma imagem.");
  if (arquivo.size > MAX_ENVIO) return falha("Imagem muito grande: até 12 MB.", 413);
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  if (!isImageBytes(bytes)) return falha("Esse arquivo não é uma imagem (use JPG, PNG ou WebP).");
  const feita = await sharp(bytes).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 88 }).toBuffer({ resolveWithObject: true }).catch(() => null);
  if (!feita) return falha("Não consegui ler essa imagem. Tente outra.", 422);
  if (feita.info.width < LARGURA_MINIMA) return falha(`Imagem pequena: ${feita.info.width} px de largura (o mínimo é ${LARGURA_MINIMA}).`);
  const mini = await sharp(bytes).rotate().resize({ width: 400, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const chave = createHash("sha256").update(bytes).digest("hex").slice(0, 24);
  const dir = join(mediaDir(), "figurinhas");
  await mkdir(dir, { recursive: true });
  for (const [nome, b] of [[`${chave}.webp`, feita.data], [`${chave}-w400.webp`, mini]] as const) {
    const destino = join(dir, nome);
    if (await access(destino).then(() => true, () => false)) continue;
    const tmp = `${destino}.${randomUUID()}.tmp`;
    await writeFile(tmp, b);
    await rename(tmp, destino);
  }
  return { ok: true, url: `/media/figurinhas/${chave}.webp`, thumb: `/media/figurinhas/${chave}-w400.webp`, largura: feita.info.width, altura: feita.info.height };
}

/** Só se ainda não houver nenhuma da raridade no banco. */
const XP_PADRAO: Record<Rarity, number> = { comum: 5, raro: 15, epico: 40, lendario: 100 };

/** Figurinha nova, no fim do álbum (os números das outras não mudam). XP: o mais usado nas outras da mesma raridade. */
export async function novaFigurinha(albumId: string, d: { nome: string; raridade: string; noSorteio: boolean }, img: ImagemFigurinha): Promise<string | null> {
  if (!RARITIES.includes(d.raridade as Rarity)) return null;
  const r = d.raridade as Rarity;
  const [album] = await query<{ draft: number }>("SELECT draft FROM sticker_albums WHERE id = ?", [albumId]);
  if (!album) return null;
  const [xp] = await query<{ xp: number }>("SELECT xp FROM sticker_catalog WHERE rarity = ? GROUP BY xp ORDER BY COUNT(*) DESC, xp LIMIT 1", [r]);
  // Sem ordem (NULL) vem por último, por data: se o álbum já tem alguma assim, a nova também fica sem ordem para cair no fim.
  const [o] = await query<{ nulas: number | null; maior: number | null }>("SELECT SUM(sort_order IS NULL) nulas, MAX(sort_order) maior FROM sticker_catalog WHERE album_id = ?", [albumId]);
  const ordem = Number(o?.nulas ?? 0) ? null : Number(o?.maior ?? 0) + 1;
  const id = randomUUID();
  await exec(
    `INSERT INTO sticker_catalog (id, album_id, name, rarity, xp, image_url, thumb_url, image_width, image_height, active, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
    [id, albumId, d.nome.trim().slice(0, 160) || null, r, xp ? Number(xp.xp) : XP_PADRAO[r], img.url, img.thumb, img.largura, img.altura, !Number(album.draft) && d.noSorteio ? 1 : 0, ordem],
  );
  await exec("UPDATE sticker_albums SET updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [albumId]);
  return id;
}

export const trocarImagem = async (id: string, img: ImagemFigurinha) =>
  (await exec("UPDATE sticker_catalog SET image_url = ?, thumb_url = ?, image_width = ?, image_height = ?, updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [img.url, img.thumb, img.largura, img.altura, id])).affected;

/** Só a que ninguém tem (envio errado). As outras saem do sorteio, mas continuam com quem tem. */
export const excluirFigurinha = async (id: string) => (await exec("DELETE FROM sticker_catalog WHERE id = ? AND id NOT IN (SELECT sticker_id FROM user_stickers)", [id])).affected;
