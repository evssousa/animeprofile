// Página que lê a sessão no loader mostra dados da conta: nunca pode ficar no cache da CDN nem do navegador, senão uma pessoa
// recebe a página de outra. Confere cada rota com a lista "no-store" do server-app.js.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ler = (a: string) => readFileSync(resolve(__dirname, "..", a), "utf8");
const lista = new RegExp(/if \(\/(\^\\\/\(admin\|api.*?)\/\.test\(req\.path\)/.exec(ler("server-app.js"))![1]!);
/** "u/:username/quarto" → "/u/x/quarto" */
const caminho = (r: string) => `/${r.replace(/:\w+\??/g, "x")}`;
const lerSessaoRe = /obterUsuarioLogado\(|lerSessao\(|getViewer\(|requireAutor\(/;

describe("páginas da conta fora do cache", () => {
  const rotas = [...ler("app/routes.ts").matchAll(/^\s*route\("([^"]+)", "(routes\/[^"/]+\.tsx)"/gm)].map((m) => ({
    // As conversas são rotas filhas: o endereço de verdade começa por /mensagens.
    rota: m[2]!.startsWith("routes/mensagens-") ? `mensagens/${m[1]}` : m[1]!,
    arquivo: m[2]!,
  }));

  it("acha as rotas e a lista do servidor", () => {
    expect(rotas.length).toBeGreaterThan(30);
    expect(lista.test("/conquistas")).toBe(true);
    expect(lista.test("/pessoas")).toBe(true);
    expect(lista.test("/conquistas.data")).toBe(true);
    expect(lista.test("/noticias")).toBe(false);
  });

  it("todo loader que lê a sessão está na lista ou manda no-store sozinho", () => {
    const vazando = rotas.filter(({ rota, arquivo }) => {
      const txt = ler(`app/${arquivo}`);
      const loader = /export async function loader[\s\S]*?\r?\n}\r?\n/.exec(txt)?.[0] ?? "";
      return lerSessaoRe.test(loader) && !lista.test(caminho(rota)) && !txt.includes("no-store");
    });
    expect(vazando).toEqual([]);
  });
});
