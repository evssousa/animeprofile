// Kit de 30 roupas e acessórios do boneco em voxel chibi: cada peça é uma grade de cubinhos presa a um osso (app/lib/mundo/roupas-voxel.ts,
// pivôs em app/lib/mundo/avatar.ts). Nome, slot, coleção, preço, variantes e "esconde" vêm do kit antigo congelado (kit-vestiveis-v1.ts),
// para os looks e inventários salvos continuarem valendo; só as partes mudam. O desenho em blocos de 2026-12-01 ficou em
// kit-vestiveis-blocos.ts (só para o "Atualizar kit"). Importado pelo catálogo do painel (aba Roupas, "Importar kit" e "Atualizar kit").
// Nada de logotipo, nome ou símbolo de anime real. docs/plano-quarto-voxel-chibi.md.
import { KIT_VESTIVEIS_V1, type RoupaDoKit } from "./kit-vestiveis-v1";
import type { Modelo } from "./modelo";
import { ACESSORIOS, CABELOS, ROUPAS, TRONCO_EXTRAS } from "./roupas-voxel";

export type { RoupaDoKit };

/** Itens novos do voxel chibi (não existiam no kit antigo): entram no catálogo por "Importar kit". */
const NOVOS: RoupaDoKit[] = [
  {
    slug: "jaqueta-capuz",
    name: "Jaqueta com capuz",
    slot: "cima",
    collection: null,
    freeColors: true,
    starter: true,
    price: 0,
    model: {
      v: 1,
      esconde: ["tronco", "bracos"],
      variantes: [
        { nome: "Azul", cor1: "#2f6fc0", cor2: "#f4f6fa" },
        { nome: "Vermelha", cor1: "#c23b3b", cor2: "#f4f6fa" },
        { nome: "Verde", cor1: "#2f8a5c", cor2: "#f4f6fa" },
        { nome: "Preta", cor1: "#2b2d42", cor2: "#f4f6fa" },
      ],
      partes: [],
    } as Modelo,
  },
];

const DOS_V1: RoupaDoKit[] = KIT_VESTIVEIS_V1.map((r) => {
  const partes = CABELOS[r.slug] ?? ROUPAS[r.slug] ?? ACESSORIOS[r.slug] ?? TRONCO_EXTRAS[r.slug];
  if (!partes) throw new Error(`kit-vestiveis: falta o desenho de ${r.slug}`);
  return { ...r, model: { ...r.model, partes } };
});

export const KIT_VESTIVEIS: RoupaDoKit[] = [
  ...DOS_V1,
  ...NOVOS.map((r) => {
    const partes = ROUPAS[r.slug];
    if (!partes) throw new Error(`kit-vestiveis: falta o desenho de ${r.slug}`);
    return { ...r, model: { ...r.model, partes } };
  }),
];
