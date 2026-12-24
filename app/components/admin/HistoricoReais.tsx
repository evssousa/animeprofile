// Seção "Site antigo (até 15/11)" da Receita: totais em reais, por mês, por pacote e a lista de compras.
import { Download, Search } from "lucide-react";
import { Form, Link, useSearchParams } from "react-router";
import { GraficoFluxo } from "~/components/admin/GraficoFluxo";
import { ListaFluxo } from "~/components/admin/ListaFluxo";
import { PilulasPeriodo } from "~/components/admin/PilulasPeriodo";
import { Botao, Cartao, Numero, Selo, Tabela, Vazio } from "~/components/admin/ui";
import type { Filtros, historicoReais } from "~/server/admin/receita-historico.server";

const nf = new Intl.NumberFormat("pt-BR");
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const reais = (centavos: number) => brl.format(centavos / 100);
const ROTULOS = { todas: "Todas", pagas: "Pagas", reembolsadas: "Reembolsadas", outras: "Outras" } as const;

export function HistoricoReais({ h, filtros }: { h: Awaited<ReturnType<typeof historicoReais>>; filtros: Filtros }) {
  const [params] = useSearchParams();
  const com = (mudar: Record<string, string>) => {
    const novo = new URLSearchParams(params);
    for (const [k, v] of Object.entries(mudar)) novo.set(k, v);
    return `?${novo}`;
  };
  const pessoa = (id: string, nome: string) => (
    <Link to={`/admin/users/${id}`} className="font-semibold hover:underline">
      {nome}
    </Link>
  );
  return (
    <section aria-labelledby="site-antigo" className="space-y-5 pt-5">
      <h2 id="site-antigo" className="flex flex-wrap items-center gap-2 text-[1.25rem] font-display font-bold">
        Site antigo (até 15/11) <Selo>Histórico</Selo>
      </h2>
      {!h.existe ? (
        <Vazio titulo="Nenhuma venda importada do site antigo." />
      ) : (
        <>
          <PilulasPeriodo rotulo="Período das vendas (contado a partir de 15/11)" ativo={filtros.periodo} href={(p) => com({ h: p, p: "1" })} />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Numero rotulo="Receita líquida" valor={reais(h.liquido)} />
            <Numero rotulo="Vendas" valor={nf.format(h.vendas)} sub={`${nf.format(h.rubis)} Rubis vendidos`} />
            <Numero rotulo="Compradores" valor={nf.format(h.compradores)} sub={`${h.recorrentes} compraram mais de 1 vez`} />
            <Numero rotulo="Ticket médio" valor={reais(h.ticket)} />
            <Numero rotulo="Reembolsos" valor={reais(h.reembolsoValor)} sub={`${h.reembolsos} ${h.reembolsos === 1 ? "compra" : "compras"}`} />
          </div>
          {h.testes > 0 && <p className="text-[0.8rem] text-ink-soft">{h.testes === 1 ? "1 compra de teste ficou fora das somas." : `${h.testes} compras de teste ficaram fora das somas.`}</p>}
          <Cartao titulo="Receita por mês">
            {h.meses.length ? <GraficoFluxo pontos={h.meses} unica={reais} /> : <Vazio titulo="Nenhuma venda no período." />}
          </Cartao>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <Cartao titulo="Pacotes">{h.pacotes.length ? <ListaFluxo linhas={h.pacotes} cor="bg-brand" formatar={reais} /> : <Vazio titulo="Nada no período." />}</Cartao>
            <Cartao titulo="Quem mais comprou">
              {h.maiores.length ? (
                <ol className="space-y-2 text-[0.9rem]">
                  {h.maiores.map((m) => (
                    <li key={m.id} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">{pessoa(m.id, m.pessoa)}</span>
                      <span className="shrink-0 tabular-nums">
                        {reais(m.valor)} <span className="text-ink-soft">({m.n})</span>
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <Vazio titulo="Nada no período." />
              )}
            </Cartao>
            <Cartao titulo="Planos ativados com Rubi">
              <Tabela
                colunas={[{ rotulo: "Plano" }, { rotulo: "Ativações", alinhar: "dir" }, { rotulo: "Rubis", alinhar: "dir" }]}
                linhas={h.planos.map((p) => [<span className="capitalize">{p.plano}</span>, nf.format(p.n), nf.format(p.rubis)])}
                vazio={<Vazio titulo="Nenhuma ativação no período." />}
              />
            </Cartao>
          </div>
          <Cartao
            titulo="Compras"
            dica={`${nf.format(h.total)} no filtro.`}
            acao={
              <a href={`/admin/finances/csv${com({})}`} download className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.85rem] font-bold hover:bg-sunken">
                <Download className="size-4" aria-hidden /> Baixar CSV
              </a>
            }
          >
            <Form method="get" preventScrollReset className="mb-3 flex flex-wrap gap-2" key={`${filtros.situacao}|${filtros.busca}`}>
              {["periodo", "h"].map((k) => params.get(k) && <input key={k} type="hidden" name={k} value={params.get(k)!} />)}
              <select name="s" defaultValue={filtros.situacao} aria-label="Situação" className="h-11 rounded-full border border-line bg-surface px-3 text-[0.9rem] sm:h-10">
                {Object.entries(ROTULOS).map(([v, r]) => (
                  <option key={v} value={v}>
                    {r}
                  </option>
                ))}
              </select>
              <input type="search" name="q" defaultValue={filtros.busca} placeholder="@ ou nome" aria-label="Buscar pessoa" className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-[0.9rem] sm:h-10 sm:max-w-xs" />
              <Botao type="submit" icone={Search}>
                Filtrar
              </Botao>
            </Form>
            <Tabela
              colunas={[{ rotulo: "Pessoa" }, { rotulo: "Item" }, { rotulo: "Data" }, { rotulo: "Situação" }, { rotulo: "Líquido", alinhar: "dir" }]}
              linhas={h.compras.map((c) => [pessoa(c.userId, c.pessoa), c.item, c.quando, <Selo tom={c.liquido > 0 ? "ok" : "neutro"}>{c.situacao}</Selo>, reais(c.liquido)])}
              vazio={<Vazio titulo="Nenhuma compra com esse filtro." />}
            />
            {h.paginas > 1 && (
              <nav aria-label="Páginas" className="mt-3 flex items-center justify-between gap-3 text-[0.85rem]">
                {h.pagina > 1 ? <Link to={com({ p: String(h.pagina - 1) })} preventScrollReset className="font-bold hover:underline">Anterior</Link> : <span />}
                <span className="text-ink-soft tabular-nums">
                  {h.pagina} de {h.paginas}
                </span>
                {h.pagina < h.paginas ? <Link to={com({ p: String(h.pagina + 1) })} preventScrollReset className="font-bold hover:underline">Próxima</Link> : <span />}
              </nav>
            )}
          </Cartao>
        </>
      )}
    </section>
  );
}
