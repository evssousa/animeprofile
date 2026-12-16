// Corpo da matéria paga: pedidos no formato antigo (link em campo, vídeo sem marca) continuam gerando o mesmo corpo.
import { describe, expect, it } from "vitest";
import { montarCorpo } from "~/patrocinado/rascunho.server";

const base = {
  title: "Título de exemplo",
  advertiser: "Loja X" as string | null,
  images: [
    { file: "aa11.webp", w: 1200, h: 675, credit: "Foto A" },
    { file: "bb22.webp", w: 800, h: 450, credit: "" },
    { file: "cc33.webp", w: 800, h: 450, credit: "" },
  ],
  videoUrl: "https://youtu.be/dQw4w9WgXcQ" as string | null,
};
const exemplos = [
  { ...base, bodyText: "## Chegou\n\nPrimeiro parágrafo com a loja nova.\n\n[imagem:cc33]\n\nSegundo parágrafo.\n\n- um\n- dois\n\n> citado", links: [{ url: "https://a.com/x", label: "loja nova" }, { url: "https://b.com", label: "não aparece" }] },
  { ...base, videoUrl: null, bodyText: "Um.\n\nDois.\n\nTrês.\n\nQuatro.", links: [] },
  { ...base, images: base.images.slice(0, 1), advertiser: null, bodyText: "## Só título\n\n- item com oferta", links: [{ url: "https://www.c.com", label: "" }, { url: "https://d.com", label: "oferta" }] },
];

describe("corpo do pedido", () => {
  it("formato antigo não mudou", () => {
    expect(exemplos.map((p) => montarCorpo(p as never, (f) => `/x/${f}`))).toMatchSnapshot();
  });
});
