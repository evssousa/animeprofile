// Lugares do mundo otaku (places + place_pieces): por enquanto o quarto de teste do painel (kind 'teste', user_id NULL).
// A entrega 5 reaproveita para o quarto de cada usuário. Sem regra de admin aqui: as rotas conferem.
// docs/plano-quarto-otaku.md, entrega 3.
import { exec, query, tx } from "~/server/db.server";
import type { ItemGrade } from "~/lib/mundo/grade";
import { lerCelulasTampo } from "~/lib/mundo/tampo";
import { conferirLayout, ESTILO_PADRAO, estiloSchema, layoutSchema, superficiesDe, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";

export type LugarSalvo = { id: number; w: number; d: number; walls: string; estilo: Estilo; version: number; pecas: PecaLugar[] };

type LinhaLugar = { id: number; w: number; d: number; walls: string; style: string | null; version: number };
type LinhaPeca = { item_id: number; surface: string; x: number; y: number; rot: number; variant: number; colors: string | null };

function lerEstilo(s: string | null): Estilo {
  if (!s) return ESTILO_PADRAO;
  try {
    const r = estiloSchema.safeParse(JSON.parse(s));
    return r.success ? r.data : ESTILO_PADRAO;
  } catch {
    return ESTILO_PADRAO;
  }
}

/** Quarto de teste do painel; cria um vazio (10 × 10, duas paredes) na primeira vez. */
export async function obterLugarTeste(): Promise<LugarSalvo> {
  let [l] = await query<LinhaLugar>("SELECT id, w, d, walls, style, version FROM places WHERE kind = 'teste' AND user_id IS NULL ORDER BY id LIMIT 1");
  if (!l) {
    const r = await exec("INSERT INTO places (user_id, kind, name, w, d, walls, style, version) VALUES (NULL, 'teste', 'Quarto de teste', 10, 10, 'fundo,esq', ?, 0)", [JSON.stringify(ESTILO_PADRAO)]);
    [l] = await query<LinhaLugar>("SELECT id, w, d, walls, style, version FROM places WHERE id = ?", [r.insertId]);
  }
  const pecas = await query<LinhaPeca>("SELECT item_id, surface, x, y, rot, variant, colors FROM place_pieces WHERE place_id = ? ORDER BY id", [l.id]);
  return {
    id: Number(l.id), w: l.w, d: l.d, walls: l.walls, estilo: lerEstilo(l.style), version: Number(l.version),
    pecas: pecas.map((p) => ({
      item: Number(p.item_id), surface: p.surface as PecaLugar["surface"], x: p.x, y: p.y, rot: p.rot, variant: p.variant,
      ...(p.colors ? { colors: p.colors.split(",") } : {}),
    })),
  };
}

export type ResultadoLugar = { ok: true; version: number } | { ok: false; erro: string; conflito?: boolean };

type LinhaItem = { id: number; w: number; d: number; h: number; placement: string | null; category: string; kind: string; status: string; free_colors: number; surface_h: string | number | null; surface_cells: string | null; small: number };

/** Grava o layout inteiro se a versão bate. Cada peça passa pela mesma regra de grade do 3D; item escondido só fica se já estava. */
export async function salvarLugar(lugarId: number, valor: unknown, version: number): Promise<ResultadoLugar> {
  const r = layoutSchema.safeParse(valor);
  if (!r.success) return { ok: false, erro: `Layout inválido: ${r.error.issues[0].path.join(".")} ${r.error.issues[0].message}` };
  const lay = r.data;
  return tx(async (conn) => {
    const [l] = await query<LinhaLugar>("SELECT id, w, d, walls, style, version FROM places WHERE id = ? FOR UPDATE", [lugarId], conn);
    if (!l) return { ok: false, erro: "Lugar não encontrado." };
    if (Number(l.version) !== version) return { ok: false, erro: "Este quarto mudou em outra aba. Recarregue a página.", conflito: true };
    const ids = [...new Set(lay.pecas.map((p) => p.item))];
    const linhas = ids.length ? await query<LinhaItem>(`SELECT id, w, d, h, placement, category, kind, status, free_colors, surface_h, surface_cells, small FROM world_items WHERE id IN (${ids.map(() => "?").join(",")})`, ids, conn) : [];
    const antes = new Set((await query<{ item_id: number }>("SELECT DISTINCT item_id FROM place_pieces WHERE place_id = ?", [lugarId], conn)).map((x) => Number(x.item_id)));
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
    await exec("UPDATE places SET w = ?, d = ?, style = ?, version = version + 1 WHERE id = ?", [lay.w, lay.d, JSON.stringify(lay.estilo), lugarId], conn);
    await exec("DELETE FROM place_pieces WHERE place_id = ?", [lugarId], conn);
    for (const p of lay.pecas)
      await exec("INSERT INTO place_pieces (place_id, item_id, surface, x, y, rot, variant, colors) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [lugarId, p.item, p.surface, p.x, p.y, p.rot, p.variant, p.colors?.join(",") ?? null], conn);
    return { ok: true, version: version + 1 };
  });
}
