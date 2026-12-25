// O editor do painel guarda a tabela inteira (antes ela era desmanchada e o texto das células saía grudado).
import { getSchema } from "@tiptap/core";
import { DOMParser, DOMSerializer } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { parseHTML } from "linkedom";
import { afterEach, expect, it, vi } from "vitest";
import { Tabela } from "~/components/admin/no-tabela";

afterEach(() => vi.unstubAllGlobals());

it("abrir e salvar não muda a tabela", () => {
  const tabela = "<table><thead><tr><th>Plataforma</th></tr></thead><tbody><tr><td><a href=\"/x\">Netflix</a></td></tr></tbody></table>";
  const { document } = parseHTML(`<html><body><p>antes</p><div class="table-wrap">${tabela}</div><p>depois</p></body></html>`);
  vi.stubGlobal("document", document);
  const schema = getSchema([StarterKit, Tabela]);
  const salvar = (el: unknown) => {
    const caixa = document.createElement("div");
    caixa.append(DOMSerializer.fromSchema(schema).serializeFragment(DOMParser.fromSchema(schema).parse(el as never).content, { document: document as never }) as never);
    return caixa;
  };
  const uma = salvar(document.body);
  expect(uma.innerHTML).toBe(`<p>antes</p><div class="table-wrap">${tabela}</div><p>depois</p>`);
  expect(salvar(uma).innerHTML).toBe(uma.innerHTML);
});
