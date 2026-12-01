// Leitor de .glb (glTF binário) sem three: confere tamanho, triângulos e o que não é aceito (esqueleto, animação,
// arquivo externo, Draco/KTX2; textura só PNG, JPEG ou WebP embutida). Roda no servidor (quem decide) e nos testes.
// docs/plano-quarto-otaku.md, entrega 4, fatia C.

export const GLB_MAX_BYTES = 300 * 1024;
export const GLB_MAX_TRIS = 6000;

const MAGICA = 0x46546c67; // "glTF"
const JSON_CHUNK = 0x4e4f534a; // "JSON"

/** Extensões aceitas (as demais em `extensionsRequired` recusam o arquivo). */
const ACEITAS = new Set(["EXT_meshopt_compression", "KHR_mesh_quantization", "KHR_materials_emissive_strength", "KHR_materials_unlit", "KHR_texture_transform", "EXT_texture_webp"]);
const IMAGENS = new Set(["image/png", "image/jpeg", "image/webp"]);

export type InfoGlb = { tris: number; bytes: number; malhas: number; texturas: number };

type Gltf = {
  asset?: { version?: string };
  scene?: number;
  scenes?: { nodes?: number[] }[];
  nodes?: { mesh?: number; children?: number[] }[];
  meshes?: { primitives?: { mode?: number; indices?: number; attributes?: Record<string, number>; targets?: unknown[] }[] }[];
  accessors?: { count?: number }[];
  buffers?: { uri?: string }[];
  images?: { uri?: string; mimeType?: string; bufferView?: number }[];
  textures?: unknown[];
  skins?: unknown[];
  animations?: unknown[];
  extensionsRequired?: string[];
};

export function lerGlb(bytes: Uint8Array): { ok: true; info: InfoGlb } | { ok: false; erro: string } {
  if (bytes.byteLength > GLB_MAX_BYTES) return { ok: false, erro: "Arquivo maior que 300 KB." };
  if (bytes.byteLength < 20) return { ok: false, erro: "Esse arquivo não é um .glb." };
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (v.getUint32(0, true) !== MAGICA) return { ok: false, erro: "Esse arquivo não é um .glb." };
  if (v.getUint32(4, true) !== 2) return { ok: false, erro: "Só glTF 2.0." };
  if (v.getUint32(8, true) !== bytes.byteLength) return { ok: false, erro: "O .glb está cortado ou corrompido." };
  const tamJson = v.getUint32(12, true);
  if (v.getUint32(16, true) !== JSON_CHUNK || 20 + tamJson > bytes.byteLength) return { ok: false, erro: "O .glb está cortado ou corrompido." };
  let g: Gltf;
  try {
    g = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + tamJson))) as Gltf;
  } catch {
    return { ok: false, erro: "O .glb está corrompido (JSON)." };
  }

  const req = g.extensionsRequired ?? [];
  if (req.includes("KHR_draco_mesh_compression") || req.includes("KHR_texture_basisu")) return { ok: false, erro: "Draco e KTX2 não são aceitos: use compressão meshopt." };
  const outra = req.find((e) => !ACEITAS.has(e));
  if (outra) return { ok: false, erro: `Extensão não aceita: ${outra}.` };
  if (g.skins?.length) return { ok: false, erro: "Tem esqueleto: este formato não anima ossos." };
  if (g.animations?.length) return { ok: false, erro: "Tire as animações antes de enviar." };
  if (g.buffers?.some((b) => b.uri !== undefined)) return { ok: false, erro: "O .glb precisa trazer tudo dentro dele." };
  for (const im of g.images ?? []) {
    if (im.uri !== undefined || im.bufferView === undefined) return { ok: false, erro: "O .glb precisa trazer tudo dentro dele (texturas também)." };
    if (!im.mimeType || !IMAGENS.has(im.mimeType)) return { ok: false, erro: "Textura só em PNG, JPEG ou WebP." };
  }

  const malhas = g.meshes ?? [];
  if (malhas.some((m) => m.primitives?.some((p) => p.targets?.length))) return { ok: false, erro: "Tire as formas de animação (morph targets) antes de enviar." };

  // triângulos: nós da cena (recursivo); malha usada por 2 nós conta 2 vezes
  const contaAcc = (i: number | undefined) => (i === undefined ? 0 : (g.accessors?.[i]?.count ?? 0));
  const trisDaMalha = (mi: number) =>
    (malhas[mi]?.primitives ?? []).reduce((soma, p) => {
      const n = p.indices !== undefined ? contaAcc(p.indices) : contaAcc(p.attributes?.POSITION);
      const modo = p.mode ?? 4;
      if (modo === 4) return soma + Math.floor(n / 3);
      if (modo === 5 || modo === 6) return soma + Math.max(0, n - 2);
      return soma;
    }, 0);
  const cena = g.scenes?.[g.scene ?? 0];
  let tris = 0;
  let usadas = 0;
  const vistos = new Set<number>();
  const andar = (ni: number, profundidade: number) => {
    if (profundidade > 64 || vistos.has(ni)) return;
    vistos.add(ni);
    const n = g.nodes?.[ni];
    if (!n) return;
    if (n.mesh !== undefined) {
      tris += trisDaMalha(n.mesh);
      usadas++;
    }
    for (const c of n.children ?? []) andar(c, profundidade + 1);
  };
  for (const ni of cena?.nodes ?? []) andar(ni, 0);
  if (!usadas || !tris) return { ok: false, erro: "O .glb não tem nenhuma malha visível." };
  if (tris > GLB_MAX_TRIS) return { ok: false, erro: `Tem ${tris.toLocaleString("pt-BR")} triângulos; o limite é 6.000.` };
  return { ok: true, info: { tris, bytes: bytes.byteLength, malhas: usadas, texturas: g.images?.length ?? 0 } };
}
