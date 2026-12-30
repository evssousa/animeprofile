// Cenas de visita de aventura. Cada chave está em CENAS (app/lib/visual-registro.ts) e em cosmetic_items.value.
import type { Cena } from "./base";
import { PI, TAU, cl, P, out, io, R, mist, mola, env, veu, foto, luz, faiscas, choque, brilhinho, trincas } from "./base";
import { teia, corvo, onda, bola, cometa, espirito, folhagem, moeda, gema, coroa, mira } from "./pecas";

export const AVENTURA: Record<string, Cena> = {
  teia: {
    D: 3.6,
    pico: 2.2,
    g: [
      [0.3, 0.4],
      [0.46, 0.4],
      [0.62, 0.7],
    ],
    r: (t) => {
      const k = env(t, 0.3, 0.7, 2.9, 0.25),
        v = Math.exp(-Math.max(0, t - 2.95) * 7) * Number(t > 2.95);
      return [k * 7 + Math.sin((t - 2.95) * 34) * 8 * v, -k * 6, 1, k * 0.07];
    },
    f(c, w, h, t, a) {
      const e = 1 - io(P(t, 3.25, 3.6)),
        bal = 1 + 0.05 * Math.sin((t - 0.7) * 15) * Math.exp(-Math.max(0, t - 0.7) * 2.2) * Number(t > 0.7),
        m = Math.max(w, h * 0.9) * bal * (1 - 0.72 * io(P(t, 2.95, 3.5)));
      veu(c, w, h, "#0b0a12", 0.58 * env(t, 0, 0.4, 3.6, 0.7));
      c.globalAlpha = e;
      c.strokeStyle = "#f4f6ff";
      teia(c, w * 1.01, -h * 0.02, m * 0.72, PI * 0.49, PI * 1.02, 9, 9, P(t, 0.25, 1.9), 1.6);
      c.strokeStyle = "#cfd6ee";
      teia(c, -w * 0.01, h * 1.02, m * 0.44, -PI * 0.52, PI * 0.02, 7, 7, P(t, 0.8, 2.2), 1.4);
      c.strokeStyle = "#fff";
      [
        [0, 0.2, 0.9, 0.62],
        [1, 0.42, 0.16, 0.9],
        [0.1, 0, 0.74, 0.98],
      ].forEach(([x, y, X, Y], i) => {
        const q = out(P(t, i * 0.16, 0.35 + i * 0.16)) * (1 - io(P(t, 2.9, 3.15)));
        if (q <= 0) return;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(w * x, h * y);
        c.quadraticCurveTo(w * (x + (X - x) * q * 0.5), h * (y + (Y - y) * q * 0.5) + h * 0.05 * P(t, 0.5, 1.2), w * (x + (X - x) * q), h * (y + (Y - y) * q));
        c.stroke();
      });
      c.fillStyle = "#fff";
      for (let i = 0; i < 16; i++) {
        const g = PI * (0.52 + R(i) * 0.46),
          r = m * 0.72 * (0.2 + R(i, 2) * 0.7),
          z = P(t, 1.4 + R(i, 4) * 0.6, 1.9 + R(i, 4) * 0.6);
        c.globalAlpha = e * z * (0.6 + 0.4 * Math.sin(t * 6 + i));
        c.beginPath();
        c.arc(w + Math.cos(g) * r, Math.sin(g) * r, 1.8 + R(i, 6) * 2, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
  },
  onda: {
    D: 3.6,
    pico: 1.75,
    g: [[1.25, 0.9]],
    r: (t) => {
      const k = env(t, 0.8, 1.3, 3.4, 0.6);
      return [Math.sin(t * 3.2) * 12 * k, Math.sin(t * 4.4) * 9 * k - 6 * k, 1, Math.sin(t * 3.2) * 0.16 * k];
    },
    f(c, w, h, t, a) {
      const s = io(P(t, 0, 1.3)) * (1 - io(P(t, 2.5, 3.6))),
        B = h + h * 0.75 * (1 - s),
        m = Math.max(w * 0.9, h * 0.75);
      veu(c, w, h, "#06182c", 0.5 * env(t, 0, 0.6, 3.6, 0.9));
      onda(c, w * (0.75 - t * 0.05) - m * 0.2, B + h * 0.02, m * 0.75, h * 0.62, "#5c93bd", "#f3efe0", "#c8deea");
      onda(c, -w * 0.32 + t * w * 0.12, B + h * 0.03, m, h * 0.8, "#1f5688", "#fbf7ea", "#9cc3dd");
      onda(c, w * (0.36 + t * 0.035), B + h * 0.04, m * 0.72, h * 0.46, "#123a63", "#ffffff", "#5f9bc6");
      c.fillStyle = "#fff";
      for (let i = 0; i < 30; i++) {
        const k = (t * 0.6 + R(i)) % 1;
        c.globalAlpha = s * (1 - k);
        c.beginPath();
        c.arc(w * (R(i, 2) + k * 0.1), B - h * (0.35 + R(i, 3) * 0.4) - Math.sin(k * PI) * h * 0.12 + k * h * 0.1, 2 + R(i, 5) * 3.5, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
    depois(c, w, h, t, a) {
      for (let i = 0; i < 46; i++) {
        const d = t - 1.2 - R(i) * 0.3,
          v = 0.75 + R(i, 8) * 0.5;
        if (d <= 0 || d > v) continue;
        const x = w * (0.15 + R(i, 2) * 0.8) + (R(i, 3) - 0.4) * w * 0.4 * d,
          y = h * (0.42 + R(i, 6) * 0.2) - h * (0.5 + R(i, 4) * 0.7) * d + h * 1.15 * d * d,
          s = 2 + R(i, 5) * 6;
        c.globalAlpha = 1 - d / v;
        c.fillStyle = i % 3 ? "#fbf7ea" : "#9cc3dd";
        c.beginPath();
        c.ellipse(x, y, s * 0.7, s * 1.25, (R(i, 3) - 0.4) * 1.5, 0, 7);
        c.fill();
      }
      const e = P(t, 2.7, 3.6);
      c.fillStyle = "#bfe0f2";
      if (e > 0)
        for (let i = 0; i < 18; i++) {
          const k = P(e, R(i) * 0.4, 0.6 + R(i) * 0.4);
          if (k <= 0 || k >= 1) continue;
          c.globalAlpha = (1 - k) * 0.8;
          c.beginPath();
          c.ellipse(w * R(i, 2), h * (0.05 + R(i, 3) * 0.4) + k * k * h * 0.5, 2, 5 + k * 9, 0, 0, 7);
          c.fill();
        }
      c.globalAlpha = 1;
    },
  },
  corvos: {
    D: 3.5,
    pico: 1.55,
    g: [[0.55, 0.4]],
    r: (t) => [0, 0, 1, Math.sin(t * 3) * 0.03 * env(t, 0.5, 1, 3, 0.6)],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.6, 3.5, 0.8);
      veu(c, w, h, "#3b0610", 0.74 * e);
      const r = Math.min(a.r * 3, w * 0.42, h * 0.4) * (0.35 + 0.65 * mola(P(t, 0.05, 0.75)));
      c.globalAlpha = e;
      const g = c.createRadialGradient(a.x - r * 0.3, a.y - r * 0.3, r * 0.1, a.x, a.y, r);
      g.addColorStop(0, "#ff7a55");
      g.addColorStop(1, "#c21f2c");
      c.fillStyle = g;
      c.beginPath();
      c.arc(a.x, a.y, r, 0, 7);
      c.fill();
      c.globalAlpha = e * 0.18;
      c.fillStyle = "#5e0a18";
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.arc(a.x + (R(i) - 0.5) * r * 1.2, a.y + (R(i, 2) - 0.5) * r * 1.2, r * (0.07 + R(i, 4) * 0.12), 0, 7);
        c.fill();
      }
      foto(c, a);
      c.globalAlpha = 1;
      for (let i = 0; i < 22; i++) {
        const k = P(t, 0.25 + R(i) * 1.25, 1.75 + R(i) * 1.45);
        if (k <= 0 || k >= 1) continue;
        const x = -w * 0.12 + k * w * 1.3,
          y = h * (0.98 - R(i, 2) * 0.75) - k * h * (0.25 + R(i, 3) * 0.35) + Math.sin(k * 5 + i) * h * 0.03,
          s = (Math.min(w, h) / 520 + 0.35) * (0.6 + R(i, 5) * 1.25);
        c.fillStyle = "#0a0508";
        corvo(c, x, y, s, Math.sin(t * 13 + i * 2), -0.35 + 0.1 * Math.sin(k * 4 + i));
      }
      for (let i = 0; i < 12; i++) {
        const k = P(t, 1 + R(i, 7) * 0.8, 2.7 + R(i, 7) * 0.8);
        if (k <= 0 || k >= 1) continue;
        const s = 9 + R(i, 4) * 9;
        c.save();
        c.globalAlpha = Math.min(1, (1 - k) * 3);
        c.translate(w * R(i, 2) + Math.sin(k * 7 + i) * 22, h * (0.1 + R(i, 3) * 0.5) + k * h * 0.4);
        c.rotate(Math.sin(k * 7 + i) * 0.8 + i);
        c.fillStyle = "#0a0508";
        c.beginPath();
        c.moveTo(-s, 0);
        c.quadraticCurveTo(0, -s * 0.55, s, 0);
        c.quadraticCurveTo(0, s * 0.4, -s, 0);
        c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
    },
    depois(c, w, h, t, a) {
      for (let i = 0; i < 16; i++) {
        const k = P(t, 0.5 + R(i, 40) * 0.35, 1.7 + R(i, 41) * 0.6);
        if (k <= 0 || k >= 1) continue;
        const g = -PI * (0.02 + R(i, 42) * 0.96),
          q = a.r * 0.9 + out(k) * Math.max(w, h) * 0.75,
          s = (0.35 + k * 1.5) * (Math.min(w, h) / 520 + 0.3);
        c.save();
        c.translate(a.x + Math.cos(g) * q, a.y + Math.sin(g) * q * 0.8);
        if (Math.cos(g) < 0) c.scale(-1, 1);
        c.fillStyle = "#0a0508";
        corvo(c, 0, 0, s, Math.sin(t * 16 + i * 2), -0.45);
        c.restore();
      }
      const k = P(t, 1.75, 2.65);
      if (k > 0 && k < 1) {
        c.save();
        c.translate(mist(w * 1.25, -w * 0.3, k), h * (0.62 - 0.25 * Math.sin(k * PI)));
        c.scale(-1, 1);
        c.fillStyle = "#0a0508";
        corvo(c, 0, 0, Math.min(w, h) / 95, Math.sin(t * 10), -0.12);
        c.restore();
      }
    },
  },
  saque: {
    D: 3,
    pico: 0.98,
    g: [[0.82, 1.8]],
    r: (t) => [
      0,
      t > 0.82 ? -22 * Math.abs(Math.sin((t - 0.82) * 7)) * Math.exp(-(t - 0.82) * 2.6) : 0,
      1,
      t > 0.82 ? 0.16 * Math.sin((t - 0.82) * 13) * Math.exp(-(t - 0.82) * 3) : 0,
    ],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.2, 3, 0.7),
        X = w * 0.5,
        Y = h * 0.56,
        B = Math.min(w, h) * 0.27,
        D = Math.hypot(w, h);
      veu(c, w, h, "#10182b", 0.55 * e);
      const v = P(t, 0.05, 0.82),
        al = env(t, 0.05, 0.25, 0.95, 0.13);
      if (al > 0) {
        c.fillStyle = "#fff";
        c.globalAlpha = al * 0.55;
        c.beginPath();
        for (let i = 0; i < 60; i++) {
          const g = ((i + R(i)) / 60) * TAU,
            k = (t * 2.6 + R(i, 2)) % 1,
            q = D * (0.22 + k * 0.5),
            l = D * (0.08 + 0.16 * R(i, 3));
          c.moveTo(X + Math.cos(g) * q, Y + Math.sin(g) * q);
          c.lineTo(X + Math.cos(g - 0.006) * (q + l), Y + Math.sin(g - 0.006) * (q + l));
          c.lineTo(X + Math.cos(g + 0.006) * (q + l), Y + Math.sin(g + 0.006) * (q + l));
        }
        c.fill();
        c.globalAlpha = 1;
      }
      const pos = (k: number) => [mist(w * 0.86, X, k) + Math.sin(k * PI) * w * 0.08, mist(h * 0.08, Y, k) - Math.sin(k * PI) * h * 0.1, B * (0.07 + 0.93 * k ** 3)];
      const tr = t < 0.82 ? 1 : Math.max(0, 1 - (t - 0.82) * 7);
      if (tr > 0)
        for (let i = 9; i > 0; i--) {
          const [x, y, r] = pos(cl(v - i * 0.03));
          c.globalAlpha = tr * 0.12 * (1 - i / 11);
          c.fillStyle = "#ffd35c";
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fill();
        }
      c.globalAlpha = 1;
      const p = P(t, 0.82, 0.95);
      if (p > 0) {
        c.globalAlpha = e * (1 - P(t, 2.2, 2.5));
        trincas(c, X, Y, D * 0.44, out(p), 2, "#eaf4ff");
        c.globalAlpha = 1;
      }
      if (t <= 0.82) {
        const [x, y, r] = pos(v);
        bola(c, x, y, r, t * 15);
      } else {
        const d = t - 0.82,
          sq = Math.exp(-d * 7) * Math.cos(d * 20),
          y = Y - h * 0.22 * d + h * 1.1 * d * d,
          r = B * (1 - 0.22 * Math.min(1, d));
        if (y - r < h) bola(c, X + w * 0.05 * d, y, r, 12.3 + d * 3, 1 + 0.24 * sq, 1 - 0.2 * sq);
      }
      choque(c, X, Y, t, 0.82, D * 0.5, "#fff", 16);
      faiscas(c, X, Y, t, 0.82, 34, D * 0.4, "#fff", 4, 1);
      const q = t - 2.1;
      if (q > 0)
        for (let i = 0; i < 34; i++) {
          const x = X + (R(i, 2) - 0.5) * D * 0.62,
            y = Y + (R(i, 3) - 0.5) * D * 0.5 + q * q * h * 1.5 * (0.6 + R(i, 4) * 0.8),
            s = 6 + R(i, 5) * 15;
          c.save();
          c.globalAlpha = Math.max(0, 1 - q / 0.9) * 0.85;
          c.translate(x, y);
          c.rotate(i + q * (R(i, 6) - 0.5) * 9);
          c.fillStyle = i % 2 ? "#eaf4ff" : "#a9c8e6";
          c.beginPath();
          c.moveTo(0, -s);
          c.lineTo(s * 0.7, s * 0.5);
          c.lineTo(-s * 0.5, s * 0.4);
          c.fill();
          c.restore();
        }
      c.globalAlpha = 1;
    },
  },
  cometa: {
    D: 4.2,
    pico: 1.75,
    g: [[2.15, 0.5]],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.7, 4.2, 1),
        g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0d1147");
      g.addColorStop(0.5, "#4b2b7d");
      g.addColorStop(0.8, "#c9527e");
      g.addColorStop(1, "#ff9d5c");
      c.globalAlpha = 0.86 * e;
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#fff";
      for (let i = 0; i < 70; i++) {
        const y = R(i, 2) ** 1.5 * h * 0.8;
        c.globalAlpha = e * (0.35 + 0.55 * Math.abs(Math.sin(t * 1.7 + i))) * P(t, R(i) * 0.8, 0.5 + R(i) * 0.8);
        R(i, 5) > 0.85 ? brilhinho(c, w * R(i, 3), y, 6) : (c.beginPath(), c.arc(w * R(i, 3), y, 0.7 + R(i, 4) * 1.3, 0, 7), c.fill());
      }
      c.globalAlpha = 1;
      const L = Math.max(w, h) * 0.62,
        l = Math.min(w, h) * 0.017 + 3,
        pos = (k: number) => [mist(w * 1.08, -w * 0.02, k), mist(-h * 0.04, h * 0.52, k ** 1.25)],
        ang = (k: number) => {
          const p = pos(k),
            q = pos(k + 0.01);
          return Math.atan2(q[1] - p[1], q[0] - p[0]);
        },
        k = P(t, 0.45, 3.1) * 0.98;
      for (let i = 0; i < 6; i++) {
        const m = P(t, 0.5 + i * 0.5, 1 + i * 0.5);
        if (m > 0 && m < 1) {
          const x = w * (0.2 + R(i, 11) * 0.8) - m * w * 0.22,
            y = h * R(i, 12) * 0.35 + m * h * 0.13;
          c.strokeStyle = "#fff";
          c.globalAlpha = Math.sin(m * PI) * 0.8;
          c.lineWidth = 1.4;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + w * 0.07, y - h * 0.041);
          c.stroke();
        }
      }
      if (k > 0) {
        const [x, y] = pos(k),
          f = 1 - P(t, 3, 3.7);
        cometa(c, x, y, ang(k), L * (0.45 + 0.55 * P(t, 0.45, 1.3)), l * (t > 2.15 ? 0.75 : 1), t, f);
      }
      if (t > 2.15) {
        const d = t - 2.15,
          k0 = pos(P(2.15, 0.45, 3.1) * 0.98);
        for (let i = 0; i < 7; i++) {
          const q = P(d, 0, 1.1 + R(i, 14) * 0.7);
          if (q >= 1) continue;
          const g = PI * 0.86 - i * 0.13 + (R(i, 13) - 0.5) * 0.1,
            v = w * (0.42 + R(i, 15) * 0.3),
            x = k0[0] + Math.cos(g) * v * q,
            y = k0[1] + Math.sin(g) * v * q + h * 0.12 * q * q;
          cometa(c, x, y, g + q * -0.1, L * 0.3 * (1 - q * 0.4), l * 0.36, t + i, (1 - q) * 0.95);
        }
        faiscas(c, k0[0], k0[1], t, 2.15, 26, a.r * 2.6, "#ffe1f5", 6, 0.6);
        choque(c, k0[0], k0[1], t, 2.15, a.r * 3, "#fff", 7);
      }
      foto(c, a);
    },
  },
  bosque: {
    D: 4.3,
    pico: 2.05,
    r: (t) => [0, 0, 1, 0.06 * Math.sin(t * 6) * env(t, 1.4, 1.7, 3.2, 0.4)],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.6, 4.3, 0.9),
        z = 1 - io(P(t, 3.4, 4.1)),
        s = Math.min(w * 0.062, h * 0.07),
        u = h + (1 - z) * h * 0.45;
      veu(c, w, h, "#0b2417", 0.66 * e);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(w * (0.12 + i * 0.27), -10);
        c.rotate(0.24 - i * 0.07);
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#e4ffb5");
        g.addColorStop(1, "#e4ffb500");
        c.globalAlpha = 0.16 * e * (0.7 + 0.3 * Math.sin(t * 1.4 + i));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-10, 0);
        c.lineTo(20, 0);
        c.lineTo(90, h * 1.1);
        c.lineTo(-70, h * 1.1);
        c.fill();
        c.restore();
      }
      const cab = (i: number) => {
        const q = Math.floor(t * 3.2 + i * 0.5) % 4;
        const f = (t * 3.2 + i * 0.5) % 1,
          al = [0, 0.42, 0, -0.42],
          de = al[(q + 3) % 4],
          pa = al[q];
        return mist(de, pa, out(cl(f * 3.5)));
      };
      const sob = (i: number) => mola(P(t, 1.05 + i * 0.2, 1.75 + i * 0.2));
      const m1 = sob(0) * z,
        m2 = sob(1.4) * z;
      c.globalAlpha = 1;
      if (m1 > 0) espirito(c, a.x - a.r * (0.55 + 0.42 * m1), a.y - a.r * (0.45 + 0.42 * m1), s * 0.95, cab(0) - 0.35, t % 1.9 > 1.78, 0);
      if (m2 > 0) espirito(c, a.x + a.r * (0.6 + 0.42 * m2), a.y - a.r * (0.3 + 0.3 * m2), s * 0.8, cab(1) + 0.4, t % 2.3 > 2.2, 1);
      foto(c, a);
      folhagem(c, w, u, h * 0.34, P(t, 0.15, 1.4), "#17492d", 3, w < 600 ? 9 : 15);
      const n = w < 600 ? 4 : 7;
      for (let i = 0; i < n; i++) {
        const k = mola(P(t, 0.8 + R(i, 9) * 0.8, 1.5 + R(i, 9) * 0.8));
        if (k > 0)
          espirito(
            c,
            (w * (i + 0.5 + (R(i, 5) - 0.5) * 0.4)) / n,
            u + s * 2.6 - k * s * (3.3 + R(i, 6) * 1.1),
            s * (0.9 + R(i, 7) * 0.4),
            cab(i * 0.7),
            (t + i * 0.4) % 2.1 > 1.98,
            i,
          );
      }
      folhagem(c, w, u, h * 0.2, P(t, 0.3, 1.6), "#2c7a45", 13, w < 600 ? 10 : 18);
      for (let i = 0; i < 30; i++) {
        const x = w * R(i, 2) + Math.sin(t * 1.1 + i) * 26,
          y = h * (0.15 + R(i, 3) * 0.8) - ((t * 0.06 + R(i)) % 1) * h * 0.25,
          b = e * (0.4 + 0.6 * Math.sin(t * 2.6 + i * 1.7) ** 2);
        luz(c, x, y, 10, "#e8ff8a", b * 0.7);
        c.globalAlpha = b;
        c.fillStyle = "#fbffe0";
        c.beginPath();
        c.arc(x, y, 1.7, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
  },
  alvo: {
    D: 3.4,
    pico: 1.75,
    g: [[1.4, 1]],
    r: (t) => [0, 0, 1 + 0.12 * Math.exp(-Math.max(0, t - 1.4) * 6) * Number(t > 1.4), 0],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.25, 3.4, 0.5),
        ok = t >= 1.4,
        cor = ok ? "#ff5a4d" : "#5dffb0",
        u = Math.min(w, h) / 500 + 0.4;
      veu(c, w, h, ok ? "#1c0406" : "#021a10", 0.6 * e);
      c.globalAlpha = e;
      const s = Math.max(20, Math.min(w, h) / 13);
      c.strokeStyle = cor;
      c.lineWidth = 1;
      const onda1 = ok ? (t - 1.4) * Math.max(w, h) * 1.1 : P(t, 0, 1) * Math.max(w, h);
      for (let y = 0, j = 0; y < h + s; y += s * 1.5, j++)
        for (let x = (j % 2) * s * 0.866; x < w + s; x += s * 1.732) {
          const d = Math.hypot(x - a.x, y - a.y),
            f = Math.exp(-(((d - onda1) / (s * 2.6)) ** 2));
          if (f < 0.06 && R(x, y) < 0.97) continue;
          c.globalAlpha = e * (f * 0.8 + 0.05);
          c.beginPath();
          for (let i = 0; i < 6; i++) {
            const g = (i * PI) / 3 + PI / 6;
            c.lineTo(x + Math.cos(g) * s * 0.92, y + Math.sin(g) * s * 0.92);
          }
          c.closePath();
          c.stroke();
        }
      c.globalAlpha = e;
      const pts = [
          [0.18, 0.25],
          [0.8, 0.62],
          [0.32, 0.8],
          [a.x / w, a.y / h],
        ],
        q = cl(t / 1.25) * 3,
        i = Math.min(2, Math.floor(q)),
        k = q >= 3 ? 1 : io(cl((q - i) * 1.7)),
        X = w * mist(pts[i][0], pts[i + 1][0], k),
        Y = h * mist(pts[i][1], pts[i + 1][1], k),
        r = a.r * (ok ? 1.55 - 0.16 * Math.exp(-(t - 1.4) * 5) * Math.cos((t - 1.4) * 22) : mist(2.3, 1.9, P(t, 0.9, 1.35))),
        g = ok ? (PI / 4) * 0 + 0.32 : t * 2.6;
      mira(c, X, Y, r, g, cor, 4 * u, 4, 0.62);
      mira(c, X, Y, r * 1.2, -g * 1.4, cor, 1.6 * u, 3, 0.8);
      if (ok) mira(c, X, Y, r * mist(2.6, 1.42, mola(P(t, 1.4, 1.9))), t * 0.7, cor, 7 * u, 12, 0.25);
      c.lineWidth = 1.5 * u;
      c.beginPath();
      c.moveTo(0, Y);
      c.lineTo(X - r * 1.35, Y);
      c.moveTo(X + r * 1.35, Y);
      c.lineTo(w, Y);
      c.moveTo(X, 0);
      c.lineTo(X, Y - r * 1.35);
      c.moveTo(X, Y + r * 1.35);
      c.lineTo(X, h);
      c.globalAlpha = e * 0.55;
      c.stroke();
      c.globalAlpha = e;
      const b = r * 1.62,
        l = b * 0.32;
      c.lineWidth = 3.4 * u;
      c.beginPath();
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        c.moveTo(X + x * b, Y + y * (b - l));
        c.lineTo(X + x * b, Y + y * b);
        c.lineTo(X + x * (b - l), Y + y * b);
      }
      c.stroke();
      c.fillStyle = cor;
      const m = 14;
      for (let j = 0; j < 12; j++) {
        const v = 0.25 + 0.75 * Math.abs(Math.sin(t * 3 + j * 1.3));
        c.globalAlpha = e * 0.8;
        c.fillRect(m, h * 0.3 + j * 9 * u, (12 + 44 * v) * u, 4 * u);
        c.fillRect(w - m - (12 + 44 * Math.abs(Math.cos(t * 2.4 + j))) * u, h * 0.3 + j * 9 * u, (12 + 44 * Math.abs(Math.cos(t * 2.4 + j))) * u, 4 * u);
      }
      c.globalAlpha = e;
      c.font = `800 ${17 * u}px Outfit,sans-serif`;
      c.textAlign = "center";
      const tx = ok ? "ALVO TRAVADO" : "PROCURANDO",
        tw = c.measureText(tx).width / 2 + 12 * u,
        ty = Math.min(h - 20 * u, Y + b + 24 * u);
      c.fillRect(X - tw, ty - 15 * u, tw * 2, 25 * u);
      c.fillStyle = "#0a0506";
      c.fillText(tx, X, ty + 4 * u);
      if (ok) foto(c, a);
      c.globalAlpha = 1;
      choque(c, a.x, a.y, t, 1.4, a.r * 4.5, "#ff8a7d", 9);
    },
  },
  tesouro: {
    D: 4.2,
    pico: 2.2,
    g: [[1.62, 0.9]],
    r: (t) => {
      const d = t - 1.62;
      return [0, d > 0 ? 9 * Math.exp(-d * 5) * Math.cos(d * 18) : 0, 1, d > 0 ? 0.08 * Math.exp(-d * 3) * Math.sin(d * 14) : 0];
    },
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.4, 4.2, 0.8);
      veu(c, w, h, "#2b1604", 0.6 * e);
      luz(c, w * 0.5, h * 1.05, Math.max(w, h) * 0.6, "#ffb52e", 0.4 * env(t, 0.8, 2, 4, 0.8));
      const n = w < 600 ? 58 : 95,
        G = h * 2.1,
        sai = io(P(t, 3.3, 4.1)) * h * 0.6;
      foto(c, a);
      for (let i = 0; i < n; i++) {
        const x0 = w * R(i, 2),
          r = (Math.min(w, h) * 0.021 + 4) * (0.8 + R(i, 3) * 0.55),
          t0 = 0.05 + (i / n) * 1.75,
          ch = h * (1.0 - 0.17 * (i / n) * (0.45 + 0.55 * Math.sin((x0 / w) * PI)) - R(i, 4) * 0.03),
          y0 = -r * 2,
          d = t - t0;
        if (d <= 0) continue;
        let q = Math.sqrt((2 * (ch - y0)) / G),
          tt = d,
          y,
          v = G * q,
          quiques = 0;
        if (tt < q) y = y0 + (G * tt * tt) / 2;
        else {
          tt -= q;
          for (;;) {
            v *= 0.42;
            const T = (2 * v) / G;
            quiques++;
            if (quiques > 3) {
              y = ch;
              break;
            }
            if (tt < T) {
              y = ch - v * tt + (G * tt * tt) / 2;
              break;
            }
            tt -= T;
          }
        }
        const par = quiques > 3,
          x = x0 + (R(i, 5) - 0.5) * w * 0.09 * Math.min(d, q * 2.2);
        y += sai;
        if (i % 9 === 4) gema(c, x, y, r * 1.05, ["#d8264a", "#1f8fd1", "#25a56a"][Math.floor(i / 9) % 3], ["#ff7f95", "#8bd6ff", "#86e6b4"][Math.floor(i / 9) % 3]);
        else moeda(c, x, y, r, par ? 0.35 + R(i, 6) * 0.6 : Math.cos(d * 11 + i), par ? (R(i, 7) - 0.5) * 2.4 : 0);
      }
      const k = P(t, 1.15, 1.62),
        d = t - 1.62;
      if (k > 0 && t < 3.75) {
        const y = a.y - a.r * 0.98 - (1 - k * k) * h * 0.8;
        c.globalAlpha = 1 - P(t, 3.4, 3.75);
        coroa(
          c,
          a.x,
          d > 0 ? y - Math.abs(Math.sin(d * 13)) * a.r * 0.3 * Math.exp(-d * 5) : y,
          a.r * 0.62,
          d > 0 ? 0.1 * Math.sin(d * 15) * Math.exp(-d * 4) : (1 - k) * 0.8,
        );
        c.globalAlpha = 1;
      }
      faiscas(c, a.x, a.y - a.r, t, 1.62, 22, a.r * 2.6, "#ffe48a", 2, 0.7);
      c.fillStyle = "#fffbe0";
      for (let i = 0; i < 16; i++) {
        c.globalAlpha = env(t, 1.4, 1.9, 3.4, 0.4);
        brilhinho(c, w * R(i, 21), h * (0.8 + R(i, 22) * 0.18), Math.max(0, Math.sin(t * 4 + i * 2.1)) * 11);
      }
      c.globalAlpha = 1;
    },
  },
};
