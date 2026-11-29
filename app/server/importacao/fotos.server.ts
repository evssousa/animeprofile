// Fotos de perfil da importação: arquivo do Storage antigo (no pacote) ou foto do Google (baixada) → WebP em /media/perfil.
// No ensaio só confere se o arquivo existe; nada é baixado nem gravado.
import { createHash } from "node:crypto";
import { access, readFile } from "node:fs/promises";
import { join, normalize } from "node:path";
import sharp from "sharp";
import { saveOwnMedia } from "~/server/content/media-import.server";
import { importDir } from "./pacote.server";

export type TipoFoto = "avatar" | "cover" | "background";
export type ResultadoFoto = { url: string | null; motivo?: "sem_arquivo" | "falha_download" | "invalida" | "formato" };

const STORAGE = /\/storage\/v1\/(?:object|render\/image)\/public\/profile-media\/([^?#]+)/;
const GOOGLE = /^https:\/\/lh\d\.googleusercontent\.com\//;

/** Caminho dentro de arquivos/profile-media para um endereço do Storage antigo, ou null. */
export function caminhoStorage(url: string): string | null {
  const m = url.match(STORAGE);
  if (!m) return null;
  const rel = normalize(decodeURIComponent(m[1])).replace(/\\/g, "/");
  return rel.startsWith("..") || rel.startsWith("/") ? null : rel;
}

export const ehGoogle = (url: string) => GOOGLE.test(url);

async function webp(bytes: Buffer, tipo: TipoFoto): Promise<Buffer> {
  const img = sharp(bytes, { animated: true }).rotate();
  const r = tipo === "avatar" ? img.resize(512, 512, { fit: "cover", position: "centre" }) : img.resize({ width: 1600, withoutEnlargement: true });
  return r.webp({ quality: 82 }).toBuffer();
}

/** Nome do arquivo: sha1 do conteúdo + tipo (o mesmo arquivo vira avatar e capa com cortes diferentes). */
const chave = (bytes: Buffer, tipo: TipoFoto) => createHash("sha1").update(bytes).update(tipo).digest("hex").slice(0, 24);

async function baixarGoogle(url: string): Promise<Buffer | null> {
  try {
    // Pede a foto em 512 px (o padrão do Google é 96).
    const u = url.replace(/=s\d+(-c)?$/, "=s512-c");
    const res = await fetch(u, { signal: AbortSignal.timeout(8000), redirect: "follow" });
    if (!res.ok) return null;
    const b = Buffer.from(await res.arrayBuffer());
    return b.length > 0 && b.length < 15 * 1024 * 1024 ? b : null;
  } catch {
    return null;
  }
}

/**
 * Converte a foto. `ensaio`: só confere (Storage: o arquivo está no pacote; Google: conta como "vai baixar").
 * Endereço que não é do Storage nem do Google, ou já é /media/..., fica como está.
 */
export async function importarFoto(url: string | null | undefined, tipo: TipoFoto, ensaio: boolean): Promise<ResultadoFoto> {
  if (!url) return { url: null };
  if (url.startsWith("/media/")) return { url };
  const rel = caminhoStorage(url);
  if (rel) {
    const arq = join(importDir(), "arquivos", "profile-media", rel);
    const existe = await access(arq).then(() => true, () => false);
    if (!existe) return { url: null, motivo: "sem_arquivo" };
    if (ensaio) return { url };
    try {
      const bytes = await readFile(arq);
      return { url: await saveOwnMedia("perfil", chave(bytes, tipo), await webp(bytes, tipo)) };
    } catch {
      return { url: null, motivo: "invalida" };
    }
  }
  if (ehGoogle(url)) {
    if (ensaio) return { url };
    const bytes = await baixarGoogle(url);
    if (!bytes) return { url: null, motivo: "falha_download" };
    try {
      return { url: await saveOwnMedia("perfil", chave(bytes, tipo), await webp(bytes, tipo)) };
    } catch {
      return { url: null, motivo: "invalida" };
    }
  }
  return { url: null, motivo: "formato" };
}
