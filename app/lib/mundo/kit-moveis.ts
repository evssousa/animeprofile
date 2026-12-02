// Kit otaku de 28 móveis em cubinhos (voxel chibi, grade de 5 cm): desenhos em moveis-voxel.ts (fatia E, os 8 de maior efeito) e
// moveis-voxel-2.ts (fatia F, os outros 20). Nome, categoria, coleção, preço, pegada (w × d × h), tampo, "pequeno" e variantes vêm do
// kit antigo congelado (kit-moveis-v1.ts), para os quartos salvos continuarem valendo; só as partes e a altura dos pontos mudam.
// Importado pelo catálogo do painel ("Importar kit" e "Atualizar kit"). Nada de logotipo, nome ou símbolo de anime real. Coordenadas
// em metros: chão = centro da pegada em y = 0, frente para +z; parede = z = 0 na face da parede.
// docs/plano-quarto-voxel-chibi.md. O kit de blocos anterior fica congelado em kit-moveis-blocos.ts.
import { KIT_MOVEIS_V1, type ItemDoKit } from "./kit-moveis-v1";
import type { Parte, Ponto } from "./modelo";
import { MOVEIS_VOXEL_E } from "./moveis-voxel";
import { MOVEIS_VOXEL_F } from "./moveis-voxel-2";

export type { ItemDoKit };

const PARTES: Record<string, Parte[]> = { ...MOVEIS_VOXEL_E, ...MOVEIS_VOXEL_F };

/** Altura nova dos pontos de sentar e deitar (o boneco do QG senta com a coxa no assento e deita sobre o colchão). */
const ALTURA_PONTO: Record<string, number> = {
  "cama-onigiri": 0.42,
  futon: 0.18,
  "sofa-nuvem": 0.42,
  "pufe-slime": 0.36,
  zabuton: 0.08,
  "cadeira-gamer-orelhinhas": 0.45,
};

function pontos(slug: string, antigos: Ponto[] | undefined): Ponto[] | undefined {
  if (!antigos) return antigos;
  const y = ALTURA_PONTO[slug];
  return y === undefined ? antigos : antigos.map((p) => (p.tipo === "usar" ? p : { ...p, p: [p.p[0], y, p.p[2]] }));
}

export const KIT_MOVEIS: ItemDoKit[] = KIT_MOVEIS_V1.map((k) => {
  const partes = PARTES[k.slug];
  if (!partes) throw new Error(`kit-moveis: falta o desenho em blocos de ${k.slug}`);
  const pts = pontos(k.slug, k.model.pontos);
  return { ...k, model: { ...k.model, partes, ...(pts ? { pontos: pts } : {}) } };
});
