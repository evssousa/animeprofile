// Dados do editor de lugar (quarto de teste e quartos-modelo): o lugar, os móveis da gaveta, os escondidos que já estão
// nele, as roupas e o boneco de teste. docs/plano-quarto-otaku.md, entrega 4 (fatia B).
import type { DadosEditor, Movel } from "~/components/mundo/EditorLugar";
import { lerCelulasTampo } from "~/lib/mundo/tampo";
import { obterBonecoTeste } from "./avatares.server";
import { itensParaTeste, obterItem, type ItemMundo } from "./catalogo.server";
import type { LugarSalvo } from "./lugares.server";

const paraMovel = (i: ItemMundo): Movel => ({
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
    lugar: { id: lugar.id, w: lugar.w, d: lugar.d, walls: lugar.walls, estilo: lugar.estilo, version: lugar.version, pecas: lugar.pecas, name: lugar.name, description: lugar.description, status: lugar.status },
    moveis: moveis.map(paraMovel),
    escondidos: extras.map(paraMovel),
    vestiveis: vestiveis.map((v) => ({ id: v.id, slot: v.slot, freeColors: v.freeColors, model: v.model })),
    boneco,
  };
}
