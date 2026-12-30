// Cenas de visita de luta. Cada chave está em CENAS (app/lib/visual-registro.ts) e em cosmetic_items.value.
import type { Cena } from "./base";
import { PI, TAU, cl, P, out, io, R, mist, mola, env, brilho, veu, raio, linha, foto, luz, faiscas, choque, fumaca, retrato, trincas, chama } from "./base";
import { corte, dragao, soldado, dedos, LUG } from "./pecas";

export const LUTA: Record<string, Cena> = {
  trovao: {
    D: 2.9,
    pico: 0.86,
    g: [
      [0.16, 0.7],
      [0.68, 0.8],
      [1.18, 1.3],
    ],
    r: (t) => [Math.sin(t * 70) * 2.2 * env(t, 1.15, 1.2, 2.3, 0.8), 0, 1 + 0.1 * Math.exp(-Math.max(0, t - 1.18) * 6) * Number(t > 1.18), 0],
    f(c, w, h, t, a) {
      veu(c, w, h, "#050a1c", 0.62 * env(t, 0, 0.12, 2.9, 0.8));
      const u = Math.min(w, h) / 500 + 0.35;
      [
        [0.1, 0.16, a.x - a.r * 0.7, a.y],
        [0.62, 0.9, a.x + a.r * 0.6, a.y - a.r * 0.6],
        [1.12, 0.52, a.x, a.y - a.r],
      ].forEach(([q, x, X, Y], i) => {
        const k = P(t, q, q + 0.62);
        if (k <= 0 || k >= 1) return;
        const al = k < 0.5 ? 1 : 1 - (k - 0.5) * 2,
          p = raio(w * x, -10, X, Y, i + 2, 14);
        linha(c, p, out(cl(k * 5)));
        brilho(c, "#57b8ff", 3.6 * u, al);
        if (k > 0.12)
          for (let b = 0; b < 4; b++) {
            const o = p[3 + b * 2],
              s = b % 2 ? 1 : -1;
            linha(c, raio(o[0], o[1], o[0] + s * h * (0.13 + R(i, b) * 0.14), o[1] + h * (0.1 + R(b, i) * 0.14), i * 9 + b, 6, 0.13));
            brilho(c, "#57b8ff", 1.5 * u, al * 0.8);
          }
        c.globalAlpha = al * 0.5;
        const g = c.createRadialGradient(X, Y, 0, X, Y, a.r * 2.4);
        g.addColorStop(0, "#bfe6ff");
        g.addColorStop(1, "#57b8ff00");
        c.fillStyle = g;
        c.fillRect(X - a.r * 2.4, Y - a.r * 2.4, a.r * 4.8, a.r * 4.8);
        c.globalAlpha = 1;
      });
      const e = env(t, 0.75, 0.95, 2.8);
      if (e > 0)
        for (let i = 0; i < 7; i++) {
          const s = Math.floor(t * 7 + i * 0.6),
            g = R(s, i) * PI * 2,
            g2 = g + 0.5 + R(i, s) * 0.7,
            r = a.r * 1.16;
          linha(c, raio(a.x + Math.cos(g) * r, a.y + Math.sin(g) * r, a.x + Math.cos(g2) * r * 1.22, a.y + Math.sin(g2) * r * 1.22, s + i * 3, 6, 0.2));
          brilho(c, "#57b8ff", 1.5 * u, e * 0.9);
        }
    },
    depois(c, w, h, t, a) {
      [
        [0.16, -0.7, 0],
        [0.68, 0.6, -0.6],
        [1.18, 0, -1],
      ].forEach(([q, x, y], i) => {
        faiscas(c, a.x + a.r * x, a.y + a.r * y, t, q, i === 2 ? 34 : 18, a.r * (i === 2 ? 4.2 : 2.6), "#bfe6ff", i * 7);
        choque(c, a.x, a.y, t, q, a.r * (i === 2 ? 4 : 2.2), "#8fd0ff", i === 2 ? 12 : 6);
      });
    },
  },
  corte: {
    D: 2.7,
    pico: 0.93,
    g: [
      [0.2, 0.5],
      [0.56, 0.5],
      [0.92, 0.7],
      [1.62, 1.2],
    ],
    f(c, w, h, t, a) {
      const m = Math.max(w, h);
      veu(c, w, h, "#0a0820", 0.6 * env(t, 0, 0.15, 2.7, 0.8));
      ([
        [0.12, 0.42, 0.95, 0.62, PI * 1.12, PI * 1.9, "#a9b9ff"],
        [0.48, 0.6, 0.06, 0.6, PI * 0.86, PI * 0.1, "#c6b2ff"],
        [0.84, 0.5, 0.98, 0.78, PI * 1.02, PI * 1.98, "#dfe8ff"],
      ] as const).forEach(([q, x, y, r, a0, a1, cor]) => {
        const p = io(P(t, q, q + 0.2)),
          z = io(P(t, q + 0.45, q + 1.05));
        if (p <= 0 || z >= 1) return;
        const R0 = r * m * (h > w ? 0.8 : 0.62);
        c.globalAlpha = (1 - z) * 0.3;
        if (corte(c, w * x, h * y, R0 * 1.05, a0, a1, R0 * 0.34, p, z * 0.9)) {
          c.fillStyle = cor;
          c.fill();
        }
        c.globalAlpha = (1 - z) * 0.75;
        if (corte(c, w * x, h * y, R0 * 1.02, a0, a1, R0 * 0.2, p, z * 0.9)) {
          c.fillStyle = cor;
          c.fill();
        }
        c.globalAlpha = 1 - z;
        if (corte(c, w * x, h * y, R0, a0, a1, R0 * 0.09, p, z * 0.9)) {
          c.fillStyle = "#fff";
          c.fill();
        }
      });
      for (let i = 0; i < 26; i++) {
        const k = P(t, 0.3 + R(i) * 0.9, 1.7 + R(i) * 0.9);
        if (k <= 0 || k >= 1) continue;
        const x = w * (R(i, 2) + k * 0.12),
          y = h * (R(i, 3) * 0.8 + k * 0.25),
          s = 3 + R(i, 5) * 6;
        c.save();
        c.globalAlpha = Math.sin(k * PI);
        c.translate(x, y);
        c.rotate(i + k * 3);
        c.fillStyle = "#e6ebff";
        c.beginPath();
        c.moveTo(-s, 0);
        c.quadraticCurveTo(0, -s * 0.6, s, 0);
        c.quadraticCurveTo(0, s * 0.2, -s, 0);
        c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
    },
    depois(c, w, h, t, a) {
      const k = P(t, 1.3, 1.62),
        v = t > 1.62 ? Math.exp(-(t - 1.62) * 4.5) * (1 - P(t, 2.3, 2.6)) : 0,
        g = -0.42,
        L = Math.hypot(w, h);
      if (k > 0 && t < 2.1) {
        c.save();
        c.translate(a.x, a.y);
        c.rotate(g);
        const X = mist(-L * 0.7, L * 0.7, io(k));
        c.globalAlpha = 1 - P(t, 1.75, 2.1);
        c.fillStyle = "#fff";
        c.beginPath();
        c.moveTo(-L * 0.7, 0);
        c.lineTo(X, -1.6 - 5 * (1 - P(t, 1.62, 1.9)));
        c.lineTo(X + 8, 0);
        c.lineTo(X, 1.6 + 5 * (1 - P(t, 1.62, 1.9)));
        c.fill();
        c.restore();
        c.globalAlpha = 1;
      }
      if (v > 0.01) {
        a.some = true;
        for (const s of [-1, 1]) {
          c.save();
          c.translate(a.x + Math.cos(g) * s * a.r * 0.34 * v, a.y + Math.sin(g) * s * a.r * 0.34 * v + s * a.r * 0.1 * v);
          c.rotate(g);
          c.beginPath();
          c.rect(-a.r * 1.2, s < 0 ? -a.r * 1.2 : 0, a.r * 2.4, a.r * 1.2);
          c.clip();
          c.rotate(-g);
          retrato(c, a.foto, 0, 0, a.rf, 0, 1, 1, a.papel);
          c.restore();
        }
      }
      faiscas(c, a.x, a.y, t, 1.62, 30, a.r * 4, "#dfe8ff", 3, 0.5);
    },
  },
  energia: {
    D: 3.4,
    pico: 1.7,
    g: [
      [0.75, 1.5],
      [1.6, 0.4],
      [2.3, 0.4],
    ],
    r: (t) => [
      Math.sin(t * 60) * 1.8 * env(t, 0.2, 0.7, 3, 0.6),
      -12 * env(t, 0.75, 1.15, 3.3, 0.5),
      1 - 0.08 * env(t, 0.1, 0.7, 0.95, 0.2) + 0.12 * env(t, 0.75, 0.85, 3.3, 0.5),
      0,
    ],
    f(c, w, h, t, a) {
      const e = env(t, 0.1, 0.7, 3.4, 0.8),
        H = Math.min(h * 0.8, a.r * 5.6) * (0.55 + 0.45 * e);
      veu(c, w, h, "#1a0800", 0.55 * e);
      if (e <= 0) return;
      const by = a.y + a.r * 1.15;
      c.globalAlpha = e * 0.55;
      const g = c.createRadialGradient(a.x, a.y, a.r * 0.6, a.x, a.y, a.r * 4);
      g.addColorStop(0, "#ffb52e");
      g.addColorStop(1, "#ff6a0000");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      ([
        ["#ff6a1a", 0.7, 4.3, 1, 11],
        ["#ffa21f", 0.85, 3.3, 0.8, 9],
        ["#ffe27a", 0.95, 2.35, 0.6, 7],
      ] as const).forEach(([cor, al, lar, alt, n], k) => {
        c.fillStyle = cor;
        c.globalAlpha = al * e;
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const q = (i / (n - 1)) * 2 - 1,
            x = a.x + q * a.r * [1.62, 1.4, 1.2][k] * 0.94,
            l = ((a.r * 3.2) / n) * 1.5,
            alturas = H * alt * (1 - q * q * 0.62) * (0.72 + 0.28 * Math.sin(t * 8 + i * 2.1 + k));
          chama(c, x, by - q * q * a.r * 0.95, l, alturas, t, i * 1.7 + k);
          c.fill();
        }
        c.beginPath();
        c.arc(a.x, a.y, a.r * [1.62, 1.4, 1.2][k] * (0.96 + 0.04 * Math.sin(t * 9 + k)), 0, 7);
        c.fill();
      });
      foto(c, a);
      c.globalAlpha = e;
      for (let i = 0; i < 20; i++) {
        const k = (t * 0.55 + R(i)) % 1,
          x = a.x + (R(i, 2) - 0.5) * Math.min(w * 0.95, a.r * 9),
          y = by + a.r * 1.1 - k * h * 0.75,
          s = 4 + R(i, 4) * 9;
        c.save();
        c.globalAlpha = e * (1 - k);
        c.translate(x, y);
        c.rotate(k * 4 + i);
        c.fillStyle = "#7a4a33";
        c.beginPath();
        c.moveTo(-s, -s * 0.3);
        c.lineTo(-s * 0.2, -s * 0.8);
        c.lineTo(s, -s * 0.1);
        c.lineTo(s * 0.3, s * 0.7);
        c.lineTo(-s * 0.7, s * 0.5);
        c.fill();
        c.fillStyle = "#ffbe6b";
        c.beginPath();
        c.moveTo(-s, -s * 0.3);
        c.lineTo(-s * 0.2, -s * 0.8);
        c.lineTo(s, -s * 0.1);
        c.lineTo(0, -s * 0.1);
        c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
    },
    depois(c, w, h, t, a) {
      if (t < 0.8) {
        c.strokeStyle = "#ffd76a";
        c.lineCap = "round";
        for (let i = 0; i < 30; i++) {
          const k = P(t, R(i) * 0.35, 0.45 + R(i) * 0.33);
          if (k <= 0 || k >= 1) continue;
          const g = R(i, 2) * TAU,
            q = a.r * (1.1 + 4 * (1 - k * k));
          c.globalAlpha = k;
          c.lineWidth = 2.5;
          c.beginPath();
          c.moveTo(a.x + Math.cos(g) * q, a.y + Math.sin(g) * q);
          c.lineTo(a.x + Math.cos(g) * (q + a.r * 0.7 * k), a.y + Math.sin(g) * (q + a.r * 0.7 * k));
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      choque(c, a.x, a.y, t, 0.75, a.r * 6, "#ffe9a8", 18);
      choque(c, a.x, a.y, t, 0.85, a.r * 4.5, "#ffa21f", 10);
      choque(c, a.x, a.y, t, 1.6, a.r * 3.4, "#ffd76a", 6);
      choque(c, a.x, a.y, t, 2.3, a.r * 3.4, "#ffd76a", 6);
      faiscas(c, a.x, a.y, t, 0.75, 40, a.r * 5, "#ffd76a", 5, -0.4);
    },
  },
  impacto: {
    D: 2.2,
    pico: 0.62,
    g: [
      [0.3, 1.6],
      [0.85, 0.6],
    ],
    r: (t) => {
      const k = t < 0.3 ? -0.16 * io(P(t, 0, 0.28)) : 0.34 * Math.exp(-(t - 0.3) * 5) * Math.cos((t - 0.3) * 17);
      return [0, 0, 1 + k, t < 0.3 ? 0 : 0.1 * Math.exp(-(t - 0.3) * 4) * Math.sin((t - 0.3) * 22)];
    },
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.12, 2.2, 0.7),
        p = out(P(t, 0, 0.4)),
        D = Math.hypot(w, h);
      veu(c, w, h, "#fdf6e8", 0.9 * e);
      c.fillStyle = "#17110f";
      const n = 84;
      c.globalAlpha = e;
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const g = ((i + R(i) * 0.7) / n) * PI * 2,
          ab = 0.006 + R(i, 2) * 0.022,
          r0 = Math.max(a.r * 2.1, D * (0.5 - 0.26 * p) * (0.75 + R(i, 3) * 0.6) + Math.sin(t * 3 + i) * a.r * 0.1);
        c.moveTo(a.x + Math.cos(g) * r0, a.y + Math.sin(g) * r0);
        c.lineTo(a.x + Math.cos(g - ab) * D * 1.2, a.y + Math.sin(g - ab) * D * 1.2);
        c.lineTo(a.x + Math.cos(g + ab) * D * 1.2, a.y + Math.sin(g + ab) * D * 1.2);
        c.closePath();
      }
      c.fill();
      const est = (r: number, cor: string, b = 0) => {
        c.fillStyle = cor;
        c.beginPath();
        for (let i = 0; i < 32; i++) {
          const g = (i / 32) * PI * 2 + 0.1,
            q = i % 2 ? r * (0.72 - b) : r * (1 + R(i, 4) * 0.28);
          c.lineTo(a.x + Math.cos(g) * q, a.y + Math.sin(g) * q);
        }
        c.closePath();
        c.fill();
      };
      const z = p * (1 + 0.12 * Math.sin(P(t, 0.1, 0.7) * PI)) * a.r;
      est(z * 2.35, "#17110f");
      est(z * 2.1, "#ffd23f");
      est(z * 1.62, "#e8412f", 0.02);
      foto(c, a);
      c.save();
      c.globalAlpha = e * 0.55;
      c.fillStyle = "#17110f";
      c.beginPath();
      const s = Math.max(9, D / 90);
      for (let y = h; y > h * 0.55; y -= s)
        for (let x = ((Math.round((h - y) / s) % 2) * s) / 2; x < w * 0.5; x += s) {
          const q = cl(1 - Math.hypot(x, h - y) / (D * 0.36));
          if (q > 0.05) {
            c.moveTo(x + s * 0.45 * q, y);
            c.arc(x, y, s * 0.45 * q, 0, 7);
          }
        }
      c.fill();
      c.restore();
      c.globalAlpha = 1;
    },
    depois(c, w, h, t, a) {
      choque(c, a.x, a.y, t, 0.3, a.r * 6, "#17110f", 16);
      const d = t - 0.3;
      if (d > 0 && d < 1.3)
        for (let i = 0; i < 16; i++) {
          const g = (i / 16) * TAU + R(i, 31),
            q = a.r * 2 + a.r * 4 * (1 - Math.exp(-3 * d)),
            s = a.r * (0.08 + R(i, 32) * 0.14) * (1 - d / 1.3);
          c.save();
          c.translate(a.x + Math.cos(g) * q, a.y + Math.sin(g) * q + a.r * d * d * 1.6);
          c.rotate(i + d * 7);
          c.fillStyle = "#17110f";
          c.fillRect(-s * 1.25, -s * 1.25, s * 2.5, s * 2.5);
          c.fillStyle = i % 2 ? "#ffd23f" : "#e8412f";
          c.fillRect(-s, -s, s * 2, s * 2);
          c.restore();
        }
    },
  },
  clones: {
    D: 3.3,
    pico: 1.75,
    g: [[0.2, 0.7]],
    r: (t) => [0, -10 * Math.sin(PI * P(t, 0.1, 0.35)), 1 + 0.16 * Math.exp(-Math.max(0, t - 0.2) * 7) * Number(t > 0.2), 0],
    f(c, w, h, t, a) {
      veu(c, w, h, "#1b1420", 0.5 * env(t, 0.1, 0.5, 3.3, 0.6));
      const n = w < 600 ? 7 : 9;
      for (let i = 0; i < n; i++) {
        const x = w * LUG[i][0],
          y = h * LUG[i][1],
          r = a.r * (0.62 + R(i, 2) * 0.42),
          t0 = 0.38 + i * 0.11,
          t1 = 2.15 + R(i, 5) * 0.6,
          b = t - t0;
        if (t > t0 + 0.05 && t < t1) {
          const m = mola(P(t, t0 + 0.05, t0 + 0.6)),
            q = Math.sin(b * 7 + i);
          retrato(c, a.foto, x + Math.sin(b * 3 + i) * 4, y - Math.abs(q) * r * 0.14, r, (R(i, 7) - 0.5) * 0.5 + q * 0.09, m * (1 - 0.04 * q), m * (1 + 0.05 * q));
        }
        fumaca(c, x, y, r * 1.35, P(t, t0, t0 + 0.65), i);
        fumaca(c, x, y, r * 1.2, P(t, t1 - 0.03, t1 + 0.6), i + 4);
      }
      fumaca(c, a.x, a.y, a.r * 1.7, P(t, 0.16, 0.95), 20);
    },
  },
  dragao: {
    D: 3.8,
    pico: 1.95,
    g: [
      [1.05, 0.6],
      [2.35, 0.8],
    ],
    r: (t) => [Math.sin(t * 2.4) * 5 * env(t, 1, 1.4, 2.8, 0.5), 0, 1 + 0.07 * env(t, 1, 1.3, 2.9, 0.5), Math.sin(t * 2.4) * 0.07 * env(t, 1, 1.4, 2.8, 0.5)],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.4, 3.8, 0.8),
        rx = Math.min(a.r * 2.35, w * 0.4),
        ry = a.r * 0.95;
      veu(c, w, h, "#1a0603", 0.62 * e);
      luz(c, a.x, a.y, a.r * 4.5, "#ff7a1a", 0.4 * env(t, 0.7, 1.4, 3.3, 0.8));
      const G0 = PI * 0.78,
        G1 = G0 - TAU * 1.42,
        ini = [a.x + Math.cos(G0) * rx, a.y + Math.sin(G0) * ry],
        fim = [a.x + Math.cos(G1) * rx, a.y + Math.sin(G1) * ry];
      const tg = (g: number, v: number) => [Math.sin(g) * rx * v, -Math.cos(g) * ry * v],
        cub = (p: number[][], q: number) => [0, 1].map((i) => (1 - q) ** 3 * p[0][i] + 3 * q * (1 - q) ** 2 * p[1][i] + 3 * q * q * (1 - q) * p[2][i] + q ** 3 * p[3][i]),
        d0 = tg(G0, 0.95),
        d1 = tg(G1, 1.5),
        sobe = 0.45 * a.r * 0.5;
      const ent = [[-w * 0.25, h * 1.1], [w * 0.1, h * 0.95], [ini[0] - d0[0] * 1.3, ini[1] - d0[1] * 1.6], ini],
        sai = [
          [fim[0], fim[1] - sobe],
          [fim[0] + d1[0], fim[1] - sobe + d1[1]],
          [w * 0.78, -h * 0.02],
          [w * 1.12, -h * 0.45],
        ];
      const pt = (k: number) => {
        if (k < 0.3) {
          const q = k / 0.3,
            p = cub(ent, q),
            o = Math.sin(q * 9 - t * 5) * 16 * (1 - q) * q * 2;
          return [p[0] + o * 0.6, p[1] + o, 1];
        }
        if (k < 0.75) {
          const g = mist(G0, G1, (k - 0.3) / 0.45);
          return [a.x + Math.cos(g) * rx, a.y + Math.sin(g) * ry - (k - 0.3) * a.r * 0.5, Math.sin(g) >= 0 ? 1 : -1];
        }
        const p = cub(sai, (k - 0.75) / 0.25);
        return [p[0], p[1], -1];
      };
      const k0 = P(t, 0.05, 3.35) * 1.5,
        L = a.r * 0.33;
      dragao(c, pt, k0, 0.44, L, t, -1);
      foto(c, a);
      dragao(c, pt, k0, 0.44, L, t, 1);
      c.fillStyle = "#ffc04a";
      for (let i = 0; i < 34; i++) {
        const k = (t * 0.7 + R(i)) % 1;
        c.globalAlpha = e * (1 - k);
        c.beginPath();
        c.arc(w * R(i, 2) + Math.sin(k * 6 + i) * 14, h * (1.02 - k * 0.9 * (0.5 + R(i, 3) * 0.5)), 1.2 + R(i, 4) * 2.4, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
  },
  sombras: {
    D: 3.9,
    pico: 2.2,
    g: [
      [0.35, 0.4],
      [1.65, 1.2],
    ],
    r: (t) => [0, -6 * env(t, 1.6, 1.9, 3.6, 0.5), 1 + 0.09 * env(t, 1.6, 1.72, 3.6, 0.5), 0],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.5, 3.9, 0.8);
      veu(c, w, h, "#080312", 0.78 * e);
      const g = c.createLinearGradient(0, h, 0, h * 0.25);
      g.addColorStop(0, "#7a35ff");
      g.addColorStop(1, "#7a35ff00");
      c.globalAlpha = e * (0.4 + 0.35 * env(t, 1.6, 1.75, 3.6, 0.6));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      luz(c, a.x, a.y, a.r * 3.4, "#a45cff", 0.75 * env(t, 1.6, 1.8, 3.7, 0.6));
      foto(c, a);
      const s = Math.min(h * 0.075, w * 0.062),
        desce = io(P(t, 3.05, 3.8)),
        olho = P(t, 1.65, 1.75) * (1 - P(t, 3.1, 3.6));
      for (const [n, m, y0, cor, sem] of [
        [w < 600 ? 6 : 10, 0.72, 0.93, "#3a1c66", 3],
        [w < 600 ? 5 : 7, 1.08, 1.03, "#0d0617", 11],
      ] as const)
        for (let i = 0; i < n; i++) {
          const x = w * ((i + 0.5 + (R(i, sem) - 0.5) * 0.35) / n),
            q = mola(P(t, 0.35 + R(i, sem + 1) * 0.5, 1.35 + R(i, sem + 1) * 0.4)),
            z = s * m * (0.88 + R(i, sem + 2) * 0.28),
            y = h * y0 + (1 - q) * z * 6.5 + desce * z * 7;
          c.globalAlpha = 1;
          soldado(c, x + Math.sin(t * 1.8 + i) * 1.5, y, z, Math.floor(R(i, sem + 3) * 3), cor, olho, t, i);
        }
      for (let i = 0; i < 26; i++) {
        const l = s * (0.7 + R(i, 3) * 1.1),
          b = 0.55 + 0.45 * Math.sin(t * 4 + i * 2);
        c.globalAlpha = e * 0.5;
        c.fillStyle = i % 3 ? "#8d4dff" : "#c79bff";
        chama(c, (w * (i + 0.5)) / 26, h + 4, l, s * (1.2 + R(i, 2) * 2.2) * b * P(t, 0.1, 0.7), t * 0.7, i);
        c.fill();
      }
      for (let i = 0; i < 34; i++) {
        const k = (t * 0.5 + R(i)) % 1;
        c.globalAlpha = e * (1 - k) * 0.9;
        c.fillStyle = "#c79bff";
        c.beginPath();
        c.arc(w * R(i, 2) + Math.sin(k * 6 + i) * 12, h - k * h * 0.7, 1 + R(i, 4) * 2.2, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      choque(c, a.x, a.y, t, 1.65, Math.max(w, h) * 0.7, "#b88aff", 12);
    },
  },
  gigante: {
    D: 3.5,
    pico: 1.2,
    g: [
      [0.42, 1.6],
      [0.82, 1.4],
      [1.5, 0.7],
      [1.9, 0.7],
    ],
    r: (t) => [Math.sin(t * 48) * 2.4 * env(t, 0.42, 0.5, 2.4, 0.4), 10 * env(t, 0.42, 0.55, 2.5, 0.5), 1 - 0.06 * env(t, 0.42, 0.55, 2.5, 0.5), 0],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.25, 3.5, 0.8);
      veu(c, w, h, "#1c0f0b", 0.6 * e);
      const l = Math.min(w * 0.1, h * 0.13),
        sai = io(P(t, 2.45, 2.95)),
        ap = env(t, 1.35, 1.5, 2.4, 0.3);
      c.strokeStyle = "#ffdcb8";
      if (t > 0.42 && t < 2.9) {
        c.globalAlpha = (1 - sai) * 0.85;
        trincas(c, w * 0.2, l * 1.3, l * 3.6, out(P(t, 0.42, 0.6)), 3, "#ffe6cc");
        if (t > 0.82) trincas(c, w * 0.8, l * 1.3, l * 3.6, out(P(t, 0.82, 1)), 8, "#ffe6cc");
        c.globalAlpha = 1;
      }
      [
        [0.2, 0.12, 1, 0],
        [0.8, 0.52, -1, 0.14],
      ].forEach(([x, q, esp, at]) => {
        const k = P(t, q, q + 0.3),
          p = k <= 0 ? -2.4 : mist(-2.4, 1, k ** 2.2) + (k >= 1 ? 0.09 * Math.exp(-(t - q - 0.3) * 7) * Math.cos((t - q - 0.3) * 30) : 0);
        const s = io(P(t, 2.45 + at, 2.85 + at));
        dedos(c, w * x, mist(-l * 3.2, 0, cl((p + 2.4) / 3.4)) - s * l * 3.4 + ap * l * 0.16, l, 1 + ap * 0.06, esp, ap);
      });
      for (let i = 0; i < 34; i++) {
        const q = i % 2 ? 0.82 : 0.42,
          d = t - q - R(i) * 0.15;
        if (d < 0 || d > 1.5) continue;
        const x = w * (i % 2 ? 0.8 : 0.2) + (R(i, 2) - 0.5) * l * 5 + (R(i, 3) - 0.5) * w * 0.18 * d,
          y = l * (1 + R(i, 4)) + h * 0.95 * d * d * (0.6 + R(i, 7) * 0.5),
          s = 3 + R(i, 5) * l * 0.17;
        c.save();
        c.translate(x, y);
        c.rotate(d * 6 * (R(i, 6) - 0.5) + i);
        c.fillStyle = "#6b5547";
        c.beginPath();
        c.moveTo(-s, -s * 0.4);
        c.lineTo(0, -s);
        c.lineTo(s, -s * 0.1);
        c.lineTo(s * 0.4, s * 0.8);
        c.lineTo(-s * 0.7, s * 0.6);
        c.fill();
        c.fillStyle = "#c5a88f";
        c.beginPath();
        c.moveTo(-s, -s * 0.4);
        c.lineTo(0, -s);
        c.lineTo(s, -s * 0.1);
        c.lineTo(0, 0);
        c.fill();
        c.restore();
      }
      const v = env(t, 1.1, 1.9, 3.5, 0.9);
      for (let i = 0; i < 30; i++) {
        const k = (t * 0.38 + R(i)) % 1,
          r = Math.min(w, h) * (0.07 + R(i, 3) * 0.13) * (0.5 + k);
        luz(
          c,
          w * (i % 2 ? R(i, 2) * 0.34 : 1 - R(i, 2) * 0.34) + (i % 2 ? 1 : -1) * k * w * 0.13,
          h * (1.1 - k * 1.05),
          r * 1.9,
          "#fff3e6",
          v * Math.sin(k * PI) * 0.42,
        );
      }
      c.globalAlpha = 1;
    },
  },
};
