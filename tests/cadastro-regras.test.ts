import { describe, expect, it } from "vitest";
import { dominioBloqueado, emailCanonico, forcaSenha, nomeGerado, sugerirDominio, usernameDoEmail, validarCadastro } from "~/lib/cadastro";

const base = { email: "ana@example.com", username: "ana_otaku", senha: "uma-senha-boa-1", idade: true, marketing: false };
const erros = (mudanca: Partial<typeof base>) => {
  const r = validarCadastro({ ...base, ...mudanca });
  return r.ok ? {} : r.erros;
};

describe("regras do cadastro", () => {
  it("e-mail canônico: +tag sai sempre, pontos só no Gmail", () => {
    expect(emailCanonico(" A.na+x@Gmail.com ")).toBe("ana@gmail.com");
    expect(emailCanonico("a.n.a@googlemail.com")).toBe("ana@gmail.com");
    expect(emailCanonico("a.na+promo@example.com")).toBe("a.na@example.com");
  });
  it("domínio bloqueado vale para os subdomínios, não para o sufixo solto", () => {
    const lista = new Set(["mailinator.com"]);
    expect(dominioBloqueado("mailinator.com", lista)).toBe(true);
    expect(dominioBloqueado("x.y.mailinator.com", lista)).toBe(true);
    expect(dominioBloqueado("naomailinator.com", lista)).toBe(false);
    expect(dominioBloqueado("com", new Set(["com"]))).toBe(false);
  });
  it("sugere o domínio certo", () => {
    expect(sugerirDominio("ana@gmial.com")).toBe("ana@gmail.com");
    expect(sugerirDominio("ana@gmail.com")).toBeNull();
  });
  it("força da senha e nome gerado", () => {
    expect([forcaSenha(""), forcaSenha("abc"), forcaSenha("12345678"), forcaSenha("abcdefgh"), forcaSenha("Abcdef1!xyz9")]).toEqual([0, 1, 1, 1, 4]);
    expect(nomeGerado("joao8812")).toBe(true);
    expect(nomeGerado("mariana")).toBe(false);
  });
  it("@ a partir do e-mail", () => {
    expect(usernameDoEmail("Ana.Lima+x@example.com")).toBe("ana.lima");
    expect(usernameDoEmail("admin@example.com")).toBe("admin_1");
  });
  it("valida por campo", () => {
    expect(validarCadastro(base).ok).toBe(true);
    expect(erros({ idade: false }).idade).toBeTruthy();
    expect(erros({ email: "ana@" }).email).toBeTruthy();
    expect(erros({ username: "cadastro" }).username).toContain("reservado");
    expect(erros({ senha: "curta" }).senha).toBeTruthy();
    expect(erros({ senha: "ana_otaku" }).senha).toContain("igual");
    expect(erros({ senha: "password" }).senha).toContain("comum");
    expect(erros({ senha: "password", idade: false }).senha).toContain("comum");
  });
});
