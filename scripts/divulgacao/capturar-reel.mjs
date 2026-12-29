// Fotos do Reel quarto-r1: o quarto sendo montado peça por peça, as paredes em outras cores, os bonecos e a dança.
// Precisa do site local (scripts/video/saida/quarto-srv.mjs). Uso: node capturar-reel.mjs <estado.json>
import { readFileSync, mkdirSync } from "node:fs"; import { join } from "node:path"; import mysql from "mysql2/promise"; import sharp from "sharp";
import { abrir, espera } from "./chrome.mjs";
const B = "http://localhost:3157", e = JSON.parse(readFileSync(process.argv[2], "utf8")), O = join(import.meta.dirname, "saida", "reel");
mkdirSync(O, { recursive: true });
// A ordem em que as doze peças aparecem (nomes do catálogo).
const ORDEM = ["Tapete de sakura", "Futon", "Escrivaninha de estudos", "Cadeira gamer de orelhinhas", "Janela com noren", "Estante de mangás", "Sofá de nuvem", "Lanterna", "Bonsai", "TV de tubo", "Máquina de gashapon", "Kotatsu"];
const c = await mysql.createConnection({ host: "127.0.0.1", port: e.porta, user: e.usuario, database: e.nome });
const [[sala]] = await c.query("SELECT id, style FROM places WHERE user_id = ? AND kind = 'quarto'", [e.U.ana]);
const estilo = typeof sala.style === "string" ? JSON.parse(sala.style) : sala.style;
const [pecas] = await c.query("SELECT p.*, i.name FROM place_pieces p JOIN world_items i ON i.id = p.item_id WHERE p.place_id = ? ORDER BY p.id", [sala.id]);
const linha = ({ name, ...p }) => p;
const doze = ORDEM.map((n) => { const p = pecas.find((x) => x.name.startsWith(n)); if (!p) throw new Error("sem peça " + n); return p; });
const por = async (lista, parede = estilo.parede) => {
  await c.query("DELETE FROM place_pieces WHERE place_id = ?", [sala.id]);
  for (const p of lista) await c.query("INSERT INTO place_pieces SET ?", [linha(p)]);
  await c.query("UPDATE places SET version = version + 1, style = ? WHERE id = ?", [JSON.stringify({ ...estilo, parede }), sala.id]);
};
const g = await abrir(9504);
const conta = async (n) => { for (const [name, value] of [["ap_session", e.sess[n]], ["ap_logado", "1"]]) await g.cdp("Network.setCookie", { name, value, url: B }); };
const transparente = (sim) => g.cdp("Emulation.setDefaultBackgroundColorOverride", sim ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
const temCanvas = async (sel = "canvas") => { for (let i = 0; i < 90 && !(await g.js(`!!document.querySelector('${sel}')`)); i++) await espera(200); await espera(3000); };
// Deixa só o canvas do palco, sem fundo nenhum, e devolve onde ele está.
const soCanvas = (ultimo = false) => g.js(`(()=>{const l=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight);const c=${ultimo}?[...document.querySelectorAll('canvas')].pop():l[0];const s=document.createElement('style');s.textContent='html,body,body *{background:transparent!important;box-shadow:none!important;border-color:transparent!important;backdrop-filter:none!important}body *{visibility:hidden!important}';document.head.append(s);c.style.setProperty('visibility','visible','important');c.scrollIntoView({block:'center',behavior:'instant'});const r=c.getBoundingClientRect();return JSON.stringify([r.left,r.top+scrollY,r.width,r.height])})()`).then(JSON.parse);
const foto = async (nome, [x, y, w, h]) => { await transparente(true); await g.foto(join(O, nome + ".png"), { jpeg: false, x, y, w, h }); };
const soDanca = process.argv[3] === "danca"; // refaz só a dança
try {
  if (!soDanca) {
  await conta("beto"); await g.tam(1366, 900, 3);
  const estados = [...Array(13).keys()].map((n) => ["q" + n, doze.slice(0, n)]).concat([["q-cheio", pecas], ["q-cor1", pecas, "#dbe9f8"], ["q-cor2", pecas, "#d9cdf3"]]);
  for (const [nome, lista, parede] of estados) {
    await por(lista, parede); await transparente(false);
    await g.ir(`${B}/u/ana/quarto?v=${nome}`, 2000); await temCanvas();
    const r = await soCanvas(); await espera(300); await foto(nome, r); console.log(nome);
  }
  await por(pecas);
  // Todos os quartos recortados pela caixa do quarto cheio, para nada "pular".
  const { info } = await sharp(join(O, "q-cheio.png")).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const caixa = { left: -info.trimOffsetLeft, top: -info.trimOffsetTop, width: info.width, height: info.height };
  for (const [nome] of estados) await sharp(join(O, nome + ".png")).extract(caixa).toFile(join(O, nome + ".webp"));
  // Os bonecos grandes, pela tela de Avatar.
  await g.tam(1366, 900, 3);
  for (const n of ["ana", "lia", "caio", "duda", "rafa"]) {
    await conta(n); await transparente(false); await g.ir(`${B}/quarto/avatar?v=${n}`, 2000); await temCanvas();
    const r = await soCanvas(); await espera(300); await foto("b-" + n, r);
    await sharp(join(O, `b-${n}.png`)).trim({ threshold: 1 }).toFile(join(O, `b-${n}.webp`)); console.log("boneco", n);
  }
  }
  await g.tam(1366, 900, 3);
  // A dança: beto visita ana e escolhe "Dançar juntos"; o palco da dança é um segundo canvas, por cima do quarto.
  await conta("beto"); await transparente(false); await g.ir(`${B}/u/ana/quarto?v=danca`, 3000);
  await temCanvas();
  await g.js(`document.querySelector('button[title="Dançar juntos"]').click()`); await espera(4000);
  const r = await soCanvas(true); await transparente(true); await espera(300);
  for (let i = 0; i < 24; i++) { await g.foto(join(O, `d${i}.png`), { jpeg: false, x: r[0], y: r[1], w: r[2], h: r[3] }); await espera(60); }
  console.log("dança");
} catch (err) { console.error(err); process.exitCode = 1;
} finally { g.fechar(); await c.end(); process.exit(); }
