// Casca de um lugar: chão de tábuas na cor do estilo, paredes do fundo (z = 0) e da esquerda (x = 0) com rodapé e
// topo arredondado, e a grade de células (modo Decorar). Serve ao quarto de teste e, depois, ao quarto de cada usuário.
// docs/plano-quarto-otaku.md, "Grade e colocação" e "Tokens".
import { useMemo } from "react";
import { CanvasTexture, Color, RepeatWrapping, SRGBColorSpace } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ALTURA_PAREDE, ESPESSURA_PAREDE } from "~/lib/mundo/lugar";
import { CELULA } from "~/lib/mundo/modelo";
import { gradienteToon, materialContorno } from "./materiais";

const cacheTabuas = new Map<string, CanvasTexture>();

/** Tábuas em dois tons da cor do chão (textura gerada). */
function tabuasDe(cor: string): CanvasTexture {
  const ja = cacheTabuas.get(cor);
  if (ja) return ja;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  const base = new Color(cor);
  const escura = base.clone().offsetHSL(0, 0, -0.04);
  const linha = base.clone().offsetHSL(0, 0, -0.18);
  for (let i = 0; i < 4; i++) {
    x.fillStyle = `#${(i % 2 ? escura : base).getHexString()}`;
    x.fillRect(0, i * 32, 128, 32);
    x.fillStyle = `#${linha.getHexString()}`;
    x.globalAlpha = 0.45;
    x.fillRect(0, i * 32, 128, 1);
    x.fillRect(((i * 53) % 96) + 16, i * 32, 1, 32);
    x.globalAlpha = 1;
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  if (cacheTabuas.size > 12) cacheTabuas.clear();
  cacheTabuas.set(cor, t);
  return t;
}

export function Lugar({ w, d, chao, parede, grade }: { w: number; d: number; chao: string; parede: string; grade: boolean }) {
  const L = w * CELULA;
  const P = d * CELULA;
  const T = ESPESSURA_PAREDE;
  const H = ALTURA_PAREDE;
  const tex = useMemo(() => {
    const t = tabuasDe(chao).clone();
    t.repeat.set(L / 0.5, P / 0.5);
    t.needsUpdate = true;
    return t;
  }, [chao, L, P]);
  const esq = useMemo(() => `#${new Color(parede).offsetHSL(0, 0, -0.035).getHexString()}`, [parede]);
  const linhas = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i <= w; i++) pts.push(i * CELULA, 0.003, 0, i * CELULA, 0.003, P);
    for (let j = 0; j <= d; j++) pts.push(0, 0.003, j * CELULA, L, 0.003, j * CELULA);
    return new Float32Array(pts);
  }, [w, d, L, P]);
  const topoFundo = useMemo(() => new RoundedBoxGeometry(L + T + 0.04, 0.09, T + 0.04, 3, 0.04), [L, T]);
  const topoEsq = useMemo(() => new RoundedBoxGeometry(T + 0.04, 0.09, P + 0.04, 3, 0.04), [P, T]);
  const contorno = materialContorno();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[L / 2, 0, P / 2]}>
        <planeGeometry args={[L, P]} />
        <meshToonMaterial map={tex} gradientMap={gradienteToon()} />
      </mesh>
      {grade && (
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[linhas, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#7a5238" transparent opacity={0.5} />
        </lineSegments>
      )}
      {/* parede do fundo */}
      <mesh position={[(L - T) / 2, H / 2, -T / 2]}>
        <boxGeometry args={[L + T, H, T]} />
        <meshToonMaterial color={parede} gradientMap={gradienteToon()} />
      </mesh>
      <mesh position={[L / 2, 0.05, 0.012]}>
        <boxGeometry args={[L, 0.1, 0.024]} />
        <meshToonMaterial color="#b07a54" gradientMap={gradienteToon()} />
      </mesh>
      <mesh geometry={topoFundo} position={[(L - T) / 2, H, -T / 2]}>
        <meshToonMaterial color="#ffffff" gradientMap={gradienteToon()} />
      </mesh>
      <mesh geometry={topoFundo} position={[(L - T) / 2, H, -T / 2]} material={contorno} />
      {/* parede da esquerda */}
      <mesh position={[-T / 2, H / 2, P / 2]}>
        <boxGeometry args={[T, H, P]} />
        <meshToonMaterial color={esq} gradientMap={gradienteToon()} />
      </mesh>
      <mesh position={[0.012, 0.05, P / 2]}>
        <boxGeometry args={[0.024, 0.1, P]} />
        <meshToonMaterial color="#b07a54" gradientMap={gradienteToon()} />
      </mesh>
      <mesh geometry={topoEsq} position={[-T / 2, H, P / 2]}>
        <meshToonMaterial color="#ffffff" gradientMap={gradienteToon()} />
      </mesh>
      <mesh geometry={topoEsq} position={[-T / 2, H, P / 2]} material={contorno} />
      {/* borda do chão (frente e direita), para o quarto não "flutuar" */}
      <mesh position={[L / 2, -0.06, P + 0.02]}>
        <boxGeometry args={[L + 0.04, 0.12, 0.04]} />
        <meshToonMaterial color="#8a5a3c" gradientMap={gradienteToon()} />
      </mesh>
      <mesh position={[L + 0.02, -0.06, P / 2]}>
        <boxGeometry args={[0.04, 0.12, P + 0.08]} />
        <meshToonMaterial color="#8a5a3c" gradientMap={gradienteToon()} />
      </mesh>
    </group>
  );
}
