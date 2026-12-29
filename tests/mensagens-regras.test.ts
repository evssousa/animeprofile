// Regras puras das Mensagens (docs/plano-mensagens.md).
import { describe, expect, it } from "vitest";
import { agrupar, conferirMensagem, partesDoTexto, privacidadeDe, quemPode } from "~/lib/mensagens";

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

describe("o que a tela monta", () => {
  const m = (em: string, minha: boolean) => ({ em, minha });
  it("junta falas seguidas e separa por dia", () => {
    const agora = Date.parse("2026-12-29T18:00:00Z");
    const g = agrupar([m("2026-12-28T14:00:00Z", false), m("2026-12-29T14:00:00Z", false), m("2026-12-29T14:02:00Z", false), m("2026-12-29T14:03:00Z", true)], agora);
    expect(g.map((x) => [x.dia, x.primeiro, x.ultimo])).toEqual([["Ontem", true, true], ["Hoje", true, false], [null, false, true], [null, true, true]]);
  });
  it("só http e https viram link, sem a pontuação do fim", () => {
    expect(partesDoTexto("veja https://a.com/x. ok")).toEqual([{ texto: "veja ", link: false }, { texto: "https://a.com/x", link: true }, { texto: ". ok", link: false }]);
    expect(partesDoTexto("javascript:alert(1)").every((p) => !p.link)).toBe(true);
  });
});
