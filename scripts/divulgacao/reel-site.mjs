// Monta os Reels do site inteiro. Uso: node reel-site.mjs <1|2|3> [folha|som]. Com "folha", só uma folha de quadros para conferir.
// Antes: objetos.mjs, capturar-reel.mjs e aparar-reel.mjs. Narração em saida/voz/reel-N.mp3, com os tempos em pecas/voz.js.
// A voz manda: a trilha fica cerca de 20 dB abaixo dela e os efeitos são só um toque baixo na entrada de cada cena (pedido do dono, 2026-12-30).
// "som" no lugar de "folha" troca só o áudio do vídeo que já existe.
import { spawnSync } from "node:child_process"; import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url"; import ffmpeg from "ffmpeg-static"; import sharp from "sharp";
import { abrir } from "./chrome.mjs"; import { comandoTrilha, ESTILOS } from "../video/musica.ts"; import { comandoEfeitos } from "../video/efeitos.ts"; import "./pecas/voz.js";
const r = +process.argv[2], folha = process.argv[3] === "folha", soSom = process.argv[3] === "som", FPS = 30, D = import.meta.dirname, O = join(D, "saida", "fixados"), T = mkdtempSync(join(tmpdir(), "ap-reel-")); mkdirSync(O, { recursive: true });
const NOME = { 1: "reel-1-doze-abas", 2: "reel-2-primeiro-dia", 3: "reel-3-perfil-com-efeitos" }[r], CAPA = { 1: [0, 2.2], 2: [0, 1], 3: [1, 1.9] }[r];
const roda = (a) => { const x = spawnSync(ffmpeg, a, { cwd: T, encoding: "utf8" }); if (x.status !== 0) throw new Error(x.stderr.slice(-1500)); };
const falas = VOZ[r], ini = [0]; falas.forEach((f, i) => ini.push(+(ini[i] + f[2]).toFixed(4)));
if (!soSom) { const g = await abrir(9530 + r); try {
  await g.tam(1080, 1920, folha ? 0.25 : 1); await g.ir(pathToFileURL(join(D, "pecas/site-reels.html")).href + "?r=" + r, 1200); await g.js("window.pronto().then(()=>1)");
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
} finally { g.fechar(); } }
/** Volume integrado (LUFS) de um arquivo. */
const lufs = (a) => +spawnSync(ffmpeg, ["-hide_banner", "-i", a, "-af", "ebur128", "-f", "null", "-"], { cwd: T, encoding: "utf8" }).stderr.match(/I:\s+(-?[\d.]+) LUFS/g).at(-1).match(/-?[\d.]+/)[0];
if (!folha) {
  const total = ini.at(-1), voz = join(D, "saida", "voz", `reel-${r}.mp3`), mp4 = join(O, NOME + ".mp4");
  roda(comandoTrilha(ESTILOS[{ 1: 0, 2: 2, 3: 1 }[r]], total, [], "trilha.wav", false));
  roda(comandoEfeitos(ini.slice(1, -1).map((t) => ({ t, tipo: "pop" })).concat({ t: ini.at(-2) + 0.7, tipo: "ding" }), total, "efeitos.wav", false));
  // cada frase sai do áudio inteiro e entra no começo da sua cena; todas com o mesmo tamanho, senão o amix aumenta o ganho a cada fala que acaba
  const corte = falas.map(([a, b], i) => { const x = Math.max(0, a - 0.05), y = Math.min(b + 0.1, falas[i + 1] ? (b + falas[i + 1][0]) / 2 + 0.01 : 99), ms = Math.round((ini[i] + VOZ_ATRASO) * 1000); return `[0:a]atrim=${x}:${y},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st=${(y - x - 0.03).toFixed(3)}:d=0.03,adelay=${ms}|${ms},apad=whole_dur=${total}[f${i}]`; });
  roda(["-y", "-i", voz, "-filter_complex", `${corte.join(";")};${falas.map((_, i) => `[f${i}]`).join("")}amix=inputs=${falas.length}:duration=longest:dropout_transition=0,volume=${falas.length},aresample=44100,apad=whole_dur=${total}[o]`, "-map", "[o]", "-ac", "1", "-t", String(total), "voz.wav"]);
  const gv = -16 - lufs("voz.wav"), gm = -35 - lufs("trilha.wav");
  roda(["-y", "-i", "voz.wav", "-i", "trilha.wav", "-i", "efeitos.wav", "-filter_complex", `[0:a]volume=${gv}dB,alimiter=limit=0.84:level=0[v];[1:a]volume=${gm}dB[m];[2:a]volume=0.07[e];[v][m][e]amix=inputs=3:duration=first:dropout_transition=0,volume=3,alimiter=limit=0.84:level=0,afade=t=out:st=${total - 0.5}:d=0.5[a]`, "-map", "[a]", "-ar", "44100", "-ac", "2", "som.wav"]);
  if (soSom) { roda(["-y", "-i", mp4, "-i", "som.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "novo.mp4"]); copyFileSync(join(T, "novo.mp4"), mp4); }
  else roda(["-y", "-framerate", String(FPS), "-i", "q%04d.jpg", "-i", "som.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high", "-c:a", "aac", "-b:a", "160k", "-t", total.toFixed(3), "-movflags", "+faststart", mp4]);
  console.log(NOME, total.toFixed(1), "s; voz", gv.toFixed(1), "dB, trilha", gm.toFixed(1), "dB; mistura", lufs("som.wav"), "LUFS");
}
rmSync(T, { recursive: true, force: true }); process.exit();
