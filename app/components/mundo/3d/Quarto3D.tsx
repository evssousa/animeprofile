// Palco do quarto de teste: o lugar, as peças instanciadas, o boneco e a interação.
// Decorar: item na mão vira fantasma com células verde/vermelho; clique coloca; arrastar move uma peça.
// Passear: clique no chão anda (A* desviando dos móveis); clique num móvel com ponto de interação anda até ele e senta
// ou deita. docs/plano-quarto-otaku.md, Tela 4.
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type Ref, type RefObject } from "react";
import type { Group, Mesh } from "three";
import { caminho, chegarPerto, type Celula } from "~/lib/mundo/caminho";
import { bloqueadas, cabe, NIVEIS_PAREDE, pegada, type ItemGrade, type Superficie } from "~/lib/mundo/grade";
import { celulaDoMundo, centroDaCelula, pontoNoMundo, posicaoDaPeca, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";
import { CELULA, NIVEL_PAREDE } from "~/lib/mundo/modelo";
import { alturasSobre, baseEm, celulaDoMundoNoTampo, deCima } from "~/lib/mundo/tampo";
import { ALTURA_ASSENTO, type Anim } from "~/lib/mundo/animacoes";
import type { ItemVestivel, Look } from "~/lib/mundo/avatar";
import Avatar from "./Avatar";
import Cena, { type ControleCena } from "./Cena";
import { ItemSolto } from "./Item";
import { Clima } from "./Clima";
import { Lugar } from "./Lugar";
import { Pecas, type ItemQuarto } from "./Pecas";

export type Mao = { item: number; variant: number; rot: number; colors?: string[] };

export type PropsQuarto3D = {
  w: number;
  d: number;
  walls: Superficie[];
  estilo: Estilo;
  itens: Map<number, ItemQuarto>;
  pecas: PecaLugar[];
  modo: "decorar" | "passear";
  sel: number | null;
  mao: Mao | null;
  onColocar: (p: PecaLugar) => void;
  onMover: (i: number, p: PecaLugar) => void;
  onSelecionar: (i: number | null) => void;
  look: Look;
  vestiveis: Map<number, ItemVestivel>;
  acenar: number;
  seguir: boolean;
  controle?: Ref<ControleCena>;
  /** Canvas que pode ser fotografado (quarto-modelo). */
  foto?: boolean;
  /** Só o quarto e as peças (sem grade, fantasma, destaque, marca nem boneco), para a foto. */
  limpo?: boolean;
  /** Com `limpo`: o boneco aparece mesmo assim (foto do quarto do usuário). */
  comBoneco?: boolean;
};

const VERDE = "#4cc98f";
const VERMELHO = "#ff5a4f";
const ROSA = "#ff9a90";

type Ordem = { id: number; passos: [number, number][]; fim?: { pos: [number, number, number]; rotY: number; anim: Anim } };

export default function Quarto3D(props: PropsQuarto3D) {
  const { w, d, walls, estilo, itens, pecas, modo, sel, mao, onColocar, onMover, onSelecionar, look, vestiveis, acenar, seguir, controle, foto = false, limpo = false, comBoneco = false } = props;
  const L = w * CELULA;
  const P = d * CELULA;
  const grade = useMemo(() => new Map<number, ItemGrade>([...itens].map(([id, i]) => [id, i])), [itens]);
  const lugar = useMemo(() => ({ w, d, walls }), [w, d, walls]);

  // ---------- Decorar: item na mão (da gaveta) ou peça sendo arrastada ----------
  const [arrasto, setArrasto] = useState<number | null>(null);
  const [alvo, setAlvo] = useState<PecaLugar | null>(null);
  const movido = useRef(false);
  /** O gesto atual começou numa peça: o "click" do fim dele não vale para o chão nem para as paredes. Ao apertar, a peça sai das
   * instâncias (vira o fantasma do arrasto), então o click do soltar cai no chão, que estava atrás dela, e tirava a seleção. */
  const gestoNaPeca = useRef(false);
  const doGestoDaPeca = () => {
    const sim = gestoNaPeca.current;
    gestoNaPeca.current = false;
    return sim;
  };
  // cada gesto novo começa limpo (o da peça marca de novo no onPointerDown dela, que vem depois desta captura)
  useEffect(() => {
    const zerar = () => (gestoNaPeca.current = false);
    window.addEventListener("pointerdown", zerar, true);
    return () => window.removeEventListener("pointerdown", zerar, true);
  }, []);
  const naMao: (Mao & { mover?: number }) | null = arrasto !== null ? { ...pecas[arrasto], mover: arrasto } : mao;
  const itemNaMao = naMao ? itens.get(naMao.item) : undefined;

  useEffect(() => setAlvo(null), [mao?.item]);
  useEffect(() => setAlvo((a) => (a && mao && a.surface === "chao" ? { ...a, rot: mao.rot } : a)), [mao?.rot]); // eslint-disable-line react-hooks/exhaustive-deps

  const candidato = (sup: Superficie, ponto: { x: number; y: number; z: number }): PecaLugar | null => {
    if (!naMao || !itemNaMao) return null;
    if (sup === "sobre") {
      if (!itemNaMao.small) return null;
      const c = celulaDoMundo(ponto.x, ponto.z);
      return { item: naMao.item, surface: "sobre", x: c.x, y: c.y, rot: naMao.rot, variant: naMao.variant, ...(naMao.colors ? { colors: naMao.colors } : {}) };
    }
    if (itemNaMao.placement === "chao") {
      if (sup !== "chao") return null;
      const p = pegada(itemNaMao, naMao.rot);
      const x = Math.min(Math.max(0, Math.round(ponto.x / CELULA - p.w / 2)), w - p.w);
      const y = Math.min(Math.max(0, Math.round(ponto.z / CELULA - p.d / 2)), d - p.d);
      return { item: naMao.item, surface: "chao", x, y, rot: naMao.rot, variant: naMao.variant, ...(naMao.colors ? { colors: naMao.colors } : {}) };
    }
    if (sup === "chao" || !walls.includes(sup)) return null;
    const ao = sup === "parede_fundo" ? ponto.x : ponto.z;
    const comprimento = sup === "parede_fundo" ? w : d;
    const x = Math.min(Math.max(0, Math.round(ao / CELULA - itemNaMao.w / 2)), comprimento - itemNaMao.w);
    const y = Math.min(Math.max(0, Math.round(ponto.y / NIVEL_PAREDE - itemNaMao.h / 2)), NIVEIS_PAREDE - itemNaMao.h);
    return { item: naMao.item, surface: sup, x, y, rot: 0, variant: naMao.variant, ...(naMao.colors ? { colors: naMao.colors } : {}) };
  };
  const valido = alvo ? cabe(lugar, pecas, grade, alvo, naMao?.mover) : false;

  const mover = (sup: Superficie) => (e: ThreeEvent<PointerEvent>) => {
    if (modo !== "decorar" || !naMao) return;
    const c = candidato(sup, e.point);
    if (!c) return;
    e.stopPropagation();
    if (!alvo || c.x !== alvo.x || c.y !== alvo.y || c.surface !== alvo.surface || c.rot !== alvo.rot) {
      setAlvo(c);
      if (arrasto !== null) movido.current = true;
    }
  };

  // soltar a peça arrastada (em qualquer lugar da tela)
  const estadoSoltar = useRef({ arrasto, alvo, valido });
  estadoSoltar.current = { arrasto, alvo, valido };
  useEffect(() => {
    if (arrasto === null) return;
    const soltar = () => {
      const s = estadoSoltar.current;
      if (s.arrasto !== null && movido.current && s.alvo && s.valido) onMover(s.arrasto, s.alvo);
      setArrasto(null);
      setAlvo(null);
    };
    window.addEventListener("pointerup", soltar);
    return () => window.removeEventListener("pointerup", soltar);
  }, [arrasto, onMover]);

  // ---------- Passear ----------
  const pos = useRef<{ x: number; z: number }>({ x: L * 0.6, z: P * 0.7 });
  const seguirRef = useRef<{ x: number; z: number } | null>(null);
  useEffect(() => {
    seguirRef.current = seguir ? pos.current : null;
  }, [seguir]);
  const bloq = useMemo(() => bloqueadas(pecas, grade), [pecas, grade]);
  const [ordem, setOrdem] = useState<Ordem | null>(null);
  const [marca, setMarca] = useState<{ id: number; x: number; z: number } | null>(null);
  const nOrdem = useRef(0);

  const irPara = (passos: Celula[], fim?: Ordem["fim"]) => {
    const id = ++nOrdem.current;
    setOrdem({ id, passos: passos.map((c) => centroDaCelula(c)), fim });
    const ultimo = fim ? [fim.pos[0], fim.pos[2]] : passos.length ? centroDaCelula(passos[passos.length - 1]) : null;
    if (ultimo) setMarca({ id, x: ultimo[0], z: ultimo[1] });
  };

  const daqui = () => {
    const c = celulaDoMundo(pos.current.x, pos.current.z);
    return { x: Math.min(Math.max(c.x, 0), w - 1), y: Math.min(Math.max(c.y, 0), d - 1) };
  };

  const cliqueChao = (e: ThreeEvent<MouseEvent>) => {
    if (doGestoDaPeca()) return;
    if (modo === "decorar") {
      if (naMao && arrasto === null) {
        e.stopPropagation();
        const c = candidato("chao", e.point);
        if (c && cabe(lugar, pecas, grade, c)) onColocar(c);
        return;
      }
      onSelecionar(null);
      return;
    }
    e.stopPropagation();
    const alvoC = celulaDoMundo(e.point.x, e.point.z);
    const r = caminho(w, d, bloq, daqui(), alvoC) ?? chegarPerto(w, d, bloq, daqui(), alvoC)?.passos;
    if (r) irPara(r);
  };

  const cliqueTampo = (e: ThreeEvent<MouseEvent>) => {
    if (doGestoDaPeca()) return;
    if (modo !== "decorar" || !naMao || arrasto !== null) return;
    e.stopPropagation();
    const c = candidato("sobre", e.point);
    if (c && cabe(lugar, pecas, grade, c)) onColocar(c);
  };

  const cliqueParede = (sup: Superficie) => (e: ThreeEvent<MouseEvent>) => {
    if (doGestoDaPeca()) return;
    if (modo !== "decorar" || !naMao || arrasto !== null) return;
    e.stopPropagation();
    const c = candidato(sup, e.point);
    if (c && cabe(lugar, pecas, grade, c)) onColocar(c);
  };

  const toquePeca = (i: number, e: ThreeEvent<PointerEvent | MouseEvent>, tipo: "down" | "click") => {
    const p = pecas[i];
    const item = itens.get(p.item);
    if (!item) return;
    if (modo === "decorar") {
      if (mao) return; // com item na mão, o clique é para colocar (o chão/parede recebe)
      // o "click" que fecha o toque não pode chegar ao chão (o chão tira a seleção)
      e.stopPropagation();
      if (tipo !== "down") return;
      gestoNaPeca.current = true;
      onSelecionar(i);
      movido.current = false;
      setArrasto(i);
      setAlvo(p);
      return;
    }
    if (tipo !== "click") return;
    e.stopPropagation();
    const ponto = item.model.pontos?.find((q) => q.tipo !== "usar");
    if (ponto) {
      const m = pontoNoMundo(p, item, ponto);
      const r = chegarPerto(w, d, bloq, daqui(), celulaDoMundo(m.pos[0], m.pos[2]));
      if (r) irPara(r.passos, { pos: m.pos, rotY: m.rotY, anim: ponto.tipo === "deitar" ? "deitar" : "sentar" });
      return;
    }
    const b = posicaoDaPeca(p, item);
    const r = chegarPerto(w, d, bloq, daqui(), celulaDoMundo(b.pos[0], b.pos[2]));
    if (r) irPara(r.passos);
  };

  // escolhida e arrastada saem das instâncias
  const pular = useMemo(() => {
    const s = new Set([sel, arrasto].filter((x): x is number => x !== null));
    if (arrasto !== null && pecas[arrasto]?.surface === "chao") for (const k of deCima(pecas, grade, arrasto)) s.add(k);
    return s;
  }, [sel, arrasto, pecas, grade]);
  const alturas = useMemo(() => alturasSobre(pecas, grade), [pecas, grade]);
  const alturaDe = (p: PecaLugar, ignorar?: number): number => {
    if (p.surface !== "sobre") return 0;
    const b = baseEm(pecas, grade, p.x, p.y, ignorar !== undefined ? new Set([ignorar]) : undefined);
    return b !== null ? (itens.get(pecas[b].item)?.surfaceH ?? 0) : 0;
  };
  // com item pequeno na mão: tampos onde dá para pôr (planos de mira e células livres)
  const pequenoNaMao = Boolean(itemNaMao?.small) && modo === "decorar";
  const tampos = useMemo(() => {
    if (!pequenoNaMao) return [];
    return pecas.flatMap((p, k) => {
      const it = itens.get(p.item);
      if (p.surface !== "chao" || !it || typeof it.surfaceH !== "number" || it.category === "tapete" || k === arrasto) return [];
      const pw = p.rot % 2 ? it.d : it.w;
      const pd = p.rot % 2 ? it.w : it.d;
      const locais = it.tampo ?? Array.from({ length: it.w * it.d }, (_, n) => [n % it.w, Math.floor(n / it.w)] as [number, number]);
      const livres = locais
        .map(([i, j]) => celulaDoMundoNoTampo(p, it, i, j))
        .filter((c) => !pecas.some((q, kk) => kk !== naMao?.mover && q.surface === "sobre" && q.x === c.x && q.y === c.y));
      return [{ k, h: it.surfaceH, x: p.x, y: p.y, pw, pd, livres }];
    });
  }, [pequenoNaMao, pecas, itens, arrasto, naMao?.mover]);
  const escolhida = sel !== null && arrasto === null ? pecas[sel] : null;
  const alturaEscolhida = sel !== null ? (alturas.get(sel) ?? 0) : 0;
  const itemEscolhido = escolhida ? itens.get(escolhida.item) : undefined;

  const alturaAlvo = alvo ? alturaDe(alvo, naMao?.mover) : 0;
  const ghost = naMao && itemNaMao && alvo ? { peca: alvo, item: itemNaMao, b: posicaoDaPeca(alvo, itemNaMao, alturaAlvo) } : null;

  return (
    <Cena alvo={[L / 2, 1.1, P / 2]} extensao={Math.max(L, P) * 1.3} luz={estilo.luz} inicio={[10, 10.9, 10]} sempre foto={foto} controle={controle} travado={arrasto !== null} seguir={seguirRef}>
      <Lugar w={w} d={d} chao={estilo.chao} parede={estilo.parede} piso={estilo.piso} papel={estilo.papel} grade={modo === "decorar" && !limpo} />
      {estilo.clima && estilo.clima !== "nenhum" && <Clima tipo={estilo.clima} L={L} P={P} />}

      {/* planos de clique: chão e paredes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[L / 2, 0.001, P / 2]} onPointerMove={mover("chao")} onClick={cliqueChao}>
        <planeGeometry args={[L, P]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {walls.includes("parede_fundo") && (
        <mesh position={[L / 2, 1.375, 0.002]} onPointerMove={mover("parede_fundo")} onClick={cliqueParede("parede_fundo")}>
          <planeGeometry args={[L, 2.75]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {walls.includes("parede_esq") && (
        <mesh position={[0.002, 1.375, P / 2]} rotation={[0, Math.PI / 2, 0]} onPointerMove={mover("parede_esq")} onClick={cliqueParede("parede_esq")}>
          <planeGeometry args={[P, 2.75]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {tampos.map((t) => (
        <group key={t.k}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(t.x + t.pw / 2) * CELULA, t.h + 0.002, (t.y + t.pd / 2) * CELULA]} onPointerMove={mover("sobre")} onClick={cliqueTampo}>
            <planeGeometry args={[t.pw * CELULA, t.pd * CELULA]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {t.livres.map((c) => (
            <mesh key={`${c.x},${c.y}`} rotation={[-Math.PI / 2, 0, 0]} position={[(c.x + 0.5) * CELULA, t.h + 0.005, (c.y + 0.5) * CELULA]} raycast={() => null}>
              <planeGeometry args={[CELULA - 0.06, CELULA - 0.06]} />
              <meshBasicMaterial color={VERDE} transparent opacity={0.22} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ))}

      <Pecas pecas={pecas} itens={itens} pular={pular} onToque={toquePeca} />

      {escolhida && itemEscolhido && !limpo && (
        <Destaque peca={escolhida} item={itemEscolhido} altura={alturaEscolhida} onDown={(e) => toquePeca(sel!, e, "down")} />
      )}

      {ghost && !limpo && (
        <>
          <group position={ghost.b.pos} rotation={[0, ghost.b.rotY, 0]}>
            <ItemSolto modelo={ghost.item.model} variante={ghost.peca.variant} chave={`m${ghost.item.id}`} imagem={ghost.item.imageUrl} cores={ghost.peca.colors} destaque={valido ? VERDE : VERMELHO} url={ghost.item.modelUrl} />
          </group>
          <Celulas peca={ghost.peca} item={ghost.item} altura={alturaAlvo} cor={valido ? VERDE : VERMELHO} />
        </>
      )}

      {(!limpo || comBoneco) && <Passeante look={look} vestiveis={vestiveis} ordem={ordem} pos={pos} acenar={acenar} bloq={bloq} w={w} d={d} modo={modo} />}
      {marca && modo === "passear" && !limpo && <Marca key={marca.id} x={marca.x} z={marca.z} />}
    </Cena>
  );
}

/** Peça escolhida: desenhada à parte com brilho rosa pulsando; segurar arrasta. */
function Destaque({ peca, item, altura, onDown }: { peca: PecaLugar; item: ItemQuarto; altura: number; onDown: (e: ThreeEvent<PointerEvent>) => void }) {
  const b = posicaoDaPeca(peca, item, altura);
  const g = useRef<Group>(null);
  return (
    <group ref={g} position={b.pos} rotation={[0, b.rotY, 0]} onPointerDown={onDown} onClick={(e) => e.stopPropagation()}>
      <ItemSolto modelo={item.model} variante={peca.variant} chave={`m${item.id}`} imagem={item.imageUrl} cores={peca.colors} destaque={ROSA} pulsar url={item.modelUrl} />
    </group>
  );
}

/** Células que a peça ocuparia, em verde (cabe) ou vermelho. */
function Celulas({ peca, item, cor, altura }: { peca: PecaLugar; item: ItemQuarto; cor: string; altura: number }) {
  if (peca.surface === "sobre") {
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(peca.x + 0.5) * CELULA, altura + 0.006, (peca.y + 0.5) * CELULA]} raycast={() => null}>
        <planeGeometry args={[CELULA - 0.02, CELULA - 0.02]} />
        <meshBasicMaterial color={cor} transparent opacity={0.45} depthWrite={false} />
      </mesh>
    );
  }
  if (peca.surface === "chao") {
    const p = pegada(item, peca.rot);
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(peca.x + p.w / 2) * CELULA, 0.006, (peca.y + p.d / 2) * CELULA]} raycast={() => null}>
        <planeGeometry args={[p.w * CELULA - 0.02, p.d * CELULA - 0.02]} />
        <meshBasicMaterial color={cor} transparent opacity={0.42} depthWrite={false} />
      </mesh>
    );
  }
  const larg = item.w * CELULA;
  const alt = item.h * NIVEL_PAREDE;
  const centro = (peca.x + item.w / 2) * CELULA;
  const y = peca.y * NIVEL_PAREDE + alt / 2;
  return peca.surface === "parede_fundo" ? (
    <mesh position={[centro, y, 0.006]} raycast={() => null}>
      <planeGeometry args={[larg, alt]} />
      <meshBasicMaterial color={cor} transparent opacity={0.4} depthWrite={false} />
    </mesh>
  ) : (
    <mesh position={[0.006, y, centro]} rotation={[0, Math.PI / 2, 0]} raycast={() => null}>
      <planeGeometry args={[larg, alt]} />
      <meshBasicMaterial color={cor} transparent opacity={0.4} depthWrite={false} />
    </mesh>
  );
}

/** Anel rosa que encolhe no destino do boneco. */
function Marca({ x, z }: { x: number; z: number }) {
  const m = useRef<Mesh>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    const k = Math.max(0, 1 - t.current / 0.9);
    if (m.current) {
      m.current.scale.setScalar(0.4 + k * 0.8);
      m.current.visible = k > 0;
    }
  });
  return (
    <mesh ref={m} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.008, z]} raycast={() => null}>
      <ringGeometry args={[0.13, 0.18, 32]} />
      <meshBasicMaterial color={ROSA} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  );
}

const VELOCIDADE = 1.2; // m/s (boneco chibi, passos curtos)

/** O boneco no quarto: segue a ordem (passos até o destino) e, no fim, senta ou deita no ponto do móvel. */
function Passeante({ look, vestiveis, ordem, pos, acenar, bloq, w, d, modo }: { look: Look; vestiveis: Map<number, ItemVestivel>; ordem: Ordem | null; pos: RefObject<{ x: number; z: number }>; acenar: number; bloq: Set<string>; w: number; d: number; modo: "decorar" | "passear" }) {
  const g = useRef<Group>(null);
  const [anim, setAnim] = useState<Anim>("acenar");
  const e = useRef({ fila: [] as [number, number][], fim: undefined as Ordem["fim"], y: 0, rotY: 0.6, encaixe: 0, origem: [0, 0, 0] as [number, number, number], origemRot: 0, ordem: 0 });

  // nova ordem: levanta (se estava sentado/deitado) e segue os passos
  useEffect(() => {
    if (!ordem || ordem.id === e.current.ordem) return;
    e.current.ordem = ordem.id;
    e.current.fila = [...ordem.passos];
    e.current.fim = ordem.fim;
    e.current.encaixe = 0;
    e.current.y = 0;
    setAnim(ordem.passos.length ? "andar" : ordem.fim ? "andar" : "parado");
  }, [ordem]);

  // aceno pelo botão
  const ultimoAceno = useRef(acenar);
  useEffect(() => {
    if (acenar === ultimoAceno.current) return;
    ultimoAceno.current = acenar;
    if (anim === "parado") setAnim("acenar");
  }, [acenar, anim]);

  // no modo Decorar, se uma peça cair em cima do boneco, ele vai para a célula livre mais perto
  useEffect(() => {
    const c = celulaDoMundo(pos.current.x, pos.current.z);
    if (!bloq.has(`${c.x},${c.y}`) && c.x >= 0 && c.y >= 0 && c.x < w && c.y < d) return;
    if (modo === "passear" && anim !== "parado" && anim !== "acenar") return;
    let melhor: Celula | null = null;
    let dist = Infinity;
    for (let x = 0; x < w; x++)
      for (let y = 0; y < d; y++) {
        if (bloq.has(`${x},${y}`)) continue;
        const dd = (x - c.x) ** 2 + (y - c.y) ** 2;
        if (dd < dist) {
          dist = dd;
          melhor = { x, y };
        }
      }
    if (melhor) {
      const [x, z] = centroDaCelula(melhor);
      pos.current.x = x;
      pos.current.z = z;
      e.current.fila = [];
      e.current.fim = undefined;
      e.current.y = 0;
      setAnim("parado");
    }
  }, [bloq, w, d]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dtBruto) => {
    const dt = Math.min(dtBruto, 0.1);
    const s = e.current;
    const p = pos.current;
    if (s.fila.length) {
      const [tx, tz] = s.fila[0];
      const dx = tx - p.x;
      const dz = tz - p.z;
      const dist = Math.hypot(dx, dz);
      const passo = VELOCIDADE * dt;
      if (dist <= passo) {
        p.x = tx;
        p.z = tz;
        s.fila.shift();
        if (!s.fila.length && !s.fim) setAnim("parado");
      } else {
        p.x += (dx / dist) * passo;
        p.z += (dz / dist) * passo;
      }
      if (dist > 1e-4) s.rotY = girarPara(s.rotY, Math.atan2(dx, dz), dt * 10);
    } else if (s.fim) {
      // encaixe no ponto do móvel em 0,35 s
      if (s.encaixe === 0) {
        s.origem = [p.x, s.y, p.z];
        s.origemRot = s.rotY;
      }
      s.encaixe = Math.min(1, s.encaixe + dt / 0.35);
      const k = s.encaixe;
      const fim = s.fim;
      const yFim = fim.anim === "sentar" ? fim.pos[1] - ALTURA_ASSENTO : fim.pos[1] - 0.04;
      p.x = s.origem[0] + (fim.pos[0] - s.origem[0]) * k;
      p.z = s.origem[2] + (fim.pos[2] - s.origem[2]) * k;
      s.y = s.origem[1] + (yFim - s.origem[1]) * k;
      s.rotY = s.origemRot + angulo(fim.rotY - s.origemRot) * k;
      if (k >= 1) {
        setAnim(fim.anim);
        s.fim = undefined;
      }
    }
    if (g.current) {
      g.current.position.set(p.x, s.y, p.z);
      g.current.rotation.y = s.rotY;
    }
  });

  return (
    <group ref={g}>
      <Avatar look={look} itens={vestiveis} anim={anim} onFimAceno={() => setAnim("parado")} />
    </group>
  );
}

function angulo(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function girarPara(atual: number, alvo: number, k: number): number {
  return atual + angulo(alvo - atual) * Math.min(1, k);
}
