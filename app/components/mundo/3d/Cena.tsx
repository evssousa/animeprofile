// Canvas do mundo no visual do QG: câmera ortográfica na diagonal, luzes do QG (ambiente + hemisfério + direcional com
// sombra) para dia/tarde/noite e controles de órbita com limites (no quarto, arrastar para os lados preso ao quarto).
// Só entra por lazy (via Palco). docs/plano-quarto-visual-qg.md, "Tokens › Luz" e fatia A.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { type DirectionalLight, MOUSE, type OrthographicCamera, TOUCH, Vector3, type WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Luz } from "~/lib/mundo/categorias";

const RAD = Math.PI / 180;

export type ControleCena = {
  girar: (graus: number) => void;
  zoom: (fator: number) => void;
  centralizar: () => void;
  deCima: () => void;
  foto: () => string | null;
};

/** Sombra ligada só em telas a partir de 768 px (como o QG: no celular, sem sombra). */
export const comSombra = () => (typeof window !== "undefined" ? window.innerWidth : 1280) >= 768;

// Luz suave, de pouco contraste (voxel chibi): bastante luz ambiente, a lateral só um pouco mais escura que o alto, sombra leve.
const LUZES: Record<Luz, { amb: number; corAmb: string; hemi: number; dir: number; cor: string }> = {
  // (o three divide a luz por π no material padrão: estes números são ~π vezes o brilho que se vê)
  dia: { amb: 1.75, corAmb: "#ffffff", hemi: 0.7, dir: 1.3, cor: "#ffffff" },
  tarde: { amb: 1.7, corAmb: "#fff4e8", hemi: 0.7, dir: 1.3, cor: "#ffe9d2" },
  noite: { amb: 1.0, corAmb: "#c9ccf0", hemi: 0.5, dir: 1.0, cor: "#c7d2fe" },
};

function Luzes({ luz, centro, raio }: { luz: Luz; centro: [number, number]; raio: number }) {
  const l = LUZES[luz];
  const dir = useRef<DirectionalLight>(null);
  const { invalidate } = useThree();
  const largura = typeof window !== "undefined" ? window.innerWidth : 1280;
  // cena pequena (provador, montador, retrato): mapa fino para não listrar no close
  const mapa = largura >= 1280 || raio <= 2 ? 2048 : 1024;
  useEffect(() => {
    const d = dir.current;
    if (!d) return;
    d.target.position.set(centro[0], 0, centro[1]);
    d.target.updateMatrixWorld();
    const c = d.shadow.camera;
    c.left = -raio;
    c.right = raio;
    c.top = raio;
    c.bottom = -raio;
    c.near = 0.5;
    c.far = 30;
    c.updateProjectionMatrix();
    d.shadow.needsUpdate = true;
    invalidate();
  }, [centro[0], centro[1], raio, invalidate]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <ambientLight intensity={l.amb} color={l.corAmb} />
      <hemisphereLight args={["#fff7e6", "#3b2f25", l.hemi]} />
      <directionalLight
        ref={dir}
        intensity={l.dir}
        color={l.cor}
        position={[centro[0] + 4, 9, centro[1] + 2.5]}
        castShadow
        shadow-mapSize={[mapa, mapa]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
    </>
  );
}

export type Seguir = RefObject<{ x: number; z: number } | null>;

type PropsControles = { alvo: [number, number, number]; extensao: number; giroLivre: boolean; inicio: [number, number, number]; controle?: Ref<ControleCena>; travado?: boolean; seguir?: Seguir };

function Controles({ alvo, extensao, giroLivre, inicio, controle, travado = false, seguir }: PropsControles) {
  // quarto (extensão = maior lado × 1,3): arrastar para os lados (botão direito / dois dedos) com o alvo preso ao quarto
  const meia = extensao / 2.6;
  const { camera, gl, size, invalidate, scene } = useThree();
  const ref = useRef<OrbitControls | null>(null);
  const cam = camera as OrthographicCamera;
  // cabe na altura e, em tela estreita, na largura (a diagonal do quarto é mais larga que alta)
  const ajuste = Math.min(size.width / (extensao * (giroLivre ? 1.25 : 1.45)), size.height / (extensao * 1.25));

  useEffect(() => {
    const c = new OrbitControls(cam, gl.domElement);
    c.enablePan = !giroLivre;
    c.screenSpacePanning = false;
    c.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
    c.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
    c.enableDamping = true;
    c.dampingFactor = 0.12;
    c.rotateSpeed = 0.7;
    if (!giroLivre) {
      c.minAzimuthAngle = 10 * RAD;
      c.maxAzimuthAngle = 80 * RAD;
    }
    c.minPolarAngle = giroLivre ? 0.25 : 0.45;
    c.maxPolarAngle = giroLivre ? 1.45 : 1.15;
    const aoMudar = () => invalidate();
    c.addEventListener("change", aoMudar);
    ref.current = c;
    return () => {
      c.removeEventListener("change", aoMudar);
      c.dispose();
      ref.current = null;
    };
  }, [cam, gl, giroLivre, invalidate]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.target.set(...alvo);
    cam.position.set(alvo[0] + inicio[0], alvo[1] + inicio[1], alvo[2] + inicio[2]);
    cam.zoom = ajuste;
    c.minZoom = ajuste * 0.6;
    c.maxZoom = ajuste * 2.5;
    cam.updateProjectionMatrix();
    c.update();
    invalidate();
  }, [alvo[0], alvo[1], alvo[2], ajuste, inicio[0], inicio[1], inicio[2]]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ref.current) ref.current.enabled = !travado;
  }, [travado]);

  const passo = useRef(new Vector3());
  useFrame(() => {
    const c = ref.current;
    if (!c) return;
    // seguir o boneco: o alvo corre atrás dele e a câmera vai junto
    const s = seguir?.current;
    if (s) {
      passo.current.set((s.x - c.target.x) * 0.08, 0, (s.z - c.target.z) * 0.08);
      if (passo.current.lengthSq() > 1e-8) {
        c.target.add(passo.current);
        cam.position.add(passo.current);
        invalidate();
      }
    }
    if (!giroLivre) {
      // prende o alvo ao quarto (o arrastar não deixa "perder" o quarto); a câmera vai junto
      const x = Math.min(alvo[0] + meia, Math.max(alvo[0] - meia, c.target.x));
      const z = Math.min(alvo[2] + meia, Math.max(alvo[2] - meia, c.target.z));
      const dx = x - c.target.x;
      const dz = z - c.target.z;
      if (dx || dz || c.target.y !== alvo[1]) {
        const dy = alvo[1] - c.target.y;
        c.target.set(x, alvo[1], z);
        cam.position.x += dx;
        cam.position.y += dy;
        cam.position.z += dz;
      }
    }
    if (c.update()) invalidate();
  });

  useImperativeHandle(controle, () => ({
    girar: (graus) => {
      const c = ref.current;
      if (!c) return;
      const off = new Vector3().subVectors(cam.position, c.target);
      off.applyAxisAngle(new Vector3(0, 1, 0), graus * RAD);
      cam.position.copy(c.target).add(off);
      c.update();
      invalidate();
    },
    zoom: (fator) => {
      const c = ref.current;
      cam.zoom = Math.min(c?.maxZoom ?? Infinity, Math.max(c?.minZoom ?? 0, cam.zoom * fator));
      cam.updateProjectionMatrix();
      invalidate();
    },
    centralizar: () => {
      const c = ref.current;
      if (!c) return;
      c.target.set(...alvo);
      cam.position.set(alvo[0] + inicio[0], alvo[1] + inicio[1], alvo[2] + inicio[2]);
      cam.zoom = ajuste;
      cam.updateProjectionMatrix();
      c.update();
      invalidate();
    },
    deCima: () => {
      const c = ref.current;
      if (!c) return;
      const d = Math.hypot(...inicio);
      cam.position.set(alvo[0] + d * 0.3, alvo[1] + d * 0.9, alvo[2] + d * 0.3);
      c.update();
      invalidate();
    },
    foto: () => {
      gl.render(scene, cam);
      try {
        return gl.domElement.toDataURL("image/png");
      } catch {
        return null;
      }
    },
  }));

  return null;
}

export type PropsCena = {
  children: ReactNode;
  alvo?: [number, number, number];
  extensao?: number;
  luz?: Luz;
  giroLivre?: boolean;
  inicio?: [number, number, number];
  foto?: boolean;
  sempre?: boolean;
  controle?: Ref<ControleCena>;
  onPerdeuContexto?: () => void;
  onClickVazio?: () => void;
  /** Primeiro toque/clique no palco (o provador para de girar sozinho). */
  onTocar?: () => void;
  /** Controles de câmera desligados (arrastando uma peça). */
  travado?: boolean;
  /** Posição que a câmera segue (boneco), ou null. */
  seguir?: Seguir;
};

/** Visível = aba aberta e palco na tela (com boneco animado, fora disso a GPU para). */
function useVisivel(ref: RefObject<HTMLDivElement | null>, ligado: boolean): boolean {
  const [aba, setAba] = useState(true);
  const [tela, setTela] = useState(true);
  useEffect(() => {
    if (!ligado) return;
    const mudou = () => setAba(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", mudou);
    const el = ref.current;
    const io = el && "IntersectionObserver" in window ? new IntersectionObserver(([e]) => setTela(e.isIntersecting)) : null;
    if (el) io?.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", mudou);
      io?.disconnect();
    };
  }, [ligado, ref]);
  return aba && tela;
}

export default function Cena({ children, alvo = [0, 0.4, 0], extensao = 2, luz = "tarde", giroLivre = false, inicio = [10, 10.9, 10], foto = false, sempre = false, controle, onPerdeuContexto, onClickVazio, onTocar, travado, seguir }: PropsCena) {
  const largura = typeof window !== "undefined" ? window.innerWidth : 1280;
  const caixa = useRef<HTMLDivElement>(null);
  const visivel = useVisivel(caixa, sempre);
  const sombra = largura >= 768;
  // sombra: montador e provador (giro livre) ±2; quarto (extensão = maior lado × 1,3): metade do maior lado + 1,5
  const raio = giroLivre ? 2 : extensao / 2.6 + 1.5;
  return (
    <div ref={caixa} style={{ width: "100%", height: "100%" }} onPointerDown={onTocar}>
    <Canvas
      orthographic
      flat
      shadows={sombra}
      frameloop={sempre ? (visivel ? "always" : "never") : "demand"}
      dpr={largura < 768 ? [1, 1.5] : [1, 2]}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: foto }}
      camera={{ position: [alvo[0] + inicio[0], alvo[1] + inicio[1], alvo[2] + inicio[2]], zoom: 100, near: -100, far: 200 }}
      style={{ touchAction: "none" }}
      onPointerMissed={onClickVazio}
      onCreated={({ gl }: { gl: WebGLRenderer }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onPerdeuContexto?.();
        });
      }}
    >
      <Luzes luz={luz} centro={[alvo[0], alvo[2]]} raio={raio} />
      <Controles alvo={alvo} extensao={extensao} giroLivre={giroLivre} inicio={inicio} controle={controle} travado={travado} seguir={seguir} />
      {children}
    </Canvas>
    </div>
  );
}
