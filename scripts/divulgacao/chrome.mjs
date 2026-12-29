// Chrome sem janela, só o que as peças precisam: abrir, tamanho, navegar, rodar código e fotografar.
import { spawn } from "node:child_process"; import { mkdtempSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const EXE = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

export async function abrir(porta = 9500) {
  const ch = spawn(EXE, ["--headless=new", `--remote-debugging-port=${porta}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "ap-div-"))}`, "--no-first-run", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
  let alvo;
  for (let i = 0; i < 120 && !alvo; i++) {
    try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((x) => x.type === "page"); } catch {}
    await espera(300);
  }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0;
  const pend = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)?.(m.result ?? m); pend.delete(m.id); } };
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (e) => (await cdp("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  await cdp("Page.enable");
  const tam = (width, height, escala = 1) => cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: escala, mobile: false });
  const ir = async (url, ms = 900) => { await cdp("Page.navigate", { url }); await espera(ms); await js("document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>0))))"); };
  const foto = async (arq, { jpeg = true, x = 0, y = 0, w, h } = {}) => {
    const r = await cdp("Page.captureScreenshot", { format: jpeg ? "jpeg" : "png", ...(jpeg ? { quality: 92 } : {}), ...(w ? { captureBeyondViewport: true, clip: { x, y, width: w, height: h, scale: 1 } } : {}) });
    writeFileSync(arq, Buffer.from(r.data, "base64"));
  };
  return { cdp, js, tam, ir, foto, fechar: () => ch.kill() };
}
