// Leitura do Feed: a lista (por cursor), uma publicação, os animes em conversa e o que muda para quem está logado.
// A lista pública é igual para todos (cabe no cache da página); com `leitor`, saem as pessoas bloqueadas dos dois lados.
import { filtrarVisual, type Recurso } from "~/lib/loja/recursos";
import { autorExibido } from "~/lib/comentarios-regras";
import { REGRAS_FEED, type AnimeNoPapo, type Peca, type Publicacao, type Visao } from "~/lib/feed";
import { mini } from "~/lib/images";
import { albumPath } from "~/lib/stickers";
import { diaBrasilia } from "~/visitas/core/dia";
import { cached } from "../cache.server";
import { COLUNAS_AUTOR, comVisualDe, JOINS_AUTOR, regraPerfilPublico, type LinhaDoAutor } from "../comentarios/leitura.server";
import { podeComentar, type PodeComentar } from "../comentarios/escrita.server";
import { hasDatabase, iso, query, sqlDate } from "../db.server";
import { visuaisDe, type VisualConta } from "../loja/visual.server";
import { semBloqueio } from "../social/bloqueio.server";

/** Publicação que qualquer um vê: não apagada, não oculta, de conta ativa. Alias `c` (o mesmo das colunas do autor). */
export const VISIVEL = "c.deleted_at IS NULL AND c.hidden_at IS NULL AND u.status = 'ativo' AND u.deletion_requested_at IS NULL AND pf.username IS NOT NULL";

type Linha = LinhaDoAutor & {
  id: string; author_id: string; content: string; spoiler: number; created_at: string; edited_at: string | null; likes_count: number; comments_count: number;
  attach_type: string | null; attach_id: string | null; anime_id: number | null; anime_titulo: string | null; anime_capa: string | null; pergunta: string | null;
};

const SELECIONAR = `SELECT c.id, c.author_id, c.content, c.spoiler, c.created_at, c.edited_at, c.likes_count, c.comments_count, c.attach_type, c.attach_id, c.anime_id,
        an.title AS anime_titulo, an.cover_url AS anime_capa, fp.question AS pergunta, ${COLUNAS_AUTOR}
   FROM feed_posts c ${JOINS_AUTOR}
   LEFT JOIN anime_catalog an ON an.anilist_id = c.anime_id AND an.is_adult = 0
   LEFT JOIN feed_prompt_days fd ON fd.day = c.prompt_day LEFT JOIN feed_prompts fp ON fp.id = fd.prompt_id`;

const mapa = <T, K extends string>(l: T[], k: (x: T) => K) => new Map(l.map((x) => [k(x), x]));

/** Monta as publicações. `abrir`: entrega o conteúdo mesmo com spoiler. */
async function montar(rows: Linha[], abertos: ReadonlySet<Recurso>, leitor: string | null, abrir = false): Promise<Publicacao[]> {
  if (!rows.length) return [];
  const livres = rows.filter((r) => abrir || !Number(r.spoiler));
  const ids = livres.map((r) => r.id);
  const figs = [...new Set(livres.filter((r) => r.attach_type === "figurinha" && r.attach_id).map((r) => r.attach_id!))];
  const donos = [...new Set(livres.filter((r) => r.attach_type === "quarto").map((r) => r.author_id))];
  const [perfilPublico, fotos, figurinhas, quartos, ultimas, visuais] = await Promise.all([
    regraPerfilPublico(),
    ids.length ? query<{ post_id: string; url: string; width: number; height: number }>("SELECT post_id, url, width, height FROM feed_post_images WHERE post_id IN (?) ORDER BY post_id, position", [ids]) : [],
    figs.length
      ? query<{ id: string; name: string | null; rarity: "comum" | "raro" | "epico" | "lendario"; image_url: string | null; thumb_url: string | null; album: string | null; slug: string | null }>(
          "SELECT s.id, s.name, s.rarity, s.image_url, s.thumb_url, a.name AS album, a.slug FROM sticker_catalog s LEFT JOIN sticker_albums a ON a.id = s.album_id WHERE s.id IN (?)", [figs])
      : [],
    donos.length
      ? query<{ user_id: string; thumb_url: string }>("SELECT user_id, thumb_url FROM places WHERE kind = 'quarto' AND visibility = 'publico' AND hidden_at IS NULL AND thumb_url IS NOT NULL AND user_id IN (?)", [donos])
      : [],
    ids.length
      ? query<{ post_id: string; content: string; username: string; display_name: string | null; avatar_url: string | null }>(
          `SELECT x.post_id, x.content, p.username, p.display_name, p.avatar_url FROM (
             SELECT k.post_id, k.content, k.author_id, ROW_NUMBER() OVER (PARTITION BY k.post_id ORDER BY k.created_at DESC, k.id DESC) AS n
               FROM post_comments k JOIN users u ON u.id = k.author_id AND u.status = 'ativo' AND u.deletion_requested_at IS NULL
              WHERE k.post_id IN (?) AND k.deleted_at IS NULL AND k.hidden_at IS NULL ${leitor ? `AND ${semBloqueio("k.author_id")}` : ""}
           ) x JOIN profiles p ON p.id = x.author_id AND p.username IS NOT NULL WHERE x.n = 1`,
          leitor ? [ids, leitor, leitor] : [ids])
      : [],
    abertos.size ? visuaisDe([...new Set(rows.map((r) => r.author_id))]).catch(() => ({}) as Record<string, VisualConta>) : ({} as Record<string, VisualConta>),
  ]);
  const figDe = mapa(figurinhas, (f) => f.id);
  const quartoDe = mapa(quartos, (q) => q.user_id);
  const ultimaDe = mapa(ultimas, (u) => u.post_id);
  return rows.map((r) => {
    const fechado = Boolean(Number(r.spoiler)) && !abrir;
    let peca: Peca | null = null;
    const f = !fechado && r.attach_type === "figurinha" && r.attach_id ? figDe.get(r.attach_id) : undefined;
    if (f) peca = { tipo: "figurinha", nome: f.name ?? f.album ?? "Figurinha", raridade: f.rarity, imagem: f.thumb_url ?? f.image_url, album: f.album, url: f.slug ? albumPath(f.slug) : null };
    const q = !fechado && r.attach_type === "quarto" ? quartoDe.get(r.author_id) : undefined;
    if (q) peca = { tipo: "quarto", imagem: q.thumb_url, url: `/u/${r.username}/quarto` };
    const u = fechado ? undefined : ultimaDe.get(r.id);
    const v = visuais[r.author_id];
    return {
      id: r.id,
      autor: comVisualDe(autorExibido(r, perfilPublico), v ? filtrarVisual(v, abertos) : undefined),
      texto: fechado ? "" : r.content,
      criadoEm: iso(r.created_at)!,
      editado: Boolean(r.edited_at),
      spoiler: Boolean(Number(r.spoiler)),
      fechado,
      curtidas: Number(r.likes_count),
      respostas: Number(r.comments_count),
      pergunta: r.pergunta,
      anime: r.anime_id && r.anime_titulo ? { id: Number(r.anime_id), titulo: r.anime_titulo, capa: r.anime_capa ? mini(r.anime_capa, 320) : null } : null,
      fotos: fechado ? [] : fotos.filter((x) => x.post_id === r.id).map((x) => ({ url: x.url, largura: Number(x.width), altura: Number(x.height) })),
      peca,
      ultima: u ? { nome: u.display_name?.trim() || u.username, username: u.username, avatar: u.avatar_url, texto: u.content.length > 140 ? `${u.content.slice(0, 139)}…` : u.content } : null,
    };
  });
}

export type PedidoFeed = { visao?: Visao; anime?: number | null; antes?: string | null; leitor?: string | null; abertos?: ReadonlySet<Recurso>; limite?: number };

/** Do mais novo para o mais antigo. `antes` é o id da última já mostrada (uuidv7: a ordem do id é a do tempo). */
export async function listarFeed({ visao = "tudo", anime = null, antes = null, leitor = null, abertos = new Set(), limite = REGRAS_FEED.porPagina }: PedidoFeed = {}): Promise<{ itens: Publicacao[]; mais: boolean }> {
  if (!hasDatabase() || (visao === "seguindo" && !leitor)) return { itens: [], mais: false };
  const cond = [VISIVEL];
  const params: unknown[] = [];
  if (anime) cond.push("c.anime_id = ?"), params.push(anime);
  if (visao === "pergunta") cond.push("c.prompt_day = ?"), params.push(diaBrasilia());
  if (visao === "seguindo") cond.push("(c.author_id = ? OR EXISTS (SELECT 1 FROM user_follows s WHERE s.follower_id = ? AND s.following_id = c.author_id))"), params.push(leitor, leitor);
  if (antes) cond.push("c.id < ?"), params.push(antes);
  if (leitor) cond.push(semBloqueio("c.author_id")), params.push(leitor, leitor);
  const rows = await query<Linha>(`${SELECIONAR} WHERE ${cond.join(" AND ")} ORDER BY c.id DESC LIMIT ?`, [...params, limite + 1]);
  return { mais: rows.length > limite, itens: await montar(rows.slice(0, limite), abertos, leitor) };
}

/** Uma publicação visível, ou null (apagada, oculta, conta fora do ar ou bloqueio). `abrir`: com o conteúdo, mesmo sendo spoiler. */
export async function publicacaoPorId(id: string, { leitor = null, abertos = new Set(), abrir = false }: { leitor?: string | null; abertos?: ReadonlySet<Recurso>; abrir?: boolean } = {}): Promise<Publicacao | null> {
  if (!hasDatabase()) return null;
  const rows = await query<Linha>(`${SELECIONAR} WHERE c.id = ? AND ${VISIVEL} ${leitor ? `AND ${semBloqueio("c.author_id")}` : ""}`, leitor ? [id, leitor, leitor] : [id]);
  return (await montar(rows, abertos, leitor, abrir))[0] ?? null;
}

/** Os animes mais marcados nos últimos 7 dias. */
export const animesNoPapo = () =>
  cached("feed:animes", 60_000, async (): Promise<AnimeNoPapo[]> => {
    if (!hasDatabase()) return [];
    const rows = await query<{ id: number; titulo: string; capa: string | null; n: number }>(
      `SELECT an.anilist_id AS id, an.title AS titulo, an.cover_url AS capa, COUNT(*) AS n FROM feed_posts c ${JOINS_AUTOR}
         JOIN anime_catalog an ON an.anilist_id = c.anime_id AND an.is_adult = 0
        WHERE ${VISIVEL} AND c.created_at >= ? GROUP BY an.anilist_id, an.title, an.cover_url ORDER BY n DESC, MAX(c.id) DESC LIMIT 4`,
      [sqlDate(new Date(Date.now() - 7 * 86_400_000))],
    );
    return rows.map((r) => ({ id: Number(r.id), titulo: r.titulo, capa: r.capa ? mini(r.capa, 320) : null, n: Number(r.n) }));
  });

export async function animePorId(id: number): Promise<{ id: number; titulo: string } | null> {
  if (!hasDatabase()) return null;
  const [a] = await query<{ id: number; titulo: string }>("SELECT anilist_id AS id, title AS titulo FROM anime_catalog WHERE anilist_id = ? AND is_adult = 0", [id]);
  return a ? { id: Number(a.id), titulo: a.titulo } : null;
}

export type EuNoFeed = { pode: PodeComentar; curtidas: string[]; meus: { id: string; editarAte: string | null }[]; reportadas: string[]; respondeuHoje: boolean };

/** O que a tela precisa saber de quem está logado sobre estas publicações (só pela API, nunca no HTML público). */
export async function euNoFeed(userId: string, ids: string[], agora = new Date()): Promise<EuNoFeed> {
  const vazio = !ids.length;
  const [pode, curtidas, meus, reportadas, hoje] = await Promise.all([
    podeComentar(userId, agora),
    vazio ? [] : query<{ post_id: string }>("SELECT post_id FROM feed_likes WHERE user_id = ? AND post_id IN (?)", [userId, ids]),
    vazio ? [] : query<{ id: string; created_at: string }>("SELECT id, created_at FROM feed_posts WHERE author_id = ? AND id IN (?)", [userId, ids]),
    vazio ? [] : query<{ target_id: string }>("SELECT target_id FROM reports WHERE target_type = 'feed_post' AND reporter_id = ? AND target_id IN (?)", [userId, ids]),
    query("SELECT 1 AS x FROM feed_posts WHERE author_id = ? AND prompt_day = ? AND deleted_at IS NULL LIMIT 1", [userId, diaBrasilia(agora)]),
  ]);
  return {
    pode,
    curtidas: curtidas.map((r) => r.post_id),
    meus: meus.map((m) => {
      const ate = Date.parse(iso(m.created_at)!) + REGRAS_FEED.editarMin * 60_000;
      return { id: m.id, editarAte: ate > agora.getTime() ? new Date(ate).toISOString() : null };
    }),
    reportadas: reportadas.map((r) => r.target_id),
    respondeuHoje: hoje.length > 0,
  };
}

export type MinhaFigurinha = { id: string; nome: string; raridade: "comum" | "raro" | "epico" | "lendario"; imagem: string | null; album: string | null };

/** O que a pessoa pode mostrar: as figurinhas dela (das mais raras para as comuns) e a foto do quarto, se ele é público. */
export async function minhasPecas(userId: string): Promise<{ figurinhas: MinhaFigurinha[]; quarto: string | null }> {
  const [figurinhas, [quarto]] = await Promise.all([
    query<MinhaFigurinha>(
      `SELECT s.id, COALESCE(s.name, a.name, 'Figurinha') AS nome, s.rarity AS raridade, COALESCE(s.thumb_url, s.image_url) AS imagem, a.name AS album
         FROM user_stickers us JOIN sticker_catalog s ON s.id = us.sticker_id LEFT JOIN sticker_albums a ON a.id = s.album_id
        WHERE us.user_id = ? AND us.count > 0 ORDER BY FIELD(s.rarity, 'lendario', 'epico', 'raro', 'comum'), us.updated_at DESC LIMIT 60`,
      [userId],
    ),
    query<{ thumb_url: string }>("SELECT thumb_url FROM places WHERE user_id = ? AND kind = 'quarto' AND visibility = 'publico' AND hidden_at IS NULL AND thumb_url IS NOT NULL LIMIT 1", [userId]),
  ]);
  return { figurinhas, quarto: quarto?.thumb_url ?? null };
}
