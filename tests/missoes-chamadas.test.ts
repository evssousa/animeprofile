// A regra permanente das Missões, em código (docs/plano-missoes.md): todo tipo de evento de `EVENTOS` precisa ser chamado em algum
// lugar do site. Recurso novo = tipo novo (ou missão nova de um tipo existente) + chamada a `registrarEvento`. Se este teste falha,
// falta ligar o tipo ao ponto do código onde a ação acontece.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { EVENTOS } from "~/lib/missoes/eventos";

function arquivos(dir: string, out: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) arquivos(p, out);
    else if (/\.(ts|tsx)$/.test(nome)) out.push(p);
  }
  return out;
}

const FORA = [join("app", "lib", "missoes"), join("app", "server", "missoes")];
const codigo = arquivos("app")
  .filter((p) => !FORA.some((f) => p.startsWith(f + sep)))
  .map((p) => readFileSync(p, "utf8"))
  .join("\n");
const leitores = readFileSync(join("app", "server", "missoes", "valores.server.ts"), "utf8");

/** Tipos cujo ponto de chamada ainda não foi ligado. Sai da lista na fatia que o liga (o teste abaixo cobra isso). */
const PENDENTES = new Set<string>(["ler_materia"]); // fatia 4: cronômetro de leitura (`useCronometroMissao`) + /api/eu/missoes

const ligado = (tipo: string) =>
  new RegExp(`registrarEvento\\(\\s*[\\w.]+\\s*,\\s*"${tipo}"`).test(codigo) ||
  new RegExp(`useCronometroMissao\\(\\s*"${tipo}"`).test(codigo) ||
  new RegExp(`(?:iniciarCronometro|concluirCronometro)\\(\\s*[\\w.]+\\s*,\\s*"${tipo}"`).test(codigo) ||
  new RegExp(`^\\s*(?:async\\s+)?${tipo}\\s*\\(`, "m").test(leitores) || // tipos "valor" lidos por LEITORES
  new RegExp(`^\\s*${tipo}\\s*:`, "m").test(leitores);

describe("Missões: todo tipo de evento está ligado ao site", () => {
  for (const e of EVENTOS) {
    if (PENDENTES.has(e.tipo)) continue;
    it(`"${e.tipo}" tem uma chamada (registrarEvento, cronômetro ou leitor)`, () => {
      expect(ligado(e.tipo), `Nenhum registrarEvento(userId, "${e.tipo}", ...) fora de app/lib/missoes e app/server/missoes. Ligue o tipo ao ponto do código onde a ação acontece.`).toBe(true);
    });
  }
  it("a lista de pendentes só tem tipos que de fato ainda não estão ligados", () => {
    for (const tipo of PENDENTES) {
      expect(EVENTOS.some((e) => e.tipo === tipo), `${tipo} não existe em EVENTOS`).toBe(true);
      expect(ligado(tipo), `${tipo} já está ligado: tire-o de PENDENTES`).toBe(false);
    }
  });
  it("quem chama `registrarEvento` usa um tipo que existe", () => {
    const tipos = new Set(EVENTOS.map((e) => e.tipo as string));
    for (const [, tipo] of codigo.matchAll(/registrarEvento\(\s*[\w.]+\s*,\s*"([a-z_]+)"/g)) expect(tipos.has(tipo), tipo).toBe(true);
  });
});
