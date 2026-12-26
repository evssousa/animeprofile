// Venda de figurinhas repetidas: preço por raridade (economy_config `venda.*`) e a conta que impede vender um pacote por mais do que ele custa.
import type { Raridade } from "./sorteio"; // só o tipo: aquele arquivo usa node:crypto, e este vai também para o navegador (painel Custos)
import { PACOTES, TIPOS_GERAIS, type TipoPacote } from "./pacotes";

const ORDEM: Raridade[] = ["comum", "raro", "epico", "lendario"];
type Config = Record<string, number>;
export type PorRaridade = Record<Raridade, number>;

export const precosVenda = (cfg: Config): PorRaridade => Object.fromEntries(ORDEM.map((r) => [r, cfg[`venda.${r}`]])) as PorRaridade;

/** Quantas cópias dá para vender: a última fica, e cada venda gasta o fragmento que a repetida deu. */
export const livresParaVenda = (copias: number, fragmentos: number) => Math.max(0, Math.min(copias - 1, fragmentos));

/** Quanto voltaria, em média, vendendo tudo o que sai num pacote (com a chance do dourado). */
export function voltaMedia(tipo: TipoPacote, cfg: Config): number {
  const { quantas, minima, dourado } = PACOTES[tipo];
  const venda = precosVenda(cfg);
  const saem = ORDEM.slice(ORDEM.indexOf(minima));
  const total = saem.reduce((s, r) => s + cfg[`sorteio.peso_${r}`], 0);
  const media = total ? saem.reduce((s, r) => s + (cfg[`sorteio.peso_${r}`] / total) * venda[r], 0) : venda.lendario;
  const ouro = dourado ? cfg["sorteio.dourado_bp"] / 10000 : 0;
  return quantas * (media * (1 - ouro) + venda.lendario * ouro);
}

/** Pacotes que devolveriam o preço inteiro ou mais: com eles daria para fabricar moeda. O de álbum conta com o maior desconto da semana. */
export function pacotesQueDaoLucro(cfg: Config): TipoPacote[] {
  return [...TIPOS_GERAIS, "album5" as const].filter((t) => {
    const preco = t === "album5" ? (cfg["pacote.album5"] * (100 - cfg["destaque.desconto_max"])) / 100 : cfg[`pacote.${t}`];
    return voltaMedia(t, cfg) >= preco;
  });
}
