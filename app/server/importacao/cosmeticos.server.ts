// Imagens dos catálogos de cosméticos (molduras, emblemas, conquistas). Copiadas do pacote como estão (sem converter:
// PNG com transparência não pode virar formato com perda) para /media/cosmeticos/<caminho>.
import { randomUUID } from "node:crypto";
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, normalize } from "node:path";
import { isImageBytes } from "~/server/content/media-import.server";
import { mediaDir } from "../../../server-paths.mjs";
import { importDir } from "./pacote.server";

const STORAGE = /\/storage\/v1\/(?:object|render\/image)\/public\/post-images\/([^?#]+)/;

/** Caminho dentro de arquivos/cosmeticos para o endereço de uma imagem de catálogo, ou null se não dá para saber. */
export function caminhoCosmetico(url: string): string | null {
  let rel: string | null = null;
  const m = url.match(STORAGE);
  if (m) rel = `post-images/${decodeURIComponent(m[1])}`;
  else if (/^\/(frames|events)\//.test(url)) rel = url.slice(1).split(/[?#]/)[0];
  if (!rel) return null;
  rel = normalize(rel).replace(/\\/g, "/");
  return rel.startsWith("..") || rel.startsWith("/") || !/\.(png|webp|jpe?g|gif)$/i.test(rel) ? null : rel;
}

/** Endereço novo da imagem (ou null). No ensaio só confere se o arquivo está no pacote. */
export async function importarCosmetico(url: string | null | undefined, ensaio: boolean): Promise<{ url: string | null; motivo?: "sem_arquivo" | "formato" | "invalida" }> {
  if (!url) return { url: null };
  if (url.startsWith("/media/")) return { url };
  const rel = caminhoCosmetico(url);
  if (!rel) return { url: null, motivo: "formato" };
  const origem = join(importDir(), "arquivos", "cosmeticos", rel);
  if (!(await access(origem).then(() => true, () => false))) return { url: null, motivo: "sem_arquivo" };
  const novo = `/media/cosmeticos/${rel}`;
  if (ensaio) return { url: novo };
  const bytes = await readFile(origem);
  if (!isImageBytes(bytes)) return { url: null, motivo: "invalida" };
  const destino = join(mediaDir(), "cosmeticos", rel);
  if (!(await access(destino).then(() => true, () => false))) {
    await mkdir(dirname(destino), { recursive: true });
    const tmp = `${destino}.${randomUUID()}.tmp`;
    await writeFile(tmp, bytes);
    await rename(tmp, destino);
  }
  return { url: novo };
}
