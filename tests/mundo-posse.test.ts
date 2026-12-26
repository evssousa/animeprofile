// Quarto otaku: posse de itens pelo usuário (entrega 5, fatia A).
import { describe, expect, it } from "vitest";
import { conferirPosseLayout, conferirPosseLook, limiteDe, problemaDoTamanhoUsuario, type InfoPosse } from "~/lib/mundo/posse";
import { lookPadrao, vestir } from "~/lib/mundo/avatar";

const info = new Map<number, InfoPosse>([
  [1, { nome: "Cama do kit", starter: true, status: "active" }],
  [2, { nome: "Kotatsu", starter: false, status: "active" }],
  [3, { nome: "Pufe velho", starter: true, status: "hidden" }],
  [4, { nome: "Rascunho", starter: false, status: "draft" }],
  [5, { nome: "Camiseta", starter: true, status: "active" }],
  [6, { nome: "Yukata", starter: false, status: "active" }],
]);
const pecas = (...ids: number[]) => ids.map((item) => ({ item }));
const nada = new Map<number, number>();

describe("posse no quarto", () => {
  it("kit inicial ativo não tem limite", () => {
    expect(limiteDe(info.get(1)!, 0, 0)).toBe(Infinity);
    expect(conferirPosseLayout(pecas(...Array(30).fill(1)), info, nada, nada)).toBeNull();
  });

  it("kit escondido só até o que já estava", () => {
    expect(conferirPosseLayout(pecas(3), info, nada, nada)).toMatch(/não tem “Pufe velho”/);
    expect(conferirPosseLayout(pecas(3), info, nada, new Map([[3, 1]]))).toBeNull();
    expect(conferirPosseLayout(pecas(3, 3), info, nada, new Map([[3, 1]]))).toMatch(/Você tem 1 de “Pufe velho” e o quarto usa 2/);
  });

  it("inventário limita as cópias", () => {
    expect(conferirPosseLayout(pecas(2, 2), info, new Map([[2, 2]]), nada)).toBeNull();
    expect(conferirPosseLayout(pecas(2, 2, 2), info, new Map([[2, 2]]), nada)).toBe("Você tem 2 de “Kotatsu” e o quarto usa 3.");
    expect(conferirPosseLayout(pecas(2), info, nada, nada)).toBe("Você não tem “Kotatsu”.");
  });

  it("não arranca o que já estava salvo", () => {
    expect(conferirPosseLayout(pecas(2), info, nada, new Map([[2, 1]]))).toBeNull();
  });

  it("rascunho só se já estava; item sumido recusa", () => {
    expect(conferirPosseLayout(pecas(4), info, new Map([[4, 5]]), nada)).toMatch(/não tem/);
    expect(conferirPosseLayout(pecas(4), info, nada, new Map([[4, 1]]))).toBeNull();
    expect(conferirPosseLayout(pecas(99), info, nada, nada)).toMatch(/não existe mais/);
  });
});

describe("posse no boneco", () => {
  it("roupa do kit passa; sem posse recusa; já vestida no mesmo slot passa", () => {
    expect(conferirPosseLook(vestir(lookPadrao(), "cima", { item: 5, variante: 0 }), info, nada, null)).toBeNull();
    const yukata = vestir(lookPadrao(), "inteiro", { item: 6, variante: 0 });
    expect(conferirPosseLook(yukata, info, nada, null)).toBe("Você não tem “Yukata”.");
    expect(conferirPosseLook(yukata, info, new Map([[6, 1]]), null)).toBeNull();
    expect(conferirPosseLook(yukata, info, nada, yukata)).toBeNull();
  });
});

describe("tamanho do quarto do usuário", () => {
  it("só quadrado, de 8 a 16", () => {
    expect(problemaDoTamanhoUsuario(10, 10)).toBeNull();
    expect(problemaDoTamanhoUsuario(10, 8)).toMatch(/inválido/);
    expect(problemaDoTamanhoUsuario(16, 16)).toBeNull(); // a compra é conferida ao salvar (quarto-estilos-db)
    expect(problemaDoTamanhoUsuario(18, 18)).toMatch(/inválido/);
  });
});
