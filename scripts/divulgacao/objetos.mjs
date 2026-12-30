// Fotografa os objetos do site (baú, moeda, pacotinho, medalhas) com fundo transparente e empacota as cenas de visita para as peças `site-*`.
// Antes: npm run build (usa o CSS pronto). Uso: node scripts/divulgacao/objetos.mjs
import { mkdirSync, readdirSync, writeFileSync } from "node:fs"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
import { build } from "rolldown"; import sharp from "sharp"; import { abrir } from "./chrome.mjs";
const D = import.meta.dirname, R = join(D, "../.."), O = join(D, "saida", "obj"); mkdirSync(O, { recursive: true });
const comum = { resolve: { alias: { "~": join(R, "app") } }, logLevel: "warn", transform: { jsx: { runtime: "automatic" } } };
writeFileSync(join(O, "cenas.ts"), `export { CENAS_DESENHO, pintar, tempoDaCena } from "~/components/visual/cenas/motor";`);
await build({ ...comum, input: join(O, "cenas.ts"), output: { file: join(O, "cenas.js"), format: "iife", name: "Cenas" } });
writeFileSync(join(O, "obj.tsx"), `import { renderToStaticMarkup as r } from "react-dom/server"; import { MemoryRouter } from "react-router";
import { Bau, Moeda } from "~/components/recompensas/Bau"; import { MiniPacote } from "~/components/pacotes/PelePacote"; import { Medalha } from "~/components/perfil/Conquistas";
const m = (raridade: any, icone: string) => <Medalha c={{ raridade, icone, imagem: null }} className="w-[300px]" />;
const itens: Record<string, any> = { "bau-fechado": <Bau className="w-[640px]" />, "bau-aberto": <Bau aberto className="w-[640px]" />, moeda: <Moeda className="size-[240px]" />,
  pacote: <MiniPacote tipo="gratis" largura={520} />, "med-lendario": m("lendario", "Crown"), "med-epico": m("epico", "Flame"), "med-raro": m("raro", "Star"), "med-comum": m("comum", "Heart") };
export const html = Object.entries(itens).map(([k, v]) => '<div class="o" id="' + k + '">' + r(<MemoryRouter>{v}</MemoryRouter>, { identifierPrefix: k }) + "</div>").join("");`);
await build({ ...comum, input: join(O, "obj.tsx"), platform: "node", external: [/^react/, /^lucide/], output: { file: join(O, "obj.mjs"), format: "esm" } });
const { html } = await import(pathToFileURL(join(O, "obj.mjs")).href);
const css = join(R, "build/client/assets", readdirSync(join(R, "build/client/assets")).find((f) => /^app-.*\.css$/.test(f)));
const url = (p) => pathToFileURL(p).href;
writeFileSync(join(O, "obj.html"), `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${url(css)}"><link rel="stylesheet" href="../../base.css"><style>html,body{background:transparent!important;height:auto!important;overflow:visible!important;width:1400px}.o{padding:90px;width:max-content}.o>svg{width:640px;height:auto}*{animation:none!important}</style>${html.replaceAll("/logo-192.png", url(join(R, "public/logo-192.png")))}`);
const g = await abrir(9520);
try {
  await g.tam(1400, 1000, 2); await g.ir(url(join(O, "obj.html")), 1200);
  await g.cdp("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const caixas = JSON.parse(await g.js(`JSON.stringify([...document.querySelectorAll('.o')].map(e=>{const r=e.getBoundingClientRect();return[e.id,r.left,r.top+scrollY,r.width,r.height]}))`));
  for (const [id, x, y, w, h] of caixas) { const a = join(O, id + ".png"); await g.foto(a, { jpeg: false, x, y, w, h }); const i = await sharp(a).trim({ threshold: 1 }).toFile(join(O, id + ".webp")); console.log(id, i.width, i.height); }
} finally { g.fechar(); }
process.exit();
