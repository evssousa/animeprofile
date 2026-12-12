// Regras puras de seguir, amizade, bloqueio e quem pode interagir (docs/plano-quarto-amizades-retorno.md).
import { describe, expect, it } from "vitest";
import { podeInteragir, relacaoEntre, PRIVACIDADES } from "~/lib/social/relacoes";

const base = { eu: "a", outro: "b", euSigo: false, meSegue: false, euBloqueei: false, meBloqueou: false };

describe("relacaoEntre", () => {
  it("cobre as relações; bloqueio vence o resto e a própria conta vence tudo", () => {
    expect(relacaoEntre(base)).toBe("nenhuma");
    expect(relacaoEntre({ ...base, euSigo: true })).toBe("seguindo");
    expect(relacaoEntre({ ...base, meSegue: true })).toBe("te_segue");
    expect(relacaoEntre({ ...base, euSigo: true, meSegue: true })).toBe("amigos");
    expect(relacaoEntre({ ...base, euSigo: true, meSegue: true, euBloqueei: true })).toBe("bloqueado");
    expect(relacaoEntre({ ...base, meBloqueou: true })).toBe("bloqueado");
    expect(relacaoEntre({ ...base, outro: "a", meBloqueou: true })).toBe("eu");
  });
});

describe("podeInteragir", () => {
  it("respeita a privacidade de quem recebe", () => {
    const tabela = { nenhuma: [true, false, false], seguindo: [true, false, false], te_segue: [true, true, false], amigos: [true, true, true], bloqueado: [false, false, false], eu: [false, false, false] } as const;
    for (const [relacao, esperado] of Object.entries(tabela)) {
      expect([relacao, PRIVACIDADES.map((p) => podeInteragir(relacao as keyof typeof tabela, p))]).toEqual([relacao, [...esperado]]);
    }
  });
});
