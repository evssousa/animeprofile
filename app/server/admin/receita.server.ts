// Receita (/admin/finances), parte "moedas agora": o que entrou e saiu de AP Coins e Rubis (wallet_ledger, só o site
// novo), o que está em circulação, o Premium ativo e os itens mais vendidos da Loja de perfil.
// docs/plano-painel-molduras-emblemas-receita.md, fatia 5.
import { query } from "../db.server";

export const PERIODOS_RECEITA = ["7", "30", "90", "tudo"] as const;
export type PeriodoReceita = (typeof PERIODOS_RECEITA)[number];
export const lerPeriodo = (v: string | null): PeriodoReceita => PERIODOS_RECEITA.find((p) => p === v) ?? "30";

const ORIGENS: Record<string, string> = {
  checkin: "Check-in", checkin_bau: "Baú do check-in", checkin_marco: "Marcos do check-in", save_compra: "Proteção de sequência", nivel: "Subida de nível",
  missao: "Missões", missao_bonus: "Bônus de missões", laco: "Laços do quarto", laco_marco: "Marcos de sequência a dois", laco_bau: "Baú da amizade",
  pacote: "Pacotes de figurinha", album_completo: "Álbum completo", venda_figurinha: "Venda de figurinhas repetidas", loja: "Loja de perfil", loja_quarto: "Móveis do quarto", admin: "Ajuste do painel",
};
export const rotuloOrigem = (s: string) => ORIGENS[s] ?? s;

// Condição de período sobre a coluna dada; o número vem da lista fechada acima.
const desde = (coluna: string, p: PeriodoReceita) => (p === "tudo" ? "1 = 1" : `${coluna} >= UTC_TIMESTAMP(3) - INTERVAL ${Number(p)} DAY`);

export type LinhaFluxo = { origem: string; valor: number };

export async function fluxo(periodo: PeriodoReceita) {
  const linhas = await query<{ currency: string; source: string; entrou: number; saiu: number }>(
    `SELECT currency, source, SUM(IF(delta > 0, delta, 0)) AS entrou, SUM(IF(delta < 0, -delta, 0)) AS saiu
       FROM wallet_ledger WHERE currency IN ('ap', 'rubi') AND ${desde("created_at", periodo)} GROUP BY currency, source`,
  );
  const lado = (moeda: "ap" | "rubi", campo: "entrou" | "saiu"): LinhaFluxo[] =>
    linhas.filter((l) => l.currency === moeda && Number(l[campo]) > 0).map((l) => ({ origem: rotuloOrigem(l.source), valor: Number(l[campo]) })).sort((a, b) => b.valor - a.valor);
  return { ap: { entrou: lado("ap", "entrou"), saiu: lado("ap", "saiu") }, rubi: { entrou: lado("rubi", "entrou"), saiu: lado("rubi", "saiu") } };
}

/** AP por dia no horário de Brasília (no "tudo", por mês), com os dias sem movimento preenchidos com zero. */
export async function serie(periodo: PeriodoReceita, agora = new Date()) {
  const formato = periodo === "tudo" ? "%Y-%m" : "%Y-%m-%d";
  const linhas = await query<{ dia: string; entrou: number; saiu: number }>(
    `SELECT DATE_FORMAT(created_at - INTERVAL 3 HOUR, ?) AS dia, SUM(IF(delta > 0, delta, 0)) AS entrou, SUM(IF(delta < 0, -delta, 0)) AS saiu
       FROM wallet_ledger WHERE currency = 'ap' AND ${desde("created_at", periodo)} GROUP BY dia ORDER BY dia`,
    [formato],
  );
  const pontos = linhas.map((l) => ({ dia: l.dia, entrou: Number(l.entrou), saiu: Number(l.saiu) }));
  if (periodo === "tudo") return pontos;
  const porDia = new Map(pontos.map((p) => [p.dia, p]));
  return Array.from({ length: Number(periodo) }, (_, i) => {
    const dia = new Date(agora.getTime() - 3 * 3_600_000 - (Number(periodo) - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return porDia.get(dia) ?? { dia, entrou: 0, saiu: 0 };
  });
}

export async function circulacao() {
  const [r] = await query<{ ap: number; rubis: number; contas: number }>(
    "SELECT COALESCE(SUM(ap_coins), 0) AS ap, COALESCE(SUM(rubis), 0) AS rubis, COALESCE(SUM(ap_coins > 0 OR rubis > 0), 0) AS contas FROM wallets",
  );
  const premium = await query<{ plano: string | null; n: number }>("SELECT premium_plan AS plano, COUNT(*) AS n FROM wallets WHERE premium_until > UTC_TIMESTAMP(3) GROUP BY premium_plan ORDER BY n DESC");
  return { ap: Number(r.ap), rubis: Number(r.rubis), contas: Number(r.contas), premium: premium.map((p) => ({ plano: p.plano ?? "sem plano", n: Number(p.n) })) };
}

/** Os 10 itens da Loja de perfil mais comprados com AP (só compras do site novo; presentes têm preço 0). */
export async function maisVendidos(periodo: PeriodoReceita) {
  const parte = (tipo: string, tabela: string, coluna: string, catalogo: string, tipoCatalogo: string, extra: string) =>
    `SELECT '${tipo}' AS tipo, c.label AS nome, o.price_paid AS preco
       FROM ${tabela} o JOIN ${catalogo} c ON c.id = o.${coluna}${tipoCatalogo}
      WHERE o.price_paid > 0 AND c.currency = 'coins' AND ${desde("o.unlocked_at", periodo)}${extra}`;
  const linhas = await query<{ tipo: string; nome: string; vendas: number; ap: number }>(
    `SELECT tipo, nome, COUNT(*) AS vendas, SUM(preco) AS ap FROM (
       ${parte("Moldura", "user_profile_frames", "frame_id", "profile_frames", "", " AND o.imported_at IS NULL")}
       UNION ALL ${parte("Emblema", "user_nick_emblems", "emblem_id", "cosmetic_items", " AND c.kind = 'emblema'", " AND o.imported_at IS NULL")}
       UNION ALL ${parte("Cor do nome", "user_name_colors", "color_id", "cosmetic_items", " AND c.kind = 'cor'", " AND o.imported_at IS NULL")}
       UNION ALL ${parte("Personalização", "user_cosmetics", "item_id", "cosmetic_items", " AND c.kind = o.kind", "")}
     ) v GROUP BY tipo, nome ORDER BY vendas DESC, ap DESC LIMIT 10`,
  );
  return linhas.map((l) => ({ tipo: l.tipo, nome: l.nome, vendas: Number(l.vendas), ap: Number(l.ap) }));
}
