// Fotografa o desenho do painel (390 e 1440 px, claro e escuro). Uso: node desenho/fotos.mjs
import { join } from "node:path"; import { pathToFileURL } from "node:url"; import sharp from "sharp";
import { abrir } from "../chrome.mjs";
const O = join(import.meta.dirname, "../saida"), U = pathToFileURL(join(import.meta.dirname, "painel.html")).href;
const g = await abrir(9503);
try {
  for (const tela of ["lista", "peca"]) for (const tema of ["claro", "escuro"]) {
    const fotos = [];
    for (const w of [1440, 390]) {
      await g.tam(w, 900, 1); await g.ir(`${U}?tela=${tela}&tema=${tema}`);
      const h = await g.js("document.body.scrollHeight"), a = join(O, `painel-${tela}-${tema}-${w}.png`);
      await g.foto(a, { jpeg: false, w, h }); fotos.push({ a, w, h });
    }
    const H = Math.max(...fotos.map((f) => f.h)) + 48;
    await sharp({ create: { width: 1440 + 390 + 72, height: H, channels: 3, background: "#6b6360" } }).composite([{ input: fotos[0].a, left: 24, top: 24 }, { input: fotos[1].a, left: 1488, top: 24 }]).jpeg({ quality: 88 }).toFile(join(O, `painel-${tela}-${tema}.jpg`));
    console.log(tela, tema, fotos.map((f) => f.h));
  }
} finally { g.fechar(); process.exit(); }
