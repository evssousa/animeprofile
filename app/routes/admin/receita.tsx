// Receita (/admin/finances): AP Coins e Rubis que entram e saem. Não há pagamento ligado no site novo, então não há
// venda em reais; o histórico em R$ do site antigo entra na fatia 6 do docs/plano-painel-molduras-emblemas-receita.md.
import { Link } from "react-router";
import type { Route } from "./+types/receita";
import { GraficoFluxo } from "~/components/admin/GraficoFluxo";
import { Aviso, Cabecalho, Cartao, Numero, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { PERIODOS_RECEITA, circulacao, fluxo, lerPeriodo, maisVendidos, serie, type LinhaFluxo } from "~/server/admin/receita.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Receita");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const periodo = lerPeriodo(new URL(request.url).searchParams.get("periodo"));
  const [f, s, c, top] = await Promise.all([fluxo(periodo), serie(periodo), circulacao(), maisVendidos(periodo)]);
  return { periodo, periodos: PERIODOS_RECEITA, fluxo: f, serie: s, circulacao: c, top };
}

const nf = new Intl.NumberFormat("pt-BR");
const total = (l: LinhaFluxo[]) => l.reduce((s, x) => s + x.valor, 0);

function ListaFluxo({ linhas, cor, unidade }: { linhas: LinhaFluxo[]; cor: "bg-ok" | "bg-brand"; unidade: string }) {
  const maior = Math.max(1, ...linhas.map((l) => l.valor));
  return (
    <ul className="space-y-3">
      {linhas.map((l) => (
        <li key={l.origem}>
          <p className="flex justify-between gap-3 text-[0.9rem]">
            <span className="min-w-0 truncate">{l.origem}</span>
            <strong className="shrink-0 tabular-nums">
              {nf.format(l.valor)} {unidade}
            </strong>
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
            <div className={`h-full rounded-full ${cor}`} style={{ width: `${(l.valor / maior) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Lado({ titulo, ap, rubi, cor }: { titulo: string; ap: LinhaFluxo[]; rubi: LinhaFluxo[]; cor: "bg-ok" | "bg-brand" }) {
  return (
    <Cartao titulo={titulo}>
      {ap.length ? <ListaFluxo linhas={ap} cor={cor} unidade="AP" /> : !rubi.length && <Vazio titulo="Nada no período." />}
      {rubi.length > 0 && (
        <div className={ap.length ? "mt-4 border-t border-line pt-4" : ""}>
          <ListaFluxo linhas={rubi} cor={cor} unidade="Rubis" />
        </div>
      )}
    </Cartao>
  );
}

export default function Receita({ loaderData: d }: Route.ComponentProps) {
  const entrou = total(d.fluxo.ap.entrou);
  const saiu = total(d.fluxo.ap.saiu);
  const saldo = entrou - saiu;
  const c = d.circulacao;
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Receita" desc="O que entra e sai de AP Coins e Rubis." />
      <Aviso tom="info">O pagamento ainda não está ligado no site novo, então não há venda em reais desde 15/11.</Aviso>
      <nav aria-label="Período" className="flex flex-wrap gap-1.5">
        {d.periodos.map((p) => (
          <Link key={p} to={`?periodo=${p}`} preventScrollReset aria-current={p === d.periodo ? "page" : undefined} className={`inline-flex h-9 items-center rounded-full px-3 text-[0.85rem] font-bold ${p === d.periodo ? "bg-ink text-surface" : "border border-line bg-surface text-ink-soft hover:bg-sunken"}`}>
            {p === "tudo" ? "Tudo" : `${p} dias`}
          </Link>
        ))}
      </nav>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero escuro rotulo="AP que entraram" valor={nf.format(entrou)} />
        <Numero rotulo="AP gastos" valor={nf.format(saiu)} />
        <Numero rotulo="Saldo do período" valor={`${saldo > 0 ? "+" : ""}${nf.format(saldo)}`} sub={saldo >= 0 ? "moedas novas em circulação" : "mais gasto que ganho"} />
        <Numero rotulo="Rubis gastos" valor={nf.format(total(d.fluxo.rubi.saiu))} />
      </div>
      <Cartao titulo={d.periodo === "tudo" ? "AP por mês" : "AP por dia"}>
        {d.serie.length ? <GraficoFluxo pontos={d.serie} /> : <Vazio titulo="Ainda não há movimento de AP." />}
      </Cartao>
      <div className="grid gap-3 lg:grid-cols-2">
        <Lado titulo="De onde vieram" ap={d.fluxo.ap.entrou} rubi={d.fluxo.rubi.entrou} cor="bg-ok" />
        <Lado titulo="Para onde foram" ap={d.fluxo.ap.saiu} rubi={d.fluxo.rubi.saiu} cor="bg-brand" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Cartao titulo="Mais vendidos com AP" dica="Loja de perfil, no período.">
          <Tabela
            colunas={[{ rotulo: "Item" }, { rotulo: "Tipo" }, { rotulo: "Vendas", alinhar: "dir" }, { rotulo: "AP", alinhar: "dir" }]}
            linhas={d.top.map((t) => [t.nome, t.tipo, nf.format(t.vendas), nf.format(t.ap)])}
            vazio={<Vazio titulo="Nenhuma venda no período." />}
          />
        </Cartao>
        <Cartao titulo="Em circulação" dica="Saldo das contas agora.">
          <dl className="grid grid-cols-2 gap-3 text-[0.9rem]">
            {[["AP Coins", nf.format(c.ap)], ["Rubis", nf.format(c.rubis)], ["Contas com saldo", nf.format(c.contas)], ["Premium ativo", c.premium.length ? c.premium.map((p) => `${p.plano} ${p.n}`).join(" · ") : "nenhum"]].map(([r, v]) => (
              <div key={r}>
                <dt className="text-[0.7rem] font-bold tracking-[0.08em] text-ink-soft uppercase">{r}</dt>
                <dd className="text-[1.25rem] font-extrabold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          {c.premium.length > 0 && <p className="mt-3 text-[0.75rem] text-ink-soft">Planos Premium herdados do site antigo.</p>}
        </Cartao>
      </div>
    </div>
  );
}
