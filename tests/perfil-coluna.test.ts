// Coluna do perfil: ordem das conquistas, gosto em animes e quem fica ao lado do texto. docs/plano-coluna-perfil.md.
import { describe, expect, it } from "vitest";
import { alturaDoTexto, alturaSobre, repartirBlocos, TETO_MINIMO, tetoDoTexto } from "~/lib/perfil/coluna";
import { gostoEmAnimes, ordenarConquistas, sistemaDaConquista, type ConquistaPerfil } from "~/lib/perfil/conquistas";

const c = (id: string, raridade: ConquistaPerfil["raridade"]): ConquistaPerfil => ({ id, raridade, nome: id, texto: "", icone: null, imagem: null, sistema: null });
const blocos = [{ bloco: "conquistas" as const, altura: 180 }, { bloco: "gosto" as const, altura: 200 }, { bloco: "nakamas" as const, altura: 204 }];

describe("coluna do perfil", () => {
  it("cada conquista sabe o sistema dela", () => {
    const casos = [["blog_posts_promoted", "blog"], ["event_feed_poster_legacy", "feed"], ["room_items_placed", "quarto"], ["stickers_collected", "figurinhas"], ["sticker_evolution", "figurinhas"], ["streak_days", "checkin"], ["posts_read", null], ["level_reached", null], [null, null]] as const;
    for (const [tipo, sistema] of casos) expect(sistemaDaConquista(tipo), String(tipo)).toBe(sistema);
  });
  it("escolhidas na ordem do dono, depois as mais raras; escolhida que sumiu não atrapalha", () => {
    const todas = [c("a", "comum"), c("b", "lendario"), c("c", "raro"), c("d", "raro")];
    expect(ordenarConquistas(todas, []).map((x) => x.id)).toEqual(["b", "c", "d", "a"]);
    expect(ordenarConquistas(todas, ["d", "sumiu", "a"]).map((x) => x.id)).toEqual(["d", "a", "b", "c"]);
  });
  it("gosto: precisa de 3 animes com gênero, conta cada gênero uma vez por anime e fica com 3", () => {
    expect(gostoEmAnimes([["Ação"], ["Ação"], []])).toBeNull();
    expect(gostoEmAnimes([["Ação", "Ação", "Drama"], ["Ação", "Comédia"], ["Drama", "Romance"], []])).toEqual({ total: 3, generos: [{ nome: "Ação", vezes: 2 }, { nome: "Drama", vezes: 2 }, { nome: "Comédia", vezes: 1 }] });
  });
  it("texto curto leva um bloco ao lado e desce os outros; texto longo leva todos", () => {
    const curto = repartirBlocos(alturaSobre("<h3>Oi</h3><p>Gosto de reler mangá.</p>", 3), blocos);
    expect(curto).toMatchObject({ lado: ["conquistas"], embaixo: ["gosto", "nakamas"] });
    const longo = repartirBlocos(alturaSobre(`<p>${"palavra ".repeat(300)}</p>`, 3), blocos);
    expect(longo).toMatchObject({ lado: ["conquistas", "gosto", "nakamas"], embaixo: [], alturaLado: 656 });
    expect(repartirBlocos(500, [])).toEqual({ lado: [], embaixo: [], alturaLado: 0 });
  });
  it("altura e teto do texto", () => {
    expect(alturaDoTexto(null)).toBe(0);
    expect(alturaDoTexto('<p><img src="/x.webp"></p>')).toBe(320);
    expect(tetoDoTexto(656, 3)).toBe(432);
    expect(tetoDoTexto(180, 3)).toBe(TETO_MINIMO);
  });
});
