// Receita (/admin/finances): AP Coins e Rubis que entram e saem e, separado, o histórico em R$ do site antigo (não há
// pagamento ligado no site novo). docs/plano-painel-molduras-emblemas-receita.md, fatias 5 e 6.
import { useSearchParams } from "react-router";
import type { Route } from "./+types/receita";
import { GraficoFluxo } from "~/components/admin/GraficoFluxo";
import { HistoricoReais } from "~/components/admin/HistoricoReais";
import { ListaFluxo } from "~/components/admin/ListaFluxo";
import { PilulasPeriodo } from "~/components/admin/PilulasPeriodo";
import { Aviso, Cabecalho, Cartao, Numero, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { historicoReais, lerFiltros } from "~/server/admin/receita-historico.server";
import { circulacao, fluxo, lerPeriodo, maisVendidos, serie, type LinhaFluxo } from "~/server/admin/receita.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Receita");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const q = new URL(request.url).searchParams;
  const periodo = lerPeriodo(q.get("periodo"));
  const filtros = lerFiltros(q);
  const [f, s, c, top, historico] = await Promise.all([fluxo(periodo), serie(periodo), circulacao(), maisVendidos(periodo), historicoReais(filtros)]);
  return { periodo, fluxo: f, serie: s, circulacao: c, top, filtros, historico };
}

const nf = new Intl.NumberFormat("pt-BR");
const total = (l: LinhaFluxo[]) => l.reduce((s, x) => s + x.valor, 0);

function Lado({ titulo, ap, rubi, cor }: { titulo: string; ap: LinhaFluxo[]; rubi: LinhaFluxo[]; cor: "bg-ok" | "bg-brand" }) {
  return (
    <Cartao titulo={titulo}>
      {ap.length ? <ListaFluxo linhas={ap} cor={cor} formatar={(v) => `${nf.format(v)} AP`} /> : !rubi.length && <Vazio titulo="Nada no período." />}
      {rubi.length > 0 && (
        <div className={ap.length ? "mt-4 border-t border-line pt-4" : ""}>
          <ListaFluxo linhas={rubi} cor={cor} formatar={(v) => `${nf.format(v)} Rubis`} />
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
  const [params] = useSearchParams();
  const com = (p: string) => {
    const novo = new URLSearchParams(params);
    novo.set("periodo", p);
    return `?${novo}`;
  };
  return (
    <div className="space-y-5">
      <Cabecalho titulo="Receita" desc="O que entra e sai de AP Coins e Rubis, e as vendas do site antigo." />
      <Aviso tom="info">O pagamento ainda não está ligado no site novo, então não há venda em reais desde 15/11. Os valores em R$ no fim da página são do site antigo.</Aviso>
      <PilulasPeriodo rotulo="Período das moedas" ativo={d.periodo} href={(p) => com(p)} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero escuro rotulo="AP que entraram" valor={nf.format(entrou)} />
        <Numero rotulo="AP gastos" valor={nf.format(saiu)} />
        <Numero rotulo="Saldo do período" valor={`${saldo > 0 ? "+" : ""}${nf.format(saldo)}`} sub={saldo >= 0 ? "moedas novas em circulação" : "mais gasto que ganho"} />
        <Numero rotulo="Rubis gastos" valor={nf.format(total(d.fluxo.rubi.saiu))} />
      </div>
      <Cartao titulo={d.periodo === "tudo" ? "AP por mês" : "AP por dia"}>
        {d.serie.length ? <GraficoFluxo pontos={d.serie} /> : <Vazio titulo="Ainda não há movimento de AP." />}
      </Cartao>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Lado titulo="De onde vieram" ap={d.fluxo.ap.entrou} rubi={d.fluxo.rubi.entrou} cor="bg-ok" />
        <Lado titulo="Para onde foram" ap={d.fluxo.ap.saiu} rubi={d.fluxo.rubi.saiu} cor="bg-brand" />
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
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
                <dd className="text-[1.25rem] font-display font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          {c.premium.length > 0 && <p className="mt-3 text-[0.75rem] text-ink-soft">Planos Premium herdados do site antigo.</p>}
        </Cartao>
      </div>
      <HistoricoReais h={d.historico} filtros={d.filtros} />
    </div>
  );
}
