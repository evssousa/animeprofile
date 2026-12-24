// Versões menores das imagens de /media, criadas no primeiro pedido e guardadas em <MEDIA_DIR>/_mini/<largura>/<caminho>.webp.
// Endereço: /media/_mini/<largura>/<caminho do original>.webp (montado por `mini()` em app/lib/images.ts). Os originais nunca mudam.
// Módulo sem dependência do resto do site: para usar em outro, copie e monte depois do express.static da pasta.
import { randomUUID } from "node:crypto";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/** Largura → qualidade do WebP. Lista fechada: ninguém enche o disco pedindo larguras inventadas. */
const LARGURAS = { 320: 70, 640: 70, 960: 66 };
/** Quantas imagens são convertidas ao mesmo tempo (as outras esperam a vez). */
const SIMULTANEAS = 2;

/** "/960/robo/x.webp.webp" → { largura: 960, original: "robo/x.webp" }; null se o endereço não vale. Pasta com "_" é privada. */
export function lerEndereco(caminho) {
  let limpo;
  try {
    limpo = decodeURIComponent(caminho);
  } catch {
    return null;
  }
  const m = /^\/(\d+)\/(.+\.(?:webp|png|jpe?g|avif))\.webp$/i.exec(limpo);
  if (!m || !Object.hasOwn(LARGURAS, m[1]) || /[\\:\0]/.test(m[2])) return null;
  if (m[2].split("/").some((p) => !p || p.startsWith(".") || p.startsWith("_"))) return null;
  return { largura: Number(m[1]), original: m[2] };
}

export function miniaturas(raiz) {
  const emCurso = new Map();
  const espera = [];
  let ativas = 0;

  async function naVez(fn) {
    if (ativas >= SIMULTANEAS) await new Promise((ok) => espera.push(ok));
    else ativas++;
    try {
      return await fn();
    } finally {
      const proximo = espera.shift();
      if (proximo) proximo();
      else ativas--;
    }
  }

  async function criar(origem, destino, largura) {
    const { default: sharp } = await import("sharp");
    const bytes = await sharp(origem).rotate().resize({ width: largura, withoutEnlargement: true }).webp({ quality: LARGURAS[largura] }).toBuffer();
    await mkdir(dirname(destino), { recursive: true });
    const tmp = `${destino}.${randomUUID()}.tmp`;
    try {
      await writeFile(tmp, bytes);
      await rename(tmp, destino);
    } catch (e) {
      await rm(tmp, { force: true }).catch(() => undefined);
      throw e;
    }
  }

  return async (req, res) => {
    const alvo = req.method === "GET" || req.method === "HEAD" ? lerEndereco(req.path) : null;
    const origem = alvo && join(raiz, alvo.original);
    if (!alvo || !(await stat(origem).then((s) => s.isFile(), () => false))) return res.status(404).set("Cache-Control", "no-store").end();
    const destino = join(raiz, "_mini", String(alvo.largura), `${alvo.original}.webp`);
    try {
      if (!emCurso.has(destino)) emCurso.set(destino, naVez(() => criar(origem, destino, alvo.largura)).finally(() => emCurso.delete(destino)));
      await emCurso.get(destino);
      res.sendFile(destino, { immutable: true, maxAge: "1y" });
    } catch (e) {
      // Não deu para converter (arquivo estranho, disco cheio): entrega o original, sem guardar em cache.
      console.error("[miniaturas]", alvo.original, e?.message ?? e);
      res.set("Cache-Control", "no-store").redirect(302, `/media/${alvo.original.split("/").map(encodeURIComponent).join("/")}`);
    }
  };
}
