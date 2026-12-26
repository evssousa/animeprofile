// Folha com todas as opções do rosto: node scripts/quarto/rostos.mjs saida.png
import sharp from "sharp"; import { carregar } from "./pacote.mjs";
const r = await carregar("app/lib/mundo/rosto-pixels.ts"), a = await carregar("app/lib/mundo/avatar.ts");
const N = 16, K = 8, C = 11, padrao = { ...a.lookPadrao().base, olhos: "redondo", boca: "sorriso", sobrancelha: "normal" };
const hex = (c) => (c.startsWith("#") ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(1) : c.match(/[\d.]+/g).map(Number));
const cel = (base) => { const b = Buffer.alloc(N * N * 3), f = hex(base.pele); for (let i = 0; i < N * N; i++) b.set(f.slice(0, 3), i * 3);
  r.desenharRosto({ clearRect() {}, set fillStyle(c) { this.c = hex(c); }, fillRect(x, y) { if (x < 0 || y < 0 || x > 15 || y > 15) return; const o = (y * N + x) * 3; for (let k = 0; k < 3; k++) b[o + k] = Math.round(b[o + k] * (1 - this.c[3]) + this.c[k] * this.c[3]); } }, base);
  return sharp(b, { raw: { width: N, height: N, channels: 3 } }).resize(N * K, N * K, { kernel: "nearest" }).png().toBuffer(); };
const filas = [a.OLHOS.slice(0, 8).map((olhos) => ({ olhos })), a.OLHOS.slice(8).map((olhos) => ({ olhos, corOlhos2: "#ffb020" })), a.SOBRANCELHAS.map((sobrancelha) => ({ sobrancelha })), a.BOCAS.map((boca) => ({ boca })), a.MARCAS.map((m) => ({ marcas: [m] }))];
const T = N * K + 10, ims = []; for (const [l, f] of filas.entries()) for (const [c, o] of f.entries()) ims.push({ input: await cel({ ...padrao, ...o }), left: c * T + 5, top: l * T + 5 });
await sharp({ create: { width: C * T, height: filas.length * T, channels: 3, background: "#f3ead9" } }).composite(ims).png().toFile(process.argv[2]);
