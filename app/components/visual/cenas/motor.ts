// Motor das cenas de visita: toca uma cena por cima do perfil (ou do espelho da Loja) e desenha a amostra do cartão.
// Só no navegador e carregado sob demanda (`import()`), para não pesar nos perfis sem cena.
import type { ChaveCena } from "~/lib/visual-registro";
import { AVENTURA } from "./aventura";
import { cl, retrato, type Alvo, type C, type Cena, type Foto } from "./base";
import { LUTA } from "./luta";
import { MAGIA } from "./magia";

export const CENAS_DESENHO = { ...LUTA, ...MAGIA, ...AVENTURA } as Record<ChaveCena, Cena>;

/** Pausa curta em cada golpe forte, como nos animes: o olho registra o impacto. */
const PAUSA = 0.07;
export const tempoDaCena = (f: Cena, corrido: number) => (f.g ?? []).reduce((t, [g, forca]) => (forca >= 0.6 ? t - cl(t - g, 0, PAUSA) : t), corrido);

export const pintar = (f: Cena, c: C, w: number, h: number, t: number, a: Alvo) => {
  for (const parte of [f.f, f.depois]) {
    c.save();
    parte?.(c, w, h, t, a);
    c.restore();
  }
};

const preparar = (cv: HTMLCanvasElement, w: number, h: number, densidade: number) => {
  cv.width = Math.round(w * densidade);
  cv.height = Math.round(h * densidade);
  const c = cv.getContext("2d");
  c?.setTransform(densidade, 0, 0, densidade, 0, 0);
  return c;
};
const densidadeDaTela = () => Math.min(1.5, window.devicePixelRatio || 1);

/** Posição na página sem contar `transform` (a cena mexe nele a cada quadro). */
function naPagina(el: HTMLElement) {
  let x = 0,
    y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft + (e === el ? 0 : e.clientLeft);
    y += e.offsetTop + (e === el ? 0 : e.clientTop);
  }
  return { x, y };
}

const fotoDe = (el: HTMLElement | null): Foto => ({
  img: el instanceof HTMLImageElement && el.naturalWidth ? el : null,
  letra: el && !(el instanceof HTMLImageElement) ? (el.textContent ?? "").trim().charAt(0) || "?" : "?",
});

export type Palco = {
  canvas: HTMLCanvasElement;
  /** O que treme e se aproxima nos golpes. */
  cena: HTMLElement | null;
  /** A foto com a moldura (reage à cena) e, dentro dela, só a foto (`[data-foto]`). */
  foto: HTMLElement | null;
  /** A camada está presa à tela (perfil) e não a uma caixa (espelho). */
  fixo: boolean;
};

/** Toca a cena uma vez. Devolve a função que para e deixa tudo como estava. */
export function tocarCena(chave: ChaveCena, p: Palco, aoFim: () => void): () => void {
  const f = CENAS_DESENHO[chave];
  const { canvas, cena, foto, fixo } = p;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  let densidade = densidadeDaTela();
  let c = preparar(canvas, w, h, densidade);
  const dentro = [...(foto?.querySelectorAll<HTMLElement>("[data-foto]") ?? [])].find((e) => e.offsetWidth > 0) ?? null;
  const retratoDela = fotoDe(dentro);
  const temMoldura = !!dentro?.parentElement?.hasAttribute("data-moldura");
  const papel = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#fff";
  const pai = cena?.parentElement ?? null;
  const cortePai = pai?.style.overflowX ?? "";
  if (pai && fixo) pai.style.overflowX = "clip"; // o tremor não pode criar rolagem de lado
  if (cena) cena.style.willChange = "transform";
  let quadro = 0,
    inicio = 0,
    ultimo = 0,
    n = 0;

  const onde = () => {
    if (!dentro) return { x: w / 2, y: h * 0.4, r: Math.min(w, h) * 0.13, rf: Math.min(w, h) * 0.13 };
    const a = naPagina(dentro),
      b = fixo ? { x: window.scrollX, y: window.scrollY } : naPagina(canvas);
    const rf = dentro.offsetWidth / 2;
    return { x: a.x - b.x + rf, y: a.y - b.y + rf, r: rf * (temMoldura ? 1.2 : 1), rf };
  };
  const soltar = () => {
    cancelAnimationFrame(quadro);
    c?.clearRect(0, 0, w, h);
    for (const e of [cena, foto, canvas])
      if (e) {
        e.style.transform = "";
        e.style.transformOrigin = "";
      }
    canvas.style.backdropFilter = "";
    if (cena) cena.style.willChange = "";
    if (dentro) dentro.style.opacity = "";
    if (pai && fixo) pai.style.overflowX = cortePai;
  };
  const passo = (agora: number) => {
    if (!inicio) inicio = agora;
    // Aparelho lento: menos pontos por quadro em vez de travar.
    if (ultimo && ++n === 14 && (agora - inicio) / n > 26 && densidade > 0.75) c = preparar(canvas, w, h, (densidade = 0.75));
    ultimo = agora;
    const t = tempoDaCena(f, (agora - inicio) / 1000);
    if (!c || t >= f.D) {
      soltar();
      aoFim();
      return;
    }
    const o = onde();
    let x = 0,
      y = 0,
      z = 1;
    for (const [g, forca] of f.g ?? []) {
      const d = t - g;
      if (d < 0 || d > 0.7) continue;
      const e = Math.exp(-d * 8) * forca;
      x += Math.sin(d * 62) * 9 * e;
      y += d > 0 ? Math.cos(d * 51) * 7 * e : 0;
      z += 0.035 * e;
    }
    const mexe = z === 1 ? "" : `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(4)})`;
    canvas.style.transformOrigin = `${o.x}px ${o.y}px`;
    canvas.style.transform = mexe;
    if (cena) {
      const a = naPagina(cena),
        b = fixo ? { x: window.scrollX, y: window.scrollY } : naPagina(canvas);
      cena.style.transformOrigin = `${o.x + b.x - a.x}px ${o.y + b.y - a.y}px`;
      cena.style.transform = mexe;
    }
    canvas.style.backdropFilter = f.filtro?.(t) ?? "";
    const k = o.rf / 72; // as reações foram desenhadas para a foto de 144 px
    const [dx, dy, s, giro, vira = 1] = f.r?.(t) ?? [0, 0, 1, 0];
    if (foto && dentro) {
      const a = naPagina(dentro),
        b = naPagina(foto);
      foto.style.transformOrigin = `${a.x - b.x + o.rf}px ${a.y - b.y + o.rf}px`;
      foto.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px) rotate(${giro.toFixed(3)}rad) scale(${(s * vira).toFixed(3)},${s.toFixed(3)})`;
    }
    const alvo: Alvo = { x: o.x + dx * k, y: o.y + dy * k, r: o.r * s, rf: o.rf * s, v: Math.abs(vira), foto: retratoDela, papel };
    c.clearRect(0, 0, w, h);
    pintar(f, c, w, h, t, alvo);
    if (dentro) dentro.style.opacity = alvo.some ? "0" : "";
    quadro = requestAnimationFrame(passo);
  };
  quadro = requestAnimationFrame(passo);
  return soltar;
}

/** Um quadro da cena dentro do cartão da Loja, com a foto da pessoa no meio. Sem `t`, o quadro mais bonito. */
export function desenharAmostra(chave: ChaveCena, canvas: HTMLCanvasElement, foto: Foto, t?: number) {
  const f = CENAS_DESENHO[chave];
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const d = densidadeDaTela();
  const c = canvas.width === Math.round(w * d) && canvas.height === Math.round(h * d) ? canvas.getContext("2d") : preparar(canvas, w, h, d);
  if (!c) return;
  const E = 320 / h,
    W = w * E,
    H = 320; // a cena é desenhada numa tela imaginária maior e encolhida, para o traço ficar proporcional
  const q = t ?? f.pico;
  const [dx, dy, s, giro, vira = 1] = f.r?.(q) ?? [0, 0, 1, 0];
  const a: Alvo = { x: W / 2 + dx * 0.7, y: H * 0.54 + dy * 0.7, r: H * 0.17 * s, rf: H * 0.17 * s, v: Math.abs(vira), foto, papel: "#fff", redesenha: true };
  c.clearRect(0, 0, w, h);
  c.save();
  c.scale(1 / E, 1 / E);
  retrato(c, foto, a.x, a.y, a.r, giro, vira);
  pintar(f, c, W, H, q, a);
  c.restore();
  canvas.style.filter = f.filtro?.(q) ?? "";
}
