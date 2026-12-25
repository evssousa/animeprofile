// Folha para conferir as miniaturas já tiradas: node scripts/quarto/folha.mjs saida.jpg slug,slug,…
import sharp from "sharp"; import { join } from "node:path";
const [, , saida, lista] = process.argv, l = lista.split(","), C = 10, T = 150, H = 172, P = join(import.meta.dirname, "../../public/mundo/itens");
const ims = await Promise.all(l.map(async (n, i) => ({ input: await sharp(join(P, n + ".webp")).resize(T - 8, T - 8).png().toBuffer(), left: (i % C) * T + 4, top: Math.floor(i / C) * H + 2 })));
const W = C * T, A = Math.ceil(l.length / C) * H, txt = l.map((n, i) => `<text x="${(i % C) * T + T / 2}" y="${Math.floor(i / C) * H + T + 10}" font-size="11" text-anchor="middle" font-family="Arial" fill="#2a1f1c">${n}</text>`).join("");
await sharp({ create: { width: W, height: A, channels: 3, background: "#f3ead9" } }).composite([...ims, { input: Buffer.from(`<svg width="${W}" height="${A}">${txt}</svg>`), left: 0, top: 0 }]).jpeg({ quality: 88 }).toFile(saida);
