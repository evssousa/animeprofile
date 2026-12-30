// Peças comuns das cenas de visita (Loja, "Efeito ao abrir o perfil"): tempo, traço, luz, faísca, fumaça e a foto. Tudo desenhado em canvas.
// Sem Math.random: `R(i, k)` dá sempre o mesmo número, então cada cena é igual em toda visita.
export type C = CanvasRenderingContext2D;
export type P2 = [number, number];
export type Foto = { img: HTMLImageElement | null; letra: string };
/** Onde está a foto do perfil dentro da camada. `r`: raio com a moldura; `rf`: raio só da foto; `some`: a cena desenha a foto no lugar da original. */
export type Alvo = { x: number; y: number; r: number; rf: number; foto: Foto; papel: string; v?: number; some?: boolean; redesenha?: boolean };
/** D: duração (s); pico: quadro da amostra parada; g: golpes [quando, força]; r: reação da foto [dx, dy, tamanho, giro, virada]; filtro: CSS atrás da camada. */
export type Cena = {
  D: number;
  pico: number;
  g?: P2[];
  r?: (t: number) => number[];
  filtro?: (t: number) => string;
  f: (c: C, w: number, h: number, t: number, a: Alvo) => void;
  depois?: (c: C, w: number, h: number, t: number, a: Alvo) => void;
};

export const PI = Math.PI;
export const TAU = PI * 2;
export const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const P = (t: number, a: number, b: number) => cl((t - a) / (b - a));
export const out = (x: number) => 1 - (1 - x) ** 3;
export const io = (x: number) => x * x * (3 - 2 * x);
export const R = (i: number, k = 0) => {
  const v = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453;
  return v - Math.floor(v);
};
export const mist = (a: number, b: number, k: number) => a + (b - a) * k;
export const mola = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(11 * k));
export const env = (t: number, a: number, b: number, D: number, f = 0.5) => io(P(t, a, b)) * (1 - io(P(t, D - f, D)));
export const brilho = (c: C, cor: string, l: number, a = 1, nucleo = "#fff") => {
  c.lineCap = c.lineJoin = "round";
  for (const [w, al, k] of [
    [l * 7, 0.1, cor],
    [l * 3.2, 0.28, cor],
    [l * 1.5, 0.9, cor],
    [l * 0.7, 1, nucleo],
  ] as [number, number, string][]) {
    c.globalAlpha = al * a;
    c.strokeStyle = k;
    c.lineWidth = w;
    c.stroke();
  }
  c.globalAlpha = 1;
};
export const veu = (c: C, w: number, h: number, cor: string, a: number) => {
  c.globalAlpha = a;
  c.fillStyle = cor;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
};
export const raio = (x0: number, y0: number, x1: number, y1: number, s: number, n = 12, am = 0.09) => {
  const L = Math.hypot(x1 - x0, y1 - y0),
    nx = -(y1 - y0) / L,
    ny = (x1 - x0) / L;
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n,
      d = i === 0 || i === n ? 0 : (R(s, i) - 0.5) * 2 * L * am;
    return [x0 + (x1 - x0) * k + nx * d, y0 + (y1 - y0) * k + ny * d] as P2;
  });
};
export const linha = (c: C, p: P2[], ate = 1) => {
  const n = (p.length - 1) * ate;
  c.beginPath();
  c.moveTo(...p[0]);
  for (let i = 1; i <= Math.ceil(n); i++) {
    const q = Math.min(1, n - i + 1),
      a = p[i - 1],
      b = p[i];
    c.lineTo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q);
  }
};
/** Abre um furo na camada para a foto aparecer inteira; na amostra (sem página por baixo), redesenha a foto. */
export const foto = (c: C, a: Alvo) => {
  c.save();
  c.globalAlpha = 1;
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  c.beginPath();
  c.ellipse(a.x, a.y, a.r * (a.v ?? 1), a.r, 0, 0, 7);
  c.fill();
  c.restore();
  if (a.redesenha) retrato(c, a.foto, a.x, a.y, a.r, 0, a.v ?? 1);
};
export const luz = (c: C, x: number, y: number, r: number, cor: string, a: number) => {
  if (a <= 0 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, cor);
  g.addColorStop(1, cor + "00");
  c.globalAlpha = a;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
};
export const faiscas = (c: C, x: number, y: number, t: number, t0: number, n: number, v: number, cor: string, s = 0, g = 1) => {
  const d = t - t0;
  if (d <= 0 || d > 1) return;
  c.strokeStyle = cor;
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const vida = 0.45 + R(i, s) * 0.55,
      k = d / vida;
    if (k >= 1) continue;
    const a = R(i, s + 1) * TAU,
      q = v * (0.35 + R(i, s + 2)),
      pos = (e: number) => {
        const r = q * (1 - Math.exp(-3.2 * e));
        return [x + Math.cos(a) * r, y + Math.sin(a) * r + g * v * 0.7 * e * e] as P2;
      };
    c.globalAlpha = 1 - k * k;
    c.lineWidth = (1 - k) * (1.5 + R(i, s + 3) * 3);
    c.beginPath();
    c.moveTo(...pos(Math.max(0, d - 0.07)));
    c.lineTo(...pos(d));
    c.stroke();
  }
  c.globalAlpha = 1;
};
export const choque = (c: C, x: number, y: number, t: number, t0: number, r: number, cor: string, l = 10) => {
  const k = P(t, t0, t0 + 0.6);
  if (k <= 0 || k >= 1) return;
  c.globalAlpha = (1 - k) * 0.9;
  c.strokeStyle = cor;
  c.lineWidth = l * (1 - k) + 0.5;
  c.beginPath();
  c.arc(x, y, r * out(k), 0, 7);
  c.stroke();
  c.globalAlpha = 1;
};
export const fumaca = (c: C, x: number, y: number, r: number, k: number, s = 0, claro = "#fff", escuro = "#c9ccd6") => {
  if (k <= 0 || k >= 1) return;
  const q = out(k);
  for (const [cor, dy, m] of [
    [escuro, 0.08, 1],
    [claro, -0.05, 0.86],
  ] as [string, number, number][]) {
    c.fillStyle = cor;
    c.beginPath();
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + R(i, s),
        d = r * q * (0.45 + R(i, s + 1) * 0.6),
        b = r * 0.5 * m * (1 - io(P(k, 0.3 + R(i, s + 2) * 0.25, 1))) * (0.6 + R(i, s + 3) * 0.6),
        X = x + Math.cos(a) * d,
        Y = y + Math.sin(a) * d * 0.85 + r * dy - k * r * 0.4;
      c.moveTo(X + b, Y);
      c.arc(X, Y, Math.max(0, b), 0, 7);
    }
    c.fill();
  }
};
/** A foto da pessoa em círculo (ou a inicial, sem foto), desenhada na camada. */
export const retrato = (c: C, f: Foto, x: number, y: number, r: number, g = 0, sx = 1, sy = 1, borda = "#fff") => {
  c.save();
  c.translate(x, y);
  c.rotate(g);
  c.scale(sx, sy);
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fillStyle = "#c8443a";
  c.fill();
  c.save();
  c.clip();
  const n = f.img?.naturalWidth ?? 0,
    m = f.img?.naturalHeight ?? 0,
    l = Math.min(n, m);
  if (f.img && l > 0) c.drawImage(f.img, (n - l) / 2, (m - l) / 2, l, l, -r, -r, r * 2, r * 2);
  else {
    c.fillStyle = "#fff";
    c.font = `700 ${r}px Outfit, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(f.letra, 0, r * 0.06);
  }
  c.restore();
  c.lineWidth = r * 0.07;
  c.strokeStyle = borda;
  c.stroke();
  c.restore();
};
export const brilhinho = (c: C, x: number, y: number, s: number) => {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      q = i % 2 ? s * 0.18 : s;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.fill();
};
export const trincas = (c: C, x: number, y: number, r: number, p: number, s: number, cor = "#fff") => {
  c.strokeStyle = cor;
  c.lineCap = "round";
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + R(i, s) * 0.4,
      L = r * (0.55 + R(i, s + 1) * 0.6);
    linha(c, raio(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, s + i, 6, 0.07), p);
    c.lineWidth = 2.2;
    c.stroke();
  }
  c.lineWidth = 1.2;
  c.beginPath();
  for (let v = 1; v < 4; v++)
    for (let i = 0; i < 11; i++) {
      if (R(i, v + s) < 0.35) continue;
      const a = (i / 11) * TAU + R(i, s) * 0.4,
        b = ((i + 1) / 11) * TAU + R((i + 1) % 11, s) * 0.4,
        q = r * v * 0.19 * p * (0.9 + R(i, v) * 0.2);
      c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      c.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q);
    }
  c.stroke();
};
export const chama = (c: C, x: number, y: number, l: number, h: number, t: number, s: number) => {
  const b = (k: number) => Math.sin(t * 9 + s + k) * l * 0.18;
  c.beginPath();
  c.moveTo(x - l / 2, y);
  c.bezierCurveTo(x - l * 0.75, y - h * 0.35, x - l * 0.15 + b(0), y - h * 0.55, x + b(2), y - h);
  c.bezierCurveTo(x + l * 0.2 + b(1), y - h * 0.55, x + l * 0.75, y - h * 0.35, x + l / 2, y);
  c.closePath();
};
