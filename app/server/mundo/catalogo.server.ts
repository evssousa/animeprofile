// Catálogo do mundo otaku (world_items): móveis e roupas. Sem regra de admin aqui dentro: as rotas
// conferem (a entrega 5 reaproveita para o usuário). docs/plano-quarto-otaku.md.
import { z } from "zod";
import { exec, query, tx } from "~/server/db.server";
import { CATEGORIAS_MOVEL, COLECOES, SLOTS, STATUS_ITEM, type StatusItem } from "~/lib/mundo/categorias";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { KIT_VESTIVEIS } from "~/lib/mundo/kit-vestiveis";
import { KIT_VESTIVEIS_V1 } from "~/lib/mundo/kit-vestiveis-v1";
import { KIT_VESTIVEIS_BLOCOS } from "~/lib/mundo/kit-vestiveis-blocos";
import { MODELOS_VESTIVEIS_ANTERIORES } from "~/lib/mundo/kit-vestiveis-anteriores";
import { KIT_MOVEIS_BLOCOS } from "~/lib/mundo/kit-moveis-blocos";
import { KIT_MOVEIS_V1, MODELOS_ANTIGOS_EXTRA } from "~/lib/mundo/kit-moveis-v1";
import { problemaDaRoupa } from "~/lib/mundo/avatar";
import { problemaDoTampo } from "~/lib/mundo/tampo";
import type { InfoPosse } from "~/lib/mundo/posse";
import { lerGlb } from "~/lib/mundo/glb";
import { caminhoDoModelo } from "~/server/content/media-import.server";
import { readFile } from "node:fs/promises";
import { foraDoTamanho, lerModelo, type Modelo } from "~/lib/mundo/modelo";
import { ehEpoca, type EpocaId } from "~/lib/mundo/epocas";
import { MOVEIS_NOVOS, ROUPAS_NOVAS } from "~/lib/mundo/kit";

export type TipoItem = "movel" | "vestivel";

export type ItemMundo = {
  id: number;
  slug: string;
  name: string;
  kind: TipoItem;
  slot: string | null;
  category: string;
  collection: string | null;
  placement: "chao" | "parede" | null;
  w: number;
  d: number;
  h: number;
  freeColors: boolean;
  model: Modelo;
  imageUrl: string | null;
  thumbUrl: string | null;
  price: number;
  currency: "coins" | "rubis";
  status: StatusItem;
  starter: boolean;
  /** Fora da loja fixa: só à venda na semana em que é sorteado na vitrine. */
  weeklyOnly: boolean;
  /** Só à venda na época (null = o ano todo). */
  season: EpocaId | null;
  /** Tampo (entrega 4): altura em metros e células locais "i,j;i,j" (null = todas). */
  surfaceH: number | null;
  surfaceCells: string | null;
  small: boolean;
  /** Formato (entrega 4): partes por código ou arquivo .glb em `modelUrl`. */
  format: "partes" | "glb";
  modelUrl: string | null;
  updatedAt: string;
};

type Linha = {
  id: number; slug: string; name: string; kind: string; slot: string | null; category: string; collection: string | null; placement: string | null;
  w: number; d: number; h: number; free_colors: number; model: string; image_url: string | null; thumb_url: string | null; price: number; currency: string;
  status: string; starter: number; updated_at: string; surface_h: string | number | null; surface_cells: string | null; small: number; format: string; model_url: string | null; weekly_only: number; season: string | null;
};

const COLUNAS = "id, slug, name, kind, slot, category, collection, placement, w, d, h, free_colors, model, image_url, thumb_url, price, currency, status, starter, updated_at, surface_h, surface_cells, small, format, model_url, weekly_only, season";

/** Modelos já conferidos: ler e validar os cubinhos de 200 itens a cada visita pesa. O texto do banco é a chave. */
const lidos = new Map<number, { texto: string; m: ReturnType<typeof lerModelo> }>();
function lerModeloGuardado(id: number, texto: string) {
  const ja = lidos.get(id);
  if (ja && ja.texto === texto) return ja.m;
  const m = lerModelo(texto);
  lidos.set(id, { texto, m });
  return m;
}

function deLinha(l: Linha): ItemMundo | null {
  const m = lerModeloGuardado(Number(l.id), l.model);
  if (!m.ok) {
    console.error(`[mundo] item ${l.id} com modelo inválido: ${m.erro}`);
    return null;
  }
  return {
    id: Number(l.id), slug: l.slug, name: l.name, kind: l.kind as TipoItem, slot: l.slot, category: l.category, collection: l.collection,
    placement: (l.placement as ItemMundo["placement"]) ?? null, w: l.w, d: l.d, h: l.h, freeColors: Boolean(l.free_colors), model: m.modelo,
    imageUrl: l.image_url, thumbUrl: l.thumb_url, price: l.price, currency: l.currency === "rubis" ? "rubis" : "coins",
    status: (STATUS_ITEM as readonly string[]).includes(l.status) ? (l.status as StatusItem) : "draft", starter: Boolean(l.starter), updatedAt: l.updated_at,
    surfaceH: l.surface_h === null || l.surface_h === undefined ? null : Number(l.surface_h), surfaceCells: l.surface_cells ?? null, small: Boolean(l.small),
    format: l.format === "glb" ? "glb" : "partes", modelUrl: l.model_url ?? null, weeklyOnly: Boolean(l.weekly_only), season: ehEpoca(l.season) ? l.season : null,
  };
}

export type FiltroCatalogo = { tipo: TipoItem; status?: StatusItem | "todos"; categoria?: string; colecao?: string; q?: string; pequenos?: boolean };

export async function listarItens(f: FiltroCatalogo): Promise<{ itens: ItemMundo[]; contagem: Record<StatusItem | "todos", number>; porTipo: Record<TipoItem, number> }> {
  const onde = ["kind = ?"];
  const params: unknown[] = [f.tipo];
  if (f.pequenos) onde.push("small = 1");
  if (f.categoria) {
    onde.push(f.tipo === "movel" ? "category = ?" : "slot = ?");
    params.push(f.categoria);
  }
  if (f.colecao) {
    onde.push("collection = ?");
    params.push(f.colecao);
  }
  if (f.q?.trim()) {
    onde.push("(name LIKE ? OR slug LIKE ?)");
    const like = `%${f.q.trim().replace(/[%_\\]/g, "\\$&")}%`;
    params.push(like, like);
  }
  const base = onde.join(" AND ");
  const contas = await query<{ status: string; n: number }>(`SELECT status, COUNT(*) AS n FROM world_items WHERE ${base} GROUP BY status`, params);
  const contagem = { todos: 0, draft: 0, active: 0, hidden: 0 } as Record<StatusItem | "todos", number>;
  for (const c of contas) {
    contagem[c.status as StatusItem] = Number(c.n);
    contagem.todos += Number(c.n);
  }
  const tipos = await query<{ kind: string; n: number }>("SELECT kind, COUNT(*) AS n FROM world_items GROUP BY kind");
  const porTipo = { movel: 0, vestivel: 0 } as Record<TipoItem, number>;
  for (const t of tipos) if (t.kind === "movel" || t.kind === "vestivel") porTipo[t.kind] = Number(t.n);
  const sts = f.status && f.status !== "todos" ? " AND status = ?" : "";
  const linhas = await query<Linha>(`SELECT ${COLUNAS} FROM world_items WHERE ${base}${sts} ORDER BY sort_order, id LIMIT 500`, sts ? [...params, f.status] : params);
  return { itens: linhas.map(deLinha).filter((i): i is ItemMundo => i !== null), contagem, porTipo };
}

export async function obterItem(id: number): Promise<ItemMundo | null> {
  const [l] = await query<Linha>(`SELECT ${COLUNAS} FROM world_items WHERE id = ?`, [id]);
  return l ? deLinha(l) : null;
}

/** Vários itens numa consulta só, na ordem pedida (os que não existem ficam de fora). */
export async function obterItens(ids: number[]): Promise<ItemMundo[]> {
  const unicos = [...new Set(ids)];
  if (!unicos.length) return [];
  const linhas = await query<Linha>(`SELECT ${COLUNAS} FROM world_items WHERE id IN (${unicos.map(() => "?").join(",")})`, unicos);
  const m = new Map(linhas.map((l) => [Number(l.id), deLinha(l)]));
  return unicos.flatMap((id) => m.get(id) ?? []);
}

/** Itens à venda agora em AP Coins, de um tipo: fora do kit inicial e, se for de época, só na época dela. A vitrine da semana entra à parte. */
export async function itensAVenda(tipo: TipoItem, epocas: readonly string[]): Promise<ItemMundo[]> {
  const linhas = await query<Linha>(
    `SELECT ${COLUNAS} FROM world_items WHERE kind = ? AND status = 'active' AND starter = 0 AND currency = 'coins' AND price > 0 AND weekly_only = 0
       AND (season IS NULL${epocas.length ? ` OR season IN (${epocas.map(() => "?").join(",")})` : ""}) ORDER BY price, sort_order, id`,
    [tipo, ...epocas],
  );
  return linhas.map(deLinha).filter((i): i is ItemMundo => i !== null);
}

/** Itens ativos e rascunhos de um tipo, para o montador e o quarto de teste (o painel vê rascunhos). */
export async function itensParaTeste(tipo: TipoItem): Promise<ItemMundo[]> {
  const linhas = await query<Linha>(`SELECT ${COLUNAS} FROM world_items WHERE kind = ? AND status <> 'hidden' ORDER BY sort_order, id`, [tipo]);
  return linhas.map(deLinha).filter((i): i is ItemMundo => i !== null);
}

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const itemSchema = z
  .object({
    slug: z.string().trim().min(2).max(60).regex(slugRe, "Endereço só com letras minúsculas, números e hífens."),
    name: z.string().trim().min(2, "Dê um nome ao item.").max(80),
    kind: z.enum(["movel", "vestivel"]),
    slot: z.enum(SLOTS.map((s) => s.id) as [string, ...string[]]).nullable(),
    category: z.string().trim().min(1).max(20),
    collection: z.enum(COLECOES.map((c) => c.id) as [string, ...string[]]).nullable(),
    placement: z.enum(["chao", "parede"]).nullable(),
    w: z.number().int().min(1).max(8),
    d: z.number().int().min(1).max(8),
    h: z.number().int().min(1).max(12),
    freeColors: z.boolean(),
    model: z.unknown(),
    imageUrl: z.string().max(500).nullable(),
    thumbUrl: z.string().max(500).nullable().optional(),
    price: z.number().int().min(0).max(1_000_000),
    currency: z.enum(["coins", "rubis"]),
    status: z.enum(STATUS_ITEM),
    starter: z.boolean(),
    weeklyOnly: z.boolean().default(false),
    surfaceH: z.number().min(0.1).max(2.4).nullable().default(null),
    surfaceCells: z.string().regex(/^\d,\d(;\d,\d)*$/, "Células do tampo inválidas.").max(255).nullable().default(null),
    small: z.boolean().default(false),
    format: z.enum(["partes", "glb"]).default("partes"),
    modelUrl: z.string().regex(/^\/media\/mundo\/[a-f0-9]{24}\.glb$/, "Arquivo 3D inválido.").nullable().default(null),
  })
  .superRefine((i, ctx) => {
    const tampo = problemaDoTampo({ kind: i.kind, placement: i.placement, category: i.category, w: i.w, d: i.d, h: i.h, surfaceH: i.surfaceH, surfaceCells: i.surfaceCells, small: i.small });
    if (tampo) ctx.addIssue({ code: "custom", path: ["surfaceH"], message: tampo });
    if (i.format === "glb" && i.kind !== "movel") ctx.addIssue({ code: "custom", path: ["format"], message: "Arquivo 3D só para móveis." });
    if (i.format === "glb" && !i.modelUrl) ctx.addIssue({ code: "custom", path: ["modelUrl"], message: "Envie o arquivo 3D." });
    if (i.format === "partes" && i.modelUrl) ctx.addIssue({ code: "custom", path: ["modelUrl"], message: "Item de partes não tem arquivo 3D." });
    if (i.kind === "movel") {
      if (!i.placement) ctx.addIssue({ code: "custom", path: ["placement"], message: "Escolha chão ou parede." });
      if (!CATEGORIAS_MOVEL.some((c) => c.id === i.category)) ctx.addIssue({ code: "custom", path: ["category"], message: "Categoria inválida." });
    } else if (!i.slot) ctx.addIssue({ code: "custom", path: ["slot"], message: "Escolha onde a roupa vai (slot)." });
    for (const u of [i.imageUrl, i.thumbUrl]) if (u && !/^\/(media|mundo)\//.test(u)) ctx.addIssue({ code: "custom", path: ["imageUrl"], message: "Imagem precisa ser do próprio site." });
  });
export type DadosItem = z.infer<typeof itemSchema>;

/** Valida tudo (campos, modelo e tamanho). Devolve o modelo já lido. */
export function validarItem(dados: unknown): { ok: true; item: DadosItem; modelo: Modelo } | { ok: false; erro: string } {
  const r = itemSchema.safeParse(dados);
  if (!r.success) {
    const i = r.error.issues[0];
    return { ok: false, erro: i.message };
  }
  const m = lerModelo(r.data.model);
  if (!m.ok) return { ok: false, erro: m.erro };
  if ((r.data.format === "glb") !== Boolean(m.modelo.glb)) return { ok: false, erro: r.data.format === "glb" ? "Falta o encaixe do arquivo 3D." : "Item de partes não leva arquivo 3D." };
  if (r.data.kind === "movel" && r.data.placement) {
    const fora = foraDoTamanho(m.modelo, { w: r.data.w, d: r.data.d, h: r.data.h, placement: r.data.placement });
    if (fora) return { ok: false, erro: fora };
  }
  if (r.data.kind === "vestivel") {
    const roupa = problemaDaRoupa(m.modelo);
    if (roupa) return { ok: false, erro: roupa };
  }
  return { ok: true, item: r.data, modelo: m.modelo };
}

/** Relê o .glb do disco e troca triângulos e tamanho pelos do servidor (não confia no navegador). */
async function conferirArquivo(url: string, modelo: Modelo): Promise<{ ok: true; modelo: Modelo } | { ok: false; erro: string }> {
  const caminho = caminhoDoModelo(url);
  if (!caminho || !modelo.glb) return { ok: false, erro: "Arquivo 3D inválido." };
  let bytes: Buffer;
  try {
    bytes = await readFile(caminho);
  } catch {
    return { ok: false, erro: "Envie o arquivo 3D de novo." };
  }
  const r = lerGlb(new Uint8Array(bytes));
  if (!r.ok) return { ok: false, erro: r.erro };
  return { ok: true, modelo: { ...modelo, glb: { ...modelo.glb, tris: r.info.tris, bytes: r.info.bytes } } };
}

export async function salvarItem(dados: unknown, id?: number): Promise<{ ok: true; id: number } | { ok: false; erro: string }> {
  const v = validarItem(dados);
  if (!v.ok) return v;
  const i = v.item;
  if (i.format === "glb" && i.modelUrl) {
    const c = await conferirArquivo(i.modelUrl, v.modelo);
    if (!c.ok) return c;
    v.modelo = c.modelo;
  }
  const [repetido] = await query<{ id: number }>("SELECT id FROM world_items WHERE slug = ? AND id <> ?", [i.slug, id ?? 0]);
  if (repetido) return { ok: false, erro: "Já existe um item com esse endereço." };
  const movel = i.kind === "movel";
  const campos = [
    i.slug, i.name, i.kind, movel ? null : i.slot, i.category, i.collection, movel ? i.placement : null, i.w, i.d, i.h, i.freeColors ? 1 : 0, JSON.stringify(v.modelo), i.imageUrl, i.price, i.currency, i.status, i.starter ? 1 : 0,
    movel && i.surfaceH !== null ? Math.round(i.surfaceH * 100) / 100 : null, movel && i.surfaceH !== null ? i.surfaceCells : null, movel && i.small ? 1 : 0,
    movel ? i.format : "partes", movel && i.format === "glb" ? i.modelUrl : null, movel && !i.starter && i.weeklyOnly ? 1 : 0,
  ];
  if (id) {
    const thumb = i.thumbUrl !== undefined ? ", thumb_url = ?" : "";
    const r = await exec(
      `UPDATE world_items SET slug = ?, name = ?, kind = ?, slot = ?, category = ?, collection = ?, placement = ?, w = ?, d = ?, h = ?, free_colors = ?, model = ?, image_url = ?, price = ?, currency = ?, status = ?, starter = ?, surface_h = ?, surface_cells = ?, small = ?, format = ?, model_url = ?, weekly_only = ?${thumb} WHERE id = ?`,
      thumb ? [...campos, i.thumbUrl, id] : [...campos, id],
    );
    return r.affected ? { ok: true, id } : { ok: false, erro: "Item não encontrado." };
  }
  const r = await exec(
    "INSERT INTO world_items (slug, name, kind, slot, category, collection, placement, w, d, h, free_colors, model, image_url, price, currency, status, starter, surface_h, surface_cells, small, format, model_url, weekly_only, thumb_url, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(t.sort_order), 0) + 1 FROM world_items t))",
    [...campos, i.thumbUrl ?? null],
  );
  return { ok: true, id: r.insertId };
}

/** Grava só a miniatura (depois da foto tirada no navegador). */
export async function salvarMiniatura(id: number, url: string): Promise<boolean> {
  if (!url.startsWith("/media/")) return false;
  return (await exec("UPDATE world_items SET thumb_url = ? WHERE id = ?", [url, id])).affected > 0;
}

export async function mudarStatus(id: number, status: StatusItem): Promise<boolean> {
  if (!STATUS_ITEM.includes(status)) return false;
  return (await exec("UPDATE world_items SET status = ? WHERE id = ?", [status, id])).affected > 0;
}

/** Cópia como rascunho, com endereço livre ("-2", "-3"...). */
export async function duplicarItem(id: number): Promise<number | null> {
  return tx(async (conn) => {
    const [l] = await query<Linha & { sort_order: number }>(`SELECT ${COLUNAS}, sort_order FROM world_items WHERE id = ? FOR UPDATE`, [id], conn);
    if (!l) return null;
    const raiz = l.slug.replace(/-\d+$/, "");
    const usados = new Set((await query<{ slug: string }>("SELECT slug FROM world_items WHERE slug LIKE ?", [`${raiz}%`], conn)).map((r) => r.slug));
    let n = 2;
    while (usados.has(`${raiz}-${n}`)) n++;
    const r = await exec(
      "INSERT INTO world_items (slug, name, kind, slot, category, collection, placement, w, d, h, free_colors, model, image_url, thumb_url, price, currency, status, starter, surface_h, surface_cells, small, format, model_url, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 0, ?, ?, ?, ?, ?, ?)",
      [`${raiz}-${n}`.slice(0, 60), `${l.name} (cópia)`.slice(0, 80), l.kind, l.slot, l.category, l.collection, l.placement, l.w, l.d, l.h, l.free_colors, l.model, l.image_url, l.thumb_url, l.price, l.currency, l.surface_h, l.surface_cells, l.small, l.format, l.model_url, l.sort_order],
      conn,
    );
    return r.insertId;
  });
}

/** Só rascunho que nenhum lugar usa (e nenhum boneco veste). */
export async function apagarItem(id: number): Promise<boolean> {
  return tx(async (conn) => {
    const [l] = await query<{ status: string }>("SELECT status FROM world_items WHERE id = ? FOR UPDATE", [id], conn);
    if (!l || l.status !== "draft") return false;
    const [uso] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM place_pieces WHERE item_id = ?", [id], conn);
    if (Number(uso?.n) > 0) return false;
    const [veste] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM avatars WHERE look LIKE ?", [`%"item":${id},%`], conn);
    if (Number(veste?.n) > 0) return false;
    const [tem] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM world_inventory WHERE item_id = ?", [id], conn);
    if (Number(tem?.n) > 0) return false;
    return (await exec("DELETE FROM world_items WHERE id = ?", [id], conn)).affected > 0;
  });
}

/** Importa o kit de móveis por slug (o que já existe fica como está). Devolve quantos entraram. */
export async function importarKitMoveis(): Promise<number> {
  const existentes = new Set((await query<{ slug: string }>("SELECT slug FROM world_items")).map((r) => r.slug));
  let novos = 0;
  let ordem = 0;
  for (const k of KIT_MOVEIS) {
    ordem++;
    if (existentes.has(k.slug)) continue;
    await exec(
      "INSERT INTO world_items (slug, name, kind, category, collection, placement, w, d, h, free_colors, model, price, currency, status, starter, surface_h, surface_cells, small, sort_order) VALUES (?, ?, 'movel', ?, ?, ?, ?, ?, ?, 1, ?, ?, 'coins', 'active', ?, ?, ?, ?, ?)",
      [k.slug, k.name, k.category, k.collection, k.placement, k.w, k.d, k.h, JSON.stringify(k.model), k.price, k.starter ? 1 : 0, k.surfaceH ?? null, k.surfaceCells ?? null, k.small ? 1 : 0, ordem],
    );
    novos++;
  }
  return novos;
}

/** Importa o kit de roupas por slug (o que já existe fica como está). Devolve quantas entraram. */
export async function importarKitVestiveis(): Promise<number> {
  const existentes = new Set((await query<{ slug: string }>("SELECT slug FROM world_items")).map((r) => r.slug));
  let novos = 0;
  let ordem = 0;
  for (const k of KIT_VESTIVEIS) {
    ordem++;
    if (existentes.has(k.slug)) continue;
    await exec(
      "INSERT INTO world_items (slug, name, kind, slot, category, collection, placement, w, d, h, free_colors, model, price, currency, status, starter, sort_order) VALUES (?, ?, 'vestivel', ?, ?, ?, NULL, 1, 1, 1, ?, ?, ?, 'coins', 'active', ?, ?)",
      [k.slug, k.name, k.slot, k.slot, k.collection, k.freeColors ? 1 : 0, JSON.stringify(k.model), k.price, k.starter ? 1 : 0, ordem],
    );
    novos++;
  }
  return novos;
}

/** Itens do kit de dezembro de 2026 que ainda não estão no catálogo: entram sozinhos (chamada em /api/cron/tick), já à venda e com a
 * miniatura que vem junto do site. O que já existe fica como está (preço e status mudam pelo painel). */
export async function sincronizarKit(): Promise<number> {
  const existentes = new Set((await query<{ slug: string }>("SELECT slug FROM world_items")).map((r) => r.slug));
  let novos = 0;
  for (const [i, k] of [...MOVEIS_NOVOS, ...ROUPAS_NOVAS].entries()) {
    if (existentes.has(k.slug)) continue;
    const movel = "placement" in k ? k : null;
    const slot = "slot" in k ? k.slot : null;
    const r = await exec(
      `INSERT IGNORE INTO world_items (slug, name, kind, slot, category, collection, placement, w, d, h, free_colors, model, price, currency, status, starter, surface_h, surface_cells, small, weekly_only, season, thumb_url, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'coins', 'active', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        k.slug, k.name, movel ? "movel" : "vestivel", slot, movel ? movel.category : slot, k.collection, movel?.placement ?? null, movel?.w ?? 1, movel?.d ?? 1, movel?.h ?? 1,
        "freeColors" in k ? (k.freeColors ? 1 : 0) : 1, JSON.stringify(k.model), k.price, k.starter ? 1 : 0, movel?.surfaceH ?? null, movel?.surfaceCells ?? null, movel?.small ? 1 : 0,
        movel?.weeklyOnly ? 1 : 0, k.season ?? null, `/mundo/itens/${k.slug}.webp`, 1000 + i,
      ],
    );
    novos += r.affected ? 1 : 0;
  }
  return novos;
}

// ---------- Visual do QG: trocar o desenho do kit já importado (docs/plano-quarto-visual-qg.md, fatias D e E) ----------

/** Kit novo (blocos) e o antigo congelado, por tipo (com versões ainda mais antigas que podem estar na produção). */
type ItemKit = { slug: string; model: Modelo };
const KITS: Record<TipoItem, { novo: ItemKit[]; antigos: ItemKit[][]; extras?: Record<string, Modelo[]> }> = {
  // antigos: o v1 (produção que ainda não atualizou) e o kit de blocos de 2026-12-01 (quem já clicou "Atualizar kit")
  vestivel: { novo: KIT_VESTIVEIS, antigos: [KIT_VESTIVEIS_V1, KIT_VESTIVEIS_BLOCOS], extras: MODELOS_VESTIVEIS_ANTERIORES },
  movel: { novo: KIT_MOVEIS, antigos: [KIT_MOVEIS_V1, KIT_MOVEIS_BLOCOS], extras: MODELOS_ANTIGOS_EXTRA },
};

/** Textos do desenho antigo de cada slug (o do kit congelado e os extras). */
function antigosDe(tipo: TipoItem): Map<string, Set<string>> {
  const { antigos, extras } = KITS[tipo];
  const m = new Map<string, Set<string>>();
  for (const lista of antigos) for (const k of lista) (m.get(k.slug) ?? m.set(k.slug, new Set()).get(k.slug)!).add(JSON.stringify(k.model));
  for (const [slug, lista] of Object.entries(extras ?? {})) for (const mod of lista) m.get(slug)?.add(JSON.stringify(mod));
  return m;
}

/** Texto do modelo normalizado (o salvo pode ter outro espaçamento). */
function textoModelo(t: string): string | null {
  try {
    return JSON.stringify(JSON.parse(t));
  } catch {
    return null;
  }
}

/** Desenho do kit novo de um slug (para o "Usar o desenho do kit" do montador), ou null se não é do kit. */
export function modeloDoKit(slug: string): Modelo | null {
  for (const k of Object.values(KITS)) {
    const i = k.novo.find((x) => x.slug === slug);
    if (i) return i.model;
  }
  return null;
}

/** Quantos itens do kit de um tipo ainda estão com o desenho antigo (iguais ao kit congelado). */
export async function contarKitAntigo(tipo: TipoItem): Promise<number> {
  const linhas = await query<{ slug: string; model: string }>("SELECT slug, model FROM world_items WHERE kind = ? AND format = 'partes'", [tipo]);
  const antigo = antigosDe(tipo);
  const novo = new Map(KITS[tipo].novo.map((k) => [k.slug, JSON.stringify(k.model)]));
  // igual a um desenho antigo e diferente do novo (um item que não mudou de um kit para o outro já está "novo")
  return linhas.filter((l) => {
    const t = textoModelo(l.model) ?? "";
    return antigo.get(l.slug)?.has(t) && novo.get(l.slug) !== t;
  }).length;
}

/** Quantos itens do kit estão diferentes do desenho atual e não são do kit antigo congelado: ou são de uma versão intermediária do kit
 * (o desenho foi refinado depois de importado) ou foram mudados no montador. O painel oferece trocar (com aviso) pelo desenho do kit. */
export async function contarKitDiferente(tipo: TipoItem): Promise<number> {
  const linhas = await query<{ slug: string; model: string }>("SELECT slug, model FROM world_items WHERE kind = ? AND format = 'partes'", [tipo]);
  const antigo = antigosDe(tipo);
  const novo = new Map(KITS[tipo].novo.map((k) => [k.slug, JSON.stringify(k.model)]));
  return linhas.filter((l) => {
    const d = novo.get(l.slug);
    if (d === undefined) return false;
    const t = textoModelo(l.model) ?? "";
    return t !== d && !antigo.get(l.slug)?.has(t);
  }).length;
}

export type ResultadoAtualizarKit = { trocados: number; jaNovos: number; editados: { slug: string; name: string }[] };

/** Troca o desenho dos itens do kit que estão iguais ao kit antigo (ou todos, com `forcar`) e apaga a miniatura deles
 * (o "Tirar miniaturas" refaz). Ids, variantes e o resto ficam: quartos, looks e inventários continuam valendo. */
export async function atualizarKit(tipo: TipoItem, forcar = false): Promise<ResultadoAtualizarKit> {
  const { novo } = KITS[tipo];
  const antigo = antigosDe(tipo);
  const linhas = await query<{ id: number; slug: string; name: string; model: string; format: string }>("SELECT id, slug, name, model, format FROM world_items WHERE kind = ?", [tipo]);
  const porSlug = new Map(linhas.map((l) => [l.slug, l]));
  const out: ResultadoAtualizarKit = { trocados: 0, jaNovos: 0, editados: [] };
  for (const k of novo) {
    const l = porSlug.get(k.slug);
    if (!l || l.format !== "partes") continue;
    const atual = textoModelo(l.model);
    const desenho = JSON.stringify(k.model);
    if (atual === desenho) {
      out.jaNovos++;
      continue;
    }
    if (forcar || antigo.get(k.slug)?.has(atual ?? "")) {
      await exec("UPDATE world_items SET model = ?, thumb_url = NULL WHERE id = ?", [desenho, l.id]);
      out.trocados++;
    } else out.editados.push({ slug: k.slug, name: l.name });
  }
  return out;
}

/** Itens que o usuário pode usar: kit inicial ativo (sem limite: `qtd` null) e os do inventário dele (com a `qtd`). */
export async function itensParaUsuario(tipo: TipoItem, userId: string): Promise<(ItemMundo & { qtd: number | null })[]> {
  const linhas = await query<Linha & { qty: number | null }>(
    `SELECT ${COLUNAS.split(", ").map((c) => `w.${c}`).join(", ")}, inv.qty FROM world_items w LEFT JOIN world_inventory inv ON inv.item_id = w.id AND inv.user_id = ? WHERE w.kind = ? AND w.status = 'active' AND (w.starter = 1 OR inv.qty IS NOT NULL) ORDER BY w.sort_order, w.id`,
    [userId, tipo],
  );
  return linhas.flatMap((l) => {
    const i = deLinha(l);
    return i ? [{ ...i, qtd: i.starter ? null : Number(l.qty ?? 0) }] : [];
  });
}

/** Nome, kit inicial e status dos itens (para a regra de posse). */
export async function infoPosse(ids: number[]): Promise<Map<number, InfoPosse>> {
  const m = new Map<number, InfoPosse>();
  if (!ids.length) return m;
  const linhas = await query<{ id: number; name: string; starter: number; status: string }>(`SELECT id, name, starter, status FROM world_items WHERE id IN (${ids.map(() => "?").join(",")})`, ids);
  for (const l of linhas) m.set(Number(l.id), { nome: l.name, starter: Boolean(l.starter), status: (STATUS_ITEM as readonly string[]).includes(l.status) ? (l.status as StatusItem) : "draft" });
  return m;
}

/** Itens que dá para "dar" a um usuário pelo painel (à venda e fora do kit inicial). */
export async function itensParaDar(): Promise<{ id: number; name: string; kind: TipoItem; thumbUrl: string | null }[]> {
  const linhas = await query<{ id: number; name: string; kind: string; thumb_url: string | null }>("SELECT id, name, kind, thumb_url FROM world_items WHERE status = 'active' AND starter = 0 ORDER BY kind, sort_order, id");
  return linhas.map((l) => ({ id: Number(l.id), name: l.name, kind: l.kind === "vestivel" ? "vestivel" : "movel", thumbUrl: l.thumb_url }));
}

/** Itens sem miniatura (o montador tira as fotos em lote no navegador). */
export async function semMiniatura(tipo: TipoItem): Promise<number[]> {
  return (await query<{ id: number }>("SELECT id FROM world_items WHERE kind = ? AND thumb_url IS NULL ORDER BY sort_order, id", [tipo])).map((r) => Number(r.id));
}
