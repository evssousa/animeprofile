// Kit de 30 roupas e acessórios do boneco em voxel chibi: cada peça é uma grade de cubinhos presa a um osso (app/lib/mundo/roupas-voxel.ts,
// pivôs em app/lib/mundo/avatar.ts). Nome, slot, coleção, preço, variantes e "esconde" vêm do kit antigo congelado (kit-vestiveis-v1.ts),
// para os looks e inventários salvos continuarem valendo; só as partes mudam. O desenho em blocos de 2026-12-01 ficou em
// kit-vestiveis-blocos.ts (só para o "Atualizar kit"). Importado pelo catálogo do painel (aba Roupas, "Importar kit" e "Atualizar kit").
// Nada de logotipo, nome ou símbolo de anime real. docs/plano-quarto-voxel-chibi.md.
import { KIT_VESTIVEIS_V1, type RoupaDoKit } from "./kit-vestiveis-v1";
import { ACESSORIOS, CABELOS, ROUPAS, TRONCO_EXTRAS } from "./roupas-voxel";

export type { RoupaDoKit };

export const KIT_VESTIVEIS: RoupaDoKit[] = KIT_VESTIVEIS_V1.map((r) => {
  const partes = CABELOS[r.slug] ?? ROUPAS[r.slug] ?? ACESSORIOS[r.slug] ?? TRONCO_EXTRAS[r.slug];
  if (!partes) throw new Error(`kit-vestiveis: falta o desenho de ${r.slug}`);
  return { ...r, model: { ...r.model, partes } };
});
