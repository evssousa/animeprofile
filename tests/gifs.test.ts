import { describe, expect, it } from "vitest";
import { enderecoGifs, gifDoKlipy, lerGifs } from "~/lib/gifs";

describe("GIFs do Klipy", () => {
  it("só aceita endereço de imagem do Klipy", () => {
    expect(gifDoKlipy("https://static.klipy.com/a/b.webp")).toBe(true);
    expect(gifDoKlipy("https://static2.klipy.com/a.gif")).toBe(true);
    for (const u of ["http://static.klipy.com/a.gif", "https://static.klipy.com.mau.com/a.gif", "https://mau.com/?https://static.klipy.com/a", "javascript:alert(1)"]) expect(gifDoKlipy(u)).toBe(false);
  });

  it("busca sempre com o filtro mais forte", () => {
    const u = new URL(enderecoGifs("chave", "risada", 2, "x"));
    expect([u.searchParams.get("content_filter"), u.searchParams.get("q"), u.searchParams.get("page")]).toEqual(["high", "risada anime", "2"]);
  });

  it("lê a resposta na ordem e ignora item sem imagem", () => {
    const arq = (n: string) => ({ sm: { webp: { url: `https://static.klipy.com/${n}-p.webp` } }, md: { webp: { url: `https://static.klipy.com/${n}.webp` } } });
    const r = lerGifs({ result: true, data: { has_next: true, data: [{ id: 1, title: "um", file: arq("um") }, { id: 2 }, { id: 3, file: arq("tres") }] } })!;
    expect([r.itens.map((i) => i.id), r.temMais]).toEqual([["1", "3"], true]);
    expect(lerGifs({ result: false })).toBeNull();
  });
});
