// Apara o quarto fotografado. O recorte usa a caixa do quarto CHEIO em todas as etapas, para as peças não "pularem".
import { join } from "node:path"; import { copyFileSync, renameSync } from "node:fs"; import sharp from "sharp";
const O = join(import.meta.dirname, "saida"), arqs = ["0", "6", "12", "cheio"].map((n) => join(O, `quarto-${n}.png`));
const { info } = await sharp(arqs[3]).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
const box = { left: -info.trimOffsetLeft, top: -info.trimOffsetTop, width: info.width, height: info.height };
for (const a of arqs) { await sharp(a).extract(box).toFile(a + ".tmp.png"); renameSync(a + ".tmp.png", a); }
for (const p of ["ana", "lia"]) { const a = join(O, `b-${p}.png`); await sharp(a).trim({ threshold: 1 }).toFile(a + ".tmp.png"); renameSync(a + ".tmp.png", a); }
// Os outros só aparecem no roteiro do Reel, pequenos: servem os do site.
for (const p of ["beto", "caio", "duda", "rafa"]) copyFileSync(join(import.meta.dirname, `../../public/mundo/exemplo/b-${p}.webp`), join(O, `b-${p}.webp`));
console.log(box);
