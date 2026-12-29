// Regras puras das Mensagens (docs/plano-mensagens.md).
import { describe, expect, it } from "vitest";
import { conferirMensagem, privacidadeDe, quemPode } from "~/lib/mensagens";

const R = (euSigo: boolean, meSegue: boolean) => ({ euSigo, meSegue });

describe("quem pode começar uma conversa", () => {
  it("o padrão é só amigos", () => {
    expect(privacidadeDe(null)).toBe("mutuals");
    expect(quemPode("mutuals", R(true, true))).toBe("direto");
    expect(quemPode("mutuals", R(true, false))).toBe("nao");
    expect(quemPode("mutuals", R(false, true))).toBe("nao");
  });
  it("com pedidos liberados, amigo ou quem a pessoa segue entra direto", () => {
    expect(quemPode("everyone", R(false, false))).toBe("pedido");
    expect(quemPode("everyone", R(true, false))).toBe("pedido");
    expect(quemPode("everyone", R(false, true))).toBe("direto");
  });
  it("ninguém é ninguém, nem amigo", () => expect(quemPode("none", R(true, true))).toBe("nao"));
});

describe("texto da mensagem", () => {
  it("limites de tamanho, linhas e links", () => {
    expect(conferirMensagem("  ", false).ok).toBe(false);
    expect(conferirMensagem("oi", false)).toEqual({ ok: true, texto: "oi" });
    expect(conferirMensagem("ab ".repeat(400), false).ok).toBe(false);
    expect(conferirMensagem("a\n".repeat(31) + "b", false).ok).toBe(false);
    expect(conferirMensagem("http://a.com http://b.com http://c.com", false).ok).toBe(false);
  });
  it("pedido é curto e sem link", () => {
    expect(conferirMensagem("veja https://a.com", true).ok).toBe(false);
    expect(conferirMensagem("ab ".repeat(101), true).ok).toBe(false);
    expect(conferirMensagem("ab ".repeat(101), false).ok).toBe(true);
  });
});
