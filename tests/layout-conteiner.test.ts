// Garante o contêiner único das páginas (docs/plano-editar-perfil.md): largura e margens vêm de app/lib/layout.ts.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(__dirname, "..", "app");
function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "admin" ? [] : arquivos(p);
    return /\.tsx$/.test(n) ? [p] : [];
  });
}
// Exceções com motivo: rodapé e abas do anime (faixas próprias), coluna de leitura da prévia do editor do blog e coluna das mensagens
// (dentro do cartão da conversa, não é a largura da página).
const EXCECOES = ["layout/Footer.tsx", "AnimeTabs.tsx", "layout/Pagina.tsx", "blog/autor/EditorBlog.tsx", "mensagens/TelaConversa.tsx", "mensagens-grupo.tsx"];

const LARGURA = String.raw`max-w-\[(1328|1100|1180|900|760|720|640)px\]`;
const ASPAS = String.raw`[^"\x60\n]*`;
const RUIM = new RegExp(`mx-auto${ASPAS}${LARGURA}|${LARGURA}${ASPAS}mx-auto`);

describe("contêiner único das páginas", () => {
  it("nenhuma página escreve a largura máxima solta", () => {
    const ruins: string[] = [];
    for (const f of arquivos(RAIZ)) {
      if (EXCECOES.some((e) => f.split(String.fromCharCode(92)).join("/").endsWith(e))) continue;
      const t = readFileSync(f, "utf8");
      if (RUIM.test(t)) ruins.push(f);
    }
    expect(ruins).toEqual([]);
  });
});
