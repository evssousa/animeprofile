// Fotografa o quarto de exemplo (fundo transparente) no site local, com 0, algumas e todas as peças.
// Precisa do site local com as contas de exemplo de pé. Uso: node capturar.mjs <estado.json>
import { readFileSync } from "node:fs"; import { join } from "node:path"; import mysql from "mysql2/promise";
import { abrir, espera } from "./chrome.mjs";
const B = "http://localhost:3157", e = JSON.parse(readFileSync(process.argv[2], "utf8")), O = join(import.meta.dirname, "saida");
const c = await mysql.createConnection({ host: "127.0.0.1", port: e.porta, user: e.usuario, database: e.nome });
const [[sala]] = await c.query("SELECT id FROM places WHERE user_id = ? AND kind = 'quarto'", [e.U.ana]);
const [pecas] = await c.query("SELECT * FROM place_pieces WHERE place_id = ? ORDER BY id", [sala.id]);
const g = await abrir(9501);
// Deixa só o canvas do palco, sem fundo nenhum.
const SO_CANVAS = `(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];if(!c)return '';const s=document.createElement('style');s.textContent='html,body,body *{background:transparent!important;box-shadow:none!important;border-color:transparent!important;backdrop-filter:none!important}body *{visibility:hidden!important}';document.head.append(s);c.style.setProperty('visibility','visible','important');c.scrollIntoView({block:'center'});const r=c.getBoundingClientRect();return JSON.stringify([r.left,r.top+scrollY,r.width,r.height])})()`;
try {
  for (const [name, value] of [["ap_session", e.sess.beto], ["ap_logado", "1"]]) await g.cdp("Network.setCookie", { name, value, url: B });
  await g.tam(1366, 900, 2);
  for (const n of [pecas.length, Math.round(pecas.length * 0.6), Math.round(pecas.length * 0.3), 0]) {
    // Só tira peças (da última para a primeira), então não precisa recolocar.
    if (n < pecas.length) await c.query("DELETE FROM place_pieces WHERE place_id = ? AND id >= ?", [sala.id, pecas[n].id]);
    await c.query("UPDATE places SET version = version + 1 WHERE id = ?", [sala.id]);
    await g.ir(`${B}/u/ana/quarto?v=${n}`, 2500);
    for (let i = 0; i < 90 && !(await g.js("!!document.querySelector('canvas')")); i++) await espera(200);
    await espera(3500);
    const r = await g.js(SO_CANVAS);
    if (!r) { console.log(n, "sem canvas"); continue; }
    const [x, y, w, h] = JSON.parse(r);
    await espera(400);
    await g.cdp("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
    await g.foto(join(O, `quarto-${n === pecas.length ? "cheio" : n}.png`), { jpeg: false, x, y, w, h });
    console.log("quarto com", n, "peças");
  }
} finally {
  g.fechar(); await c.end(); process.exit();
}
