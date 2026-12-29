// Monta o Reel quarto-r1: voz, quadros, trilha e efeitos. Antes: capturar-reel.mjs e aparar-reel.mjs.
// Uso: node reel.mjs          (voz de rascunho, a do Windows)
import { spawnSync } from "node:child_process"; import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url"; import ffmpeg from "ffmpeg-static";
import { abrir } from "./chrome.mjs";
import { comandoTrilha, ESTILOS } from "../video/musica.ts"; import { comandoEfeitos } from "../video/efeitos.ts";

const FPS = 30, O = join(import.meta.dirname, "saida"), T = mkdtempSync(join(tmpdir(), "ap-reel-"));
const FALAS = ["Esse quarto está vazio. Por enquanto.", "Escolha cada móvel, cada cor, cada cantinho.", "Monte o seu boneco.", "E chame os amigos para dançar.", "Crie o seu quarto no Anime Profile. É grátis."];
const ALVO = [1.8, 4.7, 2.5, 2.8, 3.2]; // duração mínima de cada cena
const roda = (args) => { const r = spawnSync(ffmpeg, args, { cwd: T, encoding: "utf8" }); if (r.status !== 0) throw new Error(r.stderr.slice(-1500)); return r; };
const duracaoWav = (a) => { const b = readFileSync(a), taxa = b.readUInt32LE(28); let p = 12; while (p + 8 <= b.length) { const id = b.toString("ascii", p, p + 4), n = b.readUInt32LE(p + 4); if (id === "data") return n / taxa; p += 8 + n + (n % 2); } throw new Error("wav sem dados"); };

// Voz de rascunho: a voz pt-BR do Windows.
const vozes = FALAS.map((fala, i) => {
  writeFileSync(join(T, `f${i}.txt`), fala, "utf8");
  const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'pt-BR' } | Select-Object -First 1; if (-not $v) { exit 1 }; $s.SelectVoice($v.VoiceInfo.Name); $s.Rate = 2; $s.SetOutputToWaveFile('${join(T, `cru${i}.wav`)}'); $s.Speak((Get-Content -Raw -Encoding UTF8 '${join(T, `f${i}.txt`)}')); $s.Dispose()`;
  if (spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps]).status !== 0) throw new Error("sem voz pt-BR no Windows");
  // Tira o silêncio do começo e do fim.
  const corta = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse";
  roda(["-y", "-i", `cru${i}.wav`, "-af", corta, "-ar", "44100", "-ac", "1", `v${i}.wav`]);
  return { dur: duracaoWav(join(T, `v${i}.wav`)) };
});

const cenas = [0];
vozes.forEach((v, i) => cenas.push(Math.round((cenas[i] + Math.max(ALVO[i], v.dur + 0.35)) * FPS) / FPS));
const total = cenas[5];
console.log("cenas", cenas.map((x) => x.toFixed(2)).join(" "), "voz", vozes.map((v) => v.dur.toFixed(2)).join(" "));

const g = await abrir(9510);
try {
  await g.tam(1080, 1920); await g.ir(pathToFileURL(join(import.meta.dirname, "pecas", "quarto-r1.html")).href, 1500);
  await g.js("window.pronto().then(()=>1)");
  const pinta = (t) => g.js(`window.desenha(${t}, ${JSON.stringify(cenas)}), new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))`);
  const n = Math.round(total * FPS);
  for (let i = 0; i < n; i++) { await pinta(i / FPS); await g.foto(join(T, `q${String(i).padStart(4, "0")}.jpg`)); }
  await pinta(cenas[4] + 1.5); await g.foto(join(O, "quarto-r1-capa.jpg"));
  console.log("quadros", n);
} finally { g.fechar(); }

// Trilha e efeitos sintetizados (nada de terceiros), voz por cima.
const cada = ((cenas[2] - cenas[1]) * 0.74) / 12;
const eventos = [...Array(12).keys()].map((i) => ({ t: cenas[1] + i * cada, tipo: "pop" }))
  .concat([0.76, 0.84, 0.92].map((k) => ({ t: cenas[1] + (cenas[2] - cenas[1]) * k, tipo: "tique" })))
  .concat([0, 1, 2, 3, 4].map((i) => ({ t: cenas[2] + (i * (cenas[3] - cenas[2])) / 5, tipo: "pop" })))
  .concat([{ t: cenas[4] + 0.1, tipo: "ding" }]);
roda(comandoTrilha(ESTILOS[2], total, cenas.slice(1, 5), "trilha.wav", false));
roda(comandoEfeitos(eventos, total, "efeitos.wav", false));
const atrasos = vozes.map((_, i) => { const ms = Math.round((cenas[i] + 0.1) * 1000); return `[${i + 3}:a]adelay=${ms}|${ms},apad=whole_dur=${total}[v${i}]`; });
const filtro = [...atrasos, `[1:a]volume=0.22[m]`, `[2:a]volume=0.45[e]`, `[m][e]${vozes.map((_, i) => `[v${i}]`).join("")}amix=inputs=7:duration=first:dropout_transition=0,volume=7,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100[a]`].join(";");
roda(["-y", "-framerate", String(FPS), "-i", "q%04d.jpg", "-i", "trilha.wav", "-i", "efeitos.wav", ...vozes.flatMap((_, i) => ["-i", `v${i}.wav`]), "-filter_complex", filtro,
  "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high", "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-t", total.toFixed(3), "-movflags", "+faststart", join(O, "quarto-r1.mp4")]);
// Uma folha com um quadro a cada segundo, para conferir.
roda(["-y", "-i", join(O, "quarto-r1.mp4"), "-vf", "fps=1,scale=216:384,tile=6x3", "-frames:v", "1", join(O, "quarto-r1-folha.jpg")]);
console.log("ok", total.toFixed(2), "s");
process.exit();
