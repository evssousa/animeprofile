// Visual do QG: material com luz e sombra de verdade (MeshStandardMaterial, cor por vértice), sem toon nem contorno.
// docs/plano-quarto-visual-qg.md, "Tokens › Materiais".
import { Color, DoubleSide, type Material, MeshBasicMaterial, MeshStandardMaterial, type Texture } from "three";
import type { Acabamento } from "~/lib/mundo/modelo";

const cache = new Map<string, Material>();

function novo(a: Acabamento, extra: { map?: Texture } = {}): Material {
  switch (a) {
    case "luz":
      return new MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...extra });
    case "metal":
      return new MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.3, ...extra });
    case "vidro":
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.35, depthWrite: false, side: DoubleSide, ...extra });
    case "brilho":
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0, ...extra });
    default:
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, ...extra });
  }
}

/** Material de um acabamento (as cores vêm por vértice). Compartilhado entre todos os itens. */
export function materialDe(a: Acabamento): Material {
  const chave = `a:${a}`;
  const ja = cache.get(chave);
  if (ja) return ja;
  const m = novo(a);
  cache.set(chave, m);
  return m;
}

/** Acabamentos que não projetam sombra (luz e vidro). */
export const projetaSombra = (a: Acabamento) => a !== "luz" && a !== "vidro";
/** Luz não recebe sombra (é a própria luz). */
export const recebeSombra = (a: Acabamento) => a !== "luz";

const comMapa = new WeakMap<Texture, Material>();
const luzComMapa = new WeakMap<Texture, Material>();

/** Material com a textura do .glb (vezes a cor por vértice); "luz" = sem sombra. Um material por textura. */
export function materialComMapa(mapa: Texture, luz = false): Material {
  const c = luz ? luzComMapa : comMapa;
  const ja = c.get(mapa);
  if (ja) return ja;
  const m = novo(luz ? "luz" : "toon", { map: mapa });
  c.set(mapa, m);
  return m;
}

/** Cópia do material de um acabamento com brilho (emissivo) para seleção e fantasma. Luz continua igual. */
export function materialDestaque(a: Acabamento, cor: string): MeshStandardMaterial | MeshBasicMaterial {
  const chave = `d:${a}:${cor}`;
  const ja = cache.get(chave);
  if (ja) return ja as MeshStandardMaterial;
  const base = materialDe(a);
  const m = base.clone() as MeshStandardMaterial;
  if ("emissive" in m) {
    m.emissive = new Color(cor);
    m.emissiveIntensity = 0.35;
  }
  cache.set(chave, m);
  return m;
}
