// Lugares do mundo otaku (places + place_pieces) do painel: o quarto de teste (kind 'teste') e os quartos-modelo
// (kind 'modelo', vitrine). A entrega 5 reaproveita para o quarto de cada usuário. Sem regra de admin aqui: as rotas
// conferem. docs/plano-quarto-otaku.md, entregas 3 e 4 (fatia B).
import { z } from "zod";
import type { PoolConnection } from "mysql2/promise";
import { exec, query, tx } from "~/server/db.server";
import { conferirPosseLayout, contar, type InfoPosse } from "~/lib/mundo/posse";
import type { ItemGrade } from "~/lib/mundo/grade";
import { lerCelulasTampo } from "~/lib/mundo/tampo";
import { conferirLayout, ESTILO_PADRAO, estiloSchema, layoutSchema, superficiesDe, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";

export type KindPainel = "teste" | "modelo";
export type KindLugar = KindPainel | "quarto";
export type StatusModelo = "draft" | "active";

export type LugarSalvo = {
  id: number;
  kind: KindLugar;
  name: string;
  description: string | null;
  status: StatusModelo;
  thumbUrl: string | null;
  w: number;
  d: number;
  walls: string;
  estilo: Estilo;
  version: number;
  pecas: PecaLugar[];
};

export type LinhaLugar = { id: number; kind: string; name: string; description: string | null; status: string; thumb_url: string | null; w: number; d: number; walls: string; style: string | null; version: number };
type LinhaPeca = { item_id: number; surface: string; x: number; y: number; rot: number; variant: number; colors: string | null };

export const COLUNAS_LUGAR = "id, kind, name, description, status, thumb_url, w, d, walls, style, version";
const COLUNAS = COLUNAS_LUGAR;

export function lerEstilo(s: string | null): Estilo {
  if (!s) return ESTILO_PADRAO;
  try {
    const r = estiloSchema.safeParse(JSON.parse(s));
    return r.success ? r.data : ESTILO_PADRAO;
  } catch {
    return ESTILO_PADRAO;
  }
}

export async function montarLugar(l: LinhaLugar): Promise<LugarSalvo> {
  const pecas = await query<LinhaPeca>("SELECT item_id, surface, x, y, rot, variant, colors FROM place_pieces WHERE place_id = ? ORDER BY id", [l.id]);
  return {
    id: Number(l.id), kind: l.kind as KindLugar, name: l.name, description: l.description, status: l.status === "active" ? "active" : "draft", thumbUrl: l.thumb_url,
    w: l.w, d: l.d, walls: l.walls, estilo: lerEstilo(l.style), version: Number(l.version),
    pecas: pecas.map((p) => ({
      item: Number(p.item_id), surface: p.surface as PecaLugar["surface"], x: p.x, y: p.y, rot: p.rot, variant: p.variant,
      ...(p.colors ? { colors: p.colors.split(",") } : {}),
    })),
  };
}

/** Lugar do painel (sem dono) de um tipo, pelo id; null se não existe ou é de outro tipo. */
export async function obterLugarPainel(id: number, kind: KindPainel): Promise<LugarSalvo | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const [l] = await query<LinhaLugar>(`SELECT ${COLUNAS} FROM places WHERE id = ? AND user_id IS NULL AND kind = ?`, [id, kind]);
  return l ? montarLugar(l) : null;
}

/** Quarto de teste do painel; cria um vazio (10 × 10, duas paredes) na primeira vez. */
export async function obterLugarTeste(): Promise<LugarSalvo> {
  let [l] = await query<LinhaLugar>(`SELECT ${COLUNAS} FROM places WHERE kind = 'teste' AND user_id IS NULL ORDER BY id LIMIT 1`);
  if (!l) {
    const r = await exec("INSERT INTO places (user_id, kind, name, w, d, walls, style, version) VALUES (NULL, 'teste', 'Quarto de teste', 10, 10, 'fundo,esq', ?, 0)", [JSON.stringify(ESTILO_PADRAO)]);
    [l] = await query<LinhaLugar>(`SELECT ${COLUNAS} FROM places WHERE id = ?`, [r.insertId]);
  }
  return montarLugar(l);
}

export type ModeloResumo = { id: number; name: string; description: string | null; status: StatusModelo; w: number; d: number; thumbUrl: string | null; pecas: number; updatedAt: string };

/** Quartos-modelo para a lista (com a contagem de peças). */
export async function listarModelos(): Promise<ModeloResumo[]> {
  const linhas = await query<{ id: number; name: string; description: string | null; status: string; w: number; d: number; thumb_url: string | null; pecas: number; updated_at: string }>(
    "SELECT p.id, p.name, p.description, p.status, p.w, p.d, p.thumb_url, p.updated_at, COUNT(pp.id) AS pecas FROM places p LEFT JOIN place_pieces pp ON pp.place_id = p.id WHERE p.kind = 'modelo' AND p.user_id IS NULL GROUP BY p.id ORDER BY p.sort_order, p.id",
  );
  return linhas.map((l) => ({ id: Number(l.id), name: l.name, description: l.description, status: l.status === "active" ? "active" : "draft", w: l.w, d: l.d, thumbUrl: l.thumb_url, pecas: Number(l.pecas), updatedAt: String(l.updated_at) }));
}

const proximaOrdem = "(SELECT COALESCE(MAX(t.sort_order), 0) + 1 FROM places t WHERE t.kind = 'modelo')";

/** Quarto-modelo novo e vazio ("Quarto-modelo N", 10 × 10). */
export async function criarModelo(): Promise<number> {
  const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM places WHERE kind = 'modelo' AND user_id IS NULL");
  const r = await exec(
    `INSERT INTO places (user_id, kind, name, status, w, d, walls, style, version, sort_order) VALUES (NULL, 'modelo', ?, 'draft', 10, 10, 'fundo,esq', ?, 0, ${proximaOrdem})`,
    [`Quarto-modelo ${Number(n) + 1}`, JSON.stringify(ESTILO_PADRAO)],
  );
  return r.insertId;
}

/** Copia tamanho, paredes, estilo e peças de um lugar para outro (existente) ou para um modelo novo. Devolve o id do destino. */
export async function copiarLugar(origem: number, destino: number | { kind: "modelo"; name: string }): Promise<number | null> {
  return tx(async (conn) => {
    const [o] = await query<LinhaLugar>(`SELECT ${COLUNAS} FROM places WHERE id = ? AND user_id IS NULL`, [origem], conn);
    if (!o) return null;
    let alvo: number;
    if (typeof destino === "number") {
      const [d] = await query<{ id: number }>("SELECT id FROM places WHERE id = ? AND user_id IS NULL FOR UPDATE", [destino], conn);
      if (!d) return null;
      alvo = destino;
      await exec("UPDATE places SET w = ?, d = ?, walls = ?, style = ?, version = version + 1 WHERE id = ?", [o.w, o.d, o.walls, o.style, alvo], conn);
      await exec("DELETE FROM place_pieces WHERE place_id = ?", [alvo], conn);
    } else {
      const r = await exec(
        `INSERT INTO places (user_id, kind, name, description, status, w, d, walls, style, thumb_url, version, sort_order) VALUES (NULL, 'modelo', ?, ?, 'draft', ?, ?, ?, ?, ?, 0, ${proximaOrdem})`,
        [destino.name.slice(0, 60), o.kind === "modelo" ? o.description : null, o.w, o.d, o.walls, o.style, o.kind === "modelo" ? o.thumb_url : null],
        conn,
      );
      alvo = r.insertId;
    }
    await copiarPecas(conn, origem, alvo);
    return alvo;
  });
}

/** Copia as peças de um lugar para outro (o destino já está vazio). */
export async function copiarPecas(conn: PoolConnection, origem: number, alvo: number): Promise<void> {
  await exec("INSERT INTO place_pieces (place_id, item_id, surface, x, y, rot, variant, colors) SELECT ?, item_id, surface, x, y, rot, variant, colors FROM place_pieces WHERE place_id = ? ORDER BY id", [alvo, origem], conn);
}

/** Apaga um quarto-modelo (as peças vão junto pelo ON DELETE CASCADE). */
export async function apagarModelo(id: number): Promise<boolean> {
  return (await exec("DELETE FROM places WHERE id = ? AND kind = 'modelo' AND user_id IS NULL", [id])).affected > 0;
}

export async function mudarStatusModelo(id: number, status: StatusModelo): Promise<boolean> {
  if (status !== "draft" && status !== "active") return false;
  return (await exec("UPDATE places SET status = ? WHERE id = ? AND kind = 'modelo' AND user_id IS NULL", [status, id])).affected > 0;
}

/** Foto do quarto-modelo (tirada do palco no navegador). */
export async function salvarFotoLugar(id: number, url: string): Promise<boolean> {
  if (!url.startsWith("/media/")) return false;
  return (await exec("UPDATE places SET thumb_url = ? WHERE id = ? AND kind = 'modelo' AND user_id IS NULL", [url, id])).affected > 0;
}

export const metaSchema = z.object({
  name: z.string().trim().min(2, "Dê um nome ao quarto.").max(60),
  description: z.string().trim().max(200).nullable(),
  status: z.enum(["draft", "active"]),
});
export type MetaLugar = z.infer<typeof metaSchema>;

export type ResultadoLugar = { ok: true; version: number } | { ok: false; erro: string; conflito?: boolean };

type LinhaItem = { id: number; w: number; d: number; h: number; placement: string | null; category: string; kind: string; status: string; free_colors: number; surface_h: string | number | null; surface_cells: string | null; small: number };

export type OpcoesGravar = { meta?: MetaLugar; posse?: { info: Map<number, InfoPosse>; posse: Map<number, number> } };

/** Miolo da gravação, dentro de uma transação com a linha do lugar já travada: valida os itens (grade, cores livres e, no
 * quarto do usuário, a posse) e grava o layout. Usado pelo painel e pelo quarto do usuário. */
export async function gravarLayout(conn: PoolConnection, l: LinhaLugar, valor: unknown, version: number, opcoes: OpcoesGravar = {}): Promise<ResultadoLugar> {
  const r = layoutSchema.safeParse(valor);
  if (!r.success) return { ok: false, erro: `Layout inválido: ${r.error.issues[0].path.join(".")} ${r.error.issues[0].message}` };
  const lay = r.data;
  if (Number(l.version) !== version) return { ok: false, erro: "Este quarto mudou em outra aba. Recarregue a página.", conflito: true };
  const ids = [...new Set(lay.pecas.map((p) => p.item))];
  const linhas = ids.length ? await query<LinhaItem>(`SELECT id, w, d, h, placement, category, kind, status, free_colors, surface_h, surface_cells, small FROM world_items WHERE id IN (${ids.map(() => "?").join(",")})`, ids, conn) : [];
  const pecasAntes = await query<{ item_id: number }>("SELECT item_id FROM place_pieces WHERE place_id = ?", [l.id], conn);
  const antes = new Set(pecasAntes.map((x) => Number(x.item_id)));
  const itens = new Map<number, ItemGrade>();
  for (const i of linhas) {
    if (i.kind !== "movel" || !i.placement) continue;
    if (i.status === "hidden" && !antes.has(Number(i.id))) continue;
    const surfaceH = i.surface_h === null ? null : Number(i.surface_h);
    itens.set(Number(i.id), {
      id: Number(i.id), w: i.w, d: i.d, h: i.h, placement: i.placement as ItemGrade["placement"], category: i.category,
      surfaceH, tampo: surfaceH !== null ? lerCelulasTampo(i.surface_cells, i.w, i.d) : null, small: Boolean(i.small),
    });
  }
  for (const p of lay.pecas) if (p.colors && !linhas.find((i) => Number(i.id) === p.item)?.free_colors) return { ok: false, erro: "Um item sem cores livres veio com cores." };
  const problema = conferirLayout({ w: lay.w, d: lay.d, walls: superficiesDe(l.walls) }, lay.pecas, itens);
  if (problema) return { ok: false, erro: problema };
  if (opcoes.posse) {
    const p = conferirPosseLayout(lay.pecas, opcoes.posse.info, opcoes.posse.posse, contar(pecasAntes.map((x) => Number(x.item_id))));
    if (p) return { ok: false, erro: p };
  }
  await exec("UPDATE places SET w = ?, d = ?, style = ?, version = version + 1 WHERE id = ?", [lay.w, lay.d, JSON.stringify(lay.estilo), l.id], conn);
  const m = opcoes.meta;
  if (m) await exec("UPDATE places SET name = ?, description = ?, status = ? WHERE id = ?", [m.name, m.description, m.status, l.id], conn);
  await exec("DELETE FROM place_pieces WHERE place_id = ?", [l.id], conn);
  if (lay.pecas.length)
    await exec(
      `INSERT INTO place_pieces (place_id, item_id, surface, x, y, rot, variant, colors) VALUES ${lay.pecas.map(() => "(?, ?, ?, ?, ?, ?, ?, ?)").join(", ")}`,
      lay.pecas.flatMap((p) => [l.id, p.item, p.surface, p.x, p.y, p.rot, p.variant, p.colors?.join(",") ?? null]),
      conn,
    );
  return { ok: true, version: version + 1 };
}

/** Grava o layout inteiro (e o nome/descrição/status, se vier) se a versão bate. Cada peça passa pela mesma regra de grade
 * do 3D; item escondido só fica se já estava. */
export async function salvarLugar(lugarId: number, valor: unknown, version: number, meta?: unknown): Promise<ResultadoLugar> {
  let m: MetaLugar | undefined;
  if (meta !== undefined) {
    const mr = metaSchema.safeParse(meta);
    if (!mr.success) return { ok: false, erro: mr.error.issues[0].message };
    m = { ...mr.data, description: mr.data.description?.trim() || null };
  }
  return tx(async (conn) => {
    const [l] = await query<LinhaLugar>(`SELECT ${COLUNAS} FROM places WHERE id = ? FOR UPDATE`, [lugarId], conn);
    if (!l) return { ok: false, erro: "Lugar não encontrado." };
    return gravarLayout(conn, l, valor, version, { meta: m });
  });
}
