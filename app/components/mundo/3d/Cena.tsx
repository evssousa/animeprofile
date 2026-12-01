// Canvas do mundo: câmera ortográfica, luzes de dia/tarde/noite e controles de órbita com limites.
// Só entra por lazy (via Palco). docs/plano-quarto-otaku.md, "Câmera" e "Desempenho".
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { type OrthographicCamera, Vector3, type WebGLRenderer } from "three";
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

const LUZES: Record<Luz, { amb: number; dir: number; cor: string; pos: [number, number, number] }> = {
  dia: { amb: 0.95, dir: 1.6, cor: "#fff3e0", pos: [4, 8, 6] },
  tarde: { amb: 0.85, dir: 1.4, cor: "#ffc9a3", pos: [6, 6, 3] },
  noite: { amb: 0.35, dir: 0.45, cor: "#aab8ff", pos: [3, 7, 5] },
};

function Luzes({ luz }: { luz: Luz }) {
  const l = LUZES[luz];
  return (
    <>
      <ambientLight intensity={l.amb} color={luz === "noite" ? "#8f8fd0" : "#ffffff"} />
      <directionalLight intensity={l.dir} color={l.cor} position={l.pos} />
      <hemisphereLight args={["#ffffff", "#c9a7b8", luz === "noite" ? 0.15 : 0.35]} />
    </>
  );
}

export type Seguir = RefObject<{ x: number; z: number } | null>;

type PropsControles = { alvo: [number, number, number]; extensao: number; giroLivre: boolean; inicio: [number, number, number]; controle?: Ref<ControleCena>; travado?: boolean; seguir?: Seguir };

function Controles({ alvo, extensao, giroLivre, inicio, controle, travado = false, seguir }: PropsControles) {
  const { camera, gl, size, invalidate, scene } = useThree();
  const ref = useRef<OrbitControls | null>(null);
  const cam = camera as OrthographicCamera;
  const ajuste = Math.min(size.width, size.height) / (extensao * 1.25);

  useEffect(() => {
    const c = new OrbitControls(cam, gl.domElement);
    c.enablePan = false;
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

export default function Cena({ children, alvo = [0, 0.4, 0], extensao = 2, luz = "tarde", giroLivre = false, inicio = [6, 5, 6], foto = false, sempre = false, controle, onPerdeuContexto, onClickVazio, onTocar, travado, seguir }: PropsCena) {
  const largura = typeof window !== "undefined" ? window.innerWidth : 1280;
  const caixa = useRef<HTMLDivElement>(null);
  const visivel = useVisivel(caixa, sempre);
  return (
    <div ref={caixa} style={{ width: "100%", height: "100%" }} onPointerDown={onTocar}>
    <Canvas
      orthographic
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
      <Luzes luz={luz} />
      <Controles alvo={alvo} extensao={extensao} giroLivre={giroLivre} inicio={inicio} controle={controle} travado={travado} seguir={seguir} />
      {children}
    </Canvas>
    </div>
  );
}
