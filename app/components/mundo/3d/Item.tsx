// Um item do mundo desenhado no visual do QG (blocos com luz e sombra): inteiro (catálogo, foto, quarto) ou parte por
// parte (montador, com clique para escolher a parte). docs/plano-quarto-visual-qg.md.
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { BoxGeometry, CanvasTexture, Color, DoubleSide, EdgesGeometry, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from "three";
import { CELULA, NIVEL_PAREDE, corDaParte, type Modelo, type Osso, type Parte } from "~/lib/mundo/modelo";
import { COR_SELECAO } from "~/lib/mundo/categorias";
import { parteGeo } from "./compilar";
import { useCompilado } from "./glb";
import { materialComMapa, materialDe, materialDestaque, projetaSombra, recebeSombra } from "./materiais";
import { geometriaDaParte } from "./formas";
import { matrizDaParte } from "./compilar";

function useTextura(url: string | null | undefined): Texture | null {
  const [t, setT] = useState<Texture | null>(null);
  const { invalidate } = useThree();
  useEffect(() => {
    if (!url) {
      setT(null);
      return;
    }
    let vivo = true;
    new TextureLoader().load(url, (tex) => {
      if (!vivo) return tex.dispose();
      tex.colorSpace = SRGBColorSpace;
      setT(tex);
      invalidate();
    });
    return () => {
      vivo = false;
    };
  }, [url, invalidate]);
  return t;
}

function Plano({ geo, cor, img, imagem }: { geo: PlaneGeometry | import("three").BufferGeometry; cor: string; img: boolean; imagem?: string | null }) {
  const tex = useTextura(img ? imagem : null);
  const mat = useMemo(() => new MeshBasicMaterial({ color: tex ? new Color("#ffffff") : new Color(cor), map: tex, toneMapped: false, side: DoubleSide }), [tex, cor]);
  return <mesh geometry={geo} material={mat} receiveShadow />;
}

const semMovimento = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Item inteiro (geometrias fundidas por acabamento). `destaque` = brilho na cor dada (peça escolhida, fantasma), pulsando
 * com `pulsar`. Item de arquivo .glb: `url`, desenhado depois de carregar (`onPronto` avisa, para a foto esperar). */
export function ItemSolto({ modelo, variante = 0, chave, imagem, cores, destaque, pulsar, url, onPronto }: { modelo: Modelo; variante?: number; chave?: string; imagem?: string | null; cores?: string[]; destaque?: string; pulsar?: boolean; url?: string | null; onPronto?: () => void }) {
  const { c, pronto } = useCompilado(modelo, variante, chave, cores, url);
  useEffect(() => {
    if (pronto) onPronto?.();
  }, [pronto]); // eslint-disable-line react-hooks/exhaustive-deps
  const mats = c.grupos.map((g) => (destaque ? materialDestaque(g.acabamento, destaque) : materialDe(g.acabamento)));
  useFrame(({ clock }) => {
    if (!destaque || !pulsar || semMovimento()) return;
    const k = 0.35 + Math.sin(clock.elapsedTime * ((2 * Math.PI) / 1.2)) * 0.15;
    for (const m of mats) if (m instanceof MeshStandardMaterial) m.emissiveIntensity = k;
  });
  return (
    <group>
      {c.grupos.map((g, i) => (
        <mesh key={g.acabamento} geometry={g.geo} material={mats[i]} castShadow={projetaSombra(g.acabamento)} receiveShadow={recebeSombra(g.acabamento)} />
      ))}
      {c.planos.map((p, i) => (
        <Plano key={i} geo={p.geo} cor={p.cor} img={p.img} imagem={imagem} />
      ))}
      {c.texturizados?.map((t, i) => (
        <mesh key={`t${i}`} geometry={t.geo} material={materialComMapa(t.mapa, t.luz)} castShadow={!t.luz} receiveShadow={!t.luz} />
      ))}
    </group>
  );
}

function ParteEditavel({ parte, indice, variante, selecionada, imagem, onEscolher }: { parte: Parte; indice: number; variante: Modelo["variantes"][number]; selecionada: boolean; imagem?: string | null; onEscolher?: (i: number) => void }) {
  const chave = JSON.stringify(parte);
  const geo = useMemo(() => (parte.f === "plano" ? null : parteGeo(parte, variante)), [chave, variante]); // eslint-disable-line react-hooks/exhaustive-deps
  const arestas = useMemo(() => {
    if (!geo || !selecionada) return null;
    // grade de cubinhos: só a caixa dela (as arestas da malha seriam um emaranhado)
    if (parte.f === "voxel") return new EdgesGeometry(new BoxGeometry(...parte.s)).applyMatrix4(matrizDaParte(parte));
    return new EdgesGeometry(geo, 30);
  }, [geo, selecionada]); // eslint-disable-line react-hooks/exhaustive-deps
  const plano = useMemo(() => {
    if (parte.f !== "plano") return null;
    const g = geometriaDaParte(parte);
    g.applyMatrix4(matrizDaParte(parte));
    return g;
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  const clique = (e: ThreeEvent<MouseEvent>) => {
    if (!onEscolher) return;
    e.stopPropagation();
    onEscolher(indice);
  };
  return (
    <group onClick={clique}>
      {geo && <mesh geometry={geo} material={selecionada ? materialDestaque(parte.a ?? "toon", COR_SELECAO) : materialDe(parte.a ?? "toon")} castShadow={projetaSombra(parte.a ?? "toon")} receiveShadow={recebeSombra(parte.a ?? "toon")} />}
      {plano && <Plano geo={plano} cor={corDaParte(parte.c, variante)} img={Boolean(parte.img)} imagem={imagem} />}
      {arestas && (
        <lineSegments geometry={arestas} raycast={() => null}>
          <lineBasicMaterial color={COR_SELECAO} />
        </lineSegments>
      )}
    </group>
  );
}

/** Item parte por parte, para o montador (clique escolhe a parte; a escolhida ganha brilho e arestas rosa). Roupa: só as
 * partes presas ao `osso` dado (o montador põe um ItemEditavel dentro de cada osso do manequim). */
export function ItemEditavel({ modelo, variante = 0, selecionada, imagem, onEscolher, osso }: { modelo: Modelo; variante?: number; selecionada: number | null; imagem?: string | null; onEscolher?: (i: number) => void; osso?: Osso }) {
  const v = modelo.variantes[variante] ?? modelo.variantes[0];
  return (
    <group>
      {modelo.partes.map((p, i) =>
        osso && (p.osso ?? "raiz") !== osso ? null : <ParteEditavel key={i} parte={p} indice={i} variante={v} selecionada={selecionada === i} imagem={imagem} onEscolher={onEscolher} />,
      )}
    </group>
  );
}

let texturaTabuas: CanvasTexture | undefined;

/** Tábuas de madeira clara em duas cores (textura gerada, sem arquivo). */
export function tabuas(): CanvasTexture {
  if (texturaTabuas) return texturaTabuas;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 4; i++) {
    x.fillStyle = i % 2 ? "#dfbd92" : "#e8c9a0";
    x.fillRect(0, i * 32, 128, 32);
    x.fillStyle = "rgba(120,80,50,0.18)";
    x.fillRect(0, i * 32, 128, 1);
    x.fillRect(((i * 53) % 96) + 16, i * 32, 1, 32);
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  texturaTabuas = t;
  return t;
}

/** Piso das células do item (e um pedaço de parede, se for de parede), com a grade. */
export function Piso({ w, d, h, parede }: { w: number; d: number; h: number; parede: boolean }) {
  const larg = w * CELULA;
  const prof = parede ? 1.5 : d * CELULA;
  const tex = useMemo(() => {
    const t = tabuas().clone();
    t.repeat.set(larg / 0.5, prof / 0.5);
    t.needsUpdate = true;
    return t;
  }, [larg, prof]);
  const linhas = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i <= w; i++) pts.push(-larg / 2 + i * CELULA, 0.002, parede ? 0 : -prof / 2, -larg / 2 + i * CELULA, 0.002, parede ? prof : prof / 2);
    const nz = parede ? 3 : d;
    for (let j = 0; j <= nz; j++) {
      const z = parede ? j * CELULA : -prof / 2 + j * CELULA;
      pts.push(-larg / 2, 0.002, z, larg / 2, 0.002, z);
    }
    return new Float32Array(pts);
  }, [w, d, larg, prof, parede]);
  const alturaParede = Math.max(h * NIVEL_PAREDE + 0.3, 1.2);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, parede ? prof / 2 : 0]} receiveShadow>
        <planeGeometry args={[larg, prof]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[linhas, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#b07a54" transparent opacity={0.35} />
      </lineSegments>
      {parede && (
        <mesh position={[0, alturaParede / 2, -0.07]} receiveShadow>
          <boxGeometry args={[larg + 0.3, alturaParede, 0.14]} />
          <meshStandardMaterial color="#c9c9d1" roughness={0.85} />
        </mesh>
      )}
    </group>
  );
}

/** Chão invisível que só mostra a sombra (miniaturas e montador), para o item não flutuar. */
export function ApanhaSombra({ y = 0 }: { y?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow raycast={() => null}>
      <planeGeometry args={[3, 3]} />
      <shadowMaterial opacity={0.18} />
    </mesh>
  );
}

/** Bonequinho fantasma onde o boneco senta, deita ou usa o móvel (montador). */
export function PontoFantasma({ p, r, tipo }: { p: [number, number, number]; r: number; tipo: "sentar" | "deitar" | "usar" }) {
  const deitado = tipo === "deitar";
  return (
    <group position={p} rotation={[0, (r * Math.PI) / 180, 0]}>
      <group rotation={deitado ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}>
        <mesh position={[0, tipo === "usar" ? 0.35 : 0.12, 0]}>
          <capsuleGeometry args={[0.1, 0.16, 4, 10]} />
          <meshBasicMaterial color="#ff9a90" transparent opacity={0.45} depthWrite={false} />
        </mesh>
        <mesh position={[0, tipo === "usar" ? 0.72 : 0.45, 0]}>
          <sphereGeometry args={[0.16, 16, 12]} />
          <meshBasicMaterial color="#ff9a90" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.3, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.04, 0.1, 8]} />
        <meshBasicMaterial color="#ff5a4f" />
      </mesh>
    </group>
  );
}
