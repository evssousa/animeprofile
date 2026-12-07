// Regras e funções puras dos comentários das matérias (docs/plano-comentarios-materias.md). Sem nada de servidor: o navegador também usa.

export const REGRAS_COMENTARIO = {
  min: 2,
  max: 1000,
  maxLinhas: 20,
  maxLinks: 2,
  editarMin: 15, // janela de edição, em minutos
  intervaloSeg: 15,
  porDezMin: 8,
  porDia: 50,
  porDiaContaNova: 5,
  contaNovaHoras: 24,
  porDiaIp: 100,
  denunciasPorDia: 20,
  ocultarCom: 3, // denúncias de contas diferentes que ocultam sozinhas
  visiveis: 3, // raízes antes do "Ver todos"
} as const;

export const MOTIVOS_COMENTARIO = ["ofensivo", "spam", "spoiler", "outro"] as const;
export type MotivoComentario = (typeof MOTIVOS_COMENTARIO)[number];
export const ROTULO_MOTIVO: Record<MotivoComentario, string> = { ofensivo: "Ofensivo ou ódio", spam: "Spam ou propaganda", spoiler: "Spoiler sem aviso", outro: "Outro" };

/** Texto normalizado: NFC, quebras \n, sem caracteres invisíveis nem de controle (menos \n), sem espaço no fim das linhas, no máximo 1 linha vazia seguida. */
export function normalizarTexto(t: string): string {
  return t
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ------------------------------------------------------------------------------------------------ autor

export type AutorExibido = { nome: string; username: string | null; avatar: string | null; nivel: number | null; link: string | null };

/** O que a consulta traz do autor: conta e perfil atuais (se existirem) e a cópia antiga em post_authors (só de reserva). */
export type LinhaAutor = {
  status: string | null; // users.status; null = não há conta
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  level: number | null;
  a_name: string | null;
  a_slug: string | null;
  a_avatar: string | null;
};

export function autorExibido(l: LinhaAutor, perfilPublico: (l: LinhaAutor) => boolean): AutorExibido {
  if (l.status === "excluido") return { nome: "Conta excluída", username: null, avatar: null, nivel: null, link: null };
  if (l.status !== null && l.username) {
    return { nome: l.display_name?.trim() || l.username, username: l.username, avatar: l.avatar_url, nivel: Number(l.level ?? 1), link: perfilPublico(l) ? `/u/${l.username}` : null };
  }
  if (l.a_name) return { nome: l.a_name, username: l.a_slug, avatar: l.a_avatar, nivel: null, link: null };
  return { nome: "Conta removida", username: null, avatar: null, nivel: null, link: null };
}

// ------------------------------------------------------------------------------------------------ árvore

export type EstadoComentario = "ok" | "apagado" | "oculto";
export type ItemBase = { id: string; parentId: string | null; criadoEm: string; estado: EstadoComentario };

/**
 * Raízes do mais novo para o mais antigo; respostas do mais antigo para o mais novo. Resposta a uma resposta fica sob a raiz; pai que não
 * existe vira raiz. Apagado/oculto sem resposta visível some; com resposta visível continua (a tela mostra só o aviso, sem texto nem autor).
 */
export function montarArvore<T extends ItemBase>(linhas: T[]): (T & { respostas: T[] })[] {
  const porId = new Map(linhas.map((l) => [l.id, l]));
  const raizDe = (l: T): T => {
    let atual = l;
    for (let i = 0; i < 20; i++) {
      const pai = atual.parentId ? porId.get(atual.parentId) : undefined;
      if (!pai || pai.id === atual.id) return atual;
      atual = pai;
    }
    return atual;
  };
  const respostas = new Map<string, T[]>();
  const raizes: T[] = [];
  for (const l of linhas) {
    const r = raizDe(l);
    if (r.id === l.id) raizes.push(l);
    else if (l.estado === "ok") respostas.set(r.id, [...(respostas.get(r.id) ?? []), l]);
  }
  const t = (x: T) => Date.parse(x.criadoEm);
  return raizes
    .map((r) => ({ ...r, respostas: (respostas.get(r.id) ?? []).sort((a, b) => t(a) - t(b)) }))
    .filter((r) => r.estado === "ok" || r.respostas.length > 0)
    .sort((a, b) => t(b) - t(a));
}
