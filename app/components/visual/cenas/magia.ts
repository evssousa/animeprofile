// Cenas de visita de magia. Cada chave está em CENAS (app/lib/visual-registro.ts) e em cosmetic_items.value.
import type { Cena } from "./base";
import { PI, TAU, cl, P, out, io, R, mist, mola, env, veu, foto, luz, faiscas, choque, brilhinho, trincas } from "./base";
import { circuloA, cristal, lasca, coracao, estrela, engrenagem, relogio, disco, fita } from "./pecas";

export const MAGIA: Record<string, Cena> = {
  arcano: {
    D: 3.6,
    pico: 2.1,
    g: [
      [0.75, 0.3],
      [1.05, 0.3],
      [1.65, 1.1],
    ],
    r: (t) => [0, -9 * env(t, 1.6, 2.1, 3.4, 0.5) + Math.sin(t * 4) * 2 * env(t, 1.6, 2.1, 3.4, 0.5), 1 + 0.07 * env(t, 1.6, 1.75, 3.4, 0.5), 0],
    f(c, w, h, t, a) {
      const e = 1 - io(P(t, 2.9, 3.6)),
        cor = "#4fe3c1",
        r = Math.min(a.r * 2.7, w * 0.46, h * 0.42);
      veu(c, w, h, "#03110f", 0.62 * env(t, 0, 0.4, 3.6, 0.7));
      c.globalAlpha = 1;
      const q = env(t, 1.3, 1.8, 3.5, 0.7);
      for (let i = 0; i < 11; i++) {
        const g = (i / 11) * PI * 2 + t * 0.35,
          x = a.x + Math.cos(g) * r,
          y = a.y + Math.sin(g) * r,
          l = r * 0.075,
          al = h * (0.25 + 0.2 * R(i)) * q;
        const gr = c.createLinearGradient(0, y, 0, y - al);
        gr.addColorStop(0, "#8dffe4");
        gr.addColorStop(1, "#4fe3c100");
        c.globalAlpha = q * 0.55;
        c.fillStyle = gr;
        c.fillRect(x - l / 2, y - al, l, al);
      }
      c.save();
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      if (e < 1) {
        c.translate(a.x, a.y);
        c.scale(1 + (1 - e) * 0.35, 1 + (1 - e) * 0.35);
        c.translate(-a.x, -a.y);
      }
      const cam = c.globalAlpha;
      c.filter = "none";
      if (e > 0.02) {
        const k = c;
        k.globalAlpha = e;
        circuloA(k, a.x, a.y, r, t * 0.35, P(t, 0.1, 1.9), cor, Math.max(1.3, r / 110), e);
      }
      c.restore();
      c.fillStyle = "#c9fff1";
      for (let i = 0; i < 26; i++) {
        const k = (t * 0.5 + R(i)) % 1,
          g = R(i, 2) * PI * 2;
        c.globalAlpha = q * (1 - k);
        c.beginPath();
        c.arc(a.x + Math.cos(g) * r * (0.4 + R(i, 3) * 0.8), a.y + Math.sin(g) * r * 0.8 - k * h * 0.35, 1.5 + R(i, 5) * 2, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
    depois(c, w, h, t, a) {
      choque(c, a.x, a.y, t, 0.75, a.r * 2.7, "#8dffe4", 5);
      choque(c, a.x, a.y, t, 1.05, a.r * 2.4, "#8dffe4", 5);
      choque(c, a.x, a.y, t, 1.65, a.r * 5.5, "#c9fff1", 14);
      const k = env(t, 1.62, 1.75, 2.7, 0.75);
      if (k > 0) {
        const l = a.r * 1.5 * k,
          g = c.createLinearGradient(a.x - l, 0, a.x + l, 0);
        g.addColorStop(0, "#4fe3c100");
        g.addColorStop(0.5, "#d8fff5");
        g.addColorStop(1, "#4fe3c100");
        c.globalAlpha = 0.5 * k;
        c.fillStyle = g;
        c.fillRect(a.x - l, 0, l * 2, h);
        c.globalAlpha = 1;
      }
      foto(c, a);
    },
  },
  geada: {
    D: 3.7,
    pico: 2.1,
    g: [
      [0.12, 0.3],
      [2.55, 1.4],
    ],
    r: (t) => [
      Math.sin(t * 75) * 1.9 * env(t, 1.1, 1.8, 2.6, 0.05),
      0,
      1 - 0.05 * env(t, 1, 1.8, 2.6, 0.05) + 0.1 * Math.exp(-Math.max(0, t - 2.55) * 6) * Number(t > 2.55),
      0,
    ],
    f(c, w, h, t, a) {
      const p = P(t, 0.05, 1.9),
        z = P(t, 2.55, 3.6),
        m = Math.min(Math.max(w, h) * 0.3, Math.min(w, h) * 0.52);
      veu(c, w, h, "#07223a", 0.5 * env(t, 0, 0.8, 3.7, 1));
      const n = 24,
        borda = (k: number) => (k < w ? [k, 0, PI / 2] : k < w + h ? [w, k - w, PI] : k < 2 * w + h ? [2 * w + h - k, h, -PI / 2] : [0, 2 * (w + h) - k, 0]);
      const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) * 0.55);
      v.addColorStop(0, "#cdeeff00");
      v.addColorStop(1, "#d8f3ff");
      c.globalAlpha = 0.6 * io(p) * (1 - z);
      c.fillStyle = v;
      c.fillRect(0, 0, w, h);
      if (z < 1)
        for (let i = 0; i < 64; i++) {
          const [x, y, g] = borda(((i + R(i, 11) * 0.8) / 64) * 2 * (w + h));
          c.globalAlpha = (0.42 + R(i, 12) * 0.4) * (1 - z);
          lasca(
            c,
            x,
            y + z * z * h * 0.25 * R(i, 9),
            g + (R(i, 13) - 0.5) * 0.7,
            m * (0.05 + R(i, 14) * 0.1),
            m * (0.18 + R(i, 15) * 0.5) * out(cl(p * 1.6 - R(i, 16) * 0.6)),
            i,
          );
        }
      c.globalAlpha = 1;
      if (z < 1) {
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const k = ((i + R(i) * 0.6) / n) * 2 * (w + h);
          let x, y, g;
          if (k < w) {
            x = k;
            y = 0;
            g = PI / 2;
          } else if (k < w + h) {
            x = w;
            y = k - w;
            g = PI;
          } else if (k < 2 * w + h) {
            x = 2 * w + h - k;
            y = h;
            g = -PI / 2;
          } else {
            x = 0;
            y = 2 * (w + h) - k;
            g = 0;
          }
          cristal(c, x, y + z * z * h * 0.25 * R(i, 9), g + (R(i, 3) - 0.5) * 1.1, m * (0.3 + R(i, 5) ** 2 * 0.95), cl(p * 1.5 - R(i, 7) * 0.5), i);
        }
        c.lineCap = "round";
        for (const [l, al, cor] of [[1.7, 1, "#eefaff"]] as const) {
          c.globalAlpha = al * (1 - z);
          c.lineWidth = l;
          c.strokeStyle = cor;
          c.stroke();
        }
      }
      for (let i = 0; i < 46; i++) {
        const k = P(t, 2.5 + R(i) * 0.35, 3.5 + R(i, 8) * 0.2);
        if (k <= 0 || k >= 1) continue;
        const b = R(i, 2),
          x = w * (b < 0.5 ? R(i, 3) * 0.28 : 1 - R(i, 3) * 0.28),
          s = 4 + R(i, 4) * 11;
        c.save();
        c.globalAlpha = 1 - k;
        c.translate(x, h * R(i, 5) + k * k * h * 0.5);
        c.rotate(i + k * 4);
        c.fillStyle = i % 2 ? "#e4f7ff" : "#9fdcff";
        c.beginPath();
        c.moveTo(0, -s);
        c.lineTo(s * 0.5, s * 0.1);
        c.lineTo(-s * 0.1, s);
        c.lineTo(-s * 0.45, 0);
        c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
    },
    depois(c, w, h, t, a) {
      const p = out(P(t, 2.05, 2.5)),
        z = P(t, 2.55, 2.75);
      if (p > 0 && z < 1) {
        c.globalAlpha = 1 - z;
        trincas(c, a.x, a.y, Math.hypot(w, h) * 0.55, p, 5, "#f2fbff");
        c.globalAlpha = 1;
      }
      const d = t - 2.55;
      if (d > 0)
        for (let i = 0; i < 54; i++) {
          const g = R(i, 21) * TAU,
            v = Math.max(w, h) * (0.35 + R(i, 22) * 0.75),
            k = d / 1.15;
          if (k >= 1) continue;
          const q = a.r * 0.8 + v * (1 - Math.exp(-2.6 * d)),
            s = 6 + R(i, 23) * 20;
          c.save();
          c.globalAlpha = (1 - k) * 0.95;
          c.translate(a.x + Math.cos(g) * q, a.y + Math.sin(g) * q + h * 0.45 * d * d);
          c.rotate(i + d * (R(i, 24) - 0.5) * 14);
          c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(d * 9 + i)));
          c.fillStyle = "#a9def8";
          c.beginPath();
          c.moveTo(0, -s);
          c.lineTo(s * 0.55, s * 0.3);
          c.lineTo(-s * 0.5, s * 0.6);
          c.fill();
          c.fillStyle = "#f2fbff";
          c.beginPath();
          c.moveTo(0, -s);
          c.lineTo(s * 0.55, s * 0.3);
          c.lineTo(0, s * 0.1);
          c.fill();
          c.restore();
        }
      choque(c, a.x, a.y, t, 2.55, Math.max(w, h) * 0.7, "#e4f7ff", 14);
    },
  },
  buraco: {
    D: 3.8,
    pico: 2.1,
    g: [
      [0.95, 1.4],
      [3, 0.9],
    ],
    r: (t) => {
      const k = env(t, 1, 1.5, 3.1, 0.15);
      return [0, 0, 1 - 0.14 * k + 0.16 * Math.exp(-Math.max(0, t - 3) * 6) * Number(t > 3), 0.22 * k * Math.sin(t * 1.6)];
    },
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.3, 3.8, 0.7),
        D = Math.hypot(w, h);
      veu(c, w, h, "#05030d", 0.82 * e);
      if (t < 1) {
        const k = io(P(t, 0.05, 0.95)),
          q = (1 - k) * Math.min(w, h) * 0.62 + 4,
          g = -0.4 + k * 7;
        for (const [s, cor] of [
          [1, "#ff4d5e"],
          [-1, "#4d8dff"],
        ] as const) {
          for (let i = 9; i >= 0; i--) {
            const g2 = g - i * 0.13,
              q2 = q + i * 5 * (1 - k),
              x = a.x + Math.cos(g2) * q2 * s,
              y = a.y + Math.sin(g2) * q2 * s * 0.75;
            luz(c, x, y, a.r * (1 - i * 0.07), cor, (1 - i / 10) * 0.55);
          }
          c.fillStyle = "#fff";
          c.beginPath();
          c.arc(a.x + Math.cos(g) * q * s, a.y + Math.sin(g) * q * s * 0.75, a.r * 0.2, 0, 7);
          c.fill();
        }
        foto(c, a);
        return;
      }
      const z = mola(P(t, 0.95, 1.7)) * (1 - io(P(t, 2.75, 3))),
        R0 = a.r * 1.3;
      if (z > 0) {
        c.lineCap = "round";
        for (let i = 0; i < 70; i++) {
          const k = (t * (0.35 + R(i, 4) * 0.3) + R(i)) % 1,
            q = mist(D * 0.62, R0 * 1.2, k ** 0.7),
            g = R(i, 2) * TAU + k * k * 5,
            l = 0.1 + 0.35 * k;
          c.globalAlpha = z * Math.min(1, k * 3) * 0.85;
          c.strokeStyle = ["#c9a7ff", "#ffb98a", "#fff"][i % 3];
          c.lineWidth = 0.8 + k * 2;
          c.beginPath();
          c.ellipse(a.x, a.y, q, q * 0.82, 0, g - l, g);
          c.stroke();
        }
        c.globalAlpha = 1;
        luz(c, a.x, a.y, R0 * 3.4, "#a04dff", 0.6 * z);
        disco(c, a.x, a.y, R0 * 1.12 * z, t, 1, false);
        c.fillStyle = "#020106";
        c.beginPath();
        c.arc(a.x, a.y, R0 * z, 0, 7);
        c.fill();
        c.strokeStyle = "#ffdcae";
        c.lineWidth = 3;
        c.stroke();
        foto(c, a);
        disco(c, a.x, a.y, R0 * 1.12 * z, t, 0.95, true);
      } else foto(c, a);
      choque(c, a.x, a.y, t, 0.95, D * 0.55, "#e3c4ff", 18);
      choque(c, a.x, a.y, t, 3, D * 0.6, "#fff", 12);
      faiscas(c, a.x, a.y, t, 3, 46, D * 0.42, "#e3c4ff", 9, 0);
    },
  },
  transforma: {
    D: 3.7,
    pico: 1.75,
    g: [[2.05, 0.8]],
    r: (t) => {
      const k = io(P(t, 0.4, 2.05));
      return [0, -14 * env(t, 0.4, 1, 2.6, 0.5), 1 + 0.14 * Math.exp(-Math.max(0, t - 2.05) * 5) * Number(t > 2.05), 0, t > 0.4 && t < 2.05 ? Math.cos(k * TAU * 2) : 1];
    },
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.4, 3.7, 0.8),
        D = Math.hypot(w, h);
      veu(c, w, h, "#4a1250", 0.66 * e);
      c.save();
      c.translate(a.x, a.y);
      c.rotate(t * 0.25);
      for (let i = 0; i < 12; i++) {
        c.rotate(TAU / 12);
        c.globalAlpha = 0.16 * e;
        c.fillStyle = i % 2 ? "#ff9ed2" : "#ffe08a";
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(D, -D * 0.13);
        c.lineTo(D, D * 0.13);
        c.fill();
      }
      c.restore();
      luz(c, a.x, a.y, a.r * 3, "#ffd0ec", 0.7 * e);
      c.globalAlpha = 1 - P(t, 2.1, 2.6);
      const H = a.r * 5,
        rx = a.r * 1.75,
        p = P(t, 0.1, 2) * 1.9,
        col = [
          ["#ff6fb5", "#c93d86"],
          ["#ffd86b", "#d99a26"],
          ["#8fd8ff", "#4d9ed6"],
        ];
      if (c.globalAlpha > 0) col.forEach(([x, y], s) => fita(c, a, t, s, x, y, p, -1, H, rx));
      const al = c.globalAlpha;
      foto(c, a);
      c.globalAlpha = al;
      if (al > 0) col.forEach(([x, y], s) => fita(c, a, t, s, x, y, p, 1, H, rx));
      c.globalAlpha = 1;
      const d = t - 2.05;
      if (d > 0)
        for (let i = 0; i < 38; i++) {
          const g = (i / 38) * TAU + R(i),
            v = D * (0.16 + R(i, 2) * 0.4),
            k = d / 1.6;
          if (k >= 1) break;
          const q = a.r * 0.9 + v * (1 - Math.exp(-3 * d)),
            x = a.x + Math.cos(g) * q,
            y = a.y + Math.sin(g) * q + h * 0.12 * d * d,
            s = (7 + R(i, 3) * 13) * Math.min(1, d * 8) * (1 - k ** 3);
          c.globalAlpha = 1 - k ** 3;
          c.fillStyle = ["#ff6fb5", "#ffd86b", "#fff", "#8fd8ff"][i % 4];
          i % 3 === 0 ? coracao(c, x, y, s, Math.sin(d * 5 + i) * 0.4) : i % 3 === 1 ? estrela(c, x, y, s, d * 3 + i) : brilhinho(c, x, y, s * 1.2);
        }
      c.globalAlpha = 1;
      choque(c, a.x, a.y, t, 2.05, a.r * 5, "#fff", 12);
      c.fillStyle = "#fff";
      for (let i = 0; i < 18; i++) {
        const k = (t * 0.9 + R(i, 8)) % 1;
        c.globalAlpha = e;
        brilhinho(c, w * R(i, 6), h * R(i, 7), Math.sin(k * PI) * (5 + R(i, 9) * 8));
      }
      c.globalAlpha = 1;
    },
  },
  tempo: {
    D: 3.9,
    pico: 1.9,
    g: [
      [1.1, 1.3],
      [2.75, 0.7],
    ],
    filtro: (t) => `grayscale(${env(t, 1.1, 1.2, 3, 0.25).toFixed(2)})`,
    r: (t) => [0, 0, 1 + 0.09 * Math.exp(-Math.max(0, t - 1.1) * 6) * Number(t > 1.1), 0],
    f(c, w, h, t, a) {
      const e = env(t, 0, 0.4, 3.9, 0.7),
        par = t > 1.1 && t < 2.75,
        r = Math.min(a.r * 2.75, w * 0.45, h * 0.43),
        T = t < 1.1 ? t : t < 2.75 ? 1.1 : 1.1 - (t - 2.75) * 1.6,
        cor = par ? "#e9e6dd" : "#f0c765";
      veu(c, w, h, "#140d04", 0.62 * e);
      c.globalAlpha = e * 0.5;
      const d = par ? "#77746c" : "#a8742a";
      engrenagem(c, w * 0.06, h * 0.12, Math.min(w, h) * 0.24, 14, T * 1.6, d);
      engrenagem(c, w * 0.96, h * 0.9, Math.min(w, h) * 0.3, 18, -T * 1.3, d);
      engrenagem(c, w * 0.9, h * 0.1, Math.min(w, h) * 0.15, 10, T * 2.4, d);
      engrenagem(c, w * 0.1, h * 0.95, Math.min(w, h) * 0.17, 11, -T * 2.1, d);
      c.globalAlpha = e;
      const gm = Math.max(0, T) ** 2.2 * 17,
        x = par ? Math.sin((t - 1.1) * 50) * 0.06 * Math.exp(-(t - 1.1) * 7) : 0;
      relogio(c, a.x, a.y, r * (0.7 + 0.3 * mola(P(t, 0.05, 0.6))), out(P(t, 0.05, 0.6)), gm / 12 + 0.6 + x, gm + x, cor, Math.max(2, r / 52));
      foto(c, a);
      for (let i = 0; i < 34; i++) {
        const k = ((((T * 1.15 + R(i) * 1.4) % 1.4) + 1.4) % 1.4) / 1.4,
          g = R(i, 2) * TAU,
          q = mist(a.r * 1.3, Math.max(w, h) * 0.72, k),
          s = 4 + R(i, 4) * 9;
        c.save();
        c.globalAlpha = e * Math.min(1, k * 5);
        c.translate(a.x + Math.cos(g) * q, a.y + Math.sin(g) * q * 0.8);
        c.rotate(i + T * 5);
        c.fillStyle = par ? (i % 2 ? "#d6d3cb" : "#8e8b84") : i % 2 ? "#f0c765" : "#c8862a";
        c.beginPath();
        if (i % 4) {
          c.moveTo(0, -s);
          c.lineTo(s * 0.45, 0);
          c.lineTo(0, s);
          c.lineTo(-s * 0.45, 0);
        } else c.arc(0, 0, s * 0.5, 0, 7);
        c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
      choque(c, a.x, a.y, t, 1.1, Math.max(w, h) * 0.8, "#fff", 16);
      choque(c, a.x, a.y, t, 2.75, Math.max(w, h) * 0.8, "#f0c765", 12);
    },
  },
};
