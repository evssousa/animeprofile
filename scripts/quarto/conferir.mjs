// Confere os itens novos sem banco: formato, tamanho, tampo, triângulos. Uso: node scripts/quarto/conferir.mjs
import { carregar } from "./pacote.mjs";
const m = await carregar("scripts/quarto/itens.ts");
let ruins = 0;
for (const k of m.moveis) { const r = m.conferirMovelNovo(k); if (r) { ruins++; console.log("MÓVEL", k.slug, r); } }
for (const k of m.roupas) { const r = m.conferirRoupaNova(k); if (r) { ruins++; console.log("ROUPA", k.slug, r); } }
const slugs = [...m.moveis, ...m.roupas].map((k) => k.slug);
console.log(m.moveis.length, "móveis,", m.roupas.length, "roupas,", ruins, "com problema, repetidos:", slugs.filter((s, i) => slugs.indexOf(s) !== i).join(" ") || "nenhum", "| maior:", Math.max(...m.moveis.map((k) => m.triangulosEstimados(k.model.partes))), "| KB:", Math.round(JSON.stringify([m.moveis, m.roupas]).length / 1024));
