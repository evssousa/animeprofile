// Guarda os arquivos de /assets (JS e CSS, com hash no nome) das versões recentes numa pasta que sobrevive ao deploy.
// Sem isto, a página que a CDN ou o navegador ainda tem da versão anterior pede arquivos que já não existem e abre sem estilo.
// Módulo sem dependência do resto do site: para usar em outro, copie e sirva a pasta depois da do build.
import { randomUUID } from "node:crypto";
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Lista dos arquivos da última versão que subiu. */
const LISTA = ".versao.json";

/**
 * Copia os arquivos de `origem` que faltam em `destino` e apaga os que saíram de uso há mais de `dias`.
 * O prazo da versão anterior conta de agora (quando ela saiu do ar), não de quando ela subiu.
 */
export async function guardarVersao(origem, destino, { dias = 7, agora = new Date() } = {}) {
  await mkdir(destino, { recursive: true });
  const atuais = (await readdir(origem, { withFileTypes: true })).filter((f) => f.isFile()).map((f) => f.name);
  const anteriores = await readFile(join(destino, LISTA), "utf8").then((t) => JSON.parse(t)).catch(() => []);
  let copiados = 0, apagados = 0;
  for (const nome of atuais) {
    const alvo = join(destino, nome);
    if (await stat(alvo).then(() => true, () => false)) continue;
    // Copia com outro nome e troca no fim: quem pedir no meio nunca recebe um arquivo pela metade.
    const tmp = join(destino, `.${randomUUID()}.tmp`);
    try {
      await copyFile(join(origem, nome), tmp);
      await rename(tmp, alvo);
    } finally {
      await rm(tmp, { force: true });
    }
    copiados++;
  }
  for (const nome of new Set([...atuais, ...(Array.isArray(anteriores) ? anteriores : [])])) await utimes(join(destino, nome), agora, agora).catch(() => undefined);
  await writeFile(join(destino, LISTA), JSON.stringify(atuais));
  const limite = agora.getTime() - dias * 86400_000;
  for (const f of await readdir(destino, { withFileTypes: true })) {
    if (!f.isFile() || f.name === LISTA) continue;
    const s = await stat(join(destino, f.name)).catch(() => null);
    if (s && s.mtimeMs < limite) {
      await rm(join(destino, f.name), { force: true });
      apagados++;
    }
  }
  return { copiados, apagados };
}
