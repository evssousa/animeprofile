// Ações do editor e do "Meu blog", compartilhadas pelas rotas do usuário e pela prévia do admin: lê o formulário, valida o formato e
// chama autoria.server.ts. O dono do post é sempre o `userId` que a rota entrega (nunca um id do formulário). Devolve JSON.
// docs/plano-blog-usuarios.md, fatia D.
import { REGRAS } from "~/lib/blog-regras";
import { apagar, publicar, salvar, voltarParaRascunho, type DadosPost, type ResultadoEscrita } from "./autoria.server";

const MAX_HTML = 400_000;

function lerDados(texto: string): DadosPost | null {
  try {
    const d = JSON.parse(texto) as Record<string, unknown>;
    if (typeof d.titulo !== "string" || typeof d.html !== "string") return null;
    if (d.html.length > MAX_HTML) return null;
    const tags = Array.isArray(d.tags) ? d.tags.filter((t): t is string => typeof t === "string").slice(0, REGRAS.tagsMax + 5) : [];
    return {
      id: typeof d.id === "string" && d.id ? d.id : null,
      titulo: d.titulo.slice(0, 400),
      resumo: typeof d.resumo === "string" ? d.resumo.slice(0, 1000) : null,
      html: d.html,
      categoria: typeof d.categoria === "string" ? d.categoria : null,
      tags,
      capaUrl: typeof d.capaUrl === "string" ? d.capaUrl : null,
    };
  } catch {
    return null;
  }
}

export type RespostaAcao = ResultadoEscrita | { ok: true; apagado: true } | { ok: false; erro: string };

export async function executarAcaoBlog(userId: string, form: FormData, agora = new Date()): Promise<RespostaAcao> {
  const intent = String(form.get("intent") ?? "");
  const id = String(form.get("id") ?? "");
  const versao = Number(form.get("version"));
  switch (intent) {
    case "salvar": {
      const d = lerDados(String(form.get("dados") ?? ""));
      if (!d) return { ok: false, erro: "Dados inválidos ou texto grande demais." };
      return salvar(userId, d, Number.isFinite(versao) && form.get("version") !== null && form.get("version") !== "" ? versao : null, agora);
    }
    case "publicar":
      return Number.isFinite(versao) ? publicar(userId, id, versao, agora) : { ok: false, erro: "Versão inválida." };
    case "rascunho":
      return Number.isFinite(versao) ? voltarParaRascunho(userId, id, versao, agora) : { ok: false, erro: "Versão inválida." };
    case "apagar": {
      const r = await apagar(userId, id);
      return r.ok ? { ok: true, apagado: true } : { ok: false, erro: "Post não encontrado." };
    }
    default:
      return { ok: false, erro: "Ação desconhecida." };
  }
}
