// O perfil público é cacheável: o loader não pode ler a sessão e /u/ não pode entrar na regra no-store.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (f: string) => readFileSync(f, "utf8");
const PROIBIDOS = ["obterUsuarioLogado", "getViewer", "request.headers", "Cookie", "requireAdmin", "exigirUsuario"];

describe("perfil público sem sessão", () => {
  it("o loader e a consulta não leem sessão", () => {
    const rota = ler("app/routes/perfil-publico.tsx");
    const loader = rota.slice(rota.indexOf("export async function loader"), rota.indexOf("export function meta"));
    const serv = ler("app/server/perfil/perfil.server.ts");
    const consulta = serv.slice(serv.indexOf("export async function perfilPublico"), serv.indexOf("export type MeuPerfil"));
    expect(loader.length).toBeGreaterThan(50);
    expect(consulta.length).toBeGreaterThan(50);
    for (const x of PROIBIDOS) {
      expect(loader, x).not.toContain(x);
      expect(consulta, x).not.toContain(x);
    }
  });

  it("/u/ fica fora da regra no-store", () => {
    const linha = ler("server-app.js")
      .split("\n")
      .find((l) => l.includes("(admin|api|login|"))!;
    const re = new RegExp(linha.slice(linha.indexOf("/^") + 1, linha.lastIndexOf("/.test")));
    expect(re.test("/admin")).toBe(true);
    expect(re.test("/u/fulano")).toBe(false);
    expect(re.test("/u/fulano.data")).toBe(false);
  });
});
