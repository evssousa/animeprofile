// "Para comemorar hoje": conquistas dos últimos dias, tiradas do que o site já grava (álbum completo, sequência de check-in, figurinha
// lendária e post no Blog). Uma por pessoa, só de quem tem perfil público e não desligou em Editar perfil. Dar parabéns avisa a pessoa.
import { autorExibido } from "~/lib/comentarios-regras";
import { REGRAS_FEED, type Momento } from "~/lib/feed";
import { blogUrl } from "~/lib/blog";
import { albumPath } from "~/lib/stickers";
import { cached } from "../cache.server";
import { COLUNAS_AUTOR, JOINS_AUTOR, regraPerfilPublico, type LinhaDoAutor } from "../comentarios/leitura.server";
import { podeComentar } from "../comentarios/escrita.server";
import { exec, hasDatabase, json, query, sqlDate, tx } from "../db.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { bloqueiosDe } from "../social/bloqueio.server";
import type { FalhaFeed } from "./escrita.server";

type Bruto = { chave: string; author_id: string; quando: string; texto: string; destaque: string; url: string | null };
type Interno = Momento & { dono: string };

async function colher(agora: Date): Promise<Bruto[]> {
  const desde = sqlDate(new Date(agora.getTime() - REGRAS_FEED.momentosDias * 86_400_000));
  const [albuns, checkins, pacotes, blog] = await Promise.all([
    query<{ id: string; user_id: string; quando: string; nome: string; slug: string }>(
      "SELECT x.id, x.user_id, x.completed_at AS quando, a.name AS nome, a.slug FROM user_album_completions x JOIN sticker_albums a ON a.id = x.album_id WHERE x.completed_at >= ? AND x.imported_at IS NULL ORDER BY x.completed_at DESC LIMIT 30", [desde]),
    query<{ id: string; user_id: string; quando: string; dias: number }>(
      `SELECT id, user_id, created_at AS quando, streak_day AS dias FROM check_ins WHERE created_at >= ? AND imported_at IS NULL AND streak_day > 0 AND MOD(streak_day, ${REGRAS_FEED.diasSequencia}) = 0 ORDER BY created_at DESC LIMIT 30`, [desde]),
    query<{ id: number; user_id: string; quando: string; drawn: string }>("SELECT id, user_id, created_at AS quando, drawn FROM sticker_pulls WHERE created_at >= ? AND drawn LIKE '%lendario%' ORDER BY id DESC LIMIT 30", [desde]),
    query<{ id: string; user_id: string; quando: string; title: string; slug: string; autor: string }>(
      "SELECT b.id, b.author_id AS user_id, b.published_at AS quando, b.title, b.slug, a.slug AS autor FROM blog_posts b JOIN post_authors a ON a.id = b.author_id AND a.kind = 'user' WHERE b.status = 'published' AND b.hidden_at IS NULL AND b.published_at >= ? AND b.published_at <= UTC_TIMESTAMP(3) ORDER BY b.published_at DESC LIMIT 30", [desde]),
  ]);
  const lendarias = pacotes.map((p) => ({ ...p, fig: json<{ id: string; rarity: string }[]>(p.drawn, []).find((d) => d.rarity === "lendario")?.id })).filter((p) => p.fig);
  const nomes = lendarias.length ? await query<{ id: string; name: string | null; album: string | null; slug: string | null }>("SELECT s.id, s.name, a.name AS album, a.slug FROM sticker_catalog s LEFT JOIN sticker_albums a ON a.id = s.album_id WHERE s.id IN (?)", [[...new Set(lendarias.map((l) => l.fig!))]]) : [];
  return [
    ...albuns.map((a) => ({ chave: `album:${a.id}`, author_id: a.user_id, quando: a.quando, texto: "completou o álbum", destaque: a.nome, url: albumPath(a.slug) })),
    ...checkins.map((c) => ({ chave: `checkin:${c.id}`, author_id: c.user_id, quando: c.quando, texto: "fechou", destaque: `${c.dias} dias de check-in`, url: null })),
    ...lendarias.map((l) => {
      const f = nomes.find((n) => n.id === l.fig);
      return { chave: `lendaria:${l.id}`, author_id: l.user_id, quando: l.quando, texto: "tirou a lendária", destaque: f?.name ?? f?.album ?? "do pacote", url: f?.slug ? albumPath(f.slug) : null };
    }),
    ...blog.map((b) => ({ chave: `blog:${b.id}`, author_id: b.user_id, quando: b.quando, texto: "publicou no Blog", destaque: b.title, url: blogUrl(b.autor, b.slug) })),
  ].sort((a, b) => b.quando.localeCompare(a.quando));
}

const todos = (agora: Date) =>
  cached("feed:momentos", 60_000, async (): Promise<Interno[]> => {
    if (!hasDatabase()) return [];
    const brutos = await colher(agora);
    if (!brutos.length) return [];
    const [perfilPublico, autores, parabens] = await Promise.all([
      regraPerfilPublico(),
      query<LinhaDoAutor & { id: string }>(
        `SELECT c.author_id AS id, ${COLUNAS_AUTOR} FROM (SELECT id AS author_id FROM users WHERE id IN (?)) c ${JOINS_AUTOR}
          WHERE u.status = 'ativo' AND u.deletion_requested_at IS NULL AND pf.username IS NOT NULL AND pf.show_moments = 1`, [[...new Set(brutos.map((b) => b.author_id))]]),
      query<{ k: string; n: number }>("SELECT moment_key AS k, COUNT(*) AS n FROM feed_cheers WHERE moment_key IN (?) GROUP BY moment_key", [brutos.map((b) => b.chave)]),
    ]);
    const vistos = new Set<string>();
    const out: Interno[] = [];
    for (const b of brutos) {
      const a = autores.find((x) => x.id === b.author_id);
      if (!a || vistos.has(b.author_id) || !perfilPublico(a)) continue;
      vistos.add(b.author_id);
      out.push({ chave: b.chave, dono: b.author_id, autor: autorExibido(a, perfilPublico), texto: b.texto, destaque: b.destaque, url: b.url, parabens: Number(parabens.find((p) => p.k === b.chave)?.n ?? 0) });
    }
    return out;
  });

/** Até 3 conquistas. Com `leitor`: sem bloqueados, e com as que a pessoa já parabenizou e a dela mesma marcadas. */
export async function momentos(leitor: string | null = null, agora = new Date()): Promise<{ itens: Momento[]; dados: string[]; minha: string | null }> {
  const lista = await todos(agora);
  const fora = leitor && lista.length ? await bloqueiosDe(leitor) : new Set<string>();
  const escolhidos = lista.filter((m) => !fora.has(m.dono)).slice(0, 3);
  const dados = leitor && escolhidos.length ? (await query<{ k: string }>("SELECT moment_key AS k FROM feed_cheers WHERE user_id = ? AND moment_key IN (?)", [leitor, escolhidos.map((m) => m.chave)])).map((r) => r.k) : [];
  return { itens: escolhidos.map(({ dono: _dono, ...m }) => m), dados, minha: escolhidos.find((m) => m.dono === leitor)?.chave ?? null };
}

export async function darParabens(userId: string, chave: string, agora = new Date()): Promise<{ ok: true } | FalhaFeed> {
  const m = (await todos(agora)).find((x) => x.chave === chave);
  if (!m || (await bloqueiosDe(userId)).has(m.dono)) return { ok: false, erro: "Essa conquista já saiu do quadro.", codigo: 404 };
  if (m.dono === userId) return { ok: false, erro: "Essa conquista é sua!", codigo: 400 };
  const pode = await podeComentar(userId, agora);
  if (!pode.ok) return { ok: false, erro: "Sua conta não pode fazer isso agora.", codigo: 403, motivo: pode.motivo };
  await tx(async (conn) => {
    const r = await exec("INSERT IGNORE INTO feed_cheers (moment_key, user_id) VALUES (?, ?)", [chave, userId], conn);
    if (!r.affected) return;
    const [eu] = await query<{ nome: string }>("SELECT COALESCE(NULLIF(TRIM(display_name), ''), username) AS nome FROM profiles WHERE id = ?", [userId], conn);
    await notificar(conn, m.dono, { type: "feed_parabens", message: `${eu.nome} deu parabéns: você ${m.texto} “${m.destaque}”`, link: m.url ?? "/feed", ator: userId });
  });
  return { ok: true };
}
