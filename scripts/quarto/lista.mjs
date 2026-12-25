// Lista os slugs do kit: node scripts/quarto/lista.mjs [roupas|epoca|moveis]
import { carregar } from "./pacote.mjs";
const k = await carregar("app/lib/mundo/kit/index.ts"); const q = process.argv[2];
const l = q === "roupas" ? k.ROUPAS_NOVAS : q === "moveis" ? k.MOVEIS_NOVOS : [...k.MOVEIS_NOVOS, ...k.ROUPAS_NOVAS]; console.log(l.filter((i) => q !== "epoca" || i.season).map((i) => i.slug).join(","));
