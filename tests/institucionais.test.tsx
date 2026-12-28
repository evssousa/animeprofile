// Páginas institucionais: políticas completas, tabelas legíveis no celular e as âncoras do Anuncie que outras páginas usam.
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Sanfona } from "~/components/institucional/Pecas";
import { LEGAL_LINKS } from "~/lib/nav";
import { POLITICAS } from "~/lib/politicas";
import { getPage } from "~/server/pages.server";

describe("políticas", () => {
  it("as do menu são as do rodapé, e todas têm texto, índice e resumo", () => {
    expect(POLITICAS.map((p) => p.to).sort()).toEqual(LEGAL_LINKS.map((l) => l.to).sort());
    for (const p of POLITICAS) {
      const pagina = getPage(p.to.slice(1).replace("/", "-"));
      expect(pagina?.toc.length, p.to).toBeGreaterThan(1);
      expect(p.resumo.length, p.to).toBeGreaterThan(2);
    }
  });

  it("cada célula das tabelas diz a sua coluna", () => {
    const html = getPage("legal-privacidade")!.html;
    expect(html).toContain('<td data-coluna="Operador">Hostinger');
    expect(html).toContain('data-coluna="Prazo de retenção"');
    expect(html).not.toMatch(/<td>|data-coluna=""/);
  });
});

describe("Anuncie", () => {
  it("mantém os endereços com # usados em outras páginas", () => {
    const fonte = readFileSync("app/routes/anuncie.tsx", "utf8");
    for (const id of ["como-funciona", "nao-aceitamos", "patrocinado", "pacotes", "reembolso"]) expect(fonte).toMatch(new RegExp(`id(=|: )"${id}"`));
  });

  it("a sanfona leva o id e o texto no HTML, mesmo fechada", () => {
    const html = renderToString(<MemoryRouter><Sanfona itens={[{ id: "reembolso", titulo: "Reembolso", conteudo: <p>Sem reembolso.</p> }]} /></MemoryRouter>);
    expect(html).toContain('id="reembolso"');
    expect(html).toContain("Sem reembolso.");
  });
});
