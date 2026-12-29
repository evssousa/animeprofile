// Divulgação paga no Instagram (/admin/divulgacao): o link de cada peça, o que foi gasto e quantas contas ela trouxe.
// docs/plano-divulgacao-instagram.md. A galeria e a tela de cada peça entram na fatia 4.
import { useState } from "react";
import { Link, useFetcher } from "react-router";
import { Check, Copy } from "lucide-react";
import type { Route } from "./+types/divulgacao";
import { Aviso, Botao, Cabecalho, corFiltro, Numero, Selo } from "~/components/admin/ui";
import { CARTAO } from "~/components/base";
import { adminMeta } from "~/lib/admin-meta";
import { BIO, linkDaPeca } from "~/lib/divulgacao/catalogo";
import { requireAdmin } from "~/server/auth/viewer.server";
import { resultados, somarGasto, type Periodo, type Resultado } from "~/server/divulgacao/resultados.server";

export const meta = () => adminMeta("Divulgação");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const d = new URL(request.url).searchParams.get("dias");
  const periodo: Periodo = d === "7" ? 7 : d === "28" ? 28 : 0;
  const todas = await resultados(periodo);
  // Quem já trouxe conta vem primeiro, a mais barata no topo; o resto segue a ordem do catálogo.
  const linhas = [...todas].sort((a, b) => b.contas - a.contas || (a.custoCents ?? Infinity) - (b.custoCents ?? Infinity) || b.entradas - a.entradas);
  return { periodo, linhas };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const texto = String(f.get("valor") ?? "").trim().replace(/\s|R\$/g, "");
  // "1.234,56", "12,50" ou "12.50".
  const numero = Number(texto.includes(",") ? texto.replace(/\./g, "").replace(",", ".") : texto);
  const ok = texto !== "" && (await somarGasto(String(f.get("codigo") ?? ""), Math.round(numero * 100)));
  return ok ? { ok: true as const } : { ok: false as const, erro: "Digite um valor, como 10 ou 12,50." };
}

const reais = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const PERIODOS = [
  ["7", "7 dias"],
  ["28", "28 dias"],
  ["", "Tudo"],
] as const;

export default function Divulgacao({ loaderData }: Route.ComponentProps) {
  const { linhas, periodo } = loaderData;
  const soma = (k: "entradas" | "contas" | "usaram" | "gastoCents") => linhas.reduce((s, l) => s + l[k], 0);
  const pagas = linhas.filter((l) => l.codigo !== BIO.codigo && l.gastoCents > 0 && l.custoCents !== null);
  const contasPagas = pagas.reduce((s, l) => s + l.gastoCents / l.custoCents!, 0);
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5">
      <Cabecalho titulo="Divulgação" desc="O link de cada anúncio e quantas contas ele trouxe." />
      <div className="flex flex-wrap gap-2">
        {PERIODOS.map(([v, rotulo]) => (
          <Link key={rotulo} to={v ? `?dias=${v}` : "?"} className={`inline-flex min-h-9 items-center rounded-full px-4 text-[0.85rem] font-semibold ${corFiltro(String(periodo || "") === v)}`}>
            {rotulo}
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Entradas" valor={soma("entradas")} />
        <Numero rotulo="Contas criadas" valor={soma("contas")} escuro />
        <Numero rotulo="Usaram o site" valor={soma("usaram")} />
        <Numero rotulo="Custo por conta" valor={contasPagas ? reais(pagas.reduce((s, l) => s + l.gastoCents, 0) / contasPagas) : "Sem gasto"} sub={`Gasto total: ${reais(soma("gastoCents"))}`} />
      </div>
      <Aviso tom="info">
        O número é um mínimo: quem recarrega a página ou volta depois do anúncio entra como cadastro sem origem. Com menos de 10 contas, é cedo para comparar as peças.
      </Aviso>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {linhas.map((l) => (
          <Peca key={l.codigo} l={l} />
        ))}
      </ul>
    </div>
  );
}

function Peca({ l }: { l: Resultado }) {
  const f = useFetcher<typeof action>();
  const [copiado, setCopiado] = useState(false);
  const link = linkDaPeca(l);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copie o link", link);
    }
  };
  const numeros: [string, number | string][] = [
    ["Entradas", l.entradas],
    ["Pedidos", l.pedidos],
    ["Contas", l.contas],
    ["Usaram", l.usaram],
    ["Voltaram", l.voltaram],
  ];
  return (
    <li className={`${CARTAO} flex min-w-0 flex-col gap-3 p-4`}>
      <div className="flex flex-wrap items-center gap-2">
        <Selo>{l.codigo === BIO.codigo ? "Sem verba" : l.formato}</Selo>
        <h2 className="min-w-0 font-display text-[1.05rem] font-bold">{l.nome}</h2>
        {l.contas > 0 && l.contas < 10 && <Selo tom="aviso">Poucos dados</Selo>}
      </div>
      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {numeros.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt className="text-[0.7rem] font-bold text-ink-soft uppercase">{rotulo}</dt>
            <dd className={`font-display text-[1.25rem] font-bold tabular-nums ${valor ? "" : "text-ink-soft"}`}>{valor}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <Botao icone={copiado ? Check : Copy} onClick={copiar} aria-label={`Copiar o link de “${l.nome}”`}>
          <span aria-live="polite">{copiado ? "Copiado" : "Copiar link"}</span>
        </Botao>
        {l.codigo !== BIO.codigo && (
          <f.Form method="post" className="flex flex-wrap items-center gap-2" key={l.gastoCents}>
            <input type="hidden" name="codigo" value={l.codigo} />
            <input name="valor" inputMode="decimal" placeholder="R$ gasto" aria-label={`Valor gasto em “${l.nome}”`} className="h-10 w-28 rounded-xl border border-line bg-surface px-3 text-base" />
            <Botao type="submit" ocupado={f.state !== "idle"}>
              Somar
            </Botao>
          </f.Form>
        )}
      </div>
      {l.codigo !== BIO.codigo && (
        <p className="text-[0.85rem] text-ink-soft">
          Gasto {reais(l.gastoCents)}
          {l.custoCents !== null && `, ${reais(l.custoCents)} por conta`}
        </p>
      )}
      {f.data && !f.data.ok && <p className="text-[0.85rem] font-semibold text-brand dark:text-glow">{f.data.erro}</p>}
    </li>
  );
}
