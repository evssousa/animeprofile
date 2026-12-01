// Traço de anime: sombra chapada em 3 tons (MeshToonMaterial) e contorno escuro por "casca invertida".
// docs/plano-quarto-otaku.md, "Formato dos itens" e "Tokens".
import { BackSide, Color, DataTexture, DoubleSide, type Material, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial, NearestFilter, RedFormat, type Texture } from "three";
import type { Acabamento } from "~/lib/mundo/modelo";
import { CONTORNO } from "~/lib/mundo/categorias";

let gradiente: DataTexture | undefined;

/** Gradiente toon de 3 tons: sombra, meio e luz. */
export function gradienteToon(): DataTexture {
  if (gradiente) return gradiente;
  const t = new DataTexture(new Uint8Array([115, 191, 255]), 3, 1, RedFormat);
  t.minFilter = NearestFilter;
  t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  gradiente = t;
  return t;
}

const cache = new Map<string, Material>();

/** Material de um acabamento (as cores vêm por vértice). Compartilhado entre todos os itens. */
export function materialDe(a: Acabamento): Material {
  const chave = `a:${a}`;
  const ja = cache.get(chave);
  if (ja) return ja;
  let m: Material;
  switch (a) {
    case "luz":
      m = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      break;
    case "metal":
      m = new MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.32 });
      break;
    case "vidro":
      m = new MeshToonMaterial({ vertexColors: true, gradientMap: gradienteToon(), transparent: true, opacity: 0.35, depthWrite: false, side: DoubleSide });
      break;
    case "brilho":
      m = new MeshToonMaterial({ vertexColors: true, gradientMap: gradienteToon(), emissive: new Color("#ffffff"), emissiveIntensity: 0.08 });
      break;
    default:
      m = new MeshToonMaterial({ vertexColors: true, gradientMap: gradienteToon() });
  }
  cache.set(chave, m);
  return m;
}

const comMapa = new WeakMap<Texture, Material>();
const luzComMapa = new WeakMap<Texture, Material>();

/** Toon de 3 tons com a textura do .glb (vezes a cor por vértice); "luz" = sem sombra. Um material por textura. */
export function materialToonComMapa(mapa: Texture, luz = false): Material {
  const cache = luz ? luzComMapa : comMapa;
  const ja = cache.get(mapa);
  if (ja) return ja;
  const m = luz ? new MeshBasicMaterial({ map: mapa, vertexColors: true, toneMapped: false }) : new MeshToonMaterial({ map: mapa, vertexColors: true, gradientMap: gradienteToon() });
  cache.set(mapa, m);
  return m;
}

/** Material do contorno: lado de trás, empurrado pela normal (antes da matriz da instância, então serve em InstancedMesh). */
export function materialContorno(cor = CONTORNO, espessura = 0.014): MeshBasicMaterial {
  const chave = `c:${cor}:${espessura}`;
  const ja = cache.get(chave);
  if (ja) return ja as MeshBasicMaterial;
  const m = new MeshBasicMaterial({ color: new Color(cor), side: BackSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uEspessura = { value: espessura };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uEspessura;")
      .replace("#include <begin_vertex>", "vec3 transformed = vec3( position ) + normalize( normal ) * uEspessura;");
  };
  m.customProgramCacheKey = () => `contorno:${espessura}`;
  cache.set(chave, m);
  return m;
}
