// Dados do editor de lugar (quarto de teste e quartos-modelo): o lugar, os móveis da gaveta, os escondidos que já estão
// nele, as roupas e o boneco de teste. docs/plano-quarto-otaku.md, entrega 4 (fatia B).
import type { DadosEditor, Movel } from "~/components/mundo/EditorLugar";
import { lerCelulasTampo } from "~/lib/mundo/tampo";
import { query } from "~/server/db.server";
import type { Look } from "~/lib/mundo/avatar";
import { obterBonecoTeste } from "./avatares.server";
import { itensParaTeste, itensParaUsuario, obterItem, type ItemMundo } from "./catalogo.server";
import { obterBonecoDoUsuario } from "./avatares.server";
import type { LugarSalvo } from "./lugares.server";

export const paraMovel = (i: ItemMundo): Movel => ({
  id: i.id, name: i.name, w: i.w, d: i.d, h: i.h, placement: i.placement ?? "chao", category: i.category, model: i.model,
  imageUrl: i.imageUrl, freeColors: i.freeColors, thumbUrl: i.thumbUrl, collection: i.collection,
  surfaceH: i.surfaceH, tampo: i.surfaceH !== null ? lerCelulasTampo(i.surfaceCells, i.w, i.d) : null, small: i.small,
  modelUrl: i.format === "glb" ? i.modelUrl : null,
});

export async function dadosDoEditor(lugar: LugarSalvo): Promise<DadosEditor> {
  const [moveis, vestiveis, boneco] = await Promise.all([itensParaTeste("movel"), itensParaTeste("vestivel"), obterBonecoTeste()]);
  // itens escondidos que já estão no lugar continuam aparecendo nele (mas não na gaveta)
  const naGaveta = new Set(moveis.map((m) => m.id));
  const faltam = [...new Set(lugar.pecas.map((p) => p.item))].filter((id) => !naGaveta.has(id));
  const extras = (await Promise.all(faltam.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "movel");
  return {
    lugar: { id: lugar.id, w: lugar.w, d: lugar.d, walls: lugar.walls, estilo: lugar.estilo, version: lugar.version, pecas: lugar.pecas, name: lugar.name, description: lugar.description, status: lugar.status, temFoto: Boolean(lugar.thumbUrl) },
    moveis: moveis.map(paraMovel),
    escondidos: extras.map(paraMovel),
    vestiveis: vestiveis.map((v) => ({ id: v.id, slot: v.slot, freeColors: v.freeColors, model: v.model })),
    boneco,
  };
}

/** Fotos anteriores a esta data saíram sem o boneco: refaz uma vez, ao abrir Decorar. */
const FOTOS_COM_BONECO = "2026-12-26 03:00:00";
/** A foto do quarto é mais nova que o boneco (e já mostra ele)? */
async function fotoAtual(userId: string) {
  const [l] = await query<{ ok: number }>(
    "SELECT COALESCE(pl.thumb_at >= GREATEST(?, COALESCE(a.updated_at, '2000-01-01')), 0) AS ok FROM places pl LEFT JOIN avatars a ON a.user_id = pl.user_id WHERE pl.user_id = ? AND pl.kind = 'quarto' LIMIT 1",
    [FOTOS_COM_BONECO, userId],
  );
  return Boolean(Number(l?.ok ?? 0));
}

/** Dados do quarto do usuário: a gaveta só com o que ele pode usar (`qtd` = cópias, null = kit inicial sem limite), os que já
 * estão no quarto e saíram da lista (como `escondidos`), as roupas dele e o boneco dele. Entrega 5. */
export async function dadosDoQuartoUsuario(userId: string, lugar: LugarSalvo): Promise<DadosEditor & { qtd: Record<number, number | null> }> {
  const [moveis, vestiveis, boneco] = await Promise.all([itensParaUsuario("movel", userId), itensParaUsuario("vestivel", userId), obterBonecoDoUsuario(userId)]);
  const fotoEmDia = Boolean(lugar.thumbUrl) && (await fotoAtual(userId));
  const naGaveta = new Set(moveis.map((m) => m.id));
  const faltam = [...new Set(lugar.pecas.map((p) => p.item))].filter((id) => !naGaveta.has(id));
  const extras = (await Promise.all(faltam.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "movel");
  const vestidos = Object.values(boneco.look.slots).flatMap((p) => (p && !vestiveis.some((v) => v.id === p.item) ? [p.item] : []));
  const roupasExtras = (await Promise.all(vestidos.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "vestivel");
  return {
    lugar: { id: lugar.id, w: lugar.w, d: lugar.d, walls: lugar.walls, estilo: lugar.estilo, version: lugar.version, pecas: lugar.pecas, name: lugar.name, description: lugar.description, status: lugar.status, temFoto: fotoEmDia },
    moveis: moveis.map(paraMovel),
    escondidos: extras.map(paraMovel),
    vestiveis: [...vestiveis, ...roupasExtras].map((v) => ({ id: v.id, slot: v.slot, freeColors: v.freeColors, model: v.model })),
    boneco: { look: boneco.look, version: boneco.version },
    qtd: Object.fromEntries(moveis.map((m) => [m.id, m.qtd])),
  };
}

/** Móveis usados num lugar, para só desenhar (qualquer status; a visita não tem gaveta). `starter` = item do kit inicial. Entrega 6. */
export async function itensDoLugar(ids: number[]): Promise<(Movel & { starter: boolean })[]> {
  const unicos = [...new Set(ids)];
  const itens = (await Promise.all(unicos.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "movel");
  return itens.map((i) => ({ ...paraMovel(i), starter: i.starter }));
}

/** Roupas vestidas num visual (só para desenhar o boneco). Entrega 6. */
export async function vestiveisDoLook(look: Look): Promise<DadosEditor["vestiveis"]> {
  const ids = [...new Set(Object.values(look.slots).flatMap((p) => (p ? [p.item] : [])))];
  const itens = (await Promise.all(ids.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "vestivel");
  return itens.map((v) => ({ id: v.id, slot: v.slot, freeColors: v.freeColors, model: v.model }));
}
