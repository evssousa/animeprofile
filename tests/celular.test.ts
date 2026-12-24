// Regras do celular (docs/design.md): letra de 11 px ou mais e grade com coluna base (sem ela, a tela corta à direita).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const arquivos = (readdirSync("app", { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => join("app", f));
const classes = arquivos.flatMap((f) => (readFileSync(f, "utf8").match(/"[^"\n]*"|`[^`\n]*`/g) ?? []).map((t) => ({ f, t })));

describe("celular", () => {
  it("não usa letra menor que 11 px", () => {
    const ruins = classes.filter(({ t }) => /text-\[(?:\d(?:\.\d+)?|10(?:\.\d+)?)px\]|text-\[0\.[0-5]\d*rem\]|text-\[0\.6[0-8]?\d*rem\]/.test(t));
    expect(ruins).toEqual([]);
  });

  it("grade que muda de colunas por tamanho de tela tem coluna base", () => {
    const ruins = classes.filter(({ t }) => /(?<![\w:-])grid(?![\w-])/.test(t) && /(?:sm|md|lg|xl|2xl):grid-cols-/.test(t) && !/(?<![\w:-])(?:grid-cols-|grid-flow|auto-cols)/.test(t));
    expect(ruins).toEqual([]);
  });
});
