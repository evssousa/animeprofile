// Itens de arquivo .glb com o traço do site: cada malha vira toon de 3 tons (cor do material, vezes a cor por vértice) ou
// "luz" (material com emissive), fundidas numa geometria só por acabamento, com contorno por casca. O GLTFLoader e o
// decodificador meshopt só são baixados na primeira vez que um .glb aparece. docs/plano-quarto-otaku.md, entrega 4, fatia C.
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { Box3, BufferAttribute, BufferGeometry, Color, type Material, Matrix4, type Mesh, Quaternion, type Texture, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Caixa, Glb, Modelo } from "~/lib/mundo/modelo";
import { casca, compilar, normalizar, type Compilado } from "./compilar";

type ParteGlb = { geo: BufferGeometry; luz: boolean; mapa?: Texture };
export type GlbBruto = { partes: ParteGlb[]; caixa: Caixa };

const brutos = new Map<string, Promise<GlbBruto>>();

/** Atributo em Float32 (o arquivo pode vir quantizado em inteiros: getX já devolve o valor real). */
function emFloat(a: BufferAttribute, itens: number): BufferAttribute {
  const out = new Float32Array(a.count * itens);
  for (let i = 0; i < a.count; i++) {
    out[i * itens] = a.getX(i);
    if (itens > 1) out[i * itens + 1] = a.getY(i);
    if (itens > 2) out[i * itens + 2] = a.getZ(i);
  }
  return new BufferAttribute(out, itens);
}

/** Baixa e lê o .glb uma vez por endereço: malhas já no espaço da cena, pintadas, e a caixa do arquivo. */
export function carregarGlb(url: string): Promise<GlbBruto> {
  const ja = brutos.get(url);
  if (ja) return ja;
  const p = (async (): Promise<GlbBruto> => {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`arquivo ${resp.status}`);
    const gltf = await loader.parseAsync(await resp.arrayBuffer(), "");
    gltf.scene.updateMatrixWorld(true);
    const partes: ParteGlb[] = [];
    gltf.scene.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || !m.geometry?.getAttribute("position")) return;
      const fonte = m.geometry;
      const g = new BufferGeometry();
      g.setAttribute("position", emFloat(fonte.getAttribute("position") as BufferAttribute, 3));
      if (fonte.getAttribute("normal")) g.setAttribute("normal", emFloat(fonte.getAttribute("normal") as BufferAttribute, 3));
      if (fonte.getAttribute("uv")) g.setAttribute("uv", emFloat(fonte.getAttribute("uv") as BufferAttribute, 2));
      if (fonte.index) g.setIndex(fonte.index.clone());
      g.applyMatrix4(m.matrixWorld);
      if (!g.getAttribute("normal")) g.computeVertexNormals();
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as Material & { color?: Color; emissive?: Color; map?: Texture | null; emissiveMap?: Texture | null };
      const emissivo = mat.emissive && mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05;
      // textura de cor (ou, num material só de brilho, a do emissive); sem uv não dá para usar
      const mapa = (mat.map ?? (emissivo ? mat.emissiveMap : null)) && g.getAttribute("uv") ? (mat.map ?? mat.emissiveMap)! : undefined;
      const base = (emissivo ? mat.emissive : mat.color)?.clone() ?? new Color(1, 1, 1);
      // cor final por vértice: cor do material × COLOR_0 (se houver)
      const n = g.getAttribute("position").count;
      const cores = new Float32Array(n * 3);
      const vc = fonte.getAttribute("color") as BufferAttribute | undefined;
      for (let i = 0; i < n; i++) {
        const k = vc ? [vc.getX(i), vc.getY(i), vc.getZ(i)] : [1, 1, 1];
        cores[i * 3] = base.r * k[0];
        cores[i * 3 + 1] = base.g * k[1];
        cores[i * 3 + 2] = base.b * k[2];
      }
      g.setAttribute("color", new BufferAttribute(cores, 3));
      partes.push({ geo: g, luz: Boolean(emissivo), mapa });
    });
    const b = new Box3().setFromObject(gltf.scene);
    return { partes, caixa: { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] } };
  })();
  brutos.set(url, p);
  p.catch(() => brutos.delete(url));
  return p;
}

const compilados = new Map<string, Compilado>();

/** Aplica o encaixe (giro, escala, deslocamento) e funde por acabamento, com contorno. */
export function compilarGlb(url: string, bruto: GlbBruto, g: Glb): Compilado {
  const chave = `${url}:${g.escala}:${g.giro}:${g.desloc.join(",")}:${g.contorno}`;
  const ja = compilados.get(chave);
  if (ja) return ja;
  const m = new Matrix4().compose(new Vector3(...g.desloc), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (g.giro * Math.PI) / 2), new Vector3(g.escala, g.escala, g.escala));
  const toon: BufferGeometry[] = [];
  const luz: BufferGeometry[] = [];
  const cascas: BufferGeometry[] = [];
  const texturizados: NonNullable<Compilado["texturizados"]> = [];
  for (const p of bruto.partes) {
    const geo = p.geo.clone().applyMatrix4(m);
    if (p.mapa) {
      geo.computeBoundingSphere();
      texturizados.push({ geo, mapa: p.mapa, luz: p.luz });
    } else (p.luz ? luz : toon).push(normalizar(geo, true));
    if (g.contorno && !p.luz) cascas.push(casca(geo));
  }
  const grupos: Compilado["grupos"] = [];
  for (const [acabamento, lista] of [["toon", toon], ["luz", luz]] as const) {
    if (!lista.length) continue;
    const geo = mergeGeometries(lista);
    if (geo) {
      geo.computeBoundingSphere();
      grupos.push({ acabamento, geo });
    }
  }
  const contorno = cascas.length ? mergeGeometries(cascas) : null;
  contorno?.computeBoundingSphere();
  const out: Compilado = { grupos, contorno, planos: [], ...(texturizados.length ? { texturizados } : {}) };
  if (compilados.size > 100) compilados.clear();
  compilados.set(chave, out);
  return out;
}

const VAZIO: Compilado = { grupos: [], contorno: null, planos: [] };

/** O item pronto para desenhar: partes (na hora) ou .glb (depois de carregar; até lá, vazio). */
export function useCompilado(modelo: Modelo, variante: number, chave: string | undefined, cores: string[] | undefined, url: string | null | undefined): { c: Compilado; pronto: boolean } {
  const { invalidate } = useThree();
  const partes = useMemo(() => (modelo.glb ? null : compilar(modelo, variante, chave, { cores })), [modelo, variante, chave, cores]);
  const [bruto, setBruto] = useState<{ url: string; b: GlbBruto } | null>(null);
  const [falhou, setFalhou] = useState<string | null>(null);
  useEffect(() => {
    if (!modelo.glb || !url) return;
    let vivo = true;
    carregarGlb(url)
      .then((b) => {
        if (!vivo) return;
        setBruto({ url, b });
        invalidate();
      })
      .catch((e) => {
        console.error(`[quarto] .glb não abriu: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
        if (vivo) setFalhou(url);
      });
    return () => {
      vivo = false;
    };
  }, [modelo.glb, url, invalidate]);
  const glb = useMemo(() => (modelo.glb && url && bruto?.url === url ? compilarGlb(url, bruto.b, modelo.glb) : null), [modelo.glb, url, bruto]);
  if (partes) return { c: partes, pronto: true };
  // falhou: "pronto" vazio, para a fila de fotos não travar
  return { c: glb ?? VAZIO, pronto: Boolean(glb) || falhou === url };
}
