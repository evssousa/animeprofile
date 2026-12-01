import { describe, expect, it } from "vitest";
import { conferirDenuncia, conferirMotivoEsconder, entraNaVitrine, lerAba, lerVisibilidade, paginaValida, podeVisitar, type EstadoQuarto } from "~/lib/mundo/vitrine";

const ok: EstadoQuarto = { visibility: "publico", hidden: false, donoAtivo: true, temUsername: true, temFoto: true, pecas: 5 };

describe("podeVisitar", () => {
  it("dono sempre vê, até privado e escondido", () => {
    expect(podeVisitar({ ...ok, visibility: "privado", hidden: true, donoAtivo: false }, true)).toBe(true);
  });
  it("visitante: só público, não escondido, ativo e com @", () => {
    expect(podeVisitar(ok, false)).toBe(true);
    expect(podeVisitar({ ...ok, visibility: "privado" }, false)).toBe(false);
    expect(podeVisitar({ ...ok, hidden: true }, false)).toBe(false);
    expect(podeVisitar({ ...ok, donoAtivo: false }, false)).toBe(false);
    expect(podeVisitar({ ...ok, temUsername: false }, false)).toBe(false);
  });
});

describe("entraNaVitrine", () => {
  it("precisa de foto e 5 peças", () => {
    expect(entraNaVitrine(ok)).toBe(true);
    expect(entraNaVitrine({ ...ok, pecas: 4 })).toBe(false);
    expect(entraNaVitrine({ ...ok, temFoto: false })).toBe(false);
    expect(entraNaVitrine({ ...ok, visibility: "privado" })).toBe(false);
  });
});

describe("leitura de parâmetros", () => {
  it("aba e visibilidade com lixo caem no padrão", () => {
    expect(lerAba("novos")).toBe("novos");
    expect(lerAba("xyz")).toBe("em-alta");
    expect(lerAba(null)).toBe("em-alta");
    expect(lerVisibilidade("privado")).toBe("privado");
    expect(lerVisibilidade("amigos")).toBe("publico");
  });
  it("página de 1 a 50", () => {
    expect(paginaValida("0")).toBe(1);
    expect(paginaValida("abc")).toBe(1);
    expect(paginaValida("999")).toBe(50);
    expect(paginaValida("3")).toBe(3);
    expect(paginaValida(null)).toBe(1);
  });
});

describe("denúncia e motivo de esconder", () => {
  it("confere motivo e nota", () => {
    expect(conferirDenuncia("x", "")).toBe("Escolha um motivo.");
    expect(conferirDenuncia("outro", "  ")).toBe("Conte em poucas palavras o que aconteceu.");
    expect(conferirDenuncia("ofensivo", "a".repeat(301))).toBe("Até 300 caracteres.");
    expect(conferirDenuncia("ofensivo", "")).toBeNull();
    expect(conferirDenuncia("outro", "tem um palavrão escrito com pufes")).toBeNull();
  });
  it("motivo de esconder: 5 a 200", () => {
    expect(conferirMotivoEsconder("abc")).not.toBeNull();
    expect(conferirMotivoEsconder("a".repeat(201))).not.toBeNull();
    expect(conferirMotivoEsconder("Palavrão com móveis")).toBeNull();
  });
});
