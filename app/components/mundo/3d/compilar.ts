// Modelo (lista de partes) + variante → geometrias prontas: uma por acabamento (partes fundidas, cor por vértice) e uma
// do contorno. Guardado em cache por item, variante e modelo. docs/plano-quarto-otaku.md, "Compilação".
import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { corDaParte, type Acabamento, type Modelo, type Parte, type Variante } from "~/lib/mundo/modelo";
import { geometriaDaParte } from "./formas";

export type Compilado = {
  grupos: { acabamento: Acabamento; geo: BufferGeometry }[];
  contorno: BufferGeometry | null;
  planos: { geo: BufferGeometry; cor: string; img: boolean }[];
};

const RAD = Math.PI / 180;

export function matrizDaParte(p: Parte): Matrix4 {
  const r = p.r ?? [0, 0, 0];
  return new Matrix4().compose(new Vector3(...p.p), new Quaternion().setFromEuler(new Euler(r[0] * RAD, r[1] * RAD, r[2] * RAD, "XYZ")), new Vector3(1, 1, 1));
}

function pintar(g: BufferGeometry, cor: string): BufferGeometry {
  const c = new Color(cor);
  const n = g.getAttribute("position").count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new BufferAttribute(arr, 3));
  return g;
}

/** Só position + normal (+ color), não indexado: o formato que o mergeGeometries aceita para tudo junto. */
function normalizar(g: BufferGeometry, comCor: boolean): BufferGeometry {
  const base = g.index ? g.toNonIndexed() : g;
  const out = new BufferGeometry();
  out.setAttribute("position", base.getAttribute("position"));
  out.setAttribute("normal", base.getAttribute("normal"));
  if (comCor && base.getAttribute("color")) out.setAttribute("color", base.getAttribute("color"));
  return out;
}

/** Casca do contorno: vértices soldados e normais suaves, para a casca não abrir nas quinas. */
function casca(g: BufferGeometry): BufferGeometry {
  const s = new BufferGeometry();
  s.setAttribute("position", g.getAttribute("position").clone());
  if (g.index) s.setIndex(g.index.clone());
  const soldada = mergeVertices(s, 1e-4);
  soldada.computeVertexNormals();
  return normalizar(soldada, false);
}

/** Geometria de uma parte já posicionada, pintada com a cor final. */
export function parteGeo(p: Parte, v: Variante, extra: { pele?: string; cabelo?: string } = {}, detalhe = 1): BufferGeometry {
  const g = geometriaDaParte(p, detalhe);
  g.applyMatrix4(matrizDaParte(p));
  return pintar(g, corDaParte(p.c, v, extra));
}

export function contornoDaParte(p: Parte, detalhe = 1): BufferGeometry {
  const g = geometriaDaParte(p, detalhe);
  g.applyMatrix4(matrizDaParte(p));
  return casca(g);
}

const cache = new Map<string, Compilado>();

export function compilar(modelo: Modelo, variante: number, chave?: string, extra: { pele?: string; cabelo?: string; cores?: string[] } = {}): Compilado {
  const k = chave ? `${chave}:${variante}:${extra.pele ?? ""}:${extra.cabelo ?? ""}:${(extra.cores ?? []).join(",")}` : "";
  if (k) {
    const ja = cache.get(k);
    if (ja) return ja;
  }
  let v = modelo.variantes[variante] ?? modelo.variantes[0];
  if (extra.cores?.length) v = { ...v, cor1: extra.cores[0] ?? v.cor1, cor2: extra.cores[1] ?? v.cor2, cor3: extra.cores[2] ?? v.cor3 };
  const porAcab = new Map<Acabamento, BufferGeometry[]>();
  const cascas: BufferGeometry[] = [];
  const planos: Compilado["planos"] = [];
  for (const p of modelo.partes) {
    if (p.f === "plano") {
      const g = geometriaDaParte(p);
      g.applyMatrix4(matrizDaParte(p));
      planos.push({ geo: g, cor: corDaParte(p.c, v, extra), img: Boolean(p.img) });
      continue;
    }
    const a = p.a ?? "toon";
    const lista = porAcab.get(a) ?? [];
    lista.push(normalizar(parteGeo(p, v, extra), true));
    porAcab.set(a, lista);
    if (p.sc !== false && a !== "luz" && a !== "vidro") cascas.push(contornoDaParte(p));
  }
  const grupos: Compilado["grupos"] = [];
  for (const [acabamento, geos] of porAcab) {
    const geo = mergeGeometries(geos);
    if (geo) {
      geo.computeBoundingSphere();
      grupos.push({ acabamento, geo });
    }
  }
  const contorno = cascas.length ? mergeGeometries(cascas) : null;
  contorno?.computeBoundingSphere();
  const out = { grupos, contorno, planos };
  if (k) {
    if (cache.size > 400) cache.clear();
    cache.set(k, out);
  }
  return out;
}

/** Esquece o que foi compilado de um item (depois de salvar uma mudança no montador). */
export function esquecer(chave: string) {
  for (const k of cache.keys()) if (k.startsWith(`${chave}:`)) cache.delete(k);
}
