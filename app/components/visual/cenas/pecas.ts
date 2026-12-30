// Os desenhos das cenas de visita: teia, corvo, onda, dragão, moeda e companhia. Formas próprias, sem símbolo nem personagem de anime.
import type { Alvo, C } from "./base";
import { PI, TAU, cl, P, out, R, mola, brilho, luz } from "./base";

export const teia = (c: C, cx: number, cy: number, r: number, a0: number, a1: number, n: number, voltas: number, p: number, l: number) => {
  const angs = Array.from({ length: n }, (_, i) => a0 + ((a1 - a0) * (i + (R(i, 3) - 0.5) * 0.3)) / (n - 1)),
    comp = angs.map((_, i) => r * (0.88 + R(i, 5) * 0.26));
  c.beginPath();
  angs.forEach((a, i) => {
    const q = out(P(p, (i / n) * 0.18, 0.35 + (i / n) * 0.1)) * comp[i];
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
  });
  c.lineWidth = l * 1.25;
  c.stroke();
  c.beginPath();
  const tot = voltas * (n - 1),
    ate = P(p, 0.3, 1) * tot;
  for (let v = 0, k = 0; v < voltas; v++)
    for (let i = 0; i < n - 1; i++, k++) {
      if (k > ate) break;
      const f = ((v + 1) / (voltas + 0.6)) ** 1.15,
        ra = comp[i] * f,
        rb = comp[i + 1] * f,
        am = (angs[i] + angs[i + 1]) / 2,
        rm = Math.min(ra, rb) * 0.84;
      c.moveTo(cx + Math.cos(angs[i]) * ra, cy + Math.sin(angs[i]) * ra);
      c.quadraticCurveTo(cx + Math.cos(am) * rm, cy + Math.sin(am) * rm, cx + Math.cos(angs[i + 1]) * rb, cy + Math.sin(angs[i + 1]) * rb);
    }
  c.lineWidth = l;
  c.stroke();
};
export const corte = (c: C, cx: number, cy: number, r: number, a0: number, a1: number, g: number, p: number, fim: number) => {
  const n = 40,
    i0 = Math.floor(n * fim),
    i1 = Math.ceil(n * p);
  if (i1 - i0 < 2) return false;
  c.beginPath();
  for (let i = i0; i <= i1; i++) {
    const k = i / n,
      a = a0 + (a1 - a0) * k;
    c[i === i0 ? "moveTo" : "lineTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62);
  }
  for (let i = i1; i >= i0; i--) {
    const k = i / n,
      a = a0 + (a1 - a0) * k,
      q = r - (g * Math.sin((PI * (i - i0)) / (i1 - i0)) ** 1.4 * (i1 - i0)) / n;
    c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.62);
  }
  c.closePath();
  return true;
};
export const circulo = (c: C, x: number, y: number, r: number, g: number, p: number, cor: string, l: number) => {
  c.save();
  c.translate(x, y);
  c.rotate(g);
  c.beginPath();
  c.arc(0, 0, r, -PI / 2, -PI / 2 + PI * 2 * P(p, 0, 0.4));
  c.moveTo(r * 0.84, 0);
  c.arc(0, 0, r * 0.84, 0, PI * 2 * P(p, 0.1, 0.5));
  brilho(c, cor, l);
  c.rotate(-g * 2.2);
  c.beginPath();
  const q = P(p, 0.35, 0.75) * 7;
  for (let i = 0; i < Math.ceil(q); i++) {
    const f = Math.min(1, q - i),
      a = (i * 3 * PI * 2) / 7 - PI / 2,
      b = ((i + 1) * 3 * PI * 2) / 7 - PI / 2,
      k = r * 0.84;
    c.moveTo(Math.cos(a) * k, Math.sin(a) * k);
    c.lineTo(Math.cos(a) * k + (Math.cos(b) - Math.cos(a)) * k * f, Math.sin(a) * k + (Math.sin(b) - Math.sin(a)) * k * f);
  }
  c.moveTo(r * 0.36, 0);
  c.arc(0, 0, r * 0.36, 0, PI * 2 * P(p, 0.6, 0.85));
  brilho(c, cor, l * 0.75);
  // sinais inventados entre os dois anéis
  c.rotate(g * 3);
  c.beginPath();
  const s = r * 0.05;
  for (let i = 0; i < 18 * P(p, 0.4, 0.95); i++) {
    const a = (i / 18) * PI * 2;
    c.save();
    c.rotate(a);
    c.translate(r * 0.92, 0);
    for (let k = 0; k < 3; k++) {
      c.moveTo((R(i, k) - 0.5) * s * 2, (R(i, k + 4) - 0.5) * s * 2.4);
      c.lineTo((R(i, k + 8) - 0.5) * s * 2, (R(i, k + 12) - 0.5) * s * 2.4);
    }
    c.restore();
  }
  c.globalAlpha = 0.95;
  c.strokeStyle = cor;
  c.lineWidth = Math.max(1, l * 0.8);
  c.stroke();
  c.restore();
  c.globalAlpha = 1;
};
/** O círculo desenhado à parte, para o brilho respeitar a transparência da cena. */
let folha: HTMLCanvasElement | null = null;
export const circuloA = (c: C, x: number, y: number, r: number, g: number, p: number, cor: string, l: number, e: number) => {
  const s = Math.ceil(r * 2.3),
    tela2 = (folha ??= document.createElement("canvas"));
  if (tela2.width !== s * 2) {
    tela2.width = tela2.height = s * 2;
  }
  const k = tela2.getContext("2d")!;
  k.setTransform(2, 0, 0, 2, 0, 0);
  k.clearRect(0, 0, s, s);
  circulo(k, s / 2, s / 2, r, g, p, cor, l);
  c.globalAlpha = e;
  c.drawImage(tela2, x - s / 2, y - s / 2, s, s);
};
export const cristal = (c: C, x: number, y: number, a: number, L: number, p: number, s: number) => {
  const q = L * out(p);
  c.moveTo(x, y);
  c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  for (let i = 1; i < 7; i++) {
    const d = (L * i) / 7;
    if (d > q) break;
    const b = Math.min(q - d, L * 0.34 * (1 - i / 8.5) * (0.7 + R(s, i) * 0.6)),
      bx = x + Math.cos(a) * d,
      by = y + Math.sin(a) * d;
    for (const g of [-1, 1]) {
      const u = a + (g * PI) / 3;
      c.moveTo(bx, by);
      c.lineTo(bx + Math.cos(u) * b, by + Math.sin(u) * b);
      if (b > L * 0.12) {
        const mx = bx + Math.cos(u) * b * 0.55,
          my = by + Math.sin(u) * b * 0.55;
        c.moveTo(mx, my);
        c.lineTo(mx + Math.cos(a) * b * 0.35, my + Math.sin(a) * b * 0.35);
      }
    }
  }
};
export const lasca = (c: C, x: number, y: number, g: number, b: number, l: number, s: number) => {
  const nx = -Math.sin(g),
    ny = Math.cos(g),
    X = x + Math.cos(g) * l + nx * b * (R(s, 1) - 0.5),
    Y = y + Math.sin(g) * l + ny * b * (R(s, 1) - 0.5);
  c.beginPath();
  c.moveTo(x - nx * b, y - ny * b);
  c.lineTo(X, Y);
  c.lineTo(x + nx * b, y + ny * b);
  c.fillStyle = "#a9def8";
  c.fill();
  c.beginPath();
  c.moveTo(x + nx * b * 0.15, y + ny * b * 0.15);
  c.lineTo(X, Y);
  c.lineTo(x + nx * b, y + ny * b);
  c.fillStyle = "#f2fbff";
  c.fill();
};
export const corvo = (c: C, x: number, y: number, e: number, f: number, g: number) => {
  c.save();
  c.translate(x, y);
  c.rotate(g);
  c.scale(e, e);
  const u = -f * 17;
  c.beginPath();
  c.moveTo(25, -1);
  c.lineTo(17, -4.5);
  c.quadraticCurveTo(11, -8, 4, -4);
  c.quadraticCurveTo(-1, u - 7, -15, u * 1.45 - 3);
  c.lineTo(-13, u * 1.05);
  c.lineTo(-19, u * 1.05 + 2);
  c.lineTo(-13, u * 0.6 + 2);
  c.lineTo(-17, u * 0.55 + 5);
  c.lineTo(-9, 1);
  c.lineTo(-27, 3);
  c.lineTo(-24, 6);
  c.lineTo(-28, 9);
  c.quadraticCurveTo(-8, 10, 6, 5);
  c.quadraticCurveTo(17, 3, 18, 1);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(6, -3);
  c.quadraticCurveTo(12, u * 0.8 - 6, 2, u * 1.35 - 6);
  c.lineTo(1, u * 0.8 - 1);
  c.lineTo(-4, u * 0.6);
  c.lineTo(-3, 1);
  c.closePath();
  c.fill();
  c.fillStyle = "#ff5b4a";
  c.beginPath();
  c.arc(16.5, -2.5, 1.3, 0, 7);
  c.fill();
  c.restore();
};
export const onda = (c: C, x: number, y: number, l: number, h: number, cor: string, esp: string, cla: string) => {
  const X = (k: number) => x + k * l,
    Y = (k: number) => y - h + k * h;
  c.beginPath();
  c.moveTo(X(-0.9), Y(1.05));
  c.bezierCurveTo(X(-0.3), Y(1), X(0.12), Y(0.86), X(0.32), Y(0.5));
  c.bezierCurveTo(X(0.46), Y(0.14), X(0.76), Y(-0.06), X(1), Y(0.2));
  c.bezierCurveTo(X(0.86), Y(0.17), X(0.73), Y(0.26), X(0.72), Y(0.42));
  c.bezierCurveTo(X(0.72), Y(0.66), X(0.95), Y(0.92), X(1.6), Y(1.05));
  c.closePath();
  c.fillStyle = cor;
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = cla;
  c.lineWidth = h * 0.022;
  for (let i = 0; i < 6; i++) {
    c.globalAlpha = 0.75 - i * 0.08;
    c.beginPath();
    c.moveTo(X(-0.7 + i * 0.1), Y(1.1));
    c.bezierCurveTo(X(0.05 + i * 0.07), Y(0.98), X(0.28 + i * 0.07), Y(0.82), X(0.42 + i * 0.055), Y(0.5 + i * 0.02));
    c.quadraticCurveTo(X(0.54 + i * 0.04), Y(0.2 + i * 0.03), X(0.78), Y(0.12 + i * 0.035));
    c.stroke();
  }
  c.restore();
  c.globalAlpha = 1;
  c.fillStyle = esp;
  for (let i = 0; i < 30; i++) {
    const k = i / 29,
      a = (1 - k) ** 2,
      b = 2 * k * (1 - k),
      d = k * k,
      px = a * 0.4 + b * 0.68 + d * 1,
      py = a * 0.33 + b * -0.14 + d * 0.2,
      r = h * (0.022 + 0.03 * k + 0.018 * R(i, 2));
    c.beginPath();
    c.arc(X(px), Y(py), r, 0, 7);
    c.fill();
  }
  for (let i = 0; i < 9; i++) {
    const k = i / 8,
      px = 1 - 0.27 * k,
      py = 0.2 + 0.12 * Math.sin(k * 2.4);
    const q = h * (0.075 - 0.03 * k);
    c.beginPath();
    c.moveTo(X(px) - q * 0.55, Y(py));
    c.quadraticCurveTo(X(px) + q * 0.2, Y(py) + q * 1.1, X(px) - q * 0.2, Y(py) + q * 2);
    c.quadraticCurveTo(X(px) + q * 1.1, Y(py) + q * 1.1, X(px) + q * 0.6, Y(py));
    c.closePath();
    c.fill();
  }
};
export const dragao = (c: C, pt: (k: number) => number[], k0: number, comp: number, L: number, t: number, so: number) => {
  const n = 120,
    pts = [];
  for (let i = 0; i < n; i++) {
    const k = k0 - (comp * i) / n;
    pts.push([...pt(k), k]);
  }
  for (const [cor, m] of [
    ["#b5201a", 1.32],
    ["#ff7a1a", 1],
    ["#ffd35c", 0.56],
  ] as const) {
    c.fillStyle = cor;
    for (let i = n - 1; i >= 0; i--) {
      const [x, y, z] = pts[i];
      if (so && z * so < 0) continue;
      const j = i / n,
        l = L * m * (j < 0.12 ? 0.8 + j * 1.7 : 1) * (1 - j) ** 0.6,
        p = pts[Math.max(0, i - 1)],
        q = pts[Math.min(n - 1, i + 1)],
        g = Math.atan2(p[1] - q[1], p[0] - q[0]);
      c.beginPath();
      c.arc(x, y, Math.max(0.5, l), 0, 7);
      c.fill();
      if (m > 0.9 && i % 5 === 0 && i > 5)
        for (const s of [-1, 1]) {
          const e = l * (1.55 + 0.5 * Math.sin(t * 14 + i * 1.3)),
            nx = -Math.sin(g) * s,
            ny = Math.cos(g) * s;
          c.beginPath();
          c.moveTo(x + Math.cos(g) * l * 0.8 + nx * l * 0.7, y + Math.sin(g) * l * 0.8 + ny * l * 0.7);
          c.lineTo(x - Math.cos(g) * e * 1.3 + nx * e, y - Math.sin(g) * e * 1.3 + ny * e);
          c.lineTo(x - Math.cos(g) * l * 0.6 + nx * l * 0.6, y - Math.sin(g) * l * 0.6 + ny * l * 0.6);
          c.fill();
        }
    }
  }
  const [x, y, z] = pts[0];
  if (so && z * so < 0) return;
  const q = pts[4];
  c.save();
  c.translate(x, y);
  let g = Math.atan2(y - q[1], x - q[0]);
  c.rotate(g);
  if (Math.cos(g) < 0) c.scale(1, -1);
  c.scale(L * 1.5, L * 1.5);
  c.strokeStyle = "#ffd35c";
  c.lineWidth = 0.13;
  c.lineCap = "round";
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(1.4, -0.2);
    c.bezierCurveTo(1.2, s * 1.2 - 0.3, 0, s * 1.6, -1.6, s * (1.2 + 0.3 * Math.sin(t * 8)));
    c.stroke();
  }
  const cab = () => {
    c.beginPath();
    c.moveTo(-1, -0.6);
    c.lineTo(-2.3, -1.7);
    c.lineTo(-0.4, -0.95);
    c.lineTo(0.3, -0.8);
    c.lineTo(1.15, -0.45);
    c.quadraticCurveTo(1.6, -0.68, 1.8, -0.1);
    c.lineTo(1.45, 0.02);
    c.lineTo(1.3, 0.3);
    c.lineTo(1.1, 0.06);
    c.lineTo(0.85, 0.28);
    c.lineTo(0.65, 0.1);
    c.lineTo(0.1, 0.18);
    c.lineTo(0.8, 0.48);
    c.lineTo(1.4, 0.55);
    c.lineTo(1.05, 0.9);
    c.lineTo(0, 0.85);
    c.lineTo(-0.8, 1.6);
    c.lineTo(-1, 0.6);
    c.closePath();
  };
  cab();
  c.lineJoin = "round";
  c.lineWidth = 0.4;
  c.strokeStyle = "#b5201a";
  c.stroke();
  c.fillStyle = "#ff8a1f";
  c.fill();
  c.fillStyle = "#ffd35c";
  c.beginPath();
  c.moveTo(-0.9, -0.3);
  c.lineTo(0.4, -0.55);
  c.lineTo(1.4, -0.3);
  c.lineTo(0.5, -0.02);
  c.lineTo(-0.6, 0.35);
  c.fill();
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(0.1, -0.52);
  c.lineTo(0.75, -0.32);
  c.lineTo(0.25, -0.16);
  c.fill();
  c.fillStyle = "#5c0d0a";
  c.beginPath();
  c.arc(0.42, -0.32, 0.09, 0, 7);
  c.fill();
  c.restore();
};
export const soldado = (c: C, x: number, y: number, s: number, tipo: number, cor: string, olho: number, t: number, i: number) => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = cor;
  c.beginPath();
  if (tipo === 0) {
    c.moveTo(1.25, 1);
    c.lineTo(1.18, -3.6);
    c.lineTo(1.3, -4.5);
    c.lineTo(1.42, -3.6);
    c.lineTo(1.36, 1);
    c.closePath();
  } else if (tipo === 1) {
    c.moveTo(-1.5, 1);
    c.lineTo(-1.5, -2.2);
    c.lineTo(-1.95, -2.2);
    c.lineTo(-1.95, -2.45);
    c.lineTo(-1.55, -2.45);
    c.lineTo(-1.5, -3.9);
    c.lineTo(-1.35, -4.3);
    c.lineTo(-1.2, -3.9);
    c.lineTo(-1.15, -2.45);
    c.lineTo(-0.8, -2.45);
    c.lineTo(-0.8, -2.2);
    c.lineTo(-1.2, -2.2);
    c.lineTo(-1.2, 1);
    c.closePath();
  }
  c.fill();
  c.beginPath();
  c.moveTo(-1.5, 2);
  c.lineTo(-1.25, -0.2);
  c.lineTo(-1.65, -0.9);
  c.lineTo(-1.1, -1.45);
  c.lineTo(-0.45, -1.5);
  c.lineTo(-0.62, -2.4);
  c.quadraticCurveTo(-0.55, -3.1, 0, -3.15);
  c.quadraticCurveTo(0.55, -3.1, 0.62, -2.4);
  c.lineTo(0.45, -1.5);
  c.lineTo(1.1, -1.45);
  c.lineTo(1.65, -0.9);
  c.lineTo(1.25, -0.2);
  c.lineTo(1.5, 2);
  c.closePath();
  c.fill();
  c.beginPath();
  if (tipo === 2) {
    for (const q of [-1, 1]) {
      c.moveTo(q * 0.5, -2.95);
      c.quadraticCurveTo(q * 1.35, -3, q * 1.3, -4.05);
      c.quadraticCurveTo(q * 1, -3.35, q * 0.5, -2.55);
    }
  } else {
    c.moveTo(0.1, -3.05);
    c.quadraticCurveTo(-0.3, -4, -1.35 + 0.12 * Math.sin(t * 5 + i), -3.3);
    c.quadraticCurveTo(-0.8, -3.2, -0.5, -2.7);
  }
  c.fill();
  if (olho > 0) {
    for (const q of [-1, 1])
      for (const [r, al] of [
        [0.42, 0.16],
        [0.27, 0.3],
      ]) {
        c.globalAlpha = olho * al;
        c.fillStyle = "#a35cff";
        c.beginPath();
        c.ellipse(q * 0.27, -2.3, r, r * 0.62, 0, 0, 7);
        c.fill();
      }
    c.globalAlpha = olho;
    c.fillStyle = "#efe2ff";
    for (const q of [-1, 1]) {
      c.beginPath();
      c.moveTo(q * 0.08, -2.2);
      c.lineTo(q * 0.42, -2.42);
      c.lineTo(q * 0.36, -2.16);
      c.fill();
    }
  }
  c.restore();
};
export const coracao = (c: C, x: number, y: number, s: number, g = 0) => {
  c.save();
  c.translate(x, y);
  c.rotate(g);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(0, 0.9);
  c.bezierCurveTo(-1.5, -0.1, -0.9, -1.1, 0, -0.45);
  c.bezierCurveTo(0.9, -1.1, 1.5, -0.1, 0, 0.9);
  c.fill();
  c.restore();
};
export const estrela = (c: C, x: number, y: number, s: number, g = 0) => {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 - PI / 2 + g,
      q = i % 2 ? s * 0.48 : s;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
  c.fill();
};
export const bola = (c: C, x: number, y: number, r: number, g: number, sx = 1, sy = 1) => {
  c.save();
  c.translate(x, y);
  c.scale(sx, sy);
  c.rotate(g);
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fillStyle = "#fbf4df";
  c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 3; i++) {
    c.save();
    c.rotate((i * TAU) / 3);
    c.fillStyle = ["#f5b82e", "#2f6fc4", "#f5b82e"][i];
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(r * 0.75, -r * 0.1, r * 1.1, -r * 0.75);
    c.lineTo(r * 1.3, -r * 0.1);
    c.quadraticCurveTo(r * 0.8, r * 0.45, 0, 0);
    c.fill();
    c.strokeStyle = "#2a2118";
    c.lineWidth = r * 0.035;
    for (const q of [0, 0.32, 0.64]) {
      c.beginPath();
      c.moveTo(q * r * 0.2, q * r * 0.12);
      c.quadraticCurveTo(r * (0.7 + q * 0.1), r * (q - 0.1), r * 1.15, r * (q * 1.4 - 0.75));
      c.stroke();
    }
    c.restore();
  }
  const l = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05);
  l.addColorStop(0, "#ffffff66");
  l.addColorStop(0.55, "#ffffff00");
  l.addColorStop(1, "#1a0f0077");
  c.rotate(-g);
  c.fillStyle = l;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
  c.lineWidth = r * 0.05;
  c.strokeStyle = "#2a2118";
  c.stroke();
  c.restore();
};
export const cometa = (c: C, x: number, y: number, g: number, L: number, l: number, t: number, a = 1) => {
  c.save();
  c.translate(x, y);
  c.rotate(g);
  for (const [cor, m, d] of [
    ["#7d7bff", 1, 0],
    ["#59d8ff", 0.68, 0.5],
    ["#ffb3e6", 0.4, 1],
    ["#ffffff", 0.2, 1.5],
  ] as const) {
    const gr = c.createLinearGradient(0, 0, -L, 0);
    gr.addColorStop(0, cor);
    gr.addColorStop(1, cor + "00");
    c.fillStyle = gr;
    c.globalAlpha = a * 0.72;
    const b = l * m;
    c.beginPath();
    c.moveTo(b * 0.9, 0);
    c.quadraticCurveTo(b * 0.7, -b, -b * 0.6, -b);
    c.quadraticCurveTo(-L * 0.5, -b * (1.5 + 0.25 * Math.sin(t * 5 + d)), -L * (1 - d * 0.1), -b * (2.4 - d));
    c.lineTo(-L * (1 - d * 0.12), b * (0.3 + d * 0.3));
    c.quadraticCurveTo(-L * 0.4, b * (1.1 + 0.2 * Math.sin(t * 6 + d)), -b * 0.6, b);
    c.quadraticCurveTo(b * 0.7, b, b * 0.9, 0);
    c.fill();
  }
  c.restore();
  luz(c, x, y, l * 5, "#bff0ff", 0.8 * a);
  c.globalAlpha = a;
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(x, y, l * 0.75, 0, 7);
  c.fill();
  c.globalAlpha = 1;
};
export const espirito = (c: C, x: number, y: number, s: number, g: number, pisca: boolean, i: number) => {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = "#d9efd6";
  c.beginPath();
  c.moveTo(-0.5, 0.1);
  c.quadraticCurveTo(-0.75, 1.3, -0.5, 1.5);
  c.lineTo(0.5, 1.5);
  c.quadraticCurveTo(0.75, 1.3, 0.5, 0.1);
  c.fill();
  c.translate(0, 0);
  c.rotate(g);
  c.fillStyle = "#f4fff1";
  c.beginPath();
  c.ellipse(0, -0.55, 0.92, 0.78, 0, 0, 7);
  c.fill();
  c.fillStyle = "#cfe6cb";
  c.beginPath();
  c.ellipse(0, -0.08, 0.6, 0.2, 0, 0, PI);
  c.fill();
  c.fillStyle = "#16241a";
  if (pisca) {
    c.fillRect(-0.52, -0.56, 0.3, 0.08);
    c.fillRect(0.22, -0.56, 0.3, 0.08);
  } else
    for (const q of [-0.36, 0.36]) {
      c.beginPath();
      c.ellipse(q, -0.55, 0.13, 0.18, 0, 0, 7);
      c.fill();
    }
  c.beginPath();
  c.arc(0, -0.27, 0.07, 0, 7);
  c.fill();
  c.fillStyle = "#ff9d8a88";
  for (const q of [-0.62, 0.62]) {
    c.beginPath();
    c.ellipse(q, -0.32, 0.14, 0.09, 0, 0, 7);
    c.fill();
  }
  c.strokeStyle = "#4c9a4e";
  c.lineWidth = 0.12;
  c.beginPath();
  c.moveTo(0, -1.28);
  c.quadraticCurveTo(0.05, -1.55, 0, -1.75);
  c.stroke();
  c.fillStyle = ["#6cc46a", "#8fd05a", "#4fae78"][i % 3];
  for (const q of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, -1.7);
    c.quadraticCurveTo(q * 0.25, -2.35, q * 0.95, -2.1);
    c.quadraticCurveTo(q * 0.65, -1.55, 0, -1.7);
    c.fill();
  }
  c.restore();
};
export const folhagem = (c: C, w: number, y: number, h: number, p: number, cor: string, s: number, n = 15) => {
  c.fillStyle = cor;
  for (let i = 0; i < n; i++) {
    const x = (w * (i + R(i, s))) / n,
      q = h * (0.45 + R(i, s + 1) * 0.65) * mola(cl(p * 1.4 - R(i, s + 2) * 0.4)),
      g = (R(i, s + 3) - 0.5) * 0.9;
    for (const d of [-0.55, 0, 0.55]) {
      const X = x + Math.sin(g + d) * q,
        Y = y - Math.cos(g + d) * q,
        b = h * 0.075;
      c.beginPath();
      c.moveTo(x - b, y + 4);
      c.quadraticCurveTo(x + Math.sin(g + d * 0.4) * q * 0.6 - b, y - q * 0.62, X, Y);
      c.quadraticCurveTo(x + Math.sin(g + d * 0.4) * q * 0.6 + b, y - q * 0.55, x + b, y + 4);
      c.fill();
    }
  }
};
export const dedos = (c: C, x: number, y: number, l: number, p: number, esp = 1, aperto = 0) => {
  c.save();
  c.translate(x, y);
  c.scale(esp, 1);
  [1.55, 1.95, 1.85, 1.35].forEach((a, i) => {
    const X = (i - 1.5) * l * 1.08,
      L = l * a * p + aperto * l * 0.07 * Math.sin(i * 2),
      b = l * 0.5;
    c.save();
    c.translate(X, 0);
    c.rotate((i - 1.5) * -0.05);
    c.fillStyle = "#7c2f27";
    c.beginPath();
    c.roundRect(-b - 3, -l * 3, b * 2 + 6, l * 3 + L + 3, [0, 0, b + 3, b + 3]);
    c.fill();
    c.fillStyle = "#c96a50";
    c.beginPath();
    c.roundRect(-b, -l * 3, b * 2, l * 3 + L, [0, 0, b, b]);
    c.fill();
    c.fillStyle = "#e39a76";
    c.beginPath();
    c.roundRect(-b * 0.72, -l * 3, b * 0.75, l * 3 + L * 0.93 - b * 0.3, [0, 0, b * 0.4, b * 0.4]);
    c.fill();
    c.strokeStyle = "#8f3b2f";
    c.lineWidth = Math.max(1.5, l * 0.05);
    c.lineCap = "round";
    for (const q of [0.42, 0.5]) {
      c.beginPath();
      c.moveTo(-b * 0.7, L * q);
      c.quadraticCurveTo(0, L * q + l * 0.09, b * 0.7, L * q);
      c.stroke();
    }
    c.fillStyle = "#f3cdb0";
    c.strokeStyle = "#7c2f27";
    c.beginPath();
    c.roundRect(-b * 0.62, L - l * 0.66, b * 1.24, l * 0.54, [b * 0.3, b * 0.3, b * 0.6, b * 0.6]);
    c.fill();
    c.stroke();
    c.restore();
  });
  c.restore();
};
export const moeda = (c: C, x: number, y: number, r: number, f: number, g = 0) => {
  const q = Math.max(0.12, Math.abs(f));
  c.save();
  c.translate(x, y);
  c.rotate(g);
  c.fillStyle = "#9a5b08";
  c.beginPath();
  c.ellipse(r * 0.13, r * 0.08, r * q, r, 0, 0, 7);
  c.fill();
  c.fillStyle = "#f6bd2b";
  c.beginPath();
  c.ellipse(0, 0, r * q, r, 0, 0, 7);
  c.fill();
  c.strokeStyle = "#c47d12";
  c.lineWidth = r * 0.1;
  c.beginPath();
  c.ellipse(0, 0, r * q * 0.72, r * 0.72, 0, 0, 7);
  c.stroke();
  c.fillStyle = "#fff1b0";
  c.beginPath();
  c.ellipse(-r * q * 0.3, -r * 0.35, r * q * 0.22, r * 0.3, 0.5, 0, 7);
  c.fill();
  c.restore();
};
export const gema = (c: C, x: number, y: number, r: number, cor: string, cla: string) => {
  c.fillStyle = cor;
  c.beginPath();
  c.moveTo(x - r, y - r * 0.25);
  c.lineTo(x - r * 0.55, y - r * 0.8);
  c.lineTo(x + r * 0.55, y - r * 0.8);
  c.lineTo(x + r, y - r * 0.25);
  c.lineTo(x, y + r);
  c.fill();
  c.fillStyle = cla;
  c.beginPath();
  c.moveTo(x - r * 0.4, y - r * 0.25);
  c.lineTo(x - r * 0.55, y - r * 0.8);
  c.lineTo(x + r * 0.15, y - r * 0.8);
  c.lineTo(x + r * 0.4, y - r * 0.25);
  c.lineTo(x, y + r);
  c.fill();
};
export const coroa = (c: C, x: number, y: number, l: number, g: number) => {
  c.save();
  c.translate(x, y);
  c.rotate(g);
  c.scale(l, l);
  c.beginPath();
  c.moveTo(-1, 0.3);
  c.lineTo(-1.15, -0.65);
  c.lineTo(-0.55, -0.15);
  c.lineTo(0, -0.95);
  c.lineTo(0.55, -0.15);
  c.lineTo(1.15, -0.65);
  c.lineTo(1, 0.3);
  c.quadraticCurveTo(0, 0.55, -1, 0.3);
  c.closePath();
  c.lineJoin = "round";
  c.lineWidth = 0.12;
  c.strokeStyle = "#7c4705";
  c.stroke();
  c.fillStyle = "#f6bd2b";
  c.fill();
  c.fillStyle = "#ffe48a";
  c.beginPath();
  c.moveTo(-0.85, 0.2);
  c.lineTo(-0.97, -0.35);
  c.lineTo(-0.5, 0.05);
  c.lineTo(-0.45, 0.3);
  c.fill();
  for (const [q, z, k] of [
    [-1.15, -0.7, "#fff1b0"],
    [0, -1, "#fff1b0"],
    [1.15, -0.7, "#fff1b0"],
    [-0.5, 0.18, "#2fb6e0"],
    [0, 0.22, "#e0344a"],
    [0.5, 0.18, "#2fb6e0"],
  ] as const) {
    c.fillStyle = k;
    c.beginPath();
    c.arc(q, z, 0.13, 0, 7);
    c.fill();
  }
  c.restore();
};
export const engrenagem = (c: C, x: number, y: number, r: number, n: number, g: number, cor: string) => {
  c.save();
  c.translate(x, y);
  c.rotate(g);
  c.fillStyle = cor;
  c.beginPath();
  for (let i = 0; i < n; i++)
    for (const [d, q] of [
      [0, 0.84],
      [0.14, 1],
      [0.42, 1],
      [0.56, 0.84],
    ]) {
      const a = ((i + d) / n) * TAU;
      c.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q);
    }
  c.closePath();
  c.moveTo(r * 0.62, 0);
  c.arc(0, 0, r * 0.62, 0, TAU, true);
  c.fill();
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    c.save();
    c.rotate((i * TAU) / 5);
    c.rect(r * 0.12, -r * 0.055, r * 0.54, r * 0.11);
    c.restore();
  }
  c.fill();
  c.beginPath();
  c.arc(0, 0, r * 0.2, 0, 7);
  c.fill();
  c.restore();
};
export const relogio = (c: C, x: number, y: number, r: number, p: number, gh: number, gm: number, cor: string, l: number) => {
  c.save();
  c.translate(x, y);
  c.strokeStyle = cor;
  c.fillStyle = cor;
  c.lineWidth = l;
  c.beginPath();
  c.arc(0, 0, r, -PI / 2, -PI / 2 + TAU * p);
  c.stroke();
  c.lineWidth = l * 0.5;
  c.beginPath();
  c.arc(0, 0, r * 0.8, -PI / 2, -PI / 2 + TAU * p);
  c.stroke();
  for (let i = 0; i < 60 * p; i++) {
    const h5 = i % 5 === 0;
    c.save();
    c.rotate((i / 60) * TAU);
    c.fillRect(-l * (h5 ? 0.8 : 0.3), -r * 0.97, l * (h5 ? 1.6 : 0.6), r * (h5 ? 0.13 : 0.06));
    c.restore();
  }
  for (const [g, q, b] of [
    [gh, 0.62, 0.045],
    [gm, 0.8, 0.034],
  ]) {
    if (p < 0.5) break;
    c.save();
    c.rotate(g);
    c.beginPath();
    c.moveTo(-r * b, r * 0.1);
    c.lineTo(-r * b * 0.7, -r * q * 0.72);
    c.lineTo(-r * b * 2, -r * q * 0.74);
    c.lineTo(0, -r * q);
    c.lineTo(r * b * 2, -r * q * 0.74);
    c.lineTo(r * b * 0.7, -r * q * 0.72);
    c.lineTo(r * b, r * 0.1);
    c.fill();
    c.restore();
  }
  c.restore();
};
export const mira = (c: C, x: number, y: number, r: number, g: number, cor: string, l: number, n = 4, ab = 0.6) => {
  c.strokeStyle = cor;
  c.lineWidth = l;
  c.lineCap = "butt";
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = g + (i / n) * TAU;
    c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.arc(x, y, r, a, a + (TAU / n) * ab);
  }
  c.stroke();
};
export const disco = (c: C, x: number, y: number, r: number, t: number, a: number, frente: boolean) => {
  c.save();
  c.translate(x, y);
  c.rotate(-0.28);
  for (let i = 0; i < 13; i++) {
    const q = r * (1.18 + i * 0.095),
      k = i / 12;
    c.globalAlpha = a * (0.95 - k * 0.72);
    c.strokeStyle = ["#fff0d8", "#ffc37a", "#ff7f6b", "#d154d8", "#7a48e8"][Math.min(4, Math.floor(k * 5))];
    c.lineWidth = r * 0.075;
    c.beginPath();
    c.ellipse(0, 0, q, q * 0.3, 0, frente ? 0 : PI, frente ? PI : TAU);
    c.stroke();
    c.globalAlpha = a * 0.8 * (1 - k);
    c.strokeStyle = "#fff";
    c.lineWidth = r * 0.03;
    const s = (t * (3.4 - k * 1.6) + R(i) * TAU) % TAU;
    if (s < PI === !!frente) {
      c.beginPath();
      c.ellipse(0, 0, q, q * 0.3, 0, s, Math.min(s + 0.7, s < PI ? PI : TAU));
      c.stroke();
    }
  }
  c.restore();
  c.globalAlpha = 1;
};
export const fita = (c: C, a: Alvo, t: number, s: number, cor: string, som: string, p: number, so: number, H: number, rx: number) => {
  if (p <= 0) return;
  const n = 46;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    if (k > p || k < p - 1.0) continue;
    const g = k * TAU * 2.1 + (s * TAU) / 3 + t * 2.4,
      z = Math.sin(g);
    if (z * so < 0) continue;
    const k2 = (i + 1.25) / n,
      g2 = k2 * TAU * 2.1 + (s * TAU) / 3 + t * 2.4,
      X = (v: number) => a.x + Math.cos(v) * rx * (1 + 0.12 * Math.sin(v * 0.5)),
      Y = (q: number, v: number) => a.y + H * (0.5 - q) + Math.sin(v) * rx * 0.2,
      l = a.r * 0.16 * (0.3 + 0.7 * Math.abs(z)) * Math.sin(PI * cl(k / p));
    c.fillStyle = z > 0 ? cor : som;
    c.beginPath();
    c.moveTo(X(g), Y(k, g) - l);
    c.lineTo(X(g2), Y(k2, g2) - l);
    c.lineTo(X(g2), Y(k2, g2) + l);
    c.lineTo(X(g), Y(k, g) + l);
    c.fill();
  }
};
export const LUG = [
  [0.13, 0.27],
  [0.87, 0.24],
  [0.2, 0.72],
  [0.81, 0.7],
  [0.34, 0.9],
  [0.66, 0.92],
  [0.3, 0.16],
  [0.93, 0.92],
  [0.06, 0.94],
];
