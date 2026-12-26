// Casca de um lugar no visual do QG: chão em laje (0,12 m de espessura, tábuas na cor do estilo), paredes retas do fundo
// (z = 0) e da esquerda (x = 0) com tampa e rodapé, e a grade de células (modo Decorar). Tudo com luz e sombra.
// docs/plano-quarto-visual-qg.md, "Tokens › Quarto".
import { useMemo } from "react";
import { CanvasTexture, Color, NearestFilter, RepeatWrapping, SRGBColorSpace } from "three";
import { clarear, LADO, LISTAS, pintarEstilo, type PapelId, type PisoId } from "~/lib/mundo/estilos";
import { ALTURA_PAREDE, ESPESSURA_PAREDE } from "~/lib/mundo/lugar";
import { CELULA } from "~/lib/mundo/modelo";

const cacheTabuas = new Map<string, CanvasTexture>();
const LAJE = 0.12;
const TAMPA = 0.04;
const RODAPE = 0.1;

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
    x.globalAlpha = 0.25;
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

/** Piso ou papel comprado, em pixels sem borrar: um quadro por metro, na cor escolhida. */
function desenhoDe(tipo: "piso" | "papel", id: string | undefined, cor: string): CanvasTexture | null {
  const e = LISTAS[tipo].find((x) => x.id === id);
  if (!e?.pinta) return null;
  const chave = `${tipo}:${id}:${cor}`;
  const ja = cacheTabuas.get(chave);
  if (ja) return ja;
  const c = document.createElement("canvas");
  c.width = c.height = LADO;
  pintarEstilo(c.getContext("2d")!, e, cor);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.magFilter = NearestFilter;
  if (cacheTabuas.size > 12) cacheTabuas.clear();
  cacheTabuas.set(chave, t);
  return t;
}
const repetir = (t: CanvasTexture, x: number, y: number) => {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};

const tom = (cor: string, l: number) => `#${new Color(cor).offsetHSL(0, 0, l).getHexString()}`;

export function Lugar({ w, d, chao, parede, piso, papel, grade }: { w: number; d: number; chao: string; parede: string; piso?: PisoId; papel?: PapelId; grade: boolean }) {
  const L = w * CELULA;
  const P = d * CELULA;
  const T = ESPESSURA_PAREDE;
  const H = ALTURA_PAREDE;
  const tex = useMemo(() => {
    const d = desenhoDe("piso", piso, chao);
    return d ? repetir(d, L, P) : repetir(tabuasDe(chao), L / 0.5, P / 0.5);
  }, [chao, piso, L, P]);
  const [papelFundo, papelEsq] = useMemo(() => {
    const d = desenhoDe("papel", papel, parede);
    return d ? [repetir(d, L, H), repetir(d, P, H)] : [null, null];
  }, [papel, parede, L, P, H]);
  const cores = useMemo(
    () => ({
      lado: tom(chao, -0.25),
      esq: tom(parede, -0.035),
      tampa: tom(parede, 0.06),
      rodape: clarear(parede, -0.35),
    }),
    [chao, parede],
  );
  const linhas = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i <= w; i++) pts.push(i * CELULA, 0.003, 0, i * CELULA, 0.003, P);
    for (let j = 0; j <= d; j++) pts.push(0, 0.003, j * CELULA, L, 0.003, j * CELULA);
    return new Float32Array(pts);
  }, [w, d, L, P]);
  return (
    <group>
      {/* laje do chão: topo com tábuas, lados escuros */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[L / 2, 0, P / 2]} receiveShadow>
        <planeGeometry args={[L, P]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      <mesh position={[(L - T) / 2, -LAJE / 2 - 0.001, (P - T) / 2]} receiveShadow>
        <boxGeometry args={[L + T, LAJE, P + T]} />
        <meshStandardMaterial color={cores.lado} roughness={0.9} />
      </mesh>
      {papelFundo && (
        <mesh position={[L / 2, H / 2, 0.001]} receiveShadow raycast={() => null}>
          <planeGeometry args={[L, H]} />
          <meshStandardMaterial key={papelFundo.uuid} map={papelFundo} roughness={0.85} />
        </mesh>
      )}
      {papelEsq && (
        <mesh position={[0.001, H / 2, P / 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow raycast={() => null}>
          <planeGeometry args={[P, H]} />
          <meshStandardMaterial key={papelEsq.uuid} map={papelEsq} color="#f2f2f2" roughness={0.85} />
        </mesh>
      )}
      {grade && (
        <lineSegments raycast={() => null}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[linhas, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#000000" transparent opacity={0.12} />
        </lineSegments>
      )}
      {/* parede do fundo, com tampa e rodapé */}
      <mesh position={[(L - T) / 2, H / 2, -T / 2]} castShadow receiveShadow>
        <boxGeometry args={[L + T, H, T]} />
        <meshStandardMaterial color={parede} roughness={0.85} />
      </mesh>
      <mesh position={[(L - T) / 2, H + TAMPA / 2, -T / 2]} castShadow receiveShadow>
        <boxGeometry args={[L + T, TAMPA, T + 0.02]} />
        <meshStandardMaterial color={cores.tampa} roughness={0.85} />
      </mesh>
      <mesh position={[L / 2, RODAPE / 2, 0.012]} receiveShadow>
        <boxGeometry args={[L, RODAPE, 0.024]} />
        <meshStandardMaterial color={cores.rodape} roughness={0.85} />
      </mesh>
      {/* parede da esquerda (um tom mais escura) */}
      <mesh position={[-T / 2, H / 2, P / 2]} castShadow receiveShadow>
        <boxGeometry args={[T, H, P]} />
        <meshStandardMaterial color={cores.esq} roughness={0.85} />
      </mesh>
      <mesh position={[-T / 2, H + TAMPA / 2, P / 2]} castShadow receiveShadow>
        <boxGeometry args={[T + 0.02, TAMPA, P]} />
        <meshStandardMaterial color={cores.tampa} roughness={0.85} />
      </mesh>
      <mesh position={[0.012, RODAPE / 2, P / 2]} receiveShadow>
        <boxGeometry args={[0.024, RODAPE, P]} />
        <meshStandardMaterial color={cores.rodape} roughness={0.85} />
      </mesh>
    </group>
  );
}
