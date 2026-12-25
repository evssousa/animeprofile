// Miniaturas do kit: node scripts/quarto/fotos.mjs [--so=slug,slug] [--folha=saida.jpg]. Grava public/mundo/itens/<slug>.webp.
import { createServer } from "vite"; import sharp from "sharp"; import { spawn } from "node:child_process"; import { mkdirSync, mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const RAIZ = join(import.meta.dirname, "../.."), SAIDA = join(RAIZ, "public/mundo/itens"); mkdirSync(SAIDA, { recursive: true });
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3); const feitos = [];
const s = await createServer({ configFile: false, root: join(import.meta.dirname, "estudio"), cacheDir: join(RAIZ, "node_modules/.cache/estudio"), logLevel: "error", resolve: { alias: { "~": join(RAIZ, "app") }, dedupe: ["react", "react-dom", "three"] }, optimizeDeps: { include: ["react", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime", "three", "@react-three/fiber", "zod"] }, server: { port: 3177, strictPort: true, hmr: false, fs: { allow: [RAIZ] } },
  plugins: [{ name: "gravar", configureServer(v) { v.middlewares.use("/gravar", (q, r) => { const p = []; q.on("data", (c) => p.push(c)); q.on("end", async () => { const slug = q.url.replace(/\W/g, (c) => (c === "-" ? "-" : "")); try { await sharp(Buffer.concat(p)).resize(320, 320, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 84, alphaQuality: 90 }).toFile(join(SAIDA, slug + ".webp")); feitos.push(slug); r.end("ok"); } catch (e) { console.log(slug, String(e)); r.statusCode = 500; r.end(); } }); }); } }] });
await s.listen(); const N = 2, chs = [];
const fim = Date.now() + 170000;
try {
  await Promise.all(Array.from({ length: N }, async (_, i) => {
    const porta = 9450 + i; const ch = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${porta}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "ap-est-"))}`, "--no-first-run", "--window-size=600,600", `http://localhost:3177/?parte=${i}&partes=${N}${arg("so") ? `&so=${arg("so")}` : ""}`], { stdio: "ignore" }); chs.push(ch);
    for (;;) { await new Promise((r) => setTimeout(r, 700)); if (Date.now() > fim) { console.log("tempo esgotado"); break; } try { const p = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((x) => x.type === "page"); if (p?.title === "FIM") break; } catch {} }
  }));
} finally { for (const c of chs) c.kill(); await s.close(); }
console.log(feitos.length, "fotos");
if (arg("folha")) {
  const l = feitos.sort((a, b) => a.localeCompare(b)), C = 10, T = 150, H = 172; const ims = await Promise.all(l.map(async (n, i) => ({ input: await sharp(join(SAIDA, n + ".webp")).resize(T - 8, T - 8).png().toBuffer(), left: (i % C) * T + 4, top: Math.floor(i / C) * H + 2 })));
  const txt = l.map((n, i) => `<text x="${(i % C) * T + T / 2}" y="${Math.floor(i / C) * H + T + 10}" font-size="11" text-anchor="middle" font-family="Arial" fill="#2a1f1c">${n}</text>`).join(""); const [W, A] = [C * T, Math.ceil(l.length / C) * H];
  await sharp({ create: { width: W, height: A, channels: 3, background: "#f3ead9" } }).composite([...ims, { input: Buffer.from(`<svg width="${W}" height="${A}">${txt}</svg>`), left: 0, top: 0 }]).jpeg({ quality: 88 }).toFile(arg("folha"));
}
process.exit();
