import { describe, expect, it } from "vitest";
import { cardHref, filterByTitle, NO_TOPO, POR_PAGINA, umPorMateria, upNext } from "~/lib/tv";

const k = (...keys: string[]) => keys.map((key) => ({ key }));

describe("Otaku TV: funções puras", () => {
  it("a fila 'A seguir' é circular a partir do vídeo atual e não repete o atual", () => {
    const items = k("a", "b", "c", "d", "e");
    expect(upNext(items, "c", 3).map((i) => i.key)).toEqual(["d", "e", "a"]);
    expect(upNext(items, "e", 4).map((i) => i.key)).toEqual(["a", "b", "c", "d"]);
    expect(upNext(items, "a", 2).map((i) => i.key)).toEqual(["b", "c"]);
  });

  it("sem vídeo atual, ou fora da lista, a fila começa pelo primeiro", () => {
    const items = k("a", "b", "c");
    expect(upNext(items, null, 2).map((i) => i.key)).toEqual(["a", "b"]);
    expect(upNext(items, "zzz", 5).map((i) => i.key)).toEqual(["a", "b", "c"]);
    expect(upNext(k("a"), "a", 3)).toEqual([]);
  });

  it("mostra um vídeo por matéria e cada vídeo uma vez; trailers (sem matéria) ficam todos", () => {
    const v = (id: string, postUrl: string | null) => ({ id, postUrl });
    const lista = [v("a", "/1"), v("b", "/1"), v("a", "/2"), v("c", "/2"), v("d", null), v("e", null), v("d", null)];
    expect(umPorMateria(lista).map((x) => x.id)).toEqual(["a", "c", "d", "e"]);
  });

  it("a grade de cada página fecha com 4 e com 2 por linha", () => {
    expect((POR_PAGINA - NO_TOPO) % 4).toBe(0);
  });

  it("o link do cartão mantém aba, busca e página, e troca só o vídeo", () => {
    expect(cardHref({}, "AAAAAAAAAAA")).toBe("/otaku-tv?v=AAAAAAAAAAA");
    expect(cardHref({ tab: "materias" }, "AAAAAAAAAAA")).toBe("/otaku-tv?v=AAAAAAAAAAA");
    expect(cardHref({ tab: "trailers", q: "naruto", pagina: 2 }, "BBBBBBBBBBB")).toBe("/otaku-tv?tab=trailers&q=naruto&pagina=2&v=BBBBBBBBBBB");
    expect(cardHref({ pagina: 1 }, "C")).toBe("/otaku-tv?v=C");
  });

  it("a busca pelo título ignora acento e maiúscula", () => {
    const list = [{ title: "Pokémon: novo trailer" }, { title: "Naruto volta" }];
    expect(filterByTitle(list, "pokemon")).toEqual([list[0]]);
    expect(filterByTitle(list, "NARUTO")).toEqual([list[1]]);
    expect(filterByTitle(list, "  ")).toEqual(list);
    expect(filterByTitle(list, "xyz")).toEqual([]);
  });
});
