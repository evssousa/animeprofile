// Cartão do perfil para compartilhar (Instagram etc.): desenho puro sobre um CanvasRenderingContext2D, sem tocar no DOM, então dá para
// testar com um contexto de mentira. O navegador carrega as imagens e chama `desenharCartao`; aqui só se pinta.
import type { ChaveCartao } from "./visual-registro";

export type Imagem = { width: number; height: number };
export type Moldura = { img: Imagem; encaixe: { scale: number; x: number; y: number; rot: number } };
export type DadosCartao = {
  nome: string; username: string; nivel: number; url: string;
  avatar: Imagem | null; capa: Imagem | null; moldura: Moldura | null;
  cor: { cor: string; corClara: string | null } | null;
};
export const FORMATOS = { feed: { w: 1080, h: 1350, rotulo: "Feed (1080×1350)" }, story: { w: 1080, h: 1920, rotulo: "Story (1080×1920)" } } as const;
export type FormatoCartao = keyof typeof FORMATOS;

type Ctx = CanvasRenderingContext2D;
const TITULO = '"Outfit", "Inter", system-ui, sans-serif';
const TEXTO = '"Inter", system-ui, sans-serif';

/** Corta o texto com "…" até caber em `largura`. */
export function cortar(ctx: Ctx, texto: string, largura: number): string {
  if (ctx.measureText(texto).width <= largura) return texto;
  let t = texto;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > largura) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** As cores de um `linear-gradient(...)` guardado no catálogo (só #hex), na ordem. */
export const paradasDoDegrade = (css: string): string[] => css.match(/#[0-9a-fA-F]{6}\b/g) ?? [];

/** Preenchimento do nome: cor sólida, degradê (esticado no texto) ou, sem cor comprada, o padrão. */
function pincel(ctx: Ctx, d: DadosCartao, claro: boolean, padrao: string, x: number, largura: number): string | CanvasGradient {
  if (!d.cor) return padrao;
  const valor = claro ? (d.cor.corClara ?? d.cor.cor) : d.cor.cor;
  if (!valor.startsWith("linear-gradient")) return valor;
  const paradas = paradasDoDegrade(valor);
  if (paradas.length < 2) return paradas[0] ?? padrao;
  const g = ctx.createLinearGradient(x, 0, x + largura, 0);
  paradas.forEach((c, i) => g.addColorStop(i / (paradas.length - 1), c));
  return g;
}

/** Imagem preenchendo o retângulo como `object-fit: cover`. */
function cobrir(ctx: Ctx, img: Imagem, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / img.width, h / img.height);
  const sw = w / k;
  const sh = h / k;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img as CanvasImageSource, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

/** Foto redonda com a moldura por cima (mesmo encaixe da moldura no site). */
function avatar(ctx: Ctx, d: DadosCartao, cx: number, cy: number, diametro: number, anel: string) {
  const r = diametro / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  if (d.avatar) {
    ctx.clip();
    cobrir(ctx, d.avatar, cx - r, cy - r, diametro, diametro);
  } else {
    ctx.fillStyle = "#c2352b";
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = anel;
  ctx.stroke();
  if (d.moldura) {
    const { img, encaixe: e } = d.moldura;
    const lado = (diametro * e.scale) / 100;
    ctx.save();
    ctx.translate(cx + (diametro * e.x) / 100, cy + (diametro * e.y) / 100);
    if (e.rot) ctx.rotate((e.rot * Math.PI) / 180);
    ctx.drawImage(img as CanvasImageSource, -lado / 2, -lado / 2, lado, lado);
    ctx.restore();
  }
}

function pilulaNivel(ctx: Ctx, nivel: number, cx: number, y: number, fundo: string, texto: string) {
  ctx.font = `800 40px ${TITULO}`;
  const rotulo = `Nível ${nivel}`;
  const w = ctx.measureText(rotulo).width + 64;
  ctx.fillStyle = fundo;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y - 36, w, 72, 36);
  ctx.fill();
  ctx.fillStyle = texto;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(rotulo, cx, y + 2);
}

/** Nome grande centralizado (cortado com "…" se não couber), com @ e o nível logo abaixo. */
function bloco(ctx: Ctx, d: DadosCartao, p: { cx: number; y: number; claro: boolean; texto: string; suave: string; pilula: string; sobre: string; sombra?: string; tam?: number }) {
  const max = 920;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 ${p.tam ?? 84}px ${TITULO}`;
  const nome = cortar(ctx, d.nome, max);
  const largura = ctx.measureText(nome).width;
  ctx.save();
  if (p.sombra) {
    ctx.shadowColor = p.sombra;
    ctx.shadowBlur = 28;
  }
  ctx.fillStyle = pincel(ctx, d, p.claro, p.texto, p.cx - largura / 2, largura);
  ctx.fillText(nome, p.cx, p.y);
  ctx.restore();
  ctx.font = `500 44px ${TEXTO}`;
  ctx.fillStyle = p.suave;
  ctx.fillText(cortar(ctx, `@${d.username}`, max), p.cx, p.y + 70);
  pilulaNivel(ctx, d.nivel, p.cx, p.y + 160, p.pilula, p.sobre);
}

function rodape(ctx: Ctx, url: string, w: number, h: number, cor: string) {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 36px ${TEXTO}`;
  ctx.fillStyle = cor;
  ctx.fillText(cortar(ctx, url, w - 120), w / 2, h - 64);
}

type Modelo = (ctx: Ctx, d: DadosCartao, w: number, h: number) => void;

const simples: Modelo = (ctx, d, w, h) => {
  ctx.fillStyle = "#0d0d0d";
  ctx.fillRect(0, 0, w, h);
  const faixa = Math.round(h * 0.34);
  if (d.capa) cobrir(ctx, d.capa, 0, 0, w, faixa);
  else {
    const g = ctx.createLinearGradient(0, 0, w, faixa);
    g.addColorStop(0, "#7f1d1d");
    g.addColorStop(1, "#c2352b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, faixa);
  }
  const f = ctx.createLinearGradient(0, faixa * 0.5, 0, faixa);
  f.addColorStop(0, "rgba(13,13,13,0)");
  f.addColorStop(1, "#0d0d0d");
  ctx.fillStyle = f;
  ctx.fillRect(0, 0, w, faixa);
  const cy = faixa + 40;
  avatar(ctx, d, w / 2, cy, 320, "#0d0d0d");
  bloco(ctx, d, { cx: w / 2, y: cy + 270, claro: false, texto: "#ffffff", suave: "#a3a3a3", pilula: "#c2352b", sobre: "#ffffff" });
  ctx.fillStyle = "#c2352b";
  ctx.fillRect(w / 2 - 60, h - 150, 120, 6);
  rodape(ctx, d.url, w, h, "#a3a3a3");
};

const manga: Modelo = (ctx, d, w, h) => {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(0,0,0,.12)"; // retícula
  for (let y = 12; y < h; y += 28) for (let x = ((y / 28) % 2) * 14 + 12; x < w; x += 28) ctx.fillRect(x, y, 6, 6);
  ctx.lineWidth = 22;
  ctx.strokeStyle = "#000";
  ctx.strokeRect(40, 40, w - 80, h - 80);
  const painel = { x: 90, y: 90, w: w - 180, h: Math.round(h * 0.3) };
  ctx.fillStyle = "#e5e5e5";
  ctx.fillRect(painel.x, painel.y, painel.w, painel.h);
  if (d.capa) cobrir(ctx, d.capa, painel.x, painel.y, painel.w, painel.h);
  ctx.lineWidth = 14;
  ctx.strokeRect(painel.x, painel.y, painel.w, painel.h);
  const cy = painel.y + painel.h + 20;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(w / 2, cy, 190, 0, Math.PI * 2);
  ctx.fill();
  avatar(ctx, d, w / 2, cy, 320, "#000");
  bloco(ctx, d, { cx: w / 2, y: cy + 290, claro: true, texto: "#000000", suave: "#333333", pilula: "#000000", sobre: "#ffffff" });
  rodape(ctx, d.url, w, h - 20, "#000000");
};

const neon: Modelo = (ctx, d, w, h) => {
  ctx.fillStyle = "#120428";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(244,114,182,.22)"; // grade
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  const faixa = Math.round(h * 0.28);
  if (d.capa) {
    cobrir(ctx, d.capa, 60, 60, w - 120, faixa);
    ctx.globalAlpha = 1;
  }
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#f472b6";
  ctx.save();
  ctx.shadowColor = "#f472b6";
  ctx.shadowBlur = 30;
  ctx.strokeRect(60, 60, w - 120, faixa);
  ctx.restore();
  const cy = 60 + faixa + 40;
  avatar(ctx, d, w / 2, cy, 320, "#f472b6");
  bloco(ctx, d, { cx: w / 2, y: cy + 270, claro: false, texto: "#ffffff", suave: "#f9a8d4", pilula: "#f472b6", sobre: "#120428", sombra: "#f472b6" });
  rodape(ctx, d.url, w, h, "#f9a8d4");
};

const poster: Modelo = (ctx, d, w, h) => {
  ctx.fillStyle = "#0d0d0d";
  ctx.fillRect(0, 0, w, h);
  if (d.capa) cobrir(ctx, d.capa, 0, 0, w, h);
  else if (d.avatar) cobrir(ctx, d.avatar, 0, 0, w, h);
  const g = ctx.createLinearGradient(0, h * 0.35, 0, h);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.75, "rgba(0,0,0,.88)");
  g.addColorStop(1, "#000000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  avatar(ctx, d, 190, h - 560, 220, "#ffffff");
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const x = 70;
  ctx.font = `800 110px ${TITULO}`;
  const nome = cortar(ctx, d.nome, w - 140);
  const largura = ctx.measureText(nome).width;
  ctx.fillStyle = pincel(ctx, d, false, "#ffffff", x, largura);
  ctx.fillText(nome, x, h - 330);
  ctx.font = `500 48px ${TEXTO}`;
  ctx.fillStyle = "#d4d4d4";
  ctx.fillText(cortar(ctx, `@${d.username}`, w - 140), x, h - 255);
  ctx.font = `800 44px ${TITULO}`;
  ctx.fillStyle = "#fbbf24";
  ctx.fillText(`NÍVEL ${d.nivel}`, x, h - 190);
  ctx.font = `600 36px ${TEXTO}`;
  ctx.fillStyle = "#d4d4d4";
  ctx.fillText(cortar(ctx, d.url, w - 140), x, h - 90);
};

const MODELOS: Record<ChaveCartao, Modelo> = { simples, manga, neon, poster };

/** Pinta o cartão inteiro em `ctx` (o canvas já deve ter o tamanho do formato). */
export function desenharCartao(ctx: Ctx, d: DadosCartao, modelo: ChaveCartao, formato: FormatoCartao) {
  const { w, h } = FORMATOS[formato];
  ctx.save();
  MODELOS[modelo](ctx, d, w, h);
  ctx.restore();
}
