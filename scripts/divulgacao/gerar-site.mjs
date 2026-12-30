// Posts do site inteiro (site-f1 em 6 imagens, site-f2 e site-f3). Antes: objetos.mjs, capturar-reel.mjs e aparar-reel.mjs.
import { mkdirSync } from "node:fs"; import { join } from "node:path"; import { pathToFileURL } from "node:url"; import sharp from "sharp"; import { abrir } from "./chrome.mjs";
const D = import.meta.dirname, O = join(D, "saida", "fixados"); mkdirSync(O, { recursive: true });
const L = [...[1, 2, 3, 4, 5, 6].map((s) => [`post-1-carrossel-${s}`, `p=f1&s=${s}`]), ["post-2-primeiro-dia", "p=f2"], ["post-3-bingo", "p=f3"]];
const g = await abrir(9521);
try {
  await g.tam(1080, 1350);
  for (const [n, q] of L) { await g.ir(pathToFileURL(join(D, "pecas/site-posts.html")).href + "?" + q, 900); await g.foto(join(O, n + ".jpg")); }
  const f = await Promise.all(L.map(async ([n], i) => ({ input: await sharp(join(O, n + ".jpg")).resize(480, 600).toBuffer(), left: (i % 4) * 492, top: Math.floor(i / 4) * 612 })));
  await sharp({ create: { width: 1956, height: 1212, channels: 3, background: "#777" } }).composite(f).jpeg({ quality: 90 }).toFile(join(D, "saida", "folha-posts.jpg"));
} finally { g.fechar(); }
process.exit();
