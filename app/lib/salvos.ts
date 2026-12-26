// Regras puras da página Salvos: fila e já lidas, tipo, busca e ordem.
export type TipoSalvo = "noticia" | "artigo" | "blog";
export type ListaSalvos = "fila" | "lidas";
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
  /** Tempo de leitura; null no blog. */
  minutos: number | null;
  /** Quando a pessoa leu (ISO); null = ainda na fila. */
  lidaEm: string | null;
};

/** "há 3 h" vem pronto do servidor, para o navegador mostrar o mesmo texto. */
export type SalvoNaTela = Salvo & { ha: string };

export const ROTULO_SALVO: Record<TipoSalvo, string> = { noticia: "Notícia", artigo: "Artigo", blog: "Blog" };

const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function filtrarSalvos<T extends Salvo>(itens: T[], o: { lista: ListaSalvos; tipo: TipoSalvo | null; busca: string; ordem: OrdemSalvos }): T[] {
  const q = simples(o.busca.trim());
  const dir = o.ordem === "recentes" ? -1 : 1;
  return itens
    .filter((i) => (i.lidaEm !== null) === (o.lista === "lidas") && (!o.tipo || i.tipo === o.tipo) && (!q || simples(`${i.titulo} ${i.resumo} ${i.autor ?? ""}`).includes(q)))
    .sort((a, b) => dir * a.quando.localeCompare(b.quando));
}

/** "3 matérias esperando por você, uns 14 minutos de leitura." */
export function resumoDaFila(itens: Pick<Salvo, "lidaEm" | "minutos">[]): string {
  const fila = itens.filter((i) => i.lidaEm === null);
  if (!fila.length) return itens.length ? "Fila em dia: você já leu tudo o que guardou." : "Achou algo bom e está sem tempo? Guarde aqui e leia quando quiser.";
  const min = fila.reduce((s, i) => s + (i.minutos ?? 0), 0);
  return `${fila.length === 1 ? "1 matéria esperando" : `${fila.length} matérias esperando`} por você${min ? `, ${min === 1 ? "1 minuto" : `uns ${min} minutos`} de leitura` : ""}.`;
}
