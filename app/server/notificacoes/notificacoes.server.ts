// Avisos da conta (tabela notifications): criar (a economia usa `notificar` dentro da transação), listar, contar, marcar como lidas.
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { exec, iso, query } from "../db.server";
import { avisoEpisodio } from "~/lib/anime";
import { mini } from "~/lib/images";
import { categoriaDe, PREFIXOS, type Aviso, type Categoria } from "~/lib/notificacoes";
import { relacaoEntre } from "~/lib/social/relacoes";

export type { Aviso };

/** `ator` é quem gerou o aviso (a foto e o nome dele aparecem na lista); `post`, a matéria de que ele trata. */
export type NovoAviso = { type: string; message: string; link?: string | null; ator?: string | null; post?: string | null };

export async function notificar(conn: PoolConnection, userId: string, n: NovoAviso) {
  await exec("INSERT INTO notifications (id, user_id, actor_id, type, post_id, message, link) VALUES (?, ?, ?, ?, ?, ?, ?)", [randomUUID(), userId, n.ator ?? null, n.type.slice(0, 100), n.post ?? null, n.message, n.link ?? null], conn);
}

type Linha = {
  id: string; type: string; message: string | null; link: string | null; post_id: string | null; actor_id: string | null; read_at: string | null; created_at: string;
  post_slug: string | null; post_type: string | null; post_title: string | null; post_image: string | null;
};

/** Endereço do aviso: o `link` gravado; senão pelo tipo (álbum quase completo) ou pela matéria. Nunca devolve endereço externo. */
export function linkDe(n: { type: string; link: string | null; post_slug?: string | null; post_type?: string | null }): string | null {
  if (n.link && n.link.startsWith("/") && !n.link.startsWith("//")) return n.link;
  const album = /^album_near_complete:([a-z0-9-]+)$/i.exec(n.type);
  if (album) return `/figurinhas/${album[1]}`;
  const ep = avisoEpisodio(n.type);
  if (ep) return ep.link;
  if (n.post_slug) return `/${n.post_type === "article" ? "artigos" : "noticias"}/${n.post_slug}`;
  return null;
}

const TEXTO_PADRAO = "Você tem um aviso novo.";

/** Texto de quem veio do site antigo sem mensagem gravada: era montado na tela, com o nome da pessoa e o título. */
function textoAntigo(n: Linha, nome: string | null): string | null {
  const em = n.post_title ? ` em “${n.post_title}”` : "";
  if (n.type === "follow") return nome ? `${nome} começou a te seguir` : "Você ganhou um seguidor";
  if (n.type === "post_comment") return `${nome ?? "Alguém"} comentou${em || " em uma publicação sua"}`;
  if (n.type === "post_comment_reply") return `${nome ?? "Alguém"} respondeu ao seu comentário${em}`;
  if (n.type === "article_new_post" && n.post_title) return `Artigo novo: “${n.post_title}”`;
  if (n.type === "community_welcome") return nome ? `${nome} te deu boas-vindas` : null;
  return null;
}

/** Pessoas dos avisos, só contas ativas, com @ e sem bloqueio para nenhum lado. */
async function atoresDe(userId: string, ids: string[]) {
  if (!ids.length) return new Map<string, NonNullable<Aviso["ator"]>>();
  const linhas = await query<{ id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; euSigo: number; meSegue: number }>(
    `SELECT u.id, p.username, p.display_name, p.avatar_url, a.face_url,
            EXISTS(SELECT 1 FROM user_follows x WHERE x.follower_id = ? AND x.following_id = u.id) AS euSigo,
            EXISTS(SELECT 1 FROM user_follows y WHERE y.follower_id = u.id AND y.following_id = ?) AS meSegue
       FROM users u JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL LEFT JOIN avatars a ON a.user_id = u.id
      WHERE u.id IN (?) AND u.status = 'ativo'
        AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id = ? AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?))`,
    [userId, userId, ids, userId, userId],
  );
  return new Map(linhas.map((l) => [l.id, {
    nome: l.display_name?.trim() || l.username,
    username: l.username,
    retrato: l.face_url ?? l.avatar_url ?? null,
    relacao: relacaoEntre({ eu: userId, outro: l.id, euSigo: Boolean(Number(l.euSigo)), meSegue: Boolean(Number(l.meSegue)), euBloqueei: false, meBloqueou: false }),
  }]));
}

const idAnime = (tipo: string) => Number(/^anime_release:(\d+):/.exec(tipo)?.[1] ?? 0);
const slugAlbum = (n: Linha) => (n.type.startsWith("album_") ? (/^\/figurinhas\/([a-z0-9-]+)$/i.exec(linkDe(n) ?? "")?.[1] ?? null) : null);
const idMoldura = (tipo: string) => /^presente:moldura:(.+)$/.exec(tipo)?.[1] ?? null;
const raizDaConversa = (n: Linha) => (n.type === "comentario_resposta" ? (/#c-([0-9a-f-]{36})$/.exec(n.link ?? "")?.[1] ?? null) : null);
const unicos = <T,>(l: (T | null | undefined | 0)[]) => [...new Set(l.filter(Boolean) as T[])];

/** Junta a cada aviso a foto da pessoa, a capa e a resposta. Uma busca por assunto, não uma por aviso. */
async function completar(userId: string, linhas: Linha[]): Promise<Aviso[]> {
  const animes = unicos(linhas.map((n) => idAnime(n.type)));
  const slugs = unicos(linhas.map(slugAlbum));
  const molduras = unicos(linhas.map((n) => idMoldura(n.type)));
  const raizes = unicos(linhas.map(raizDaConversa));
  const [atores, capas, albuns, artes, respostas] = await Promise.all([
    atoresDe(userId, unicos(linhas.map((n) => n.actor_id))),
    animes.length ? query<{ id: number; capa: string | null }>("SELECT anilist_id id, cover_url capa FROM anime_catalog WHERE anilist_id IN (?)", [animes]) : [],
    slugs.length ? query<{ slug: string; capa: string | null; total: number }>("SELECT a.slug, a.cover_url capa, (SELECT COUNT(*) FROM sticker_catalog s WHERE s.album_id = a.id AND s.active = 1) total FROM sticker_albums a WHERE a.slug IN (?)", [slugs]) : [],
    molduras.length ? query<{ id: string; arte: string }>("SELECT id, image_url arte FROM profile_frames WHERE id IN (?)", [molduras]) : [],
    raizes.length ? query<{ raiz: string; autor: string; texto: string; quando: string }>("SELECT parent_id raiz, author_id autor, content texto, created_at quando FROM post_comments WHERE parent_id IN (?) AND deleted_at IS NULL AND hidden_at IS NULL ORDER BY created_at", [raizes]) : [],
  ]);
  const capa = (u: string | null | undefined) => (u ? mini(u, 320) : null);
  return linhas.map((n) => {
    const ator = (n.actor_id && atores.get(n.actor_id)) || null;
    const ep = /^anime_release:\d+:(\d+):(.*)$/s.exec(n.type);
    const album = albuns.find((a) => a.slug === slugAlbum(n));
    const falta = n.type.startsWith("album_near_complete") ? Number(/Falta(?:m)? só (\d+)/.exec(n.message ?? "")?.[1] ?? 0) : 0;
    const raiz = raizDaConversa(n);
    const escrita = Date.parse(iso(n.created_at) ?? "");
    const resposta = ator && raiz ? respostas.find((r) => r.raiz === raiz && r.autor === n.actor_id && Math.abs(Date.parse(iso(r.quando) ?? "") - escrita) < 15_000) : undefined;
    const fala = resposta?.texto.replace(/\s+/g, " ").trim();
    return {
      id: n.id,
      tipo: n.type,
      mensagem: (/^room_(gift|message)$/.test(n.type) && n.message ? `${ator?.nome ?? "Alguém"} ${n.message.trim()}` : n.message?.trim()) || avisoEpisodio(n.type)?.mensagem || textoAntigo(n, ator?.nome ?? null) || TEXTO_PADRAO,
      link: linkDe(n) ?? (n.type === "follow" && ator ? `/u/${ator.username}` : null),
      lida: n.read_at !== null,
      quando: iso(n.created_at) ?? n.created_at,
      ator,
      imagem: ep ? capa(capas.find((c) => Number(c.id) === idAnime(n.type))?.capa) : album ? capa(album.capa) : (artes.find((m) => m.id === idMoldura(n.type))?.arte ?? capa(n.post_image)),
      fala: fala ? (fala.length > 160 ? `${fala.slice(0, 159)}…` : fala) : null,
      anime: ep ? { titulo: ep[2].trim() || "Anime que você segue", episodio: Number(ep[1]) } : null,
      progresso: falta > 0 && album && Number(album.total) > falta ? Math.round(((Number(album.total) - falta) / Number(album.total)) * 100) : null,
    };
  });
}

export async function listarAvisos(userId: string, o: { naoLidas?: boolean; categoria?: Categoria | null; antesDe?: string; limite?: number } = {}): Promise<{ avisos: Aviso[]; mais: boolean }> {
  const limite = Math.min(Math.max(o.limite ?? 30, 1), 100);
  const cond = ["n.user_id = ?"];
  const params: unknown[] = [userId];
  if (o.naoLidas) cond.push("n.read_at IS NULL");
  if (o.categoria) {
    cond.push("n.type REGEXP ?");
    params.push(`^(${PREFIXOS[o.categoria].join("|")})`);
  }
  if (o.antesDe) {
    cond.push("n.created_at < ?");
    params.push(o.antesDe.replace("T", " ").replace("Z", ""));
  }
  const rows = await query<Linha>(
    `SELECT n.id, n.type, n.message, n.link, n.post_id, n.actor_id, n.read_at, n.created_at, p.slug AS post_slug, p.post_type, p.title AS post_title, COALESCE(p.featured_image, b.cover_url) AS post_image
       FROM notifications n LEFT JOIN posts p ON p.id = n.post_id AND p.status = 'published'
       LEFT JOIN blog_posts b ON b.id = n.post_id AND b.status = 'published' AND b.hidden_at IS NULL
      WHERE ${cond.join(" AND ")} ORDER BY n.created_at DESC, n.id DESC LIMIT ?`,
    [...params, limite + 1],
  );
  return { mais: rows.length > limite, avisos: await completar(userId, rows.slice(0, limite)) };
}

/** Não lidas por categoria (o que não tem categoria só entra no total). */
export async function naoLidasPorCategoria(userId: string): Promise<{ total: number } & Record<Categoria, number>> {
  const r = { total: 0, pessoas: 0, animes: 0, premios: 0 };
  for (const l of await query<{ type: string; n: number }>("SELECT type, COUNT(*) n FROM notifications WHERE user_id = ? AND read_at IS NULL GROUP BY type", [userId])) {
    r.total += Number(l.n);
    const c = categoriaDe(l.type);
    if (c) r[c] += Number(l.n);
  }
  return r;
}

export type ProximoEpisodio = { id: number; titulo: string; capa: string | null; episodio: number; quando: string };
/** Os próximos episódios (7 dias) dos animes que a pessoa segue. */
export async function proximosEpisodios(userId: string, limite = 4): Promise<ProximoEpisodio[]> {
  const rows = await query<{ id: number; titulo: string; capa: string | null; episodio: number; quando: string }>(
    `SELECT a.anilist_id id, c.title titulo, c.cover_url capa, a.episode episodio, a.airing_at quando
       FROM anime_follows f JOIN anime_airing a ON a.anilist_id = f.anime_id JOIN anime_catalog c ON c.anilist_id = a.anilist_id
      WHERE f.user_id = ? AND a.airing_at BETWEEN UTC_TIMESTAMP(3) AND UTC_TIMESTAMP(3) + INTERVAL 7 DAY ORDER BY a.airing_at LIMIT ?`,
    [userId, limite],
  );
  return rows.map((r) => ({ id: Number(r.id), titulo: r.titulo, capa: r.capa ? mini(r.capa, 320) : null, episodio: Number(r.episodio), quando: iso(r.quando) ?? r.quando }));
}

export async function contarNaoLidas(userId: string): Promise<number> {
  const [r] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL", [userId]);
  return Number(r?.n ?? 0);
}

/** Marca avisos da própria conta como lidos (`"todas"` ou uma lista de ids). Devolve quantos mudaram. */
export async function marcarLidas(userId: string, ids: string[] | "todas"): Promise<number> {
  if (ids === "todas") return (await exec("UPDATE notifications SET read_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND read_at IS NULL", [userId])).affected;
  if (ids.length === 0) return 0;
  return (await exec("UPDATE notifications SET read_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND read_at IS NULL AND id IN (?)", [userId, ids.slice(0, 100)])).affected;
}

/** Apaga os já lidos com mais de 90 dias. */
export async function limparAntigas(): Promise<number> {
  return (await exec("DELETE FROM notifications WHERE read_at IS NOT NULL AND created_at < UTC_TIMESTAMP(3) - INTERVAL 90 DAY")).affected;
}
