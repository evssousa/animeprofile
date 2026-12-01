// Peças de um lugar com InstancedMesh: uma instância por peça, agrupadas por item + variante (+ cores livres), cada
// grupo com as geometrias fundidas por acabamento (com sombra). Itens com imagem (pôster) saem um a um.
// O clique devolve o índice da peça pelo instanceId. docs/plano-quarto-otaku.md, "Desempenho".
import { type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { type InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { posicaoDaPeca, type PecaLugar } from "~/lib/mundo/lugar";
import { alturasSobre } from "~/lib/mundo/tampo";
import type { Modelo } from "~/lib/mundo/modelo";
import { useCompilado } from "./glb";
import { ItemSolto } from "./Item";
import { materialDe, projetaSombra, recebeSombra } from "./materiais";

export type ItemQuarto = {
  id: number;
  name: string;
  w: number;
  d: number;
  h: number;
  placement: "chao" | "parede";
  category: string;
  model: Modelo;
  imageUrl: string | null;
  freeColors: boolean;
  /** Tampo (entrega 4). */
  surfaceH?: number | null;
  tampo?: [number, number][] | null;
  small?: boolean;
  /** Arquivo .glb (entrega 4); null = item de partes. */
  modelUrl?: string | null;
};

export type ToquePeca = (indice: number, e: ThreeEvent<PointerEvent | MouseEvent>, tipo: "down" | "click") => void;

const Y = new Vector3(0, 1, 0);
const UM = new Vector3(1, 1, 1);

function matrizDe(p: PecaLugar, item: ItemQuarto, altura = 0): Matrix4 {
  const b = posicaoDaPeca(p, item, altura);
  return new Matrix4().compose(new Vector3(...b.pos), new Quaternion().setFromAxisAngle(Y, b.rotY), UM);
}

function Instancias({ geo, material, matrizes, clicavel, sombra, onToque }: { geo: import("three").BufferGeometry; material: import("three").Material; matrizes: Matrix4[]; clicavel: boolean; sombra: [boolean, boolean]; onToque?: (i: number, e: ThreeEvent<PointerEvent | MouseEvent>, tipo: "down" | "click") => void }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    matrizes.forEach((x, i) => m.setMatrixAt(i, x));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [matrizes]);
  return (
    <instancedMesh
      key={matrizes.length}
      ref={ref}
      args={[geo, material, matrizes.length]}
      frustumCulled={false}
      castShadow={sombra[0]}
      receiveShadow={sombra[1]}
      raycast={clicavel ? undefined : () => null}
      onPointerDown={clicavel && onToque ? (e) => e.instanceId !== undefined && onToque(e.instanceId, e, "down") : undefined}
      onClick={clicavel && onToque ? (e) => e.instanceId !== undefined && onToque(e.instanceId, e, "click") : undefined}
    />
  );
}

function Grupo({ item, variante, cores, indices, pecas, alturas, onToque }: { item: ItemQuarto; variante: number; cores?: string[]; indices: number[]; pecas: PecaLugar[]; alturas: Map<number, number>; onToque?: ToquePeca }) {
  const { c } = useCompilado(item.model, variante, `m${item.id}`, cores, item.modelUrl);
  const matrizes = useMemo(() => indices.map((i) => matrizDe(pecas[i], item, alturas.get(i))), [indices, pecas, item, alturas]);
  const toque = onToque ? (k: number, e: ThreeEvent<PointerEvent | MouseEvent>, tipo: "down" | "click") => onToque(indices[k], e, tipo) : undefined;
  if (c.planos.length || c.texturizados?.length) {
    // pôster e .glb com textura: um a um, cada um com a sua imagem
    return (
      <>
        {indices.map((i) => {
          const b = posicaoDaPeca(pecas[i], item, alturas.get(i));
          return (
            <group key={i} position={b.pos} rotation={[0, b.rotY, 0]} onPointerDown={onToque ? (e) => onToque(i, e, "down") : undefined} onClick={onToque ? (e) => onToque(i, e, "click") : undefined}>
              <ItemSolto modelo={item.model} variante={variante} chave={`m${item.id}`} imagem={item.imageUrl} cores={cores} url={item.modelUrl} />
            </group>
          );
        })}
      </>
    );
  }
  return (
    <>
      {c.grupos.map((g) => (
        <Instancias key={g.acabamento} geo={g.geo} material={materialDe(g.acabamento)} matrizes={matrizes} clicavel sombra={[projetaSombra(g.acabamento), recebeSombra(g.acabamento)]} onToque={toque} />
      ))}
    </>
  );
}

/** Todas as peças, menos as de `pular` (a escolhida e a que está sendo arrastada saem à parte). */
export function Pecas({ pecas, itens, pular, onToque }: { pecas: PecaLugar[]; itens: Map<number, ItemQuarto>; pular?: Set<number>; onToque?: ToquePeca }) {
  const alturas = useMemo(() => alturasSobre(pecas, itens), [pecas, itens]);
  const grupos = useMemo(() => {
    const m = new Map<string, { item: ItemQuarto; variante: number; cores?: string[]; indices: number[] }>();
    pecas.forEach((p, i) => {
      if (pular?.has(i)) return;
      const item = itens.get(p.item);
      if (!item) return;
      const k = `${p.item}:${p.variant}:${p.colors?.join(",") ?? ""}`;
      const g = m.get(k) ?? { item, variante: p.variant, cores: p.colors, indices: [] };
      g.indices.push(i);
      m.set(k, g);
    });
    return [...m.entries()];
  }, [pecas, itens, pular]);
  return (
    <>
      {grupos.map(([k, g]) => (
        <Grupo key={k} item={g.item} variante={g.variante} cores={g.cores} indices={g.indices} pecas={pecas} alturas={alturas} onToque={onToque} />
      ))}
    </>
  );
}
