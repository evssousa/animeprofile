// Leitura do pacote de importação (docs/plano-contas-fase2.md, passo 1.9). O pacote é gerado na VPS a partir do dump
// de 15/11 (scripts/import/gerar-pacote.sh) e montado só leitura em IMPORT_DIR. Nada daqui devolve valores das linhas
// para a tela: só nomes de tabela, contagens, colunas e tamanhos.
import { createReadStream } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { etapaValida, type EtapaId } from "./etapas";

export type Manifesto = { versao: number; dump: string; dump_sha256: string; dump_data: string; gerado_em: string };
export type TabelaPacote = { tabela: string; etapa: EtapaId; destino: "importar" | "arquivar"; linhas: number | null; bytes: number; colunas: string[] };
export type BucketPacote = { bucket: string; arquivos: number; bytes: number };
export type ColunaEsquema = { tabela: string; coluna: string; posicao: number; data_type: string; udt_name: string; nullable: boolean; default: string | null; tamanho: number | null; precisao: number | null; escala: number | null };
export type ChaveEsquema = { tabela: string; nome: string; kind: "p" | "u" | "f"; def: string };
export type Pacote = { id: string; manifesto: Manifesto; tabelas: TabelaPacote[]; buckets: BucketPacote[]; bytes: number };

export const importDir = () => process.env.IMPORT_DIR || "";

/** Identificador do pacote: muda quando o pacote é gerado de novo (ensaios antigos deixam de valer). */
export const idPacote = (m: Manifesto) => `${m.dump_sha256.slice(0, 16)}@${m.gerado_em}`;

/** Lê "tabela<TAB>etapa<TAB>destino" (comentários e linhas vazias ignorados). */
export function lerListaTabelas(texto: string): { tabela: string; etapa: EtapaId; destino: "importar" | "arquivar" }[] {
  return texto
    .split("\n")
    .map((l) => l.replace(/\r$/, ""))
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => {
      const [tabela, etapa, destino] = l.split("\t");
      if (!tabela || !etapa || !etapaValida(etapa) || (destino !== "importar" && destino !== "arquivar")) throw new Error(`linha inválida em tabelas.txt: ${l.slice(0, 60)}`);
      return { tabela, etapa, destino };
    });
}

async function contarLinhas(arquivo: string): Promise<number> {
  let n = 0;
  const rl = createInterface({ input: createReadStream(arquivo), crlfDelay: Infinity });
  for await (const l of rl) if (l) n++;
  return n;
}

async function primeiraLinha(arquivo: string): Promise<string | null> {
  const rl = createInterface({ input: createReadStream(arquivo), crlfDelay: Infinity });
  for await (const l of rl) {
    rl.close();
    return l || null;
  }
  return null;
}

async function tamanhoPasta(pasta: string): Promise<{ arquivos: number; bytes: number }> {
  let arquivos = 0;
  let bytes = 0;
  for (const e of await readdir(pasta, { withFileTypes: true, recursive: true })) {
    if (!e.isFile()) continue;
    arquivos++;
    bytes += (await stat(join(e.parentPath, e.name))).size;
  }
  return { arquivos, bytes };
}

let cache: { dir: string; em: number; pacote: Pacote | null } | null = null;
const CACHE_MS = 10 * 60_000;

/** O pacote montado, ou `null` se não houver (pasta ausente ou sem manifest.json). Erros de leitura sobem. */
export async function lerPacote({ semCache = false } = {}): Promise<Pacote | null> {
  const dir = importDir();
  if (!dir) return null;
  if (!semCache && cache && cache.dir === dir && Date.now() - cache.em < CACHE_MS) return cache.pacote;

  let manifesto: Manifesto;
  try {
    manifesto = JSON.parse(await readFile(join(dir, "manifest.json"), "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      cache = { dir, em: Date.now(), pacote: null };
      return null;
    }
    throw e;
  }

  const lista = lerListaTabelas(await readFile(join(dir, "tabelas.txt"), "utf8"));
  const tabelas: TabelaPacote[] = [];
  let bytes = 0;
  for (const t of lista) {
    const arq = join(dir, "tabelas", `${t.tabela}.jsonl`);
    const st = await stat(arq).catch(() => null);
    if (!st) {
      tabelas.push({ ...t, linhas: null, bytes: 0, colunas: [] });
      continue;
    }
    const l1 = await primeiraLinha(arq);
    tabelas.push({ ...t, linhas: await contarLinhas(arq), bytes: st.size, colunas: l1 ? Object.keys(JSON.parse(l1)) : [] });
    bytes += st.size;
  }

  const buckets: BucketPacote[] = [];
  const pastaArq = join(dir, "arquivos");
  for (const e of await readdir(pastaArq, { withFileTypes: true }).catch(() => [])) {
    if (!e.isDirectory()) continue;
    const t = await tamanhoPasta(join(pastaArq, e.name));
    buckets.push({ bucket: e.name, ...t });
    bytes += t.bytes;
  }
  buckets.sort((a, b) => a.bucket.localeCompare(b.bucket));

  const pacote: Pacote = { id: idPacote(manifesto), manifesto, tabelas, buckets, bytes };
  cache = { dir, em: Date.now(), pacote };
  return pacote;
}

/** Linhas de uma tabela do pacote, uma a uma (para o importador). */
export async function* linhas(tabela: string): AsyncGenerator<Record<string, unknown>> {
  if (!/^[a-z_]+\.[a-z0-9_]+$/.test(tabela)) throw new Error("nome de tabela inválido");
  const rl = createInterface({ input: createReadStream(join(importDir(), "tabelas", `${tabela}.jsonl`)), crlfDelay: Infinity });
  for await (const l of rl) if (l) yield JSON.parse(l);
}

let esquemaCache: { dir: string; colunas: ColunaEsquema[]; chaves: ChaveEsquema[] } | null = null;

/** Colunas e chaves de uma tabela do antigo, como o esquema.jsonl do pacote descreve. */
export async function esquema(tabela: string): Promise<{ colunas: ColunaEsquema[]; chaves: ChaveEsquema[] }> {
  const dir = importDir();
  if (!esquemaCache || esquemaCache.dir !== dir) {
    const itens = (await readFile(join(dir, "esquema.jsonl"), "utf8")).split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
    esquemaCache = { dir, colunas: itens.filter((x) => x.tipo === "coluna"), chaves: itens.filter((x) => x.tipo === "chave") };
  }
  return {
    colunas: esquemaCache.colunas.filter((c) => c.tabela === tabela).sort((a, b) => a.posicao - b.posicao),
    chaves: esquemaCache.chaves.filter((c) => c.tabela === tabela),
  };
}

/** Só para testes. */
export function limparCachePacote() {
  cache = null;
  esquemaCache = null;
}
