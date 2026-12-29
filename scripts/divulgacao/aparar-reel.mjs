// Recorta as fotos da dança pela mesma caixa (a união de todas), deixando de fora a beirada do palco da visita.
import { join } from "node:path"; import sharp from "sharp";
const O = join(import.meta.dirname, "saida", "reel"), nomes = [...Array(24).keys()].map((i) => "d" + i), BORDA = 48;
let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
for (const n of nomes) {
  const m = await sharp(join(O, n + ".png")).metadata();
  const miolo = await sharp(join(O, n + ".png")).extract({ left: BORDA, top: 0, width: m.width - 2 * BORDA, height: m.height }).png().toBuffer();
  const { info } = await sharp(miolo).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const l = BORDA - info.trimOffsetLeft, t = -info.trimOffsetTop;
  x0 = Math.min(x0, l); y0 = Math.min(y0, t); x1 = Math.max(x1, l + info.width); y1 = Math.max(y1, t + info.height);
}
for (const n of nomes) await sharp(join(O, n + ".png")).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).toFile(join(O, n + ".webp"));
console.log("dança", x1 - x0, y1 - y0);
