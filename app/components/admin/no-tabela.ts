import { Node } from "@tiptap/core";

/**
 * Tabela (os artigos do robô trazem): o editor não edita as células, mas guarda a tabela inteira. Sem isto, salvar uma matéria pelo
 * painel desmancha a tabela e o texto das células sai todo grudado. Para mudar o conteúdo, use "Ver HTML".
 */
export const Tabela = Node.create({
  name: "tabela",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { html: { default: "", parseHTML: (el) => el.innerHTML, renderHTML: () => ({}) } };
  },
  parseHTML() {
    return [{ tag: "table" }];
  },
  renderHTML({ node }) {
    const caixa = document.createElement("div");
    caixa.className = "table-wrap";
    const tabela = document.createElement("table");
    tabela.innerHTML = node.attrs.html as string;
    caixa.append(tabela);
    return caixa;
  },
});
