// Catálogo das chaves de economy_config (valores ficam no banco e se editam no painel Custos; aqui só rótulo, limites e grupo).
// Um teste confere que toda chave daqui está no INSERT da migration 029.
import { PACOTES } from "./pacotes";
import { pacotesQueDaoLucro } from "./venda";

export type Unidade = "ap" | "rubis" | "xp" | "bp" | "pct" | "dias" | "hora" | "data" | "qtd";
export type Chave = { key: string; grupo: string; rotulo: string; unidade: Unidade; min: number; max: number };

const c = (key: string, grupo: string, rotulo: string, unidade: Unidade, min: number, max: number): Chave => ({ key, grupo, rotulo, unidade, min, max });

export const GRUPOS = ["Check-in", "Baú do dia", "Sequência e Premium", "Rubis em AP (Premium desligado)", "Pacotes", "Sorteio", "Álbuns", "Evolução", "Venda de repetidas", "Loja", "Missões", "Quarto e amigos", "Cadastro"] as const;

export const CHAVES: Chave[] = [
  c("checkin.base_coins", "Check-in", "AP Coins base do dia", "ap", 0, 100000),
  c("checkin.coins_por_dia", "Check-in", "AP Coins a mais por dia do ciclo", "ap", 0, 10000),
  c("checkin.base_xp", "Check-in", "XP base do dia", "xp", 0, 100000),
  c("checkin.xp_por_dia", "Check-in", "XP a mais por dia do ciclo", "xp", 0, 10000),
  c("checkin.max_sequencia", "Check-in", "Sequência máxima (depois volta a 1)", "dias", 30, 3650),
  c("checkin.marco30_coins", "Check-in", "Prêmio do dia 30 do ciclo", "ap", 0, 1000000),
  c("checkin.marco365_coins", "Check-in", "Prêmio de 365 dias seguidos", "ap", 0, 10000000),
  c("checkin.virada_hora", "Check-in", "Hora em que o dia vira (Brasília)", "hora", 0, 23),
  c("checkin.corte_importacao", "Check-in", "Corte da importação (AAAAMMDD)", "data", 20200101, 20991231),
  c("bau.comum_bp", "Baú do dia", "Chance do baú comum", "bp", 0, 10000),
  c("bau.bom_bp", "Baú do dia", "Chance do baú bom", "bp", 0, 10000),
  c("bau.incomum_bp", "Baú do dia", "Chance do baú incomum", "bp", 0, 10000),
  c("bau.raro_bp", "Baú do dia", "Chance do baú raro (o resto é lendário)", "bp", 0, 10000),
  c("bau.comum_coins", "Baú do dia", "Comum: AP Coins", "ap", 0, 1000000),
  c("bau.bom_xp", "Baú do dia", "Bom: XP", "xp", 0, 1000000),
  c("bau.incomum_coins", "Baú do dia", "Incomum: AP Coins", "ap", 0, 1000000),
  c("bau.incomum_xp", "Baú do dia", "Incomum: XP", "xp", 0, 1000000),
  c("bau.raro_coins", "Baú do dia", "Raro: AP Coins", "ap", 0, 1000000),
  c("bau.lendario_coins", "Baú do dia", "Lendário: AP Coins", "ap", 0, 1000000),
  c("save.custo_rubis", "Sequência e Premium", "Preço de um save de sequência", "rubis", 0, 1000),
  c("rubi.ap_pacotes", "Rubis em AP (Premium desligado)", "1 Rubi vale (save de sequência e prêmios de nível)", "ap", 1, 100000),
  c("rubi.ap_moldura", "Rubis em AP (Premium desligado)", "1 Rubi vale (molduras da Loja)", "ap", 1, 100000),
  c("rubi.ap_cor", "Rubis em AP (Premium desligado)", "1 Rubi vale (cores do nome)", "ap", 1, 100000),
  c("rubi.ap_emblema", "Rubis em AP (Premium desligado)", "1 Rubi vale (emblemas)", "ap", 1, 100000),
  c("rubi.ap_outros", "Rubis em AP (Premium desligado)", "1 Rubi vale (outros itens da Loja e móveis)", "ap", 1, 100000),
  c("premium.mult_bronze_pct", "Sequência e Premium", "Multiplicador Bronze", "pct", 100, 1000),
  c("premium.mult_prata_pct", "Sequência e Premium", "Multiplicador Prata", "pct", 100, 1000),
  c("premium.mult_ouro_pct", "Sequência e Premium", "Multiplicador Ouro", "pct", 100, 1000),
  c("premium.saves_sem_plano", "Sequência e Premium", "Máximo de saves sem plano", "qtd", 0, 30),
  c("premium.saves_bronze", "Sequência e Premium", "Máximo de saves no Bronze", "qtd", 0, 30),
  c("premium.saves_prata", "Sequência e Premium", "Máximo de saves na Prata", "qtd", 0, 30),
  c("premium.saves_ouro", "Sequência e Premium", "Máximo de saves no Ouro", "qtd", 0, 30),
  c("pacote.geral5_comum", "Pacotes", "Geral de 6: comum ou melhor", "ap", 1, 1000000),
  c("pacote.geral5_raro", "Pacotes", "Geral de 6: rara ou melhor", "ap", 1, 1000000),
  c("pacote.geral5_epico", "Pacotes", "Geral de 6: épica ou melhor", "ap", 1, 1000000),
  c("pacote.geral5_lendario", "Pacotes", "Geral de 6: só lendárias", "ap", 1, 1000000),
  c("pacote.album5", "Pacotes", "Álbum de 6", "ap", 1, 1000000),
  c("pacote.limite_minuto", "Pacotes", "Pedidos de pacote por minuto, por conta", "qtd", 1, 600),
  c("sorteio.peso_comum", "Sorteio", "Chance comum (%)", "pct", 0, 100),
  c("sorteio.peso_raro", "Sorteio", "Chance raro (%)", "pct", 0, 100),
  c("sorteio.peso_epico", "Sorteio", "Chance épico (%)", "pct", 0, 100),
  c("sorteio.peso_lendario", "Sorteio", "Chance lendário (%)", "pct", 0, 100),
  c("sorteio.dourado_bp", "Sorteio", "Chance de pacote dourado", "bp", 0, 10000),
  c("sorteio.fig_dia_pct", "Sorteio", "Chance da figurinha do dia", "pct", 0, 100),
  c("destaque.desconto_min", "Álbuns", "Desconto mínimo do destaque da semana", "pct", 0, 90),
  c("destaque.desconto_max", "Álbuns", "Desconto máximo do destaque da semana", "pct", 0, 90),
  c("album.completo_base_coins", "Álbuns", "Álbum completo: AP base", "ap", 0, 1000000),
  c("album.completo_coins_por_fig", "Álbuns", "Álbum completo: AP por figurinha", "ap", 0, 100000),
  c("album.completo_bonus_coins", "Álbuns", "Álbum completo: AP de bônus", "ap", 0, 1000000),
  c("album.completo_base_xp", "Álbuns", "Álbum completo: XP base", "xp", 0, 1000000),
  c("album.completo_xp_por_fig", "Álbuns", "Álbum completo: XP por figurinha", "xp", 0, 100000),
  c("album.quase_max", "Álbuns", "Aviso de 'quase completo' até faltar", "qtd", 0, 20),
  ...[1, 2, 3, 4, 5].map((n) => c(`evolucao.custo_${n}`, "Evolução", `Fragmentos para a estrela ${n}`, "qtd", 1, 10000)),
  c("venda.comum", "Venda de repetidas", "Repetida comum", "ap", 0, 100000),
  c("venda.raro", "Venda de repetidas", "Repetida rara", "ap", 0, 100000),
  c("venda.epico", "Venda de repetidas", "Repetida épica", "ap", 0, 100000),
  c("venda.lendario", "Venda de repetidas", "Repetida lendária", "ap", 0, 100000),
  c("loja.desconto_bronze_pct", "Loja", "Desconto do Premium Bronze na Loja", "pct", 0, 90),
  c("loja.desconto_prata_pct", "Loja", "Desconto do Premium Prata na Loja", "pct", 0, 90),
  c("loja.desconto_ouro_pct", "Loja", "Desconto do Premium Ouro na Loja", "pct", 0, 90),
  c("loja.limite_minuto", "Loja", "Compras por minuto, por conta", "qtd", 1, 120),
  c("loja.max_emblemas_especiais", "Loja", "Emblemas especiais ao mesmo tempo", "qtd", 1, 5),
  c("missoes.teto_diario_ap", "Missões", "Teto de AP por dia (diárias + bônus)", "ap", 0, 100000),
  c("missoes.teto_diario_xp", "Missões", "Teto de XP por dia (diárias + bônus)", "xp", 0, 100000),
  c("missoes.teto_semanal_ap", "Missões", "Teto de AP das semanais", "ap", 0, 1000000),
  c("missoes.bonus_dia_coins", "Missões", 'Bônus "Dia completo": AP', "ap", 0, 10000),
  c("missoes.bonus_dia_xp", "Missões", 'Bônus "Dia completo": XP', "xp", 0, 10000),
  c("missoes.leitura_min_seg", "Missões", "Segundos na matéria para contar a leitura", "qtd", 10, 600),
  c("missoes.limite_minuto", "Missões", "Pedidos de missões por minuto, por conta", "qtd", 5, 600),
  c("social.teto_semana_ap", "Quarto e amigos", "Teto de AP social por semana (laços e sequências)", "ap", 0, 100000),
  c("social.seguir_limite_dia", "Quarto e amigos", "Pessoas que uma conta pode seguir por dia", "qtd", 1, 1000),
  c("social.apto_dias", "Quarto e amigos", "Dias de conta para gerar AP social", "qtd", 0, 365),
  c("social.apto_nivel", "Quarto e amigos", "Nível mínimo para gerar AP social", "qtd", 1, 100),
  c("quarto.vitrine_qtd", "Quarto e amigos", "Móveis na vitrine da semana", "qtd", 0, 24),
  c("social.bau_ap", "Quarto e amigos", "AP do Baú da amizade (um por dia)", "ap", 0, 100000),
  c("social.bau_amigos", "Quarto e amigos", "Amigos do dia para abrir o Baú", "qtd", 1, 20),
  ...[3, 7, 14, 30].map((n) => c(`social.marco_${n}`, "Quarto e amigos", `Prêmio dos ${n} dias seguidos com alguém`, "ap", 0, 100000)),
  c("cadastro.teto_dia", "Cadastro", "Contas novas por dia (todas)", "qtd", 0, 10000),
  c("cadastro.teto_hora", "Cadastro", "Pedidos de cadastro por hora (todos)", "qtd", 0, 2000),
  c("cadastro.ip_hora", "Cadastro", "Pedidos por rede por hora", "qtd", 1, 50),
  c("cadastro.ip_dia", "Cadastro", "Pedidos por rede por dia", "qtd", 1, 200),
  c("cadastro.email_hora", "Cadastro", "Pedidos por e-mail por hora", "qtd", 1, 20),
];

export type Config = Record<string, number>;

/** Confere mudanças (já aplicadas sobre o atual): limites de cada chave e as somas que precisam fechar. Devolve a lista de erros. */
export function validarMudancas(atual: Config, novas: Config): string[] {
  const erros: string[] = [];
  const todas: Config = { ...atual, ...novas };
  for (const [key, v] of Object.entries(novas)) {
    const ch = CHAVES.find((x) => x.key === key);
    if (!ch) erros.push(`Chave desconhecida: ${key}`);
    else if (!Number.isInteger(v) || v < ch.min || v > ch.max) erros.push(`${ch.rotulo}: use um número inteiro entre ${ch.min} e ${ch.max}.`);
  }
  if (erros.length) return erros;
  const soma = (ks: string[]) => ks.reduce((s, k) => s + (todas[k] ?? 0), 0);
  if (soma(["sorteio.peso_comum", "sorteio.peso_raro", "sorteio.peso_epico", "sorteio.peso_lendario"]) !== 100) erros.push("As chances de raridade precisam somar 100%.");
  if (soma(["bau.comum_bp", "bau.bom_bp", "bau.incomum_bp", "bau.raro_bp"]) > 10000) erros.push("As chances do baú somam mais de 10000 (100%).");
  if (todas["destaque.desconto_min"] > todas["destaque.desconto_max"]) erros.push("O desconto mínimo não pode passar do máximo.");
  const lucro = Object.keys(novas).some((k) => /^(venda|pacote|sorteio|destaque)\./.test(k)) ? pacotesQueDaoLucro(todas) : [];
  if (lucro.length) erros.push(`Vender as figurinhas do pacote ${lucro.map((t) => PACOTES[t].nome).join(", ")} devolveria o preço dele ou mais. Baixe a venda de repetidas ou suba o pacote.`);
  return erros;
}
