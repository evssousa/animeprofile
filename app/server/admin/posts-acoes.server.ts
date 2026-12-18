// Ações das telas de posts, iguais no painel (/admin/posts) e no site (/publicacoes). `dono` = id da conta logada quando é o autor:
// tudo fica restrito às matérias dessa conta. Quem chama já conferiu o papel (requireAdmin ou requireAutor).
import type { SaveAction } from "~/lib/post-editor";
import { carregarPost, criarCategoria, criarTag, lerVersao, salvarPost, type ResultadoSalvar } from "./posts-edit.server";
import { excluirRascunhos } from "./posts.server";

export async function acaoDaLista(form: FormData, dono?: string): Promise<{ ok?: string; erro?: string }> {
  if (String(form.get("intent")) !== "excluir") return { erro: "Ação desconhecida." };
  try {
    const n = await excluirRascunhos(form.getAll("id").map(String), dono);
    return n > 0 ? { ok: n === 1 ? "1 rascunho excluído." : `${n} rascunhos excluídos.` } : { erro: "Só rascunhos podem ser excluídos. Despublique a matéria antes." };
  } catch (e) {
    console.error(`[posts] exclusão falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: "Não deu para excluir agora. Tente de novo." };
  }
}

const ACOES: SaveAction[] = ["draft", "publish", "schedule", "keep", "unpublish"];

export type RespostaEditor =
  | { intent: "salvar"; r: ResultadoSalvar }
  | { intent: "categoria"; categoria: Awaited<ReturnType<typeof criarCategoria>> }
  | { intent: "tag"; tag: Awaited<ReturnType<typeof criarTag>> }
  | { intent: "versao"; versao: NonNullable<Awaited<ReturnType<typeof lerVersao>>> }
  | { intent: "erro"; erro: string };

export async function acaoDoEditor(form: FormData, dono?: string): Promise<RespostaEditor> {
  const intent = String(form.get("intent") ?? "");
  try {
    if (intent === "salvar") {
      const acao = String(form.get("acao")) as SaveAction;
      if (!ACOES.includes(acao)) return { intent: "erro", erro: "Ação desconhecida." };
      let dados: unknown;
      try {
        dados = JSON.parse(String(form.get("dados") ?? ""));
      } catch {
        return { intent: "erro", erro: "Dados inválidos." };
      }
      return { intent: "salvar", r: await salvarPost(dados, acao, Date.now(), dono) };
    }
    // Categoria vira página do site: só o painel cria. O autor escolhe entre as que existem.
    if (intent === "criar-categoria" && dono === undefined) return { intent: "categoria", categoria: await criarCategoria(String(form.get("nome") ?? ""), form.get("tipo") === "article" ? "article" : "news") };
    if (intent === "criar-tag") return { intent: "tag", tag: await criarTag(String(form.get("nome") ?? "")) };
    if (intent === "versao") {
      const post = String(form.get("post"));
      if (dono !== undefined && !(await carregarPost(post, dono))) return { intent: "erro", erro: "Versão não encontrada." };
      const v = await lerVersao(post, Number(form.get("versao")));
      return v ? { intent: "versao", versao: v } : { intent: "erro", erro: "Versão não encontrada." };
    }
    return { intent: "erro", erro: "Ação desconhecida." };
  } catch (e) {
    return { intent: "erro", erro: (e as Error).message || "Não deu para concluir. Tente de novo." };
  }
}
