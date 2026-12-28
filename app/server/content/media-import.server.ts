// Recebe imagens copiadas do site antigo (script do PC) e grava em MEDIA_DIR, servidas em /media/<nome>.
// Nomes aceitos: figurinhas/<24 hex do sha256>[-w400].<ext> e <bucket>/<caminho> das imagens do Storage do site antigo
// (post-images, profile-media, images, feed-images). O nome nunca é reaproveitado (cache de 1 ano em /media).
import { randomUUID } from "node:crypto";
import { access, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { mediaDir } from "../../../server-paths.mjs";

export const MAX_MEDIA_BYTES = 15 * 1024 * 1024;
const EXT = "(png|jpe?g|webp|gif|avif)";
const NAME_FIGURINHA = new RegExp(`^figurinhas/[a-f0-9]{24}(-w400)?\\.${EXT}$`);
// Segmentos sem ponto no começo (nada de ".." nem arquivo oculto) e só caracteres simples.
const NAME_STORAGE = new RegExp(`^(post-images|profile-media|images|feed-images)(/[A-Za-z0-9_-][A-Za-z0-9._-]{0,150}){1,6}\\.${EXT}$`, "i");
export const isMediaName = (name: string) => name.length <= 400 && !name.includes("..") && (NAME_FIGURINHA.test(name) || NAME_STORAGE.test(name));

/** Assinatura dos bytes: PNG, JPEG, WebP, GIF ou AVIF. */
export function isImageBytes(b: Buffer): boolean {
  if (b.length < 12) return false;
  if (b[0] === 0x89 && b.toString("latin1", 1, 4) === "PNG") return true;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return true;
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return true;
  if (b.toString("latin1", 0, 3) === "GIF") return true;
  return b.toString("latin1", 4, 8) === "ftyp" && /avif|avis/.test(b.toString("latin1", 8, 16));
}

export class MediaError extends Error {}

export async function saveImportedMedia(name: string, bytes: Buffer): Promise<{ existia: boolean }> {
  if (!isMediaName(name)) throw new MediaError("nome inválido");
  if (bytes.length > MAX_MEDIA_BYTES) throw new MediaError("arquivo grande demais");
  if (!isImageBytes(bytes)) throw new MediaError("não é uma imagem");
  const target = join(mediaDir(), name);
  const exists = await access(target).then(() => true, () => false);
  if (exists) return { existia: true };
  await mkdir(dirname(target), { recursive: true });
  const tmp = `${target}.${randomUUID()}.tmp`;
  await writeFile(tmp, bytes);
  await rename(tmp, target);
  return { existia: false };
}

const OWN_KEY = /^[a-f0-9]{24}$/;

/**
 * Imagens próprias (robô e painel): /media/<pasta>/<24 hex>.webp e <24 hex>-640.webp. O nome vem do sha1 (do endereço da fonte,
 * no robô; do conteúdo, no painel), então repetir não duplica. Devolve o endereço público da imagem principal.
 */
/** `grande` (opcional): cópia em resolução maior, `<key>-g.webp`, só para as artes do Instagram e dos vídeos (o site usa a principal). */
export async function saveOwnMedia(pasta: "robo" | "painel" | "perfil" | "mundo" | "blog" | "patrocinado" | "feed", key: string, main: Buffer, thumb?: Buffer, grande?: Buffer): Promise<string> {
  if (!OWN_KEY.test(key)) throw new MediaError("chave inválida");
  for (const b of [main, thumb, grande].filter((x): x is Buffer => !!x)) {
    if (b.length > MAX_MEDIA_BYTES) throw new MediaError("arquivo grande demais");
    if (b.length < 12 || b.toString("latin1", 0, 4) !== "RIFF" || b.toString("latin1", 8, 12) !== "WEBP") throw new MediaError("não é WebP");
  }
  const dir = join(mediaDir(), pasta);
  await mkdir(dir, { recursive: true });
  const arquivos: [string, Buffer][] = [[`${key}.webp`, main]];
  if (thumb) arquivos.push([`${key}-640.webp`, thumb]);
  if (grande) arquivos.push([`${key}-g.webp`, grande]);
  for (const [name, bytes] of arquivos) {
    const target = join(dir, name);
    const tmp = `${target}.${randomUUID()}.tmp`;
    await writeFile(tmp, bytes);
    // O nome sai do conteúdo: se o arquivo já existe e está em uso (Windows recusa a troca), o que está lá serve.
    await rename(tmp, target).catch(async (e) => {
      await rm(tmp, { force: true });
      await access(target).catch(() => Promise.reject(e));
    });
  }
  return `/media/${pasta}/${key}.webp`;
}

/** Apaga do disco uma imagem própria de `pasta` e as versões menores dela. Endereço de outra pasta ou fora do padrão: não faz nada. */
export async function apagarMidia(pasta: "feed", url: string) {
  const key = new RegExp(`^/media/${pasta}/([a-f0-9]{24})\\.webp$`).exec(url)?.[1];
  if (!key) return;
  const nomes = [`${key}.webp`, `${key}-640.webp`, `${key}-g.webp`];
  // As menores ficam em _mini/<largura>/<caminho>.webp (miniaturas.mjs).
  const caminhos = nomes.flatMap((n) => [join(pasta, n), ...["320", "640", "960"].map((l) => join("_mini", l, pasta, `${n}.webp`))]);
  await Promise.all(caminhos.map((c) => rm(join(mediaDir(), c), { force: true }).catch((e) => console.error(`[media] não apaguei ${c}: ${(e as Error).message}`))));
}

/** Arquivo 3D do mundo otaku: /media/mundo/<24 hex>.glb (nome pelo conteúdo). Confere só a mágica "glTF"; o resto
 * (tamanho, triângulos, extensões) é conferido antes por `lerGlb`. */
export async function saveOwnModel(key: string, bytes: Buffer): Promise<string> {
  if (!OWN_KEY.test(key)) throw new MediaError("chave inválida");
  if (bytes.length < 12 || bytes.toString("latin1", 0, 4) !== "glTF") throw new MediaError("não é .glb");
  const dir = join(mediaDir(), "mundo");
  await mkdir(dir, { recursive: true });
  const target = join(dir, `${key}.glb`);
  const tmp = `${target}.${randomUUID()}.tmp`;
  await writeFile(tmp, bytes);
  await rename(tmp, target);
  return `/media/mundo/${key}.glb`;
}

/** Caminho no disco de um .glb do mundo (a partir do endereço público), ou null se o endereço não é desse formato. */
export function caminhoDoModelo(url: string): string | null {
  const m = /^\/media\/mundo\/([a-f0-9]{24})\.glb$/.exec(url);
  return m ? join(mediaDir(), "mundo", `${m[1]}.glb`) : null;
}

/** Imagens das matérias do robô (/media/robo). */
export const saveRobotMedia = (key: string, main: Buffer, thumb: Buffer, grande?: Buffer) => saveOwnMedia("robo", key, main, thumb, grande);
