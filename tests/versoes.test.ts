import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { guardarVersao } from "../versoes.mjs";

let raiz: string, build: string, guarda: string;
const versao = (...nomes: string[]) => {
  rmSync(build, { recursive: true, force: true });
  mkdirSync(build);
  for (const n of nomes) writeFileSync(join(build, n), n);
};
const dia = (n: number) => new Date(Date.UTC(2026, 11, n));
beforeEach(() => {
  raiz = mkdtempSync(join(tmpdir(), "versoes-"));
  build = join(raiz, "build");
  guarda = join(raiz, "guarda");
});
afterEach(() => rmSync(raiz, { recursive: true, force: true }));

describe("guardarVersao", () => {
  it("a versão anterior continua lá depois do deploy, mesmo que tenha ficado muito tempo no ar", async () => {
    versao("app-1.css", "igual.js");
    expect(await guardarVersao(build, guarda, { agora: dia(1) })).toEqual({ copiados: 2, apagados: 0 });
    versao("app-2.css", "igual.js");
    expect(await guardarVersao(build, guarda, { agora: dia(25) })).toEqual({ copiados: 1, apagados: 0 });
    expect(readFileSync(join(guarda, "app-1.css"), "utf8")).toBe("app-1.css");
  });
  it("apaga só o que saiu de uso há mais de 7 dias", async () => {
    versao("app-1.css", "igual.js");
    await guardarVersao(build, guarda, { agora: dia(1) });
    versao("app-2.css", "igual.js");
    await guardarVersao(build, guarda, { agora: dia(2) });
    versao("app-3.css", "igual.js");
    expect(await guardarVersao(build, guarda, { agora: dia(10) })).toEqual({ copiados: 1, apagados: 1 });
    expect(readdirSync(guarda).sort()).toEqual([".versao.json", "app-2.css", "app-3.css", "igual.js"]);
  });
  it("lista estragada não impede de guardar", async () => {
    versao("app-1.css");
    mkdirSync(guarda);
    writeFileSync(join(guarda, ".versao.json"), "{quebrado");
    await guardarVersao(build, guarda, { agora: dia(1) });
    expect(existsSync(join(guarda, "app-1.css"))).toBe(true);
  });
});
