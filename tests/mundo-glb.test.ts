// Quarto otaku: leitor de .glb no servidor (entrega 4, fatia C).
import { describe, expect, it } from "vitest";
import { lerGlb } from "~/lib/mundo/glb";
import { caixaDoModelo, foraDoTamanho, lerModelo, type Modelo } from "~/lib/mundo/modelo";
import { validarItem } from "~/server/mundo/catalogo.server";

/** Monta um .glb mínimo (JSON + BIN alinhados a 4 bytes). */
function glb(json: Record<string, unknown>, binBytes = 36): Uint8Array {
  const txt = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = Math.ceil(txt.length / 4) * 4;
  const binLen = Math.ceil(binBytes / 4) * 4;
  const total = 12 + 8 + jsonLen + (binLen ? 8 + binLen : 0);
  const out = new Uint8Array(total);
  const v = new DataView(out.buffer);
  v.setUint32(0, 0x46546c67, true);
  v.setUint32(4, 2, true);
  v.setUint32(8, total, true);
  v.setUint32(12, jsonLen, true);
  v.setUint32(16, 0x4e4f534a, true);
  out.fill(0x20, 20, 20 + jsonLen);
  out.set(txt, 20);
  if (binLen) {
    v.setUint32(20 + jsonLen, binLen, true);
    v.setUint32(24 + jsonLen, 0x004e4942, true);
  }
  return out;
}

const base = (extra: Record<string, unknown> = {}) => ({
  asset: { version: "2.0" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  accessors: [{ count: 3, componentType: 5126, type: "VEC3" }],
  buffers: [{ byteLength: 36 }],
  ...extra,
});

describe("lerGlb", () => {
  it("aceita um triângulo", () => {
    const r = lerGlb(glb(base()));
    expect(r).toEqual({ ok: true, info: { tris: 1, bytes: expect.any(Number), malhas: 1, texturas: 0 } });
  });

  it("conta índices, tiras e malha reaproveitada", () => {
    const r = lerGlb(glb(base({ nodes: [{ mesh: 0, children: [1] }, { mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }, { attributes: { POSITION: 0 }, mode: 5 }] }], accessors: [{ count: 6 }, { count: 30 }] })));
    // por nó: 30/3 = 10 + (6 − 2) = 4 → 14; dois nós → 28
    expect(r.ok && r.info.tris).toBe(28);
  });

  it("recusa o que não é aceito", () => {
    const erro = (b: Uint8Array) => {
      const r = lerGlb(b);
      return r.ok ? "" : r.erro;
    };
    const ruim = glb(base());
    new DataView(ruim.buffer).setUint32(0, 0x12345678, true);
    expect(erro(ruim)).toMatch(/não é um .glb/);
    expect(erro(glb(base({ skins: [{}] })))).toMatch(/esqueleto/);
    expect(erro(glb(base({ animations: [{}] })))).toMatch(/animações/);
    expect(erro(glb(base({ buffers: [{ uri: "dados.bin", byteLength: 36 }] })))).toMatch(/dentro dele/);
    expect(erro(glb(base({ extensionsRequired: ["KHR_draco_mesh_compression"] })))).toMatch(/meshopt/);
    expect(erro(glb(base({ extensionsRequired: ["EXT_qualquer"] })))).toMatch(/não aceita/);
    expect(erro(glb(base({ images: [{ uri: "cor.png" }], textures: [{ source: 0 }] })))).toMatch(/dentro dele/);
    expect(erro(glb(base({ images: [{ mimeType: "image/gif", bufferView: 0 }], textures: [{ source: 0 }] })))).toMatch(/PNG, JPEG ou WebP/);
    expect(erro(glb(base({ meshes: [{ primitives: [{ attributes: { POSITION: 0 }, targets: [{}] }] }] })))).toMatch(/morph/);
    expect(erro(glb(base({ accessors: [{ count: 30000 }] })))).toMatch(/limite é 6.000/);
    expect(erro(glb(base({ scenes: [{ nodes: [] }] })))).toMatch(/nenhuma malha/);
    expect(erro(glb(base(), 310 * 1024))).toMatch(/300 KB/);
    const cortado = glb(base());
    expect(erro(cortado.subarray(0, cortado.length - 8))).toMatch(/cortado/);
  });

  it("aceita textura embutida (PNG, JPEG, WebP) e conta", () => {
    const r = lerGlb(glb(base({ images: [{ mimeType: "image/png", bufferView: 0 }, { mimeType: "image/webp", bufferView: 0 }], textures: [{ source: 0 }], extensionsRequired: ["EXT_texture_webp"] })));
    expect(r.ok && r.info.texturas).toBe(2);
  });

  it("aceita meshopt e quantização", () => {
    expect(lerGlb(glb(base({ extensionsRequired: ["EXT_meshopt_compression", "KHR_mesh_quantization"] }))).ok).toBe(true);
  });
});

const glbBase = { tris: 24, bytes: 2760, caixa: { min: [-0.4, 0, -0.3] as [number, number, number], max: [0.4, 1, 0.3] as [number, number, number] }, escala: 1, desloc: [0, 0, 0] as [number, number, number], giro: 0, contorno: true };
const modeloGlb: Modelo = { v: 1, partes: [], variantes: [{ nome: "Original", cor1: "#ffffff" }], glb: glbBase };

describe("modelo com .glb", () => {
  it("aceita .glb sem partes e com uma variante; recusa o resto", () => {
    expect(lerModelo(modeloGlb).ok).toBe(true);
    expect(lerModelo({ ...modeloGlb, partes: [{ f: "esfera", p: [0, 0, 0], s: [0.1, 0.1, 0.1], c: "cor1" }] }).ok).toBe(false);
    expect(lerModelo({ ...modeloGlb, variantes: [{ nome: "A", cor1: "#ffffff" }, { nome: "B", cor1: "#000000" }] }).ok).toBe(false);
    expect(lerModelo({ ...modeloGlb, glb: { ...glbBase, tris: 7000 } }).ok).toBe(false);
    expect(lerModelo({ v: 1, partes: [], variantes: [{ nome: "A", cor1: "#ffffff" }] }).ok).toBe(false);
  });

  it("caixa com giro, escala e deslocamento", () => {
    const c = caixaDoModelo({ partes: [], glb: { ...glbBase, giro: 1, escala: 2, desloc: [0.1, 0, 0] } });
    // giro de 90°: largura (0,8) vira fundo; escala 2
    expect(c.min[0]).toBeCloseTo(-0.5);
    expect(c.max[0]).toBeCloseTo(0.7);
    expect(c.min[2]).toBeCloseTo(-0.8);
    expect(c.max[1]).toBeCloseTo(2);
    expect(foraDoTamanho({ partes: [], glb: { ...glbBase, escala: 2 } }, { w: 2, d: 1, h: 2, placement: "chao" })).toMatch(/largura/);
    expect(foraDoTamanho({ partes: [], glb: glbBase }, { w: 2, d: 2, h: 2, placement: "chao" })).toBeNull();
  });

  it("o catálogo exige arquivo para .glb e recusa .glb em roupa", () => {
    const item = { slug: "cubo", name: "Cubo", kind: "movel", slot: null, category: "decoracao", collection: null, placement: "chao", w: 2, d: 2, h: 2, freeColors: false, imageUrl: null, price: 0, currency: "coins", status: "draft", starter: false, model: modeloGlb };
    expect(validarItem({ ...item, format: "glb", modelUrl: null })).toMatchObject({ ok: false, erro: expect.stringMatching(/arquivo 3D/) });
    expect(validarItem({ ...item, format: "glb", modelUrl: "/media/mundo/abc.glb" })).toMatchObject({ ok: false });
    expect(validarItem({ ...item, format: "glb", modelUrl: "/media/mundo/0123456789abcdef01234567.glb" }).ok).toBe(true);
    expect(validarItem({ ...item, format: "partes" })).toMatchObject({ ok: false });
    expect(validarItem({ ...item, kind: "vestivel", slot: "cabeca", category: "cabeca", placement: null, format: "glb", modelUrl: "/media/mundo/0123456789abcdef01234567.glb" }).ok).toBe(false);
  });
});
