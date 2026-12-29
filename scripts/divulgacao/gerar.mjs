// Gera as peças em saida/. Antes: capturar.mjs e aparar.mjs (os recortes do quarto e dos bonecos).
import { join } from "node:path"; import { pathToFileURL } from "node:url"; import sharp from "sharp";
import { abrir } from "./chrome.mjs"; import { AREAS } from "./areas.mjs";
const O = join(import.meta.dirname, "saida"), url = (p, q = "") => pathToFileURL(join(import.meta.dirname, "pecas", p + ".html")).href + q;
const g = await abrir(9502);
try {
  for (const [peca, f] of [["quarto-f1", "feed"], ["quarto-s1", "story"]]) {
    await g.tam(AREAS[f].w, AREAS[f].h); await g.ir(url(peca)); await g.foto(join(O, peca + ".jpg"));
  }
  // Roteiro do Reel: um quadro por cena, lado a lado, com o tempo de cada uma.
  const tempos = ["0 a 1,8 s", "1,8 a 6,5 s", "6,5 a 9 s", "9 a 11,8 s", "11,8 a 15 s"], quadros = [];
  await g.tam(1080, 1920);
  for (let i = 0; i < 5; i++) {
    await g.ir(url("quarto-r1", "?cena=" + (i + 1)));
    const a = join(O, `quarto-r1-cena${i + 1}.jpg`); await g.foto(a);
    const t = Buffer.from(`<svg width="360" height="60"><text x="180" y="40" text-anchor="middle" font-family="Segoe UI" font-size="28" fill="#f6efe1">${tempos[i]}</text></svg>`);
    quadros.push({ input: await sharp(a).resize(360, 640).toBuffer(), left: 24 + i * 384, top: 24 }, { input: t, left: 24 + i * 384, top: 668 });
  }
  await sharp({ create: { width: 24 + 5 * 384, height: 752, channels: 3, background: "#2a1f1c" } }).composite(quadros).jpeg({ quality: 92 }).toFile(join(O, "quarto-r1-roteiro.jpg"));
  console.log("ok");
} finally { g.fechar(); process.exit(); }
