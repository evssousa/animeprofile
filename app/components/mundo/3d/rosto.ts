// Rosto do boneco desenhado num canvas (olhos de anime, sobrancelha, boca, bochecha) e aplicado numa casca na frente
// da cabeça. Duas texturas por visual: olhos abertos e fechados (piscar/dormir). docs/plano-quarto-otaku.md, "Rosto".
import { BufferGeometry, CanvasTexture, Color, SRGBColorSpace, SphereGeometry } from "three";
import { CABECA, type Look } from "~/lib/mundo/avatar";

const T = 512; // lado do canvas
const LINHA = "#3a2a3a";

// Medidas no rosto (metros, a partir do centro da cabeça) → pixels do canvas (projeção de frente).
const LX = CABECA.raio[0] * 1.012;
const LY = CABECA.raio[1] * 1.012;
const px = (x: number) => (x / (2 * LX) + 0.5) * T;
const py = (y: number) => (0.5 - y / (2 * LY)) * T;
const OLHO = { x: 0.085, y: -0.035, w: (0.078 / (2 * LX)) * T, h: (0.1 / (2 * LY)) * T };

function escurecer(hex: string, k: number): string {
  const c = new Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

type Ctx = CanvasRenderingContext2D;

function elipse(x: Ctx, cx: number, cy: number, rx: number, ry: number) {
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
}

/** Olho fechado: arco para baixo (dormindo/piscando) ou para cima (feliz). */
function olhoFechado(x: Ctx, cx: number, cy: number, w: number, feliz: boolean) {
  x.strokeStyle = LINHA;
  x.lineWidth = 9;
  x.lineCap = "round";
  x.beginPath();
  if (feliz) {
    x.moveTo(cx - w * 0.5, cy + 6);
    x.quadraticCurveTo(cx, cy - w * 0.55, cx + w * 0.5, cy + 6);
  } else {
    x.moveTo(cx - w * 0.5, cy);
    x.quadraticCurveTo(cx, cy + w * 0.4, cx + w * 0.5, cy);
  }
  x.stroke();
}

/** Olho aberto de anime: íris grande com degradê, pupila, dois brilhos e a linha dos cílios. lado = 1 (esq. do boneco) ou -1. */
function olhoAberto(x: Ctx, cx: number, cy: number, w: number, h: number, tipo: Look["base"]["olhos"], cor: string, lado: 1 | -1) {
  const rx = w * (tipo === "gato" ? 0.44 : 0.5);
  const ry = h * 0.5;
  x.save();
  // recorte: sonolento mostra só a metade de baixo; decidido corta o topo reto
  elipse(x, cx, cy, rx, ry);
  x.clip();
  if (tipo === "sonolento" || tipo === "decidido") {
    x.beginPath();
    const topo = cy - ry + h * (tipo === "sonolento" ? 0.48 : 0.24);
    x.rect(cx - rx - 2, topo, rx * 2 + 4, h);
    x.clip();
  }
  // branco do olho
  x.fillStyle = "#ffffff";
  x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  // íris
  const g = x.createLinearGradient(0, cy - ry, 0, cy + ry);
  g.addColorStop(0, escurecer(cor, 0.45));
  g.addColorStop(0.55, cor);
  g.addColorStop(1, escurecer(cor, 1.5));
  x.fillStyle = g;
  elipse(x, cx, cy + ry * 0.06, rx * 0.86, ry * 0.92);
  x.fill();
  // pupila
  x.fillStyle = escurecer(cor, 0.25);
  if (tipo === "gato") elipse(x, cx, cy + ry * 0.05, rx * 0.16, ry * 0.62);
  else elipse(x, cx, cy + ry * 0.08, rx * 0.4, ry * 0.46);
  x.fill();
  // brilhos
  x.fillStyle = "#ffffff";
  elipse(x, cx - rx * 0.32 * lado, cy - ry * 0.32, rx * 0.3, ry * 0.24);
  x.fill();
  elipse(x, cx + rx * 0.3 * lado, cy + ry * 0.42, rx * 0.14, ry * 0.1);
  x.fill();
  if (tipo === "brilhante") {
    // estrelinha extra
    const sx = cx + rx * 0.28 * lado;
    const sy = cy - ry * 0.05;
    x.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 ? rx * 0.06 : rx * 0.2;
      x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    x.fill();
  }
  x.restore();
  // cílios (linha grossa por cima) com a ponta virada para fora
  x.strokeStyle = LINHA;
  x.fillStyle = LINHA;
  x.lineCap = "round";
  x.lineWidth = 10;
  x.beginPath();
  if (tipo === "sonolento") {
    x.moveTo(cx - rx, cy - ry + h * 0.48);
    x.lineTo(cx + rx, cy - ry + h * 0.48);
  } else if (tipo === "decidido") {
    x.moveTo(cx - rx * lado, cy - ry + h * 0.3);
    x.lineTo(cx + rx * lado, cy - ry + h * 0.2);
  } else {
    x.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92);
  }
  x.stroke();
  // pontinha dos cílios
  const ponta = tipo === "gato" ? 1.6 : 1;
  x.beginPath();
  x.moveTo(cx + rx * 0.85 * lado, cy - ry * (tipo === "sonolento" ? 0.05 : 0.55));
  x.lineTo(cx + rx * (1 + 0.32 * ponta) * lado, cy - ry * (tipo === "sonolento" ? 0.1 : 0.75) - 6 * ponta);
  x.lineWidth = 7;
  x.stroke();
  // linha de baixo, discreta
  x.globalAlpha = 0.5;
  x.lineWidth = 4;
  x.beginPath();
  x.ellipse(cx, cy, rx * 0.8, ry, 0, Math.PI * 0.3, Math.PI * 0.7);
  x.stroke();
  x.globalAlpha = 1;
}

function sobrancelhas(x: Ctx, tipo: Look["base"]["sobrancelha"], cor: string) {
  x.strokeStyle = escurecer(cor, 0.6);
  x.lineWidth = 8;
  x.lineCap = "round";
  for (const lado of [1, -1] as const) {
    // o boneco olha para +z: o lado esquerdo dele (+x) fica à direita do canvas
    const cx = px(OLHO.x * lado);
    const cy = py(OLHO.y) - OLHO.h * 0.82;
    const meia = OLHO.w * 0.5;
    // "dentro" = lado do nariz
    const dentro = cx - meia * lado;
    const fora = cx + meia * lado;
    let yDentro = cy;
    let yFora = cy;
    if (tipo === "alta") yDentro = yFora = cy - 14;
    if (tipo === "brava") {
      yDentro = cy + 10;
      yFora = cy - 10;
    }
    if (tipo === "triste") {
      yDentro = cy - 10;
      yFora = cy + 6;
    }
    x.beginPath();
    x.moveTo(dentro, yDentro);
    x.quadraticCurveTo((dentro + fora) / 2, Math.min(yDentro, yFora) - 6, fora, yFora);
    x.stroke();
  }
}

function boca(x: Ctx, tipo: Look["base"]["boca"]) {
  const cx = T / 2;
  const cy = py(-0.105);
  x.strokeStyle = LINHA;
  x.lineWidth = 7;
  x.lineCap = "round";
  x.lineJoin = "round";
  x.beginPath();
  switch (tipo) {
    case "sorriso":
      x.moveTo(cx - 22, cy - 4);
      x.quadraticCurveTo(cx, cy + 16, cx + 22, cy - 4);
      x.stroke();
      break;
    case "aberta":
      x.moveTo(cx - 26, cy - 8);
      x.quadraticCurveTo(cx, cy + 34, cx + 26, cy - 8);
      x.closePath();
      x.fillStyle = "#b8334a";
      x.fill();
      x.stroke();
      x.beginPath();
      x.fillStyle = "#ff8fa3";
      elipse(x, cx, cy + 10, 11, 6);
      x.fill();
      break;
    case "gatinho":
      x.moveTo(cx - 22, cy - 4);
      x.quadraticCurveTo(cx - 11, cy + 12, cx, cy);
      x.quadraticCurveTo(cx + 11, cy + 12, cx + 22, cy - 4);
      x.stroke();
      break;
    case "reta":
      x.moveTo(cx - 16, cy + 2);
      x.lineTo(cx + 16, cy + 2);
      x.stroke();
      break;
    case "surpresa":
      elipse(x, cx, cy + 4, 11, 14);
      x.fillStyle = "#b8334a";
      x.fill();
      x.stroke();
      break;
  }
}

function bochechas(x: Ctx) {
  for (const lado of [1, -1]) {
    const cx = px(0.128 * lado);
    const cy = py(-0.078);
    const g = x.createRadialGradient(cx, cy, 2, cx, cy, 34);
    g.addColorStop(0, "rgba(255,120,140,0.55)");
    g.addColorStop(1, "rgba(255,120,140,0)");
    x.fillStyle = g;
    elipse(x, cx, cy, 36, 22);
    x.fill();
    x.strokeStyle = "rgba(230,80,110,0.55)";
    x.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      x.beginPath();
      x.moveTo(cx + i * 11 - 4, cy + 6);
      x.lineTo(cx + i * 11 + 4, cy - 6);
      x.stroke();
    }
  }
}

const cache = new Map<string, CanvasTexture>();

/** Textura do rosto (olhos abertos ou fechados) para a base do visual. */
export function texturaRosto(base: Look["base"], fechado: boolean): CanvasTexture {
  const chave = `${base.olhos}:${base.corOlhos}:${base.sobrancelha}:${base.boca}:${base.bochecha}:${base.corCabelo}:${fechado}`;
  const ja = cache.get(chave);
  if (ja) return ja;
  const c = document.createElement("canvas");
  c.width = T;
  c.height = T;
  const x = c.getContext("2d")!;
  if (base.bochecha) bochechas(x);
  for (const lado of [1, -1] as const) {
    // lado 1 = olho esquerdo do boneco, que aparece à direita no canvas (o boneco olha para quem vê)
    const cx = px(OLHO.x * lado);
    const cy = py(OLHO.y);
    if (fechado || base.olhos === "feliz") olhoFechado(x, cx, cy, OLHO.w * 0.9, base.olhos === "feliz" && !fechado);
    else olhoAberto(x, cx, cy, OLHO.w, OLHO.h, base.olhos, base.corOlhos, lado);
  }
  sobrancelhas(x, base.sobrancelha, base.corCabelo);
  boca(x, base.boca);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (cache.size > 60) cache.clear();
  cache.set(chave, t);
  return t;
}

let casca: BufferGeometry | undefined;

/** Casca do rosto: um pedaço da frente da cabeça, um pouco maior que ela, com UV de projeção frontal. */
export function geometriaRosto(): BufferGeometry {
  if (casca) return casca;
  const g = new SphereGeometry(0.5, 40, 28, Math.PI / 2 - 1.05, 2.1, Math.PI / 2 - 0.95, 1.9);
  g.scale(LX * 2, LY * 2, CABECA.raio[2] * 2 * 1.012);
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) {
    // o boneco olha para +z: o +x dele aparece à direita de quem olha de frente
    uv.setXY(i, pos.getX(i) / (2 * LX) + 0.5, pos.getY(i) / (2 * LY) + 0.5);
  }
  uv.needsUpdate = true;
  g.translate(...CABECA.centro);
  casca = g;
  return g;
}
