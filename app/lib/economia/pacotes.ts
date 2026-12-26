// Os pacotes de figurinhas à venda: quantas vêm, a raridade mínima e o nome. Serve ao servidor (sorteio e preço) e à tela.
// Preço de cada um em economy_config (`pacote.<tipo>`). Só os gerais têm tipos por raridade; o de álbum é um só.
import type { Raridade } from "./sorteio";

// As chaves (geral5_*, album5) são nomes antigos gravados no banco: a quantidade que vale é a de `quantas`. O Clássico (`ap10`) saiu de venda em
// 2026-12-25, porque o Comum+ já fazia o mesmo papel; as aberturas antigas seguem no histórico.
export const TIPOS_GERAIS = ["geral5_comum", "geral5_raro", "geral5_epico", "geral5_lendario"] as const;
export type TipoGeral = (typeof TIPOS_GERAIS)[number];
export const TIPOS_PACOTE = [...TIPOS_GERAIS, "album5", "gratis", "diario"] as const;
export type TipoPacote = (typeof TIPOS_PACOTE)[number];

type Info = { nome: string; quantas: number; /** Todas as figurinhas são desta raridade ou melhores. */ minima: Raridade; /** Pode sair dourado (tudo lendário). */ dourado: boolean; resumo: string };
export const PACOTES: Record<TipoPacote, Info> = {
  gratis: { nome: "Presente", quantas: 9, minima: "comum", dourado: false, resumo: "Seu primeiro pacote é por nossa conta" },
  diario: { nome: "Do dia", quantas: 3, minima: "comum", dourado: false, resumo: "Um pacote grátis todo dia" },
  geral5_comum: { nome: "Comum+", quantas: 6, minima: "comum", dourado: true, resumo: "Todas comuns ou melhores" },
  geral5_raro: { nome: "Rara+", quantas: 6, minima: "raro", dourado: false, resumo: "Todas raras ou melhores" },
  geral5_epico: { nome: "Épica+", quantas: 6, minima: "epico", dourado: false, resumo: "Todas épicas ou lendárias" },
  geral5_lendario: { nome: "Lendária", quantas: 6, minima: "lendario", dourado: false, resumo: "Todas lendárias" },
  album5: { nome: "Álbum", quantas: 6, minima: "comum", dourado: true, resumo: "Só deste álbum" },
};

/** O pacote a mostrar como "o próximo": o presente, o do dia ou, com os dois já abertos, o mais barato. */
export const proximoTipo = (p: { gratis: boolean; diario?: boolean }): TipoPacote => (p.gratis ? "gratis" : p.diario ? "diario" : "geral5_comum");

const ORDEM: Raridade[] = ["comum", "raro", "epico", "lendario"];
/** Chance de cada raridade (em %, uma casa) quando só valem a mínima e as melhores. */
export function chancesDoPacote(pesos: Record<Raridade, number>, minima: Raridade): Record<Raridade, number> {
  const desde = ORDEM.indexOf(minima);
  const total = ORDEM.slice(desde).reduce((s, r) => s + pesos[r], 0);
  return Object.fromEntries(ORDEM.map((r, i) => [r, i < desde ? 0 : total ? Math.round((pesos[r] / total) * 1000) / 10 : r === "lendario" ? 100 : 0])) as Record<Raridade, number>;
}
