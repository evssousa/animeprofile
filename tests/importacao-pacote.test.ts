// Leitura do pacote de importação (só dados inventados).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { esquema, lerListaTabelas, lerPacote, limparCachePacote, linhas } from "~/server/importacao/pacote.server";

let dir: string;

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "pacote-"));
  mkdirSync(join(dir, "tabelas"));
  mkdirSync(join(dir, "arquivos", "profile-media", "u1"), { recursive: true });
  writeFileSync(join(dir, "manifest.json"), JSON.stringify({ versao: 1, dump: "x.backup", dump_sha256: "abcdef0123456789ffff", dump_data: "2026-11-15", gerado_em: "2026-11-29T20:00:00Z" }));
  writeFileSync(join(dir, "tabelas.txt"), "auth.users\tcontas\timportar\npublic.profiles\tperfis\timportar\npublic.otaku_rooms\tarquivo\tarquivar\n");
  writeFileSync(join(dir, "tabelas", "auth.users.jsonl"), '{"id":"u1","email":"a@example.com"}\n{"id":"u2","email":"b@example.com"}\n');
  writeFileSync(join(dir, "tabelas", "public.profiles.jsonl"), '{"id":"u1","username":"fulano","bio":"linha\\ncom quebra"}\n');
  writeFileSync(join(dir, "arquivos", "profile-media", "u1", "a.webp"), "12345");
  writeFileSync(join(dir, "esquema.jsonl"), '{"tipo":"coluna","tabela":"public.profiles","coluna":"username","posicao":2}\n{"tipo":"coluna","tabela":"public.profiles","coluna":"id","posicao":1}\n{"tipo":"chave","tabela":"public.profiles","nome":"pk","kind":"p","def":"PRIMARY KEY (id)"}\n');
  process.env.IMPORT_DIR = dir;
  limparCachePacote();
});

afterAll(() => {
  delete process.env.IMPORT_DIR;
  rmSync(dir, { recursive: true, force: true });
});

describe("pacote de importação", () => {
  it("lê manifesto, contagens, colunas e arquivos; tabela ausente fica com linhas null", async () => {
    const p = (await lerPacote({ semCache: true }))!;
    expect(p.id).toBe("abcdef0123456789@2026-11-29T20:00:00Z");
    expect(p.tabelas.map((t) => [t.tabela, t.etapa, t.destino, t.linhas])).toEqual([
      ["auth.users", "contas", "importar", 2],
      ["public.profiles", "perfis", "importar", 1],
      ["public.otaku_rooms", "arquivo", "arquivar", null],
    ]);
    expect(p.tabelas[1].colunas).toEqual(["id", "username", "bio"]);
    expect(p.buckets).toEqual([{ bucket: "profile-media", arquivos: 1, bytes: 5 }]);
  });

  it("linhas() devolve cada registro, com quebras de linha preservadas", async () => {
    const todas = [];
    for await (const l of linhas("public.profiles")) todas.push(l);
    expect(todas).toEqual([{ id: "u1", username: "fulano", bio: "linha\ncom quebra" }]);
    await expect(linhas("../segredo").next()).rejects.toThrow("inválido");
  });

  it("esquema() ordena colunas pela posição", async () => {
    const e = await esquema("public.profiles");
    expect(e.colunas.map((c) => c.coluna)).toEqual(["id", "username"]);
    expect(e.chaves).toHaveLength(1);
  });

  it("sem pasta ou sem manifesto: null", async () => {
    process.env.IMPORT_DIR = join(dir, "nao-existe");
    expect(await lerPacote({ semCache: true })).toBeNull();
    process.env.IMPORT_DIR = dir;
  });

  it("tabelas.txt inválido é recusado", () => {
    expect(() => lerListaTabelas("a.b\tetapa-que-nao-existe\timportar")).toThrow();
    expect(lerListaTabelas("# comentário\n\na.b\tsocial\tarquivar\r\n")).toEqual([{ tabela: "a.b", etapa: "social", destino: "arquivar" }]);
  });
});
