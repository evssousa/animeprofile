// Perfil dos usuários: página pública, edição (nome, @, bio, fotos), senha e exportação dos dados.
// docs/plano-fechar-menus-e-abrir-usuarios.md, fatia 7.
import { emPixels, textoDoCorte, type Corte } from "~/lib/encaixe";
import { exportarMensagens } from "../mensagens/dados.server";
import { RARITIES, type Rarity } from "~/lib/stickers";
import { premiumLigado } from "../economia/premium.server";
import { contagens } from "../social/seguir.server";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { chaveUsername, motivoUsernameInvalido } from "~/lib/username";
import { levelForXp } from "~/lib/nivel";
import { MAX_FAVORITOS } from "~/lib/anime";
import { LIMITE_VITRINE, ordenarVitrine } from "~/lib/perfil/vitrine";
import { numerosDasFigurinhas } from "~/server/stickers/stickers.server";
import { diaEMes, LIMITES, rotuloGenero, validarDetalhes } from "~/lib/perfil/validar";
import { lerRedes, redesPublicas, validarRedes, type LinkRede, type RedeId } from "~/lib/perfil/redes";
import { markdownToHtml } from "../blog/markdown.server";
import { isImageBytes, MediaError, saveOwnMedia } from "../content/media-import.server";
import { exec, query, tx } from "../db.server";
import { lerAbertura, podeEntrar } from "../auth/abertura.server";
import { conferirSenha, hashPassword } from "../auth/senha.server";
import { encerrarTodas } from "../auth/sessao.server";
import { registrarEvento } from "../missoes/progresso.server";
import { LEITORES } from "../missoes/valores.server";

export type PerfilPublico = {
  id: string;
  username: string;
  nome: string;
  bio: string | null;
  /** "Sobre mim" (texto longo do perfil, importado do site antigo). */
  sobre: string | null;
  /** "Sobre mim" já em HTML limpo (Markdown montado no servidor). */
  sobreHtml: string | null;
  local: string | null;
  /** "12 de março" só se a pessoa mostrou; nunca o ano. */
  aniversario: string | null;
  /** Rótulo do gênero, só se a pessoa escolheu um valor público. */
  genero: string | null;
  avatar: string | null;
  capa: string | null;
  desde: string;
  nivel: number;
  premium: boolean;
  seguidores: number;
  seguindo: number;
  figurinhas: { total: number; catalogo: number; raridades: Record<Rarity, { tem: number; total: number }>; /** `raras`: até 3 da pessoa naquele álbum, da mais rara para a menos. */ albuns: { slug: string; nome: string; tem: number; total: number; raras: { nome: string; raridade: Rarity; thumb: string | null }[] }[] };
  /** Até 6: as fixadas pelo dono e, se faltar, as mais raras. */
  vitrine: { id: string; nome: string; raridade: string; thumb: string | null; albumSlug: string | null; albumNome: string | null; estrelas: number; fixada: boolean; numero: number }[];
  /** Animes favoritos importados (só leitura). `link` só quando a rota /animes/:id aceita o id. */
  animes: { id: number; titulo: string; capa: string | null; posicao: number | null; link: string }[];
  /** Redes que a pessoa mostrou; o link é montado pelo site. */
  redes: { rede: RedeId; nome: string; usuario: string; url: string | null }[];
  /** Foto do quarto, quando as visitas estiverem abertas (hoje sempre null). */
  quarto: { foto: string } | null;
};

export async function perfilPublico(username: string): Promise<PerfilPublico | null> {
  const premiumPublico = await premiumLigado(null);
  const [p] = await query<{ id: string; username: string; display_name: string | null; bio: string | null; personal_bio: string | null; location: string | null; birthdate: string | null; show_birthday: number; gender: string | null; links: string | null; avatar_url: string | null; cover_url: string | null; created_at: string; status: string; suspended_until: string | null; released_at: string | null; deletion_requested_at: string | null; face_url: string | null; level: number | null; xp: number | null; premium_until: string | null }>(
    `SELECT p.id, p.username, p.display_name, p.bio, p.personal_bio, p.location, p.birthdate, p.show_birthday, p.gender, p.links, p.avatar_url, p.cover_url, u.created_at, u.status, u.suspended_until, u.released_at, u.deletion_requested_at, a.face_url, w.level, w.xp, w.premium_until
       FROM profiles p JOIN users u ON u.id = p.id LEFT JOIN avatars a ON a.user_id = p.id LEFT JOIN wallets w ON w.user_id = p.id
      WHERE p.username = ? LIMIT 1`,
    [username],
  );
  // Só aparece quem poderia entrar agora; a conta da equipe (papel admin) aparece sempre, para o dono ver o perfil antes de abrir o site.
  // Conta com exclusão pedida some na hora (e a anonimizada já não tem @).
  if (!p || p.deletion_requested_at) return null;
  const [papel] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_roles WHERE user_id = ? AND role = 'admin'", [p.id]);
  if (!Number(papel?.n) && !podeEntrar(p, await lerAbertura()).ok) return null;
  const soc = await contagens(p.id); // como nas listas: só contas ativas e com @
  const [albuns, [tot], candidatas, animes, porRaridade, raras] = await Promise.all([
    query<{ id: string; slug: string; name: string; tem: number; total: number }>(
      `SELECT a.id, a.slug, a.name, COUNT(DISTINCT us.sticker_id) AS tem, (SELECT COUNT(*) FROM sticker_catalog c2 WHERE c2.album_id = a.id AND c2.active = 1) AS total
         FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id JOIN sticker_albums a ON a.id = c.album_id
        WHERE us.user_id = ? AND us.count > 0 GROUP BY a.id, a.slug, a.name ORDER BY tem DESC, a.name`,
      [p.id],
    ),
    query<{ total: number }>("SELECT COUNT(DISTINCT sticker_id) AS total FROM user_stickers WHERE user_id = ? AND count > 0", [p.id]),
    query<{ id: string; name: string | null; rarity: string; thumb_url: string | null; slug: string | null; album: string | null; stars: number; favorite: number; first_obtained_at: string }>(
      `SELECT c.id, c.name, c.rarity, c.thumb_url, a.slug, a.name AS album, us.stars, us.favorite, us.first_obtained_at
         FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id LEFT JOIN sticker_albums a ON a.id = c.album_id
        WHERE us.user_id = ? AND us.count > 0
        ORDER BY us.favorite DESC, FIELD(c.rarity, 'lendario', 'epico', 'raro', 'comum'), us.stars DESC, us.first_obtained_at LIMIT 24`,
      [p.id],
    ),
    query<{ anime_id: number; title: string; cover_image: string | null; pinned_position: number | null }>(
      `SELECT anime_id, title, cover_image, pinned_position FROM anime_favorites WHERE user_id = ? ORDER BY pinned_position IS NULL, pinned_position, created_at DESC LIMIT ${MAX_FAVORITOS}`,
      [p.id],
    ).catch(() => []),
    query<{ rarity: Rarity; total: number; tem: number }>(
      "SELECT c.rarity, COUNT(*) AS total, SUM(EXISTS (SELECT 1 FROM user_stickers u WHERE u.user_id = ? AND u.sticker_id = c.id AND u.count > 0)) AS tem FROM sticker_catalog c WHERE c.active = 1 GROUP BY c.rarity",
      [p.id],
    ),
    query<{ album_id: string; name: string | null; rarity: Rarity; thumb: string | null }>(
      `SELECT album_id, name, rarity, thumb FROM (
         SELECT c.album_id, c.name, c.rarity, COALESCE(c.thumb_url, c.image_url) AS thumb,
           ROW_NUMBER() OVER (PARTITION BY c.album_id ORDER BY FIELD(c.rarity, 'lendario', 'epico', 'raro', 'comum'), us.stars DESC, us.first_obtained_at, c.id) AS ordem
           FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.user_id = ? AND us.count > 0 AND c.album_id IS NOT NULL
       ) t WHERE ordem <= 3 ORDER BY album_id, ordem`,
      [p.id],
    ),
  ]);
  const vitrine = ordenarVitrine(candidatas.map((c) => ({ ...c, favorite: !!c.favorite, stars: Number(c.stars), obtidaEm: String(c.first_obtained_at) })));
  const numeros = await numerosDasFigurinhas(vitrine.map((v) => v.id));
  return {
    id: p.id,
    username: p.username,
    nome: p.display_name?.trim() || p.username,
    bio: p.bio,
    sobre: p.personal_bio?.trim() || null,
    sobreHtml: p.personal_bio?.trim() ? markdownToHtml(p.personal_bio.trim()) : null,
    local: p.location?.trim() || null,
    aniversario: Number(p.show_birthday) ? diaEMes(p.birthdate) : null,
    genero: rotuloGenero(p.gender),
    avatar: p.avatar_url ?? p.face_url,
    capa: p.cover_url,
    desde: p.created_at,
    nivel: p.level ? Number(p.level) : levelForXp(Number(p.xp ?? 0)),
    // O selo "Premium" só aparece com o sistema Premium aberto para todos (a página do perfil é pública e cacheável).
    premium: premiumPublico && !!p.premium_until && Date.parse(p.premium_until.replace(" ", "T") + "Z") > Date.now(),
    seguidores: soc.seguidores,
    seguindo: soc.seguindo,
    figurinhas: { total: Number(tot?.total ?? 0), catalogo: porRaridade.reduce((s, r) => s + Number(r.total), 0),
      raridades: Object.fromEntries(RARITIES.map((r) => { const l = porRaridade.find((x) => x.rarity === r); return [r, { tem: Number(l?.tem ?? 0), total: Number(l?.total ?? 0) }]; })) as Record<Rarity, { tem: number; total: number }>,
      albuns: albuns.map((a) => ({ slug: a.slug, nome: a.name, tem: Number(a.tem), total: Number(a.total), raras: raras.filter((r) => r.album_id === a.id).map((r) => ({ nome: r.name?.trim() || "Figurinha", raridade: r.rarity, thumb: r.thumb })) }))
        // Mais completo primeiro. Aqui, e não no SQL: o MariaDB de produção recusa conta com apelido de COUNT no ORDER BY.
        .sort((a, b) => b.tem / Math.max(1, b.total) - a.tem / Math.max(1, a.total)),
    },
    vitrine: vitrine.map((v) => ({ id: v.id, nome: v.name?.trim() || "Figurinha", raridade: v.rarity, thumb: v.thumb_url, albumSlug: v.slug, albumNome: v.album, estrelas: v.stars, fixada: v.favorite, numero: numeros.get(v.id) ?? 0 })),
    animes: animes.map((a) => ({ id: Number(a.anime_id), titulo: a.title, capa: a.cover_image, posicao: a.pinned_position == null ? null : Number(a.pinned_position), link: `/animes/${a.anime_id}` })),
    redes: redesPublicas(lerRedes(p.links)),
    quarto: null,
  };
}

/** Fixa ou desafixa uma figurinha na vitrine do perfil (máx. 6). Só de quem tem a figurinha; a trava de linha evita passar do limite. */
export async function fixarFigurinha(userId: string, stickerId: string, fixar: boolean): Promise<{ ok: true } | { ok: false; erro: string }> {
  const r = await fixarNoBanco(userId, stickerId, fixar);
  if (r.ok && fixar) await registrarEvento(userId, "fixar_figurinha", { ref: "vitrine" });
  return r;
}

async function fixarNoBanco(userId: string, stickerId: string, fixar: boolean): Promise<{ ok: true } | { ok: false; erro: string }> {
  return tx(async (conn) => {
    const linhas = await query<{ sticker_id: string; count: number; favorite: number }>("SELECT sticker_id, `count`, favorite FROM user_stickers WHERE user_id = ? FOR UPDATE", [userId], conn);
    const minha = linhas.find((l) => l.sticker_id === stickerId);
    if (!minha || Number(minha.count) <= 0) return { ok: false as const, erro: "Você ainda não tem esta figurinha." };
    if (fixar && !minha.favorite && linhas.filter((l) => l.favorite).length >= LIMITE_VITRINE) return { ok: false as const, erro: `Você já fixou ${LIMITE_VITRINE}. Desafixe uma antes.` };
    await exec("UPDATE user_stickers SET favorite = ? WHERE user_id = ? AND sticker_id = ?", [fixar ? 1 : 0, userId, stickerId], conn);
    return { ok: true as const };
  });
}

export type AnimeFav = { id: number; titulo: string; capa: string | null };
export type MeuPerfil = { animes: AnimeFav[]; redes: LinkRede[]; vitrine: { id: string; nome: string; thumb: string | null }[]; username: string | null; nome: string; bio: string; sobre: string; local: string; genero: string; aniversario: string; mostrarAniversario: boolean; nivel: number; desde: string; avatar: string | null; capa: string | null; email: string; temSenha: boolean; sessoes: number; usernameLivreEm: string | null };

const TRINTA_DIAS = 30 * 24 * 3600 * 1000;

export async function meuPerfil(userId: string): Promise<MeuPerfil | null> {
  const [r] = await query<{ username: string | null; display_name: string | null; bio: string | null; avatar_url: string | null; cover_url: string | null; email: string; senha: number; sessoes: number; username_changed_at: string | null; personal_bio: string | null; location: string | null; gender: string | null; birthdate: string | null; show_birthday: number | null; links: string | null; level: number | null; xp: number | null; created_at: string }>(
    `SELECT p.username, p.display_name, p.bio, p.avatar_url, p.cover_url, p.username_changed_at, p.personal_bio, p.location, p.gender, p.birthdate, p.show_birthday, p.links, w.level, w.xp, u.created_at, u.email, u.password_hash IS NOT NULL AS senha,
            (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > UTC_TIMESTAMP(3)) AS sessoes
       FROM users u LEFT JOIN profiles p ON p.id = u.id LEFT JOIN wallets w ON w.user_id = u.id WHERE u.id = ?`,
    [userId],
  );
  if (!r) return null;
  const [animes, vitrine] = await Promise.all([
    query<{ anime_id: number; title: string; cover_image: string | null }>(`SELECT anime_id, title, cover_image FROM anime_favorites WHERE user_id = ? ORDER BY pinned_position IS NULL, pinned_position, created_at DESC LIMIT ${MAX_FAVORITOS}`, [userId]).catch(() => []),
    query<{ id: string; name: string | null; thumb_url: string | null }>(
      "SELECT c.id, c.name, c.thumb_url FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.user_id = ? AND us.count > 0 AND us.favorite = 1 ORDER BY us.first_obtained_at LIMIT 6",
      [userId],
    ).catch(() => []),
  ]);
  const livre = r.username_changed_at ? Date.parse(r.username_changed_at.replace(" ", "T") + "Z") + TRINTA_DIAS : 0;
  return {
    animes: animes.map((a) => ({ id: Number(a.anime_id), titulo: a.title, capa: a.cover_image })),
    redes: lerRedes(r.links),
    vitrine: vitrine.map((v) => ({ id: v.id, nome: v.name?.trim() || "Figurinha", thumb: v.thumb_url })),
    username: r.username,
    nome: r.display_name ?? "",
    bio: r.bio ?? "",
    sobre: r.personal_bio ?? "",
    local: r.location ?? "",
    genero: r.gender ?? "",
    aniversario: r.birthdate ? String(r.birthdate).slice(0, 10) : "",
    mostrarAniversario: !!Number(r.show_birthday),
    nivel: r.level ? Number(r.level) : levelForXp(Number(r.xp ?? 0)),
    desde: r.created_at,
    avatar: r.avatar_url,
    capa: r.cover_url,
    email: r.email,
    temSenha: !!Number(r.senha),
    sessoes: Number(r.sessoes),
    usernameLivreEm: livre > Date.now() ? new Date(livre).toISOString() : null,
  };
}

export type ResultadoSalvar = { ok: true } | { ok: false; campo: "nome" | "username" | "bio" | "sobre" | "local" | "genero" | "aniversario" | "redes" | "animes" | "geral"; erro: string };
export type DadosPerfil = { nome: string; username: string; bio: string; sobre: string; local: string; genero: string; aniversario: string; mostrarAniversario: boolean; /** JSON do formulário (lista de {rede, usuario}). */ redes?: unknown; /** Ids do AniList, em ordem (até MAX_FAVORITOS). */ animes?: number[] };

/** Missões: foto, capa e "Sobre você" preenchidos (0 a 3). Nunca lança. */
async function registrarPerfilCompleto(userId: string) {
  await registrarEvento(userId, "completar_perfil", { valor: await LEITORES.completar_perfil!(userId).catch(() => 0) });
}

export async function salvarPerfil(userId: string, d: DadosPerfil): Promise<ResultadoSalvar> {
  const nome = d.nome.trim().replace(/\s+/g, " ");
  const bio = d.bio.trim();
  const username = d.username.trim().replace(/^@/, "").toLowerCase();
  if (nome.length > LIMITES.nome) return { ok: false, campo: "nome", erro: `O nome pode ter até ${LIMITES.nome} caracteres.` };
  if (bio.length > LIMITES.bio) return { ok: false, campo: "bio", erro: `A bio pode ter até ${LIMITES.bio} caracteres.` };
  const det = validarDetalhes({ sobre: d.sobre, local: d.local, genero: d.genero, aniversario: d.aniversario, mostrarAniversario: d.mostrarAniversario });
  if (!det.ok) return det;
  const redes = validarRedes(d.redes);
  if (!redes.ok) return { ok: false, campo: "redes", erro: redes.erro };
  const ids = d.animes ? [...new Set(d.animes.filter((n) => Number.isInteger(n) && n > 0))] : null;
  if (ids && ids.length > MAX_FAVORITOS) return { ok: false, campo: "animes", erro: `Até ${MAX_FAVORITOS} animes favoritos.` };
  const atual = await meuPerfil(userId);
  if (!atual) return { ok: false, campo: "geral", erro: "Conta não encontrada." };
  const mudouUsername = !!username && chaveUsername(username) !== chaveUsername(atual.username ?? "");
  if (!username && !atual.username) return { ok: false, campo: "username", erro: "Escolha um @." };
  if (mudouUsername) {
    const motivo = motivoUsernameInvalido(username);
    if (motivo) return { ok: false, campo: "username", erro: `@ inválido: ${motivo}.` };
    if (atual.usernameLivreEm) return { ok: false, campo: "username", erro: `Você só pode trocar o @ de novo depois de ${new Intl.DateTimeFormat("pt-BR").format(new Date(atual.usernameLivreEm))}.` };
    const [outro] = await query<{ id: string }>("SELECT id FROM profiles WHERE username = ? AND id <> ?", [username, userId]);
    if (outro) return { ok: false, campo: "username", erro: "Esse @ já está em uso." };
  }
  await exec(
    "INSERT INTO profiles (id, username, display_name, bio, personal_bio, location, gender, birthdate, show_birthday, links, edited_at) VALUES (?,?,?,?,?,?,?,?,?,?, UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE display_name = VALUES(display_name), bio = VALUES(bio), personal_bio = VALUES(personal_bio), location = VALUES(location), gender = VALUES(gender), birthdate = VALUES(birthdate), show_birthday = VALUES(show_birthday), links = VALUES(links), edited_at = UTC_TIMESTAMP(3)" + (mudouUsername ? ", username = VALUES(username), username_changed_at = UTC_TIMESTAMP(3)" : ""),
    [userId, mudouUsername ? username : atual.username, nome || null, bio || null, det.valor.sobre || null, det.valor.local || null, det.valor.genero || null, det.valor.aniversario || null, det.valor.mostrarAniversario ? 1 : 0, redes.valor.length ? JSON.stringify(redes.valor) : null],
  );
  if (ids) await gravarAnimesFavoritos(userId, ids);
  await registrarPerfilCompleto(userId);
  return { ok: true };
}

export async function salvarFoto(userId: string, tipo: "avatar" | "capa", arquivo: FormDataEntryValue | null, /** O pedaço escolhido no encaixe; sem ele, vale o meio da imagem. */ corte: Corte | null = null): Promise<{ ok: true; url: string | null } | { ok: false; erro: string }> {
  if (arquivo === "remover") {
    await exec(`UPDATE profiles SET ${tipo === "avatar" ? "avatar_url" : "cover_url"} = NULL, edited_at = UTC_TIMESTAMP(3) WHERE id = ?`, [userId]);
    return { ok: true, url: null };
  }
  if (!(arquivo instanceof File)) return { ok: false, erro: "Escolha uma imagem." };
  if (arquivo.size > 5 * 1024 * 1024) return { ok: false, erro: "Imagem muito grande: até 5 MB." };
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  if (!isImageBytes(bytes)) return { ok: false, erro: "Esse arquivo não é uma imagem (use JPG, PNG ou WebP)." };
  try {
    const meta = await sharp(bytes).metadata();
    if ((meta.pages ?? 1) > 1) return { ok: false, erro: "Imagem animada não é aceita. Use JPG, PNG ou WebP." };
    // Foto de celular vem deitada com um aviso de rotação: o corte vale para ela já em pé, como a pessoa viu.
    const deitada = (meta.orientation ?? 1) >= 5;
    const [largura, altura] = deitada ? [meta.height!, meta.width!] : [meta.width!, meta.height!];
    const img = corte ? sharp(bytes).rotate().extract(emPixels(corte, largura, altura)) : sharp(bytes).rotate();
    const webp = await (tipo === "avatar" ? img.resize(512, 512, { fit: "cover", position: "centre" }) : img.resize({ width: 1600, withoutEnlargement: true })).webp({ quality: 82 }).toBuffer();
    const url = await saveOwnMedia("perfil", createHash("sha1").update(bytes).update(tipo).update(corte ? textoDoCorte(corte) : "").digest("hex").slice(0, 24), webp);
    await exec(`UPDATE profiles SET ${tipo === "avatar" ? "avatar_url" : "cover_url"} = ?, edited_at = UTC_TIMESTAMP(3) WHERE id = ?`, [url, userId]);
    await registrarPerfilCompleto(userId);
    return { ok: true, url };
  } catch (e) {
    if (e instanceof MediaError) return { ok: false, erro: e.message };
    console.error(`[perfil] foto não processada: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, erro: "Não consegui processar essa imagem. Tente outra." };
  }
}

export async function trocarSenha(userId: string, atual: string, nova: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (nova.length < 8 || nova.length > 200) return { ok: false, erro: "A nova senha precisa ter pelo menos 8 caracteres." };
  const [u] = await query<{ password_hash: string | null }>("SELECT password_hash FROM users WHERE id = ?", [userId]);
  if (!u?.password_hash) return { ok: false, erro: "Esta conta ainda não tem senha. Use “Criar senha”." };
  if (!(await conferirSenha(u.password_hash, atual))) return { ok: false, erro: "A senha atual não confere." };
  await exec("UPDATE users SET password_hash = ?, edited_at = UTC_TIMESTAMP(3) WHERE id = ?", [await hashPassword(nova), userId]);
  return { ok: true };
}

export const sairDeTodos = (userId: string) => encerrarTodas(userId);

/**
 * Tudo o que o site guarda da pessoa, em JSON (LGPD: acesso e portabilidade). Nunca vai a senha, o hash do IP, token ou id de sessão.
 * Cada seção que falha vira lista vazia (uma tabela fora do ar não impede o download).
 */
export async function exportarDados(userId: string) {
  const um = async <T,>(sql: string) => (await query<T>(sql, [userId]))[0] ?? null;
  const lista = (sql: string) => query<Record<string, unknown>>(sql, [userId]).catch(() => []);
  const [conta, perfil, carteira, figurinhas, cosmeticos, posts, consentimentos, sessoes, animes, salvosNoticias, salvosBlog, seguindo, seguidores, comentarios, comentariosBlog, checkins, extrato, notificacoes, avatar, bloqueados, feed, feedCurtidas] = await Promise.all([
    um("SELECT id, email, email_confirmed_at, status, created_at, last_login_at, terms_version, terms_accepted_at, signup_campaign FROM users WHERE id = ?"),
    um("SELECT username, display_name, bio, personal_bio, avatar_url, cover_url, gender, location, birthdate, show_birthday, links, marketing_opt_in, social_email_opt_in, interact_privacy, dm_privacy, dm_blocked_until, show_moments, hide_from_suggestions, created_at FROM profiles WHERE id = ?"),
    um("SELECT ap_coins, rubis, xp, level, streak_days, max_streak_days, premium_until FROM wallets WHERE user_id = ?"),
    lista("SELECT sticker_id, count, stars, favorite, first_obtained_at FROM user_stickers WHERE user_id = ?"),
    lista("SELECT * FROM user_equipped WHERE user_id = ?"),
    lista("SELECT b.title, b.slug, b.status, b.created_at FROM blog_posts b JOIN post_authors a ON a.id = b.author_id JOIN profiles p ON p.username = a.slug WHERE p.id = ? AND a.kind = 'user'"),
    lista("SELECT purpose, granted, version, created_at FROM user_consents WHERE user_id = ? ORDER BY created_at DESC"),
    lista("SELECT user_agent, created_at, last_seen_at, expires_at FROM sessions WHERE user_id = ? ORDER BY last_seen_at DESC"),
    lista("SELECT anime_id, title, pinned_position, created_at FROM anime_favorites WHERE user_id = ? ORDER BY pinned_position IS NULL, pinned_position"),
    lista("SELECT post_id, created_at FROM post_bookmarks WHERE user_id = ? ORDER BY created_at DESC"),
    lista("SELECT post_id, created_at FROM blog_post_bookmarks WHERE user_id = ? ORDER BY created_at DESC"),
    lista("SELECT p.username, f.created_at FROM user_follows f JOIN profiles p ON p.id = f.following_id WHERE f.follower_id = ? ORDER BY f.created_at DESC"),
    lista("SELECT p.username, f.created_at FROM user_follows f JOIN profiles p ON p.id = f.follower_id WHERE f.following_id = ? ORDER BY f.created_at DESC"),
    lista("SELECT post_id, content, created_at FROM post_comments WHERE author_id = ? AND post_id NOT IN (SELECT id FROM blog_posts) AND post_id NOT IN (SELECT id FROM feed_posts) ORDER BY created_at DESC LIMIT 5000"),
    lista("SELECT post_id AS blog_post_id, content, created_at FROM post_comments WHERE author_id = ? AND post_id IN (SELECT id FROM blog_posts) ORDER BY created_at DESC LIMIT 5000"),
    lista("SELECT streak_day, created_at FROM check_ins WHERE user_id = ? ORDER BY created_at DESC LIMIT 2000"),
    lista("SELECT * FROM wallet_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 5000"),
    lista("SELECT type, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 2000"),
    lista("SELECT created_at FROM avatars WHERE user_id = ?"),
    lista("SELECT p.username, b.created_at FROM user_blocks b JOIN profiles p ON p.id = b.blocked_id WHERE b.blocker_id = ? ORDER BY b.created_at DESC"),
    lista("SELECT f.id, f.content, f.spoiler, f.anime_id, f.attach_type, f.prompt_day, f.created_at, (SELECT GROUP_CONCAT(i.url) FROM feed_post_images i WHERE i.post_id = f.id) AS fotos FROM feed_posts f WHERE f.author_id = ? AND f.deleted_at IS NULL ORDER BY f.created_at DESC LIMIT 5000"),
    lista("SELECT post_id, created_at FROM feed_likes WHERE user_id = ? ORDER BY created_at DESC LIMIT 5000"),
  ]);
  const respostasNoFeed = await lista("SELECT c.post_id, c.content, c.created_at FROM post_comments c JOIN feed_posts f ON f.id = c.post_id WHERE c.author_id = ? ORDER BY c.created_at DESC LIMIT 5000");
  const mensagens = await exportarMensagens(userId);
  return {
    mensagens,
    leia_me: "Cópia dos dados da sua conta no Anime Profile (LGPD). Datas em UTC. Não incluímos senha, tokens nem identificadores técnicos de segurança. Seções: conta, perfil (inclui as redes em `links`), carteira e extrato, figurinhas e itens equipados, blog (seus posts), feed (publicações e curtidas), comentários, salvos, seguidores, seguindo e bloqueados (só @), animes favoritos, check-ins, notificações, avatar, aparelhos (sessões), consentimentos e mensagens (só o que você enviou; do outro lado, apenas o @).",
    gerado_em: new Date().toISOString(),
    conta,
    perfil,
    carteira,
    extrato,
    figurinhas,
    equipado: cosmeticos,
    blog: posts,
    feed: { publicacoes: feed, curtidas: feedCurtidas },
    comentarios: { noticias: comentarios, blog: comentariosBlog, feed: respostasNoFeed },
    salvos: { noticias: salvosNoticias, blog: salvosBlog },
    seguindo,
    seguidores,
    bloqueados,
    animes_favoritos: animes,
    checkins,
    notificacoes,
    avatar,
    aparelhos: sessoes,
    consentimentos,
  };
}

/** @ livre para esta conta? Mesmas regras do `salvarPerfil`, para o aviso "Disponível" enquanto digita. */
export async function conferirUsername(userId: string, bruto: string): Promise<{ ok: true } | { ok: false; motivo: string }> {
  const username = bruto.trim().replace(/^@/, "").toLowerCase();
  const atual = await meuPerfil(userId);
  if (!atual) return { ok: false, motivo: "Conta não encontrada." };
  if (username && chaveUsername(username) === chaveUsername(atual.username ?? "")) return { ok: true };
  const motivo = motivoUsernameInvalido(username);
  if (motivo) return { ok: false, motivo: `Não vale: ${motivo}.` };
  const [outro] = await query<{ id: string }>("SELECT id FROM profiles WHERE username = ? AND id <> ?", [username, userId]);
  return outro ? { ok: false, motivo: "Esse @ já está em uso." } : { ok: true };
}

/**
 * Troca a lista de animes favoritos da pessoa. O que ela já tinha (inclusive os importados do site antigo) mantém título e capa;
 * um anime novo só entra se existir no nosso catálogo, e título e capa vêm do catálogo, nunca do navegador.
 */
async function gravarAnimesFavoritos(userId: string, ids: number[]) {
  const antigos = await query<{ anime_id: number; title: string; cover_image: string | null; format: string | null }>("SELECT anime_id, title, cover_image, format FROM anime_favorites WHERE user_id = ?", [userId]);
  const mapa = new Map<number, { title: string; cover: string | null; format: string | null }>(antigos.map((a) => [Number(a.anime_id), { title: a.title, cover: a.cover_image, format: a.format }]));
  const novos = ids.filter((id) => !mapa.has(id));
  if (novos.length) {
    const achados = await query<{ anilist_id: number; title: string; cover_url: string | null; format: string | null }>(`SELECT anilist_id, title, cover_url, format FROM anime_catalog WHERE is_adult = 0 AND anilist_id IN (${novos.map(() => "?").join(",")})`, novos);
    for (const a of achados) mapa.set(Number(a.anilist_id), { title: a.title, cover: a.cover_url, format: a.format });
  }
  const validos = ids.filter((id) => mapa.has(id));
  await tx(async (conn) => {
    await exec("DELETE FROM anime_favorites WHERE user_id = ?", [userId], conn);
    for (const [i, id] of validos.entries()) {
      const a = mapa.get(id)!;
      await exec("INSERT INTO anime_favorites (user_id, anime_id, title, cover_image, format, pinned_position) VALUES (?,?,?,?,?,?)", [userId, id, a.title, a.cover, a.format, i + 1], conn);
    }
  });
}
