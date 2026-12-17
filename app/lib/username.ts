// Regras do @usuário (docs/plano-contas-fase2.md, 2.4). Usadas na importação e, na Parte B, no cadastro e no perfil.
export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;

export const RESERVADOS = new Set([
  "admin", "administrador", "animeprofile", "api", "login", "sair", "perfil", "u", "configuracoes", "cadastro", "suporte",
  "contato", "equipe", "moderador", "noticias", "artigos", "blog", "quiz", "animes", "figurinhas", "media", "root", "null", "undefined",
  // endereços do blog: /blog/editor, /blog/dashboard, /blog/categoria/..., /blog/tag/..., /blog/criadores, /blog/seguindo, /blog/rss.xml
  "editor", "dashboard", "categoria", "tag", "criadores", "seguindo", "rss.xml", "escrever",
  // telas da conta e nomes que passariam por equipe (só valem para @ novo)
  "confirmar-conta", "boas-vindas", "esqueci-senha", "aceite", "loja", "missoes", "quarto", "quartos", "checkin", "notificacoes",
  "salvos", "anuncie", "oficial", "staff", "moderacao",
]);

/** Chave para comparar @ sem distinguir maiúsculas e acentos. */
export const chaveUsername = (u: string) => u.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Motivo de o @ não valer, ou null se vale. `animeprofile` é permitido para quem tem papel admin. */
export function motivoUsernameInvalido(u: string, { admin = false } = {}): string | null {
  if (!USERNAME_RE.test(u)) return u.length > 20 ? "mais de 20 caracteres" : u.length < 3 ? "menos de 3 caracteres" : "caracteres não permitidos";
  if (u.includes("..")) return "dois pontos seguidos";
  if (RESERVADOS.has(u) && !(admin && u === "animeprofile")) return "nome reservado";
  return null;
}

/** Sugestão válida a partir de um @ qualquer, sem repetir nenhum de `ocupados` (chaves de `chaveUsername`). */
export function sugerirUsername(original: string, ocupados: Set<string>): string {
  let base = chaveUsername(original).replace(/[^a-z0-9_.]/g, "").replace(/\.{2,}/g, ".").replace(/^\.+|\.+$/g, "").slice(0, 20);
  if (base.length < 3) base = (base + "fan").slice(0, 20);
  if (RESERVADOS.has(base)) base = `${base.slice(0, 18)}_1`;
  if (!ocupados.has(base)) return base;
  for (let n = 2; ; n++) {
    const s = `${base.slice(0, 20 - String(n).length)}${n}`;
    if (!ocupados.has(s) && !RESERVADOS.has(s)) return s;
  }
}
