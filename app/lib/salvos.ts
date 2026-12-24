// Regras puras da página Salvos (como no site antigo): abas por tipo, busca, ordem e grupos por período.
export type TipoSalvo = "noticia" | "artigo" | "blog";
export type AbaSalvos = "tudo" | TipoSalvo;
export type OrdemSalvos = "recentes" | "antigos";

export type Salvo = {
  tipo: TipoSalvo;
  id: string;
  titulo: string;
  resumo: string;
  autor: string | null;
  url: string;
  imagem: string | null;
  /** ISO (UTC). */
  quando: string;
};

/** Período e "há 3 h" vêm prontos do servidor, para o navegador mostrar o mesmo texto. */
export type SalvoNaTela = Salvo & { periodo: string; ha: string };

export const ROTULO_SALVO: Record<TipoSalvo, string> = { noticia: "Notícia", artigo: "Artigo", blog: "Blog" };

const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function filtrarSalvos<T extends Salvo>(itens: T[], o: { aba: AbaSalvos; busca: string; ordem: OrdemSalvos }): T[] {
  const q = simples(o.busca.trim());
  const dir = o.ordem === "recentes" ? -1 : 1;
  return itens
    .filter((i) => (o.aba === "tudo" || i.tipo === o.aba) && (!q || simples(`${i.titulo} ${i.resumo} ${i.autor ?? ""}`).includes(q)))
    .sort((a, b) => dir * a.quando.localeCompare(b.quando));
}

const diaBrasilia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

/** Hoje, Esta semana (últimos 7 dias), Este mês (últimos 30) ou Mais antigos, contando dias de Brasília. */
export function periodoDe(iso: string, agora = new Date()): string {
  const dias = Math.round((Date.parse(diaBrasilia.format(agora)) - Date.parse(diaBrasilia.format(new Date(iso)))) / 86_400_000);
  return dias <= 0 ? "Hoje" : dias < 7 ? "Esta semana" : dias < 30 ? "Este mês" : "Mais antigos";
}

/** Junta os vizinhos do mesmo período, na ordem em que chegam. */
export function agruparSalvos<T extends { periodo: string }>(itens: T[]): { periodo: string; itens: T[] }[] {
  const grupos: { periodo: string; itens: T[] }[] = [];
  for (const i of itens) {
    const ultimo = grupos.at(-1);
    if (ultimo?.periodo === i.periodo) ultimo.itens.push(i);
    else grupos.push({ periodo: i.periodo, itens: [i] });
  }
  return grupos;
}
