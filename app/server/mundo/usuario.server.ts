// Mundo otaku de cada usuário: o quarto (um por usuário nesta entrega), o inventário e o resumo para a ficha do painel.
// Sem regra de quem pode: as rotas conferem (prévia do admin agora; o próprio usuário quando o login abrir).
// O quarto é sempre achado pelo user_id, nunca por um id vindo do formulário. docs/plano-quarto-otaku.md, entrega 5, passo 67.
import { exec, query, tx } from "~/server/db.server";
import { ESTILO_PADRAO, layoutSchema } from "~/lib/mundo/lugar";
import { problemaDoTamanhoUsuario } from "~/lib/mundo/posse";
import { infoPosse, type TipoItem } from "./catalogo.server";
import { COLUNAS_LUGAR, copiarPecas, gravarLayout, lerEstilo, montarLugar, type LinhaLugar, type LugarSalvo, type ModeloResumo, type ResultadoLugar } from "./lugares.server";
import { problemaDosEstilos } from "./estilos.server";
import { registrarEvento } from "../missoes/progresso.server";

const ID_USUARIO = /^[0-9a-f-]{36}$/;

export type UsuarioMundo = { id: string; nome: string; username: string | null; avatarUrl: string | null; status: string };

/** Usuário para a prévia do painel (nunca devolve e-mail). Conta inexistente, id fora do formato ou excluída → null. */
export async function usuarioParaPrevia(id: string): Promise<UsuarioMundo | null> {
  if (!ID_USUARIO.test(id)) return null;
  const [u] = await query<{ id: string; status: string; username: string | null; display_name: string | null; avatar_url: string | null }>(
    "SELECT u.id, u.status, p.username, p.display_name, p.avatar_url FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?",
    [id],
  );
  if (!u || u.status === "excluido") return null;
  return { id: u.id, nome: u.display_name?.trim() || u.username || "Usuário", username: u.username, avatarUrl: u.avatar_url, status: u.status };
}

/** O quarto do usuário (o primeiro, se um dia houver mais), ou null se ainda não tem. */
export async function obterQuartoDoUsuario(userId: string): Promise<LugarSalvo | null> {
  const [l] = await query<LinhaLugar>(`SELECT ${COLUNAS_LUGAR} FROM places WHERE user_id = ? AND kind = 'quarto' ORDER BY id LIMIT 1`, [userId]);
  return l ? montarLugar(l) : null;
}

/** Quartos-modelo "Prontos" que só usam itens do kit inicial ativos (no máximo 3), para a primeira visita. */
export async function opcoesIniciais(): Promise<ModeloResumo[]> {
  const linhas = await query<{ id: number; name: string; description: string | null; status: string; w: number; d: number; thumb_url: string | null; pecas: number; updated_at: string }>(
    `SELECT p.id, p.name, p.description, p.status, p.w, p.d, p.thumb_url, p.updated_at, (SELECT COUNT(*) FROM place_pieces pp WHERE pp.place_id = p.id) AS pecas
     FROM places p
     WHERE p.kind = 'modelo' AND p.user_id IS NULL AND p.status = 'active' AND p.w = p.d AND p.w IN (8, 10, 12)
       AND NOT EXISTS (SELECT 1 FROM place_pieces pp JOIN world_items wi ON wi.id = pp.item_id WHERE pp.place_id = p.id AND (wi.starter = 0 OR wi.status <> 'active'))
     ORDER BY p.sort_order, p.id LIMIT 3`,
  );
  return linhas.map((l) => ({ id: Number(l.id), name: l.name, description: l.description, status: "active", w: l.w, d: l.d, thumbUrl: l.thumb_url, pecas: Number(l.pecas), updatedAt: String(l.updated_at) }));
}

/** Cria o quarto do usuário (vazio 10 × 10 ou a partir de um quarto pronto). Duas abas não criam dois: devolve o que já existe. */
export async function criarQuartoDoUsuario(userId: string, modeloId: number | null): Promise<{ ok: true; id: number } | { ok: false; erro: string }> {
  if (modeloId !== null && !(await opcoesIniciais()).some((m) => m.id === modeloId)) return { ok: false, erro: "Esse quarto pronto não está disponível." };
  return tx(async (conn) => {
    const [u] = await query<{ id: string }>("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId], conn);
    if (!u) return { ok: false, erro: "Usuário não encontrado." };
    const [ja] = await query<{ id: number }>("SELECT id FROM places WHERE user_id = ? AND kind = 'quarto' ORDER BY id LIMIT 1", [userId], conn);
    if (ja) return { ok: true, id: Number(ja.id) };
    if (modeloId !== null) {
      const [m] = await query<{ w: number; d: number; walls: string; style: string | null }>("SELECT w, d, walls, style FROM places WHERE id = ? AND kind = 'modelo' AND user_id IS NULL", [modeloId], conn);
      if (!m) return { ok: false, erro: "Esse quarto pronto não está disponível." };
      const r = await exec("INSERT INTO places (user_id, kind, name, w, d, walls, style, version) VALUES (?, 'quarto', 'Meu quarto', ?, ?, ?, ?, 0)", [userId, m.w, m.d, m.walls, m.style], conn);
      await copiarPecas(conn, modeloId, r.insertId);
      return { ok: true, id: r.insertId };
    }
    const r = await exec("INSERT INTO places (user_id, kind, name, w, d, walls, style, version) VALUES (?, 'quarto', 'Meu quarto', 10, 10, 'fundo,esq', ?, 0)", [userId, JSON.stringify(ESTILO_PADRAO)], conn);
    return { ok: true, id: r.insertId };
  });
}

/** Grava o quarto do usuário com a regra de posse (o lugar é achado pelo user_id). */
export async function salvarQuartoDoUsuario(userId: string, valor: unknown, version: number): Promise<ResultadoLugar> {
  const r = await salvarQuartoNoBanco(userId, valor, version);
  if (r.ok) await registrarEvento(userId, "salvar_quarto", { ref: "quarto" });
  return r;
}

async function salvarQuartoNoBanco(userId: string, valor: unknown, version: number): Promise<ResultadoLugar> {
  const lay = layoutSchema.safeParse(valor);
  if (lay.success) {
    const t = problemaDoTamanhoUsuario(lay.data.w, lay.data.d);
    if (t) return { ok: false, erro: t };
  }
  const ids = lay.success ? [...new Set(lay.data.pecas.map((p) => p.item))] : [];
  const info = await infoPosse(ids);
  return tx(async (conn) => {
    const [l] = await query<LinhaLugar>(`SELECT ${COLUNAS_LUGAR} FROM places WHERE user_id = ? AND kind = 'quarto' ORDER BY id LIMIT 1 FOR UPDATE`, [userId], conn);
    if (!l) return { ok: false, erro: "Quarto não encontrado." };
    if (lay.success) {
      const falta = await problemaDosEstilos(conn, userId, { estilo: lay.data.estilo, w: lay.data.w }, { estilo: lerEstilo(l.style), w: l.w });
      if (falta) return { ok: false, erro: falta };
    }
    const posse = new Map((await query<{ item_id: number; qty: number }>("SELECT item_id, qty FROM world_inventory WHERE user_id = ?", [userId], conn)).map((r) => [Number(r.item_id), Number(r.qty)]));
    return gravarLayout(conn, l, valor, version, { posse: { info, posse } });
  });
}

export type ItemInventario = { id: number; name: string; kind: TipoItem; thumbUrl: string | null; qty: number; source: string; updatedAt: string };

export async function inventarioDoUsuario(userId: string): Promise<ItemInventario[]> {
  const linhas = await query<{ id: number; name: string; kind: string; thumb_url: string | null; qty: number; source: string; updated_at: string }>(
    "SELECT w.id, w.name, w.kind, w.thumb_url, inv.qty, inv.source, inv.updated_at FROM world_inventory inv JOIN world_items w ON w.id = inv.item_id WHERE inv.user_id = ? ORDER BY w.kind, w.sort_order, w.id",
    [userId],
  );
  return linhas.map((l) => ({ id: Number(l.id), name: l.name, kind: l.kind === "vestivel" ? "vestivel" : "movel", thumbUrl: l.thumb_url, qty: Number(l.qty), source: l.source, updatedAt: String(l.updated_at) }));
}

/** Dá cópias de um item ao usuário (pelo painel). Kit inicial e item fora da venda não entram. */
export async function darItem(userId: string, itemId: number, qty = 1): Promise<{ ok: true } | { ok: false; erro: string }> {
  const [i] = await query<{ starter: number; status: string }>("SELECT starter, status FROM world_items WHERE id = ?", [itemId]);
  if (!i || i.status !== "active") return { ok: false, erro: "Item indisponível." };
  if (i.starter) return { ok: false, erro: "Esse item já é do kit inicial." };
  const [u] = await query<{ id: string }>("SELECT id FROM users WHERE id = ?", [userId]);
  if (!u) return { ok: false, erro: "Usuário não encontrado." };
  const n = Math.min(Math.max(1, Math.floor(qty)), 99);
  await exec("INSERT INTO world_inventory (user_id, item_id, qty, source) VALUES (?, ?, ?, 'painel') ON DUPLICATE KEY UPDATE qty = LEAST(qty + VALUES(qty), 999), source = 'painel'", [userId, itemId, n]);
  return { ok: true };
}

/** Tira 1 cópia (na última, a linha sai). Não mexe no quarto nem no boneco (regra "não arranca"). */
export async function tirarItem(userId: string, itemId: number): Promise<boolean> {
  return tx(async (conn) => {
    const [l] = await query<{ qty: number }>("SELECT qty FROM world_inventory WHERE user_id = ? AND item_id = ? FOR UPDATE", [userId, itemId], conn);
    if (!l) return false;
    if (Number(l.qty) <= 1) await exec("DELETE FROM world_inventory WHERE user_id = ? AND item_id = ?", [userId, itemId], conn);
    else await exec("UPDATE world_inventory SET qty = qty - 1 WHERE user_id = ? AND item_id = ?", [userId, itemId], conn);
    return true;
  });
}

export type ResumoMundo = {
  quarto: { w: number; d: number; pecas: number; updatedAt: string } | null;
  boneco: { faceUrl: string | null; updatedAt: string } | null;
  inventario: ItemInventario[];
  kit: { moveis: number; roupas: number };
};

/** Resumo para o cartão "Mundo otaku" da ficha do usuário. */
export async function resumoMundo(userId: string): Promise<ResumoMundo> {
  const [q] = await query<{ w: number; d: number; updated_at: string; pecas: number }>(
    "SELECT p.w, p.d, p.updated_at, (SELECT COUNT(*) FROM place_pieces pp WHERE pp.place_id = p.id) AS pecas FROM places p WHERE p.user_id = ? AND p.kind = 'quarto' ORDER BY p.id LIMIT 1",
    [userId],
  );
  const [b] = await query<{ face_url: string | null; updated_at: string }>("SELECT face_url, updated_at FROM avatars WHERE user_id = ?", [userId]);
  const kit = await query<{ kind: string; n: number }>("SELECT kind, COUNT(*) AS n FROM world_items WHERE starter = 1 AND status = 'active' GROUP BY kind");
  return {
    quarto: q ? { w: q.w, d: q.d, pecas: Number(q.pecas), updatedAt: String(q.updated_at) } : null,
    boneco: b ? { faceUrl: b.face_url, updatedAt: String(b.updated_at) } : null,
    inventario: await inventarioDoUsuario(userId),
    kit: { moveis: Number(kit.find((k) => k.kind === "movel")?.n ?? 0), roupas: Number(kit.find((k) => k.kind === "vestivel")?.n ?? 0) },
  };
}
