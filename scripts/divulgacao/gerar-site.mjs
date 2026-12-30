// Posts do site inteiro, três carrosséis: site-f1 e site-f2 em 6 imagens, site-f3 em 4. Antes: objetos.mjs, capturar-reel.mjs e aparar-reel.mjs.
import { mkdirSync } from "node:fs"; import { join } from "node:path"; import { pathToFileURL } from "node:url"; import sharp from "sharp"; import { abrir } from "./chrome.mjs";
const D = import.meta.dirname, O = join(D, "saida", "fixados"); mkdirSync(O, { recursive: true });
const L = [6, 6, 4].flatMap((n, p) => [...Array(n)].map((_, s) => [`post-${p + 1}-carrossel-${s + 1}`, `p=f${p + 1}&s=${s + 1}`, p, s]));
const g = await abrir(9521);
try {
  await g.tam(1080, 1350);
  for (const [n, q] of L) { await g.ir(pathToFileURL(join(D, "pecas/site-posts.html")).href + "?" + q, 900); await g.foto(join(O, n + ".jpg")); }
  const f = await Promise.all(L.map(async ([n, , p, s]) => ({ input: await sharp(join(O, n + ".jpg")).resize(480, 600).toBuffer(), left: s * 492, top: p * 612 })));
  await sharp({ create: { width: 2940, height: 1824, channels: 3, background: "#777" } }).composite(f).jpeg({ quality: 90 }).toFile(join(D, "saida", "folha-posts.jpg"));
} finally { g.fechar(); }
process.exit();
