// Boneco do QG (blocos, ~1,80 m): 12 ossos (grupos) com o corpo base e as roupas vestidas fundidos por osso, rosto de
// pixels com piscar e animações por código com transição de 200 ms. Também serve de manequim cinza (montador e miniaturas
// das roupas). docs/plano-quarto-visual-qg.md, "Boneco do QG".
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { CanvasTexture, type Group, type Mesh, MeshStandardMaterial } from "three";
import { ALTURA_BONECO, CABELO_BASE, CORPO_BASE, COR_MANEQUIM, ORDEM_OSSOS, PAI, PIVO, escondidas, type ItemVestivel, type Look } from "~/lib/mundo/avatar";
import { COR_MECHA, tingir } from "~/lib/mundo/cabelo";
import { DURACAO_ACENO, TRANSICAO, misturar, olhosFechados, pose, type Anim, type Pose } from "~/lib/mundo/animacoes";
import { corDaParte, type Osso, type Parte, type ParteDoCorpo } from "~/lib/mundo/modelo";
import { fundir, type Compilado } from "./compilar";
import { materialDe, projetaSombra, recebeSombra } from "./materiais";
import { geometriaRosto, texturaRosto } from "./rosto";
import { comSombra } from "./Cena";

const FILHOS: Record<Osso, Osso[]> = Object.fromEntries(ORDEM_OSSOS.map((o) => [o, ORDEM_OSSOS.filter((f) => PAI[f] === o)])) as Record<Osso, Osso[]>;

export type PropsAvatar = {
  look: Look;
  itens: Map<number, ItemVestivel>;
  anim?: Anim;
  /** Manequim cinza, sem rosto (montador e miniaturas). */
  manequim?: boolean;
  /** Parado no primeiro quadro (foto). */
  congelado?: boolean;
  /** Partes do corpo escondidas além das que as roupas já escondem (roupa em edição no montador). */
  esconderTambem?: ParteDoCorpo[];
  /** Conteúdo extra dentro de cada osso (partes editáveis da roupa no montador). */
  porOsso?: (o: Osso) => ReactNode;
  onFimAceno?: () => void;
};

/** Partes de cada osso, já com a cor final, e a fusão delas. */
function compilarBoneco(look: Look, itens: Map<number, ItemVestivel>, manequim: boolean, esconderTambem: ParteDoCorpo[]): Record<Osso, Compilado> {
  const some = escondidas(look, itens);
  for (const c of esconderTambem) some.add(c);
  const porOsso = Object.fromEntries(ORDEM_OSSOS.map((o) => [o, [] as { parte: Parte; cor: string; cores?: (c: string) => string }[]])) as Record<Osso, { parte: Parte; cor: string; cores?: (c: string) => string }[]>;
  const extra = { pele: look.base.pele, cabelo: look.base.corCabelo };
  // cores do corpo base (as partes são cubinhos: o tom vem da paleta, a cor do boneco ou do manequim)
  const { mechas, corCabelo2 } = look.base;
  const comMecha = (p: Parte) => (mechas && corCabelo2 && !manequim ? tingir(p, mechas) : p);
  const corBase = (c: string) => (manequim ? COR_MANEQUIM : c === COR_MECHA ? (corCabelo2 ?? look.base.corCabelo) : c === "pele" ? look.base.pele : c === "cabelo" ? look.base.corCabelo : c);
  for (const b of CORPO_BASE) {
    if (b.corpo && some.has(b.corpo)) continue;
    porOsso[b.osso].push({ parte: b.parte, cor: corBase(b.parte.c), cores: corBase });
  }
  // sem item de cabelo, o cabelo do QG por baixo (o manequim fica sem)
  if (!manequim && !look.slots.cabelo && !some.has("cabeca")) for (const p of CABELO_BASE) porOsso.cabeca.push({ parte: comMecha(p), cor: look.base.corCabelo, cores: corBase });
  for (const peca of Object.values(look.slots)) {
    const it = peca && itens.get(peca.item);
    if (!it) continue;
    let v = it.model.variantes[peca.variante] ?? it.model.variantes[0];
    if (peca.cores?.length) v = { ...v, cor1: peca.cores[0] ?? v.cor1, cor2: peca.cores[1] ?? v.cor2, cor3: peca.cores[2] ?? v.cor3 };
    for (const p of it.model.partes) porOsso[p.osso ?? "raiz"].push({ parte: it.slot === "cabelo" ? comMecha(p) : p, cor: corDaParte(p.c, v, extra), cores: (c) => (c === COR_MECHA ? corBase(c) : corDaParte(c, v, extra)) });
  }
  return Object.fromEntries(ORDEM_OSSOS.map((o) => [o, fundir(porOsso[o])])) as Record<Osso, Compilado>;
}

function Malha({ c }: { c: Compilado }) {
  return (
    <>
      {c.grupos.map((g) => (
        <mesh key={g.acabamento} geometry={g.geo} material={materialDe(g.acabamento)} castShadow={projetaSombra(g.acabamento)} receiveShadow={recebeSombra(g.acabamento)} />
      ))}
    </>
  );
}

const ZERO: [number, number, number] = [0, 0, 0];

export default function Avatar({ look, itens, anim = "parado", manequim = false, congelado = false, esconderTambem = [], porOsso, onFimAceno }: PropsAvatar) {
  const chave = JSON.stringify([look, manequim, esconderTambem, [...itens.keys()].filter((id) => Object.values(look.slots).some((p) => p?.item === id))]);
  const ossos = useMemo(() => compilarBoneco(look, itens, manequim, esconderTambem), [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  const comRosto = !manequim && !escondidas(look, itens).has("cabeca") && !esconderTambem.includes("cabeca");

  const refs = useRef<Partial<Record<Osso, Group | null>>>({});
  const rosto = useRef<Mesh>(null);
  const texAberto = useMemo(() => (comRosto ? texturaRosto(look.base, false) : null), [comRosto, look.base]);
  const texFechado = useMemo(() => (comRosto ? texturaRosto(look.base, true) : null), [comRosto, look.base]);
  const matRosto = useMemo(() => new MeshStandardMaterial({ roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: texAberto }), [texAberto]);

  // estado da animação, fora do React (muda a cada quadro)
  const estado = useRef({ anim, t: 0, de: null as Pose | null, ultima: pose(anim, 0), avisou: false, piscaEm: 2 + Math.random() * 3, piscando: 0 });

  useFrame((_, dt) => {
    const e = estado.current;
    const passo = congelado ? 0 : Math.min(dt, 0.1);
    if (e.anim !== anim) {
      e.de = e.ultima;
      e.anim = anim;
      e.t = 0;
      e.avisou = false;
    }
    e.t += passo;
    let p = pose(anim, e.t);
    if (e.de) {
      if (congelado || e.t >= TRANSICAO) e.de = null;
      else p = misturar(e.de, p, e.t / TRANSICAO);
    }
    e.ultima = p;
    const raiz = refs.current.raiz;
    if (raiz) {
      raiz.position.set(p.pos[0], p.pos[1], p.pos[2]);
      raiz.rotation.set(...(p.rot.raiz ?? ZERO));
    }
    for (const o of ORDEM_OSSOS) {
      if (o === "raiz") continue;
      const g = refs.current[o];
      if (g) g.rotation.set(...(p.rot[o] ?? ZERO));
    }
    if (anim === "acenar" && e.t >= DURACAO_ACENO && !e.avisou) {
      e.avisou = true;
      onFimAceno?.();
    }
    // piscar a cada 3–6 s (120 ms de olho fechado)
    if (!congelado) {
      e.piscaEm -= passo;
      if (e.piscaEm <= 0) {
        e.piscando = 0.12;
        e.piscaEm = 3 + Math.random() * 3;
      }
      e.piscando = Math.max(0, e.piscando - passo);
    }
    const fechado = olhosFechados(anim, e.t) || e.piscando > 0;
    const alvo = fechado ? texFechado : texAberto;
    if (rosto.current && matRosto.map !== alvo) matRosto.map = alvo;
  });

  const montar = (o: Osso): ReactNode => (
    <group key={o} ref={(g) => void (refs.current[o] = g)} position={o === "raiz" ? undefined : PIVO[o]}>
      <Malha c={ossos[o]} />
      {o === "cabeca" && comRosto && <mesh ref={rosto} geometry={geometriaRosto()} material={matRosto} renderOrder={1} />}
      {porOsso?.(o)}
      {FILHOS[o].map(montar)}
    </group>
  );

  return (
    <group>
      {montar("raiz")}
      <Sombra deitado={anim === "deitar"} />
    </group>
  );
}

/** Sombra de contato macia (gradiente radial), sempre ligada: dá chão ao boneco mesmo com a sombra de verdade. */
let texSombra: CanvasTexture | null = null;
function texturaSombra() {
  if (texSombra || typeof document === "undefined") return texSombra;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(40,30,60,0.55)");
  g.addColorStop(0.55, "rgba(40,30,60,0.25)");
  g.addColorStop(1, "rgba(40,30,60,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  texSombra = new CanvasTexture(c);
  return texSombra;
}

function Sombra({ deitado }: { deitado: boolean }) {
  const mapa = texturaSombra();
  if (!mapa) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.04, 0.003, deitado ? -0.05 : 0.02]} scale={deitado ? [1.4, 2.8, 1] : [1, 1, 1]} renderOrder={-1}>
      <planeGeometry args={[0.9, 0.9]} />
      <meshBasicMaterial map={mapa} transparent depthWrite={false} />
    </mesh>
  );
}

export { ALTURA_BONECO };
