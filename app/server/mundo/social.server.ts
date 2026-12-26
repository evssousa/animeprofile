// Visitas, curtidas, vitrine, denúncias e moderação dos quartos otaku dos usuários (entrega 6, docs/plano-quarto-otaku.md,
// passo 95). Sem regra de quem pode: as rotas conferem (sessão no público, requireAdmin + ?como na prévia do painel).
// A visita trabalha só com o @ (username): o id do dono nunca vai para a página.
import { haBloqueio } from "../social/bloqueio.server";
import { exec, query, tx } from "~/server/db.server";
import { ESTILO_PADRAO, estiloSchema, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";
import type { Look } from "~/lib/mundo/avatar";
import {
  conferirDenuncia, conferirMotivoEsconder, DIAS_EM_ALTA, LIMITE_CURTIDAS_HORA, LIMITE_DENUNCIAS_DIA, lerVisibilidade, MIN_PECAS_VITRINE, podeVisitar,
  POR_PAGINA, type AbaVitrine, type EstadoQuarto, type Visibilidade,
} from "~/lib/mundo/vitrine";
import { obterBonecoDoUsuario } from "./avatares.server";
import { itensDoLugar, vestiveisDoLook } from "./editor-lugar.server";
import type { Movel } from "~/components/mundo/EditorLugar";
import { COLUNAS_LUGAR, montarLugar, type LinhaLugar, type LugarSalvo } from "./lugares.server";

/** B5 (plano-contas-fase2.md): virar true na abertura do login. Fechado: /quartos e /u/:username/quarto mostram o "volta em breve". */
export const VISITAS_ABERTAS = false;

const USERNAME = /^[A-Za-z0-9_.-]{1,40}$/;
const COLUNAS_PL = COLUNAS_LUGAR.split(", ").map((c) => `pl.${c}`).join(", ");
const PECAS_SQL = "(SELECT COUNT(*) FROM place_pieces pp WHERE pp.place_id = pl.id)";

type DonoQuarto = { id: string; nome: string; username: string; retrato: string | null };

type QuartoEncontrado = {
  lugar: LugarSalvo;
  dono: DonoQuarto;
  estado: EstadoQuarto;
  thumbAt: string | null;
  updatedAt: string;
  hidden: { em: string; motivo: string } | null;
  featured: boolean;
};

const nomeDe = (display: string | null, username: string | null) => display?.trim() || username || "Usuário";

/** O quarto de um @ (sem diferenciar maiúsculas), com o estado para as regras de visita. Null se o @ ou o quarto não existe. */
export async function quartoPorUsername(username: string): Promise<QuartoEncontrado | null> {
  if (!USERNAME.test(username)) return null;
  const [l] = await query<LinhaLugar & {
    visibility: string; thumb_at: string | null; updated_at: string; featured_at: string | null; hidden_at: string | null; hidden_reason: string | null;
    user_id: string; u_status: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; pecas: number;
  }>(
    `SELECT ${COLUNAS_PL}, pl.visibility, pl.thumb_at, pl.updated_at, pl.featured_at, pl.hidden_at, pl.hidden_reason, pl.user_id,
            u.status AS u_status, pr.username, pr.display_name, pr.avatar_url, a.face_url, ${PECAS_SQL} AS pecas
     FROM profiles pr JOIN users u ON u.id = pr.id JOIN places pl ON pl.user_id = u.id AND pl.kind = 'quarto' LEFT JOIN avatars a ON a.user_id = u.id
     WHERE pr.username = ? ORDER BY pl.id LIMIT 1`,
    [username],
  );
  if (!l) return null;
  return {
    lugar: await montarLugar(l),
    dono: { id: l.user_id, nome: nomeDe(l.display_name, l.username), username: l.username, retrato: l.face_url ?? l.avatar_url ?? null },
    estado: {
      visibility: lerVisibilidade(l.visibility), hidden: l.hidden_at !== null, donoAtivo: l.u_status === "ativo", temUsername: Boolean(l.username),
      temFoto: Boolean(l.thumb_url), pecas: Number(l.pecas),
    },
    thumbAt: l.thumb_at ? String(l.thumb_at) : null,
    updatedAt: String(l.updated_at),
    hidden: l.hidden_at ? { em: String(l.hidden_at), motivo: l.hidden_reason ?? "" } : null,
    featured: l.featured_at !== null,
  };
}

export type ItemVisita = Movel & { starter: boolean };

export type DadosVisita = {
  lugar: { w: number; d: number; walls: string; estilo: Estilo; pecas: PecaLugar[] };
  itens: ItemVisita[];
  boneco: { look: Look; vestiveis: Awaited<ReturnType<typeof vestiveisDoLook>> };
  dono: { nome: string; username: string; retrato: string | null };
  curtidas: number;
  curtiu: boolean;
  ehDono: boolean;
  visibility: Visibilidade;
  escondido: { motivo: string } | null;
  pecas: number;
  atualizadoEm: string;
  fotoUrl: string | null;
};

/** Tudo o que a página de visita precisa, ou null se quem vê não pode visitar (mesma resposta para todos os casos). */
export async function dadosDaVisita(username: string, viewerId: string | null): Promise<DadosVisita | null> {
  const q = await quartoPorUsername(username);
  if (!q) return null;
  const ehDono = viewerId !== null && viewerId === q.dono.id;
  if (!podeVisitar(q.estado, ehDono)) return null;
  const [itens, boneco, curtidas, curtiu] = await Promise.all([
    itensDoLugar(q.lugar.pecas.map((p) => p.item)),
    obterBonecoDoUsuario(q.dono.id),
    contarCurtidas([q.lugar.id]),
    viewerId ? query<{ n: number }>("SELECT 1 AS n FROM place_likes WHERE place_id = ? AND user_id = ?", [q.lugar.id, viewerId]) : Promise.resolve([]),
  ]);
  return {
    lugar: { w: q.lugar.w, d: q.lugar.d, walls: q.lugar.walls, estilo: q.lugar.estilo ?? ESTILO_PADRAO, pecas: q.lugar.pecas },
    itens,
    boneco: { look: boneco.look, vestiveis: await vestiveisDoLook(boneco.look) },
    dono: { nome: q.dono.nome, username: q.dono.username, retrato: q.dono.retrato },
    curtidas: curtidas.get(q.lugar.id)?.total ?? 0,
    curtiu: curtiu.length > 0,
    ehDono,
    visibility: q.estado.visibility,
    escondido: ehDono && q.hidden ? { motivo: q.hidden.motivo } : null,
    pecas: q.estado.pecas,
    atualizadoEm: q.thumbAt ?? q.updatedAt,
    fotoUrl: q.lugar.thumbUrl,
  };
}

/** Curtidas por quarto: total e dos últimos 7 dias. */
export async function contarCurtidas(placeIds: number[]): Promise<Map<number, { total: number; semana: number }>> {
  const m = new Map<number, { total: number; semana: number }>();
  if (!placeIds.length) return m;
  const linhas = await query<{ place_id: number; total: number; semana: number | string | null }>(
    `SELECT place_id, COUNT(*) AS total, SUM(created_at >= NOW(3) - INTERVAL ${DIAS_EM_ALTA} DAY) AS semana FROM place_likes WHERE place_id IN (${placeIds.map(() => "?").join(",")}) GROUP BY place_id`,
    placeIds,
  );
  for (const l of linhas) m.set(Number(l.place_id), { total: Number(l.total), semana: Number(l.semana ?? 0) });
  return m;
}

export type RespostaCurtir = { ok: true; curtidas: number; curtiu: boolean } | { ok: false; erro: string };

async function alvoDaAcao(username: string, userId: string): Promise<{ ok: true; q: QuartoEncontrado } | { ok: false; erro: string }> {
  const q = await quartoPorUsername(username);
  if (!q || !podeVisitar(q.estado, q.dono.id === userId)) return { ok: false, erro: "Este quarto não está aberto para visitas." };
  const [u] = await query<{ status: string }>("SELECT status FROM users WHERE id = ?", [userId]);
  if (!u || u.status !== "ativo") return { ok: false, erro: "Sua conta não pode fazer isso agora." };
  return { ok: true, q };
}

async function respostaCurtida(placeId: number, userId: string): Promise<RespostaCurtir> {
  const c = await contarCurtidas([placeId]);
  const [eu] = await query<{ n: number }>("SELECT 1 AS n FROM place_likes WHERE place_id = ? AND user_id = ?", [placeId, userId]);
  return { ok: true, curtidas: c.get(placeId)?.total ?? 0, curtiu: Boolean(eu) };
}

/** Curte o quarto de um @ (uma vez por usuário e quarto). */
export async function curtir(username: string, userId: string): Promise<RespostaCurtir> {
  const a = await alvoDaAcao(username, userId);
  if (!a.ok) return a;
  if (a.q.dono.id === userId) return { ok: false, erro: "Esse é o seu quarto." };
  if (await haBloqueio(userId, a.q.dono.id)) return { ok: false, erro: "Não dá para curtir esse quarto agora." };
  const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM place_likes WHERE user_id = ? AND created_at >= NOW(3) - INTERVAL 1 HOUR", [userId]);
  if (Number(n) >= LIMITE_CURTIDAS_HORA) return { ok: false, erro: "Calma! Você curtiu muitos quartos agora. Tente daqui a pouco." };
  // Entrega 7: recompensa ao dono por curtida recebida (teto diário), registrada no extrato.
  await exec("INSERT IGNORE INTO place_likes (place_id, user_id) VALUES (?, ?)", [a.q.lugar.id, userId]);
  return respostaCurtida(a.q.lugar.id, userId);
}

export async function descurtir(username: string, userId: string): Promise<RespostaCurtir> {
  const a = await alvoDaAcao(username, userId);
  if (!a.ok) return a;
  await exec("DELETE FROM place_likes WHERE place_id = ? AND user_id = ?", [a.q.lugar.id, userId]);
  return respostaCurtida(a.q.lugar.id, userId);
}

/** Denuncia o quarto de um @ (uma vez por usuário e quarto, até 10 por dia). */
export async function denunciar(username: string, userId: string, motivo: unknown, nota: unknown): Promise<{ ok: boolean; msg: string }> {
  const problema = conferirDenuncia(motivo, nota);
  if (problema) return { ok: false, msg: problema };
  const a = await alvoDaAcao(username, userId);
  if (!a.ok) return { ok: false, msg: a.erro };
  if (a.q.dono.id === userId) return { ok: false, msg: "Esse é o seu quarto." };
  const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM reports WHERE reporter_id = ? AND created_at >= NOW(3) - INTERVAL 1 DAY", [userId]);
  if (Number(n) >= LIMITE_DENUNCIAS_DIA) return { ok: false, msg: "Você já mandou muitas denúncias hoje. Tente amanhã." };
  const t = typeof nota === "string" ? nota.trim() : "";
  try {
    await exec("INSERT INTO reports (target_type, target_id, reporter_id, reason, note) VALUES ('quarto', ?, ?, ?, ?)", [String(a.q.lugar.id), userId, motivo, t || null]);
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") return { ok: false, msg: "Você já denunciou este quarto. A equipe vai olhar." };
    throw e;
  }
  return { ok: true, msg: "Obrigado! A equipe vai olhar." };
}

/** Público ou só eu (o quarto é achado pelo user_id). */
export async function mudarVisibilidade(userId: string, v: Visibilidade): Promise<boolean> {
  const r = await exec("UPDATE places SET visibility = ?, updated_at = updated_at WHERE user_id = ? AND kind = 'quarto'", [v, userId]);
  return r.affected > 0;
}

/** Grava a foto do quarto do usuário; recusa (false) outra foto em menos de 10 s. */
export async function salvarFotoDoQuarto(userId: string, url: string): Promise<boolean> {
  if (!url.startsWith("/media/mundo/")) return false;
  const r = await exec(
    "UPDATE places SET thumb_url = ?, thumb_at = NOW(3), updated_at = updated_at WHERE user_id = ? AND kind = 'quarto' AND (thumb_at IS NULL OR thumb_at < NOW(3) - INTERVAL 10 SECOND)",
    [url, userId],
  );
  return r.affected > 0;
}

// ---------- vitrine ----------

export type CartaoQuarto = {
  username: string; nome: string; retrato: string | null; fotoUrl: string | null; w: number; d: number; pecas: number; curtidas: number; semana: number; destaque: boolean;
};

type LinhaCartao = {
  id: number; w: number; d: number; thumb_url: string | null; featured_at: string | null; username: string; display_name: string | null; avatar_url: string | null;
  face_url: string | null; pecas: number; total: number | string; semana: number | string;
};

const BASE_CARTAO = `SELECT pl.id, pl.w, pl.d, pl.thumb_url, pl.featured_at, pr.username, pr.display_name, pr.avatar_url, a.face_url, ${PECAS_SQL} AS pecas,
    COALESCE(c.total, 0) AS total, COALESCE(c.semana, 0) AS semana
  FROM places pl JOIN users u ON u.id = pl.user_id JOIN profiles pr ON pr.id = u.id LEFT JOIN avatars a ON a.user_id = u.id
  LEFT JOIN (SELECT place_id, COUNT(*) AS total, SUM(created_at >= NOW(3) - INTERVAL ${DIAS_EM_ALTA} DAY) AS semana FROM place_likes GROUP BY place_id) c ON c.place_id = pl.id`;

/** Condições de "visitável por todos" (podeVisitar sem ser dono). */
const VISITAVEL = "pl.kind = 'quarto' AND pl.visibility = 'publico' AND pl.hidden_at IS NULL AND u.status = 'ativo' AND pr.username IS NOT NULL";
/** + foto e 5 peças (entraNaVitrine). */
const NA_VITRINE = `${VISITAVEL} AND pl.thumb_url IS NOT NULL AND ${PECAS_SQL} >= ${MIN_PECAS_VITRINE}`;

const paraCartao = (l: LinhaCartao): CartaoQuarto => ({
  username: l.username, nome: nomeDe(l.display_name, l.username), retrato: l.face_url ?? l.avatar_url ?? null, fotoUrl: l.thumb_url, w: l.w, d: l.d,
  pecas: Number(l.pecas), curtidas: Number(l.total), semana: Number(l.semana), destaque: l.featured_at !== null,
});

const ORDEM_ABA: Record<AbaVitrine, { onde: string; ordem: string }> = {
  // Nunca vazia: depois dos curtidos na semana vêm os mais curtidos de sempre e, sem nenhuma curtida, os mais novos.
  "em-alta": { onde: "", ordem: "semana DESC, total DESC, pl.thumb_at DESC, pl.id DESC" },
  "mais-curtidos": { onde: "AND COALESCE(c.total, 0) >= 1", ordem: "total DESC, pl.thumb_at DESC, pl.id DESC" },
  novos: { onde: "", ordem: "pl.thumb_at DESC, pl.id DESC" },
};

export async function listarVitrine({ aba, pagina }: { aba: AbaVitrine; pagina: number }): Promise<{ destaques: CartaoQuarto[]; itens: CartaoQuarto[]; temMais: boolean }> {
  const o = ORDEM_ABA[aba];
  const [destaques, linhas] = await Promise.all([
    query<LinhaCartao>(`${BASE_CARTAO} WHERE ${NA_VITRINE} AND pl.featured_at IS NOT NULL ORDER BY pl.featured_at DESC LIMIT 4`),
    query<LinhaCartao>(`${BASE_CARTAO} WHERE ${NA_VITRINE} ${o.onde} ORDER BY ${o.ordem} LIMIT ${POR_PAGINA + 1} OFFSET ${(Math.max(1, pagina) - 1) * POR_PAGINA}`),
  ]);
  return { destaques: destaques.map(paraCartao), itens: linhas.slice(0, POR_PAGINA).map(paraCartao), temMais: linhas.length > POR_PAGINA };
}

/** "Mais quartos para visitar": em alta primeiro, depois os novos; sem o atual. */
export async function maisQuartos(excetoUsername: string, n = 4): Promise<CartaoQuarto[]> {
  const linhas = await query<LinhaCartao>(`${BASE_CARTAO} WHERE ${NA_VITRINE} AND pr.username <> ? ORDER BY semana DESC, pl.thumb_at DESC, pl.id DESC LIMIT ${Math.max(1, Math.min(n, 12))}`, [excetoUsername]);
  return linhas.map(paraCartao);
}

export type QuartoNoPerfil = {
  /** O quarto pode ser visitado por qualquer pessoa (público, não escondido). Sem isso, não vai a foto. */
  visitavel: boolean;
  foto: string | null;
  curtidas: number;
  pecas: number;
  retrato: string | null;
  /** Foto do boneco de corpo inteiro (topo do perfil). Null: tem boneco salvo, mas a foto ainda não foi tirada. */
  corpo: string | null;
  /** O boneco do dono, para a cena das interações (o visual é público). */
  boneco: { look: Look; vestiveis: Awaited<ReturnType<typeof vestiveisDoLook>> };
};

/** O que o perfil público mostra do Quarto Otaku (página cacheável: nada de quem vê). Null se a conta não está ativa. */
export async function quartoNoPerfil(username: string): Promise<QuartoNoPerfil | null> {
  if (!USERNAME.test(username)) return null;
  const [p] = await query<{ id: string; status: string; avatar_url: string | null; face_url: string | null; body_url: string | null }>(
    "SELECT u.id, u.status, pr.avatar_url, a.face_url, a.body_url FROM profiles pr JOIN users u ON u.id = pr.id LEFT JOIN avatars a ON a.user_id = u.id WHERE pr.username = ? LIMIT 1",
    [username],
  );
  if (!p || p.status !== "ativo") return null;
  const [q, boneco] = await Promise.all([quartoPorUsername(username), obterBonecoDoUsuario(p.id)]);
  const visitavel = q ? podeVisitar(q.estado, false) : false;
  const curtidas = q && visitavel ? ((await contarCurtidas([q.lugar.id])).get(q.lugar.id)?.total ?? 0) : 0;
  return {
    visitavel,
    foto: visitavel ? (q?.lugar.thumbUrl ?? null) : null,
    curtidas,
    pecas: visitavel ? (q?.estado.pecas ?? 0) : 0,
    retrato: p.face_url ?? p.avatar_url ?? null,
    corpo: boneco.version === 0 ? "/mundo/boneco-padrao.webp" : p.body_url,
    boneco: { look: boneco.look, vestiveis: await vestiveisDoLook(boneco.look) },
  };
}

export type ResumoSocial = {
  visibility: Visibilidade; curtidas: number; semana: number; escondido: { motivo: string } | null; temFoto: boolean; naVitrine: boolean; pecas: number; username: string | null;
};

/** Para o cartão "Visitas" do Meu quarto e a ficha do painel. Null se ainda não tem quarto. */
export async function resumoSocial(userId: string): Promise<ResumoSocial | null> {
  const [l] = await query<{ id: number; visibility: string; hidden_at: string | null; hidden_reason: string | null; thumb_url: string | null; pecas: number; username: string | null; u_status: string }>(
    `SELECT pl.id, pl.visibility, pl.hidden_at, pl.hidden_reason, pl.thumb_url, ${PECAS_SQL} AS pecas, pr.username, u.status AS u_status
     FROM places pl JOIN users u ON u.id = pl.user_id LEFT JOIN profiles pr ON pr.id = u.id WHERE pl.user_id = ? AND pl.kind = 'quarto' ORDER BY pl.id LIMIT 1`,
    [userId],
  );
  if (!l) return null;
  const c = (await contarCurtidas([Number(l.id)])).get(Number(l.id));
  const visibility = lerVisibilidade(l.visibility);
  const estado: EstadoQuarto = { visibility, hidden: l.hidden_at !== null, donoAtivo: l.u_status === "ativo", temUsername: Boolean(l.username), temFoto: Boolean(l.thumb_url), pecas: Number(l.pecas) };
  return {
    visibility, curtidas: c?.total ?? 0, semana: c?.semana ?? 0, escondido: l.hidden_at ? { motivo: l.hidden_reason ?? "" } : null, temFoto: estado.temFoto,
    naVitrine: podeVisitar(estado, false) && estado.temFoto && estado.pecas >= MIN_PECAS_VITRINE, pecas: estado.pecas, username: l.username,
  };
}

// ---------- painel: moderação ----------

export const FILTROS_ADMIN = ["todos", "vitrine", "destaques", "privados", "escondidos", "sem-foto", "denunciados"] as const;
export type FiltroAdmin = (typeof FILTROS_ADMIN)[number];

const DENUNCIA_ABERTA = "EXISTS (SELECT 1 FROM reports r WHERE r.target_type = 'quarto' AND r.target_id = CAST(pl.id AS CHAR) COLLATE utf8mb4_unicode_ci AND r.status = 'aberta')";
const ONDE_FILTRO: Record<FiltroAdmin, string> = {
  todos: "1 = 1",
  vitrine: NA_VITRINE,
  destaques: "pl.featured_at IS NOT NULL",
  privados: "pl.visibility = 'privado'",
  escondidos: "pl.hidden_at IS NOT NULL",
  "sem-foto": "pl.thumb_url IS NULL",
  denunciados: DENUNCIA_ABERTA,
};

export type QuartoAdmin = {
  placeId: number; userId: string; nome: string; username: string | null; retrato: string | null; fotoUrl: string | null; thumbAt: string | null; w: number; d: number;
  pecas: number; curtidas: number; semana: number; visibility: Visibilidade; destaque: boolean; escondido: { motivo: string } | null; denunciasAbertas: number;
  naVitrine: boolean;
};

export async function listarQuartosAdmin({ filtro, busca }: { filtro: FiltroAdmin; busca: string }): Promise<{ itens: QuartoAdmin[]; contagem: Record<FiltroAdmin, number>; denunciasAbertas: number }> {
  const de = "FROM places pl JOIN users u ON u.id = pl.user_id LEFT JOIN profiles pr ON pr.id = u.id LEFT JOIN avatars a ON a.user_id = u.id WHERE pl.kind = 'quarto'";
  const b = busca.trim().replace(/^@/, "").slice(0, 40);
  const ondeBusca = b ? "AND (pr.username LIKE ? OR pr.display_name LIKE ?)" : "";
  const params = b ? [`%${b}%`, `%${b}%`] : [];
  const linhas = await query<{
    id: number; user_id: string; username: string | null; display_name: string | null; avatar_url: string | null; face_url: string | null; thumb_url: string | null;
    thumb_at: string | null; w: number; d: number; pecas: number; visibility: string; featured_at: string | null; hidden_at: string | null; hidden_reason: string | null;
    denuncias: number; na_vitrine: number;
  }>(
    `SELECT pl.id, pl.user_id, pr.username, pr.display_name, pr.avatar_url, a.face_url, pl.thumb_url, pl.thumb_at, pl.w, pl.d, ${PECAS_SQL} AS pecas, pl.visibility,
            pl.featured_at, pl.hidden_at, pl.hidden_reason,
            (SELECT COUNT(*) FROM reports r WHERE r.target_type = 'quarto' AND r.target_id = CAST(pl.id AS CHAR) COLLATE utf8mb4_unicode_ci AND r.status = 'aberta') AS denuncias,
            (${NA_VITRINE}) AS na_vitrine
     ${de} AND ${ONDE_FILTRO[filtro]} ${ondeBusca} ORDER BY pl.updated_at DESC, pl.id DESC LIMIT 50`,
    params,
  );
  const cont = await query<Record<FiltroAdmin, number | string>>(
    `SELECT COUNT(*) AS todos, ${FILTROS_ADMIN.filter((f) => f !== "todos").map((f) => `COALESCE(SUM(${ONDE_FILTRO[f]}), 0) AS \`${f}\``).join(", ")} ${de}`,
  );
  const curt = await contarCurtidas(linhas.map((l) => Number(l.id)));
  const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM reports WHERE status = 'aberta'");
  return {
    itens: linhas.map((l) => ({
      placeId: Number(l.id), userId: l.user_id, nome: nomeDe(l.display_name, l.username), username: l.username, retrato: l.face_url ?? l.avatar_url ?? null,
      fotoUrl: l.thumb_url, thumbAt: l.thumb_at ? String(l.thumb_at) : null, w: l.w, d: l.d, pecas: Number(l.pecas),
      curtidas: curt.get(Number(l.id))?.total ?? 0, semana: curt.get(Number(l.id))?.semana ?? 0, visibility: lerVisibilidade(l.visibility),
      destaque: l.featured_at !== null, escondido: l.hidden_at ? { motivo: l.hidden_reason ?? "" } : null, denunciasAbertas: Number(l.denuncias),
      naVitrine: Boolean(Number(l.na_vitrine)),
    })),
    contagem: Object.fromEntries(FILTROS_ADMIN.map((f) => [f, Number(cont[0]?.[f] ?? 0)])) as Record<FiltroAdmin, number>,
    denunciasAbertas: Number(n),
  };
}

async function donoDoQuarto(placeId: number): Promise<{ userId: string; username: string | null } | null> {
  if (!Number.isInteger(placeId) || placeId <= 0) return null;
  const [l] = await query<{ user_id: string; username: string | null }>(
    "SELECT pl.user_id, pr.username FROM places pl LEFT JOIN profiles pr ON pr.id = pl.user_id WHERE pl.id = ? AND pl.kind = 'quarto' AND pl.user_id IS NOT NULL",
    [placeId],
  );
  return l ? { userId: l.user_id, username: l.username } : null;
}

const registrar = (alvo: string, acao: string, detalhe: string, motivo: string | null = null) =>
  exec("INSERT INTO admin_log (admin_id, target_user_id, action, detail, reason) VALUES (NULL, ?, ?, ?, ?)", [alvo, acao, detalhe, motivo]);

export async function destacar(placeId: number, sim: boolean): Promise<boolean> {
  const d = await donoDoQuarto(placeId);
  if (!d) return false;
  await exec(`UPDATE places SET featured_at = ${sim ? "NOW(3)" : "NULL"}, updated_at = updated_at WHERE id = ? AND kind = 'quarto'`, [placeId]);
  await registrar(d.userId, sim ? "quarto_destacar" : "quarto_tirar_destaque", `quarto ${placeId} (@${d.username ?? "-"})`);
  return true;
}

export async function esconder(placeId: number, motivo: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  const problema = conferirMotivoEsconder(motivo);
  if (problema) return { ok: false, erro: problema };
  const d = await donoDoQuarto(placeId);
  if (!d) return { ok: false, erro: "Quarto não encontrado." };
  const t = motivo.trim();
  await exec("UPDATE places SET hidden_at = NOW(3), hidden_reason = ?, updated_at = updated_at WHERE id = ? AND kind = 'quarto'", [t, placeId]);
  await registrar(d.userId, "quarto_esconder", `quarto ${placeId} (@${d.username ?? "-"})`, t);
  return { ok: true };
}

export async function mostrar(placeId: number): Promise<boolean> {
  const d = await donoDoQuarto(placeId);
  if (!d) return false;
  await exec("UPDATE places SET hidden_at = NULL, hidden_reason = NULL, updated_at = updated_at WHERE id = ? AND kind = 'quarto'", [placeId]);
  await registrar(d.userId, "quarto_mostrar", `quarto ${placeId} (@${d.username ?? "-"})`);
  return true;
}

// ---------- painel: denúncias ----------

export const STATUS_DENUNCIA = ["aberta", "resolvida", "descartada"] as const;
export type StatusDenuncia = (typeof STATUS_DENUNCIA)[number];

export type GrupoDenuncias = {
  quarto: { placeId: number; userId: string; nome: string; username: string | null; fotoUrl: string | null; visibility: Visibilidade; escondido: { motivo: string } | null; destaque: boolean };
  denuncias: { id: number; motivo: string; nota: string | null; por: { id: string; nome: string; username: string | null }; criadaEm: string; resolvidaEm: string | null }[];
};

export async function listarDenuncias(status: StatusDenuncia): Promise<{ grupos: GrupoDenuncias[]; contagem: Record<StatusDenuncia, number> }> {
  const linhas = await query<{ id: number; target_id: string; reason: string; note: string | null; created_at: string; resolved_at: string | null; reporter_id: string; username: string | null; display_name: string | null }>(
    `SELECT r.id, r.target_id, r.reason, r.note, r.created_at, r.resolved_at, r.reporter_id, pr.username, pr.display_name
     FROM reports r LEFT JOIN profiles pr ON pr.id = r.reporter_id WHERE r.target_type = 'quarto' AND r.status = ? ORDER BY r.created_at DESC LIMIT 300`,
    [status],
  );
  const ids = [...new Set(linhas.map((l) => Number(l.target_id)).filter((n) => Number.isInteger(n) && n > 0))];
  const quartos = ids.length
    ? await query<{ id: number; user_id: string; username: string | null; display_name: string | null; thumb_url: string | null; visibility: string; hidden_at: string | null; hidden_reason: string | null; featured_at: string | null }>(
        `SELECT pl.id, pl.user_id, pr.username, pr.display_name, pl.thumb_url, pl.visibility, pl.hidden_at, pl.hidden_reason, pl.featured_at
         FROM places pl LEFT JOIN profiles pr ON pr.id = pl.user_id WHERE pl.kind = 'quarto' AND pl.id IN (${ids.map(() => "?").join(",")})`,
        ids,
      )
    : [];
  const porId = new Map(quartos.map((q) => [Number(q.id), q]));
  const grupos = new Map<number, GrupoDenuncias>();
  for (const l of linhas) {
    const q = porId.get(Number(l.target_id));
    if (!q) continue;
    let g = grupos.get(Number(q.id));
    if (!g) {
      g = {
        quarto: { placeId: Number(q.id), userId: q.user_id, nome: nomeDe(q.display_name, q.username), username: q.username, fotoUrl: q.thumb_url, visibility: lerVisibilidade(q.visibility), escondido: q.hidden_at ? { motivo: q.hidden_reason ?? "" } : null, destaque: q.featured_at !== null },
        denuncias: [],
      };
      grupos.set(Number(q.id), g);
    }
    g.denuncias.push({ id: Number(l.id), motivo: l.reason, nota: l.note, por: { id: l.reporter_id, nome: nomeDe(l.display_name, l.username), username: l.username }, criadaEm: String(l.created_at), resolvidaEm: l.resolved_at ? String(l.resolved_at) : null });
  }
  const cont = await query<{ status: string; n: number }>("SELECT status, COUNT(*) AS n FROM reports WHERE target_type = 'quarto' GROUP BY status");
  return { grupos: [...grupos.values()], contagem: Object.fromEntries(STATUS_DENUNCIA.map((s) => [s, Number(cont.find((c) => c.status === s)?.n ?? 0)])) as Record<StatusDenuncia, number> };
}

/** Fecha todas as denúncias abertas de um quarto. */
export async function resolverDenuncias(placeId: number, status: "resolvida" | "descartada"): Promise<number> {
  const d = await donoDoQuarto(placeId);
  if (!d) return 0;
  return tx(async (conn) => {
    const r = await exec("UPDATE reports SET status = ?, resolved_by = 'admin', resolved_at = NOW(3) WHERE target_type = 'quarto' AND target_id = ? AND status = 'aberta'", [status, String(placeId)], conn);
    if (r.affected) await registrar(d.userId, status === "resolvida" ? "denuncia_resolver" : "denuncia_descartar", `quarto ${placeId} (@${d.username ?? "-"}): ${r.affected} denúncia(s)`);
    return r.affected;
  });
}
