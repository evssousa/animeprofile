// Folha dos pisos e papéis: node scripts/quarto/estilos.mjs saida.png
import sharp from "sharp"; import { carregar } from "./pacote.mjs";
const e = await carregar("app/lib/mundo/estilos.ts"), N = e.LADO * 2, T = 164, C = 9, ims = []; let n = 0;
for (const [l, cor] of [[e.PISOS, "#e8c9a0"], [e.PAPEIS, "#dbeafe"]]) { for (const p of l) {
  const b = Buffer.alloc(N * N * 3); for (const [ox, oy] of [[0, 0], [20, 0], [0, 20], [20, 20]]) e.pintarEstilo({ set fillStyle(c) { this.c = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); }, fillRect(x, y) { b.set(this.c, ((y + oy) * N + x + ox) * 3); } }, p, p.cor ?? cor);
  const left = (n % C) * T + 2, top = Math.floor(n / C) * (T + 18) + 2; n++; ims.push({ input: await sharp(b, { raw: { width: N, height: N, channels: 3 } }).resize(160, 160, { kernel: "nearest" }).png().toBuffer(), left, top }, { input: Buffer.from(`<svg width="160" height="16"><text x="80" y="12" font-size="12" text-anchor="middle" font-family="Arial">${p.nome}</text></svg>`), left, top: top + 162 }); } n = Math.ceil(n / C) * C; }
await sharp({ create: { width: C * T, height: Math.ceil(n / C) * (T + 18), channels: 3, background: "#f3ead9" } }).composite(ims).png().toFile(process.argv[2]);
