// A pergunta do dia (Brasília). A primeira visita grava qual é; o painel pode escolher antes. Sem escolha, vai a que está há mais tempo sem sair.
import type { PerguntaDoDia } from "~/lib/feed";
import { diaBrasilia } from "~/visitas/core/dia";
import { cached } from "../cache.server";
import { exec, hasDatabase, query } from "../db.server";
import { semBloqueio } from "../social/bloqueio.server";

const lerDia = async (dia: string) =>
  (await query<{ question: string }>("SELECT p.question FROM feed_prompt_days d JOIN feed_prompts p ON p.id = d.prompt_id WHERE d.day = ?", [dia]))[0]?.question ?? null;

/** Texto da pergunta do dia; escolhe e grava se ainda não há. */
export async function perguntaDe(dia: string): Promise<string | null> {
  const ja = await lerDia(dia);
  if (ja) return ja;
  const [p] = await query<{ id: number }>(
    `SELECT p.id FROM feed_prompts p LEFT JOIN (SELECT prompt_id, MAX(day) AS ultimo FROM feed_prompt_days GROUP BY prompt_id) d ON d.prompt_id = p.id
      WHERE p.active = 1 ORDER BY d.ultimo IS NOT NULL, d.ultimo, p.id LIMIT 1`,
  );
  if (!p) return null;
  await exec("INSERT IGNORE INTO feed_prompt_days (day, prompt_id) VALUES (?, ?)", [dia, p.id]);
  return lerDia(dia); // outra visita pode ter gravado primeiro
}

/** Três artes de álbuns diferentes, trocadas a cada dia. */
const artesDoDia = (dia: string) =>
  cached(`feed:artes:${dia}`, 3_600_000, async () => {
    const rows = await query<{ album_id: string; imagem: string }>(
      `SELECT album_id, COALESCE(image_url, thumb_url) AS imagem FROM sticker_catalog
        WHERE active = 1 AND album_id IS NOT NULL AND COALESCE(image_url, thumb_url) IS NOT NULL AND rarity IN ('epico', 'lendario') ORDER BY CRC32(CONCAT(id, ?)) LIMIT 60`,
      [dia],
    );
    const porAlbum = new Map<string, string>();
    for (const r of rows) if (!porAlbum.has(r.album_id)) porAlbum.set(r.album_id, r.imagem);
    return [...porAlbum.values()].slice(0, 3);
  });

/** `leitor`: não conta nem mostra quem está bloqueado. */
export async function perguntaDoDia(leitor: string | null = null, agora = new Date()): Promise<PerguntaDoDia | null> {
  if (!hasDatabase()) return null;
  const dia = diaBrasilia(agora);
  const texto = await perguntaDe(dia);
  if (!texto) return null;
  const [artes, quem] = await Promise.all([
    artesDoDia(dia),
    query<{ nome: string; avatar: string | null }>(
      `SELECT COALESCE(NULLIF(TRIM(p.display_name), ''), p.username) AS nome, p.avatar_url AS avatar FROM feed_posts f
         JOIN users u ON u.id = f.author_id AND u.status = 'ativo' AND u.deletion_requested_at IS NULL JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL
        WHERE f.prompt_day = ? AND f.deleted_at IS NULL AND f.hidden_at IS NULL ${leitor ? `AND ${semBloqueio("f.author_id")}` : ""} ORDER BY f.id DESC LIMIT 1000`,
      leitor ? [dia, leitor, leitor] : [dia],
    ),
  ]);
  return { dia, texto, artes, respostas: quem.length, rostos: quem.slice(0, 3) };
}
