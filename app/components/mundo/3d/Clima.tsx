// Clima do quarto: cubinhos caindo, subindo ou boiando no ar (pétalas, neve, vaga-lumes, bolhas...), numa InstancedMesh só.
// Quem pediu menos movimento no aparelho vê tudo parado no ar. docs/plano-quarto-otaku-2.md
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, type InstancedMesh, Object3D } from "three";
import type { ClimaId } from "~/lib/mundo/estilos";
import { hash, mulberry32 } from "~/lib/mundo/voxel";

/** cai: m/s (negativo sobe); vai: balanço lateral em metros; gira: rad/s; luz: brilha no escuro. */
type Jeito = { n: number; tam: [number, number]; cores: string[]; cai: number; vai: number; gira: number; luz?: boolean; fino?: boolean; claro?: number };
const JEITOS: Record<Exclude<ClimaId, "nenhum">, Jeito> = {
  petalas: { n: 46, tam: [0.05, 0.08], cores: ["#f7b3cb", "#ffd9e6", "#f28fb0"], cai: 0.32, vai: 0.25, gira: 1.4, fino: true },
  neve: { n: 80, tam: [0.045, 0.085], cores: ["#ffffff", "#dcefff", "#bfe0f7"], cai: 0.38, vai: 0.12, gira: 0.4 },
  folhas: { n: 34, tam: [0.06, 0.1], cores: ["#e08a3c", "#c9572e", "#e2b03c"], cai: 0.42, vai: 0.35, gira: 1.8, fino: true },
  confetes: { n: 64, tam: [0.04, 0.07], cores: ["#ff5f7a", "#ffc93c", "#4fb3e8", "#7ac74f", "#b388eb"], cai: 0.55, vai: 0.15, gira: 3, fino: true },
  bolhas: { n: 26, tam: [0.06, 0.14], cores: ["#c9f0ff", "#ffe0f4", "#e4fff0"], cai: -0.22, vai: 0.16, gira: 0.3, claro: 0.55 },
  vagalumes: { n: 26, tam: [0.035, 0.05], cores: ["#e4ff7a", "#d0f05a", "#fff3a0"], cai: 0, vai: 0.5, gira: 0, luz: true },
  estrelas: { n: 30, tam: [0.04, 0.08], cores: ["#ffd34f", "#fff3c4", "#ffe9a0"], cai: 0.9, vai: 0.05, gira: 2, luz: true },
};
const ALTO = 2.7;

export function Clima({ tipo, L, P }: { tipo: Exclude<ClimaId, "nenhum">; L: number; P: number }) {
  const j = JEITOS[tipo];
  const ref = useRef<InstancedMesh>(null);
  const t = useRef(0);
  const parado = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const n = Math.round(j.n * Math.min(1.7, (L * P) / 25)); // o quarto maior leva mais, sem ficar pesado
  const graos = useMemo(() => {
    const r = mulberry32(hash(`clima:${tipo}`));
    return Array.from({ length: n }, () => ({ x: 0.1 + r() * (L - 0.2), y: r() * ALTO, z: 0.1 + r() * (P - 0.2), s: j.tam[0] + r() * (j.tam[1] - j.tam[0]), f: r() * Math.PI * 2, v: 0.7 + r() * 0.6, cor: j.cores[Math.floor(r() * j.cores.length)] }));
  }, [tipo, n, L, P, j]);
  const o = useMemo(() => new Object3D(), []);
  const por = (m: InstancedMesh) => {
    graos.forEach((g, i) => {
      const a = t.current * g.v, boia = j.cai === 0;
      const y = boia ? g.y * 0.7 + 0.3 + Math.sin(a * 0.7 + g.f) * 0.25 : (((g.y - a * j.cai) % ALTO) + ALTO) % ALTO;
      const preso = (v: number, max: number) => Math.min(max - 0.05, Math.max(0.05, v));
      o.position.set(preso(g.x + Math.sin(a + g.f) * j.vai, L), y, preso(g.z + Math.cos(a * 0.8 + g.f) * j.vai, P));
      o.rotation.set(a * j.gira + g.f, a * j.gira * 0.7, 0);
      // nasce e some aos poucos perto do chão e do alto; o vaga-lume pisca
      const k = boia ? 0.35 + 0.65 * Math.max(0, Math.sin(a * 1.6 + g.f)) : Math.min(1, y / 0.15, (ALTO - y) / 0.25);
      o.scale.set(g.s * k, g.s * k * (j.fino ? 0.3 : 1), g.s * k);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const c = new Color();
    graos.forEach((g, i) => m.setColorAt(i, c.set(g.cor)));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    t.current = 4; // já começa espalhado (e a foto sai bem)
    por(m);
  }, [graos]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    if (parado || !ref.current) return;
    t.current += Math.min(dt, 0.1);
    por(ref.current);
  });
  return (
    <instancedMesh key={`${tipo}:${n}`} ref={ref} args={[undefined, undefined, n]} frustumCulled={false} raycast={() => null}>
      <boxGeometry args={[1, 1, 1]} />
      {j.luz ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial roughness={0.7} transparent={Boolean(j.claro)} opacity={j.claro ?? 1} />}
    </instancedMesh>
  );
}
