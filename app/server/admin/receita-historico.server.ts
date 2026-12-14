// Receita (/admin/finances), parte "site antigo": as vendas em reais importadas (rubi_purchases e
// premium_rubi_activations). Só leitura. O período conta para trás a partir do corte, não de hoje.
import { query } from "../db.server";
import type { PeriodoReceita } from "./receita.server";

/** Fim do dia 15/11/2026 em Brasília: a data do dump do site antigo. */
export const CORTE = "2026-11-16 03:00:00";
export const SITUACOES = ["todas", "pagas", "reembolsadas", "outras"] as const;
export type Situacao = (typeof SITUACOES)[number];
export const POR_PAGINA_COMPRAS = 20;

const PAGAS = ["paid", "completed", "succeeded", "approved", "partially_refunded", "refunded"];
const TESTE = ["sandbox", "test"];
const NOMES_SITUACAO: Record<string, string> = {
  paid: "Pago", completed: "Pago", succeeded: "Pago", approved: "Pago", partially_refunded: "Reembolso parcial", refunded: "Reembolsado",
  pending: "Aguardando", expired: "Vencido", cancelled: "Cancelado", canceled: "Cancelado", failed: "Falhou", rejected: "Recusado",
};

export type Filtros = { periodo: PeriodoReceita; situacao: Situacao; busca: string; pagina: number };
export function lerFiltros(q: URLSearchParams): Filtros {
  return {
    periodo: (["7", "30", "90"] as const).find((p) => p === q.get("h")) ?? "tudo",
    situacao: SITUACOES.find((s) => s === q.get("s")) ?? "todas",
    busca: (q.get("q") ?? "").trim().slice(0, 60),
    pagina: Math.max(1, Math.floor(Number(q.get("p")) || 1)),
  };
}

const desde = (coluna: string, p: PeriodoReceita) => (p === "tudo" ? "1 = 1" : `${coluna} >= TIMESTAMP('${CORTE}') - INTERVAL ${Number(p)} DAY`);

type Bruta = {
  id: string; user_id: string; username: string | null; nome: string | null; item: string | null; kind: string;
  valor: number; reembolso: number; status: string; environment: string; rubis: number; quando: string; mes: string;
};

async function compras(periodo: PeriodoReceita) {
  const linhas = await query<Bruta>(
    `SELECT r.id, r.user_id, p.username, p.display_name AS nome, r.description AS item, r.kind, r.amount_cents AS valor, r.refunded_amount_cents AS reembolso,
            r.status, r.environment, r.rubis_credited AS rubis, DATE_FORMAT(r.created_at - INTERVAL 3 HOUR, '%d/%m/%Y') AS quando, DATE_FORMAT(r.created_at - INTERVAL 3 HOUR, '%Y-%m') AS mes
       FROM rubi_purchases r LEFT JOIN profiles p ON p.id = r.user_id
      WHERE r.imported_at IS NOT NULL AND ${desde("r.created_at", periodo)} ORDER BY r.created_at DESC`,
  );
  return linhas.map((l) => {
    const teste = TESTE.includes(l.environment);
    const paga = !teste && PAGAS.includes(l.status);
    const valor = Number(l.valor);
    const reembolso = !paga ? 0 : l.status === "refunded" && !Number(l.reembolso) ? valor : Number(l.reembolso);
    return {
      id: l.id, userId: l.user_id, username: l.username, pessoa: l.username || l.nome || "sem nome",
      item: l.item || (l.kind === "pix_pack" ? "Pacote de Rubis" : l.kind), rubis: Number(l.rubis), quando: l.quando, mes: l.mes,
      valor, reembolso, liquido: paga ? valor - reembolso : 0, paga, teste,
      situacao: teste ? "Teste" : (NOMES_SITUACAO[l.status] ?? l.status),
    };
  });
}
export type Compra = Awaited<ReturnType<typeof compras>>[number];

function filtrar(todas: Compra[], { situacao, busca }: Filtros) {
  const termo = busca.replace(/^@/, "").toLocaleLowerCase("pt-BR");
  return todas.filter(
    (c) =>
      (situacao === "todas" || (situacao === "pagas" ? c.paga && c.liquido > 0 : situacao === "reembolsadas" ? c.reembolso > 0 : !c.paga)) &&
      (!termo || `${c.username ?? ""} ${c.pessoa}`.toLocaleLowerCase("pt-BR").includes(termo)),
  );
}

/** Soma por chave, do maior para o menor. */
function agrupar(lista: Compra[], chave: (c: Compra) => string) {
  const mapa = new Map<string, { chave: string; valor: number; n: number; compra: Compra }>();
  for (const c of lista) {
    const g = mapa.get(chave(c)) ?? { chave: chave(c), valor: 0, n: 0, compra: c };
    g.valor += c.liquido;
    g.n++;
    mapa.set(g.chave, g);
  }
  return [...mapa.values()].sort((a, b) => b.valor - a.valor);
}

/** Todos os meses entre o primeiro e o último, para o gráfico não pular os sem venda. */
function porMes(pagas: Compra[]) {
  const soma = new Map(agrupar(pagas, (c) => c.mes).map((g) => [g.chave, g.valor]));
  const meses = [...soma.keys()].sort();
  const saida: { dia: string; entrou: number; saiu: number }[] = [];
  for (let m = meses[0]; m && m <= meses[meses.length - 1]; ) {
    saida.push({ dia: m, entrou: soma.get(m) ?? 0, saiu: 0 });
    const [ano, mes] = m.split("-").map(Number);
    m = mes === 12 ? `${ano + 1}-01` : `${ano}-${String(mes + 1).padStart(2, "0")}`;
  }
  return saida;
}

export async function historicoReais(filtros: Filtros) {
  const [todas, [{ n: existe }], planos] = await Promise.all([
    compras(filtros.periodo),
    query<{ n: number }>("SELECT EXISTS(SELECT 1 FROM rubi_purchases WHERE imported_at IS NOT NULL) AS n"),
    query<{ plano: string; n: number; rubis: number }>(
      `SELECT plan AS plano, COUNT(*) AS n, SUM(rubi_cost) AS rubis FROM premium_rubi_activations WHERE imported_at IS NOT NULL AND ${desde("created_at", filtros.periodo)} GROUP BY plan ORDER BY n DESC`,
    ),
  ]);
  const pagas = todas.filter((c) => c.paga);
  const compradores = agrupar(pagas, (c) => c.userId);
  const reembolsadas = pagas.filter((c) => c.reembolso > 0);
  const liquido = pagas.reduce((s, c) => s + c.liquido, 0);
  const filtradas = filtrar(todas, filtros);
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA_COMPRAS));
  const pagina = Math.min(filtros.pagina, paginas);
  return {
    existe: !!Number(existe),
    liquido,
    vendas: pagas.length,
    rubis: pagas.reduce((s, c) => s + c.rubis, 0),
    compradores: compradores.length,
    recorrentes: compradores.filter((g) => g.n > 1).length,
    ticket: pagas.length ? Math.round(liquido / pagas.length) : 0,
    reembolsoValor: reembolsadas.reduce((s, c) => s + c.reembolso, 0),
    reembolsos: reembolsadas.length,
    testes: todas.filter((c) => c.teste).length,
    meses: porMes(pagas),
    pacotes: agrupar(pagas, (c) => c.item).map((g) => ({ origem: `${g.chave} (${g.n})`, valor: g.valor })),
    maiores: compradores.slice(0, 5).map((g) => ({ id: g.compra.userId, pessoa: g.compra.pessoa, valor: g.valor, n: g.n })),
    planos: planos.map((p) => ({ plano: p.plano, n: Number(p.n), rubis: Number(p.rubis) })),
    compras: filtradas.slice((pagina - 1) * POR_PAGINA_COMPRAS, pagina * POR_PAGINA_COMPRAS),
    total: filtradas.length,
    pagina,
    paginas,
  };
}

/** CSV para o Excel em pt-BR: `;`, vírgula decimal e BOM para os acentos. */
export async function csvCompras(filtros: Filtros) {
  const reais = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  // texto que começa com = + - @ seria lido como fórmula
  const texto = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
  const linhas = filtrar(await compras(filtros.periodo), filtros).map((c) =>
    [c.quando, texto(c.pessoa), texto(c.item), texto(c.situacao), reais(c.valor), reais(c.reembolso), reais(c.liquido), c.rubis].join(";"),
  );
  return `\uFEFF${["Data;Pessoa;Item;Situação;Valor (R$);Reembolso (R$);Líquido (R$);Rubis", ...linhas].join("\r\n")}\r\n`;
}
