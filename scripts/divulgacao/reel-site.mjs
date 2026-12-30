// Monta os Reels do site inteiro. Uso: node reel-site.mjs <1|2|3> [folha]. Com "folha", só uma folha de quadros para conferir.
// Antes: objetos.mjs, capturar-reel.mjs e aparar-reel.mjs. Sem narração; trilha e efeitos sintetizados.
import { spawnSync } from "node:child_process"; import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url"; import ffmpeg from "ffmpeg-static"; import sharp from "sharp";
import { abrir } from "./chrome.mjs"; import { comandoTrilha, ESTILOS } from "../video/musica.ts"; import { comandoEfeitos } from "../video/efeitos.ts";
const r = +process.argv[2], folha = process.argv[3] === "folha", FPS = 30, D = import.meta.dirname, O = join(D, "saida", "fixados"), T = mkdtempSync(join(tmpdir(), "ap-reel-")); mkdirSync(O, { recursive: true });
const NOME = { 1: "reel-1-doze-abas", 2: "reel-2-primeiro-dia", 3: "reel-3-perfil-com-efeitos" }[r], CAPA = { 1: [0, 2.2], 2: [0, 1], 3: [1, 1.9] }[r];
const roda = (a) => { const x = spawnSync(ffmpeg, a, { cwd: T, encoding: "utf8" }); if (x.status !== 0) throw new Error(x.stderr.slice(-1500)); };
const g = await abrir(9530 + r); let ini;
try {
  await g.tam(1080, 1920, folha ? 0.25 : 1); await g.ir(pathToFileURL(join(D, "pecas/site-reels.html")).href + "?r=" + r, 1200); await g.js("window.pronto().then(()=>1)");
  ini = JSON.parse(await g.js("JSON.stringify(window.ini)"));
  const pinta = (t) => g.js(`window.desenha(${t}), new Promise(q=>requestAnimationFrame(()=>requestAnimationFrame(()=>q(1))))`), total = ini.at(-1);
  if (folha) {
    const ts = ini.slice(0, -1).flatMap((a, i) => [0.18, 0.5, 0.92].map((k) => a + (ini[i + 1] - a) * k)), f = [];
    for (const [i, t] of ts.entries()) { await pinta(t); const a = join(T, i + ".jpg"); await g.foto(a); f.push({ input: readFileSync(a), left: Math.floor(i / 3) * 276, top: (i % 3) * 486 }); }
    await sharp({ create: { width: (ini.length - 1) * 276, height: 1458, channels: 3, background: "#888" } }).composite(f).jpeg().toFile(join(D, "saida", `folha-reel-${r}.jpg`));
  } else {
    const n = Math.round(total * FPS);
    for (let i = 0; i < n; i++) { await pinta(i / FPS); await g.foto(join(T, `q${String(i).padStart(4, "0")}.jpg`)); }
    await pinta(ini[CAPA[0]] + CAPA[1]); await g.foto(join(O, NOME + "-capa.jpg"));
  }
} finally { g.fechar(); }
if (!folha) {
  const total = ini.at(-1), ev = ini.slice(1, -1).map((t) => ({ t: Math.max(0, t - 0.12), tipo: "whoosh" })).concat(ini.slice(0, -2).flatMap((t, i) => [{ t: t + 0.45, tipo: r === 3 && i < 7 && i > 0 ? "impacto" : "pop" }]), [{ t: ini.at(-2) + 0.7, tipo: "ding" }]);
  roda(comandoTrilha(ESTILOS[{ 1: 0, 2: 2, 3: 1 }[r]], total, ini.slice(1, -1), "trilha.wav", false)); roda(comandoEfeitos(ev, total, "efeitos.wav", false));
  roda(["-y", "-framerate", String(FPS), "-i", "q%04d.jpg", "-i", "trilha.wav", "-i", "efeitos.wav", "-filter_complex", "[1:a]volume=0.55[m];[2:a]volume=0.8[e];[m][e]amix=inputs=2:duration=first:dropout_transition=0,volume=2,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100[a]",
    "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high", "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-t", total.toFixed(3), "-movflags", "+faststart", join(O, NOME + ".mp4")]);
  console.log(NOME, total.toFixed(1), "s");
}
rmSync(T, { recursive: true, force: true }); process.exit();
