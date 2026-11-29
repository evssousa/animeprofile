// Importação do site antigo (/admin/importacao), docs/plano-contas-fase2.md. Entrega 1: só leitura — o que o pacote
// (cópia de 15/11) traz para cada etapa. Ensaio e importação chegam a partir da entrega 2. Nada aqui mostra dado pessoal.
import { Check, Download, FlaskConical, PackageOpen } from "lucide-react";
import type { Route } from "./+types/importacao";
import { Abas, Aviso, Botao, Cabecalho, Cartao, Numero, Selo, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { ETAPAS, type Etapa } from "~/server/importacao/etapas";
import { lerPacote, type Pacote } from "~/server/importacao/pacote.server";
import { resumoImportacao, type ResumoImportacao } from "~/server/importacao/resumo.server";

export const meta = () => adminMeta("Importação");

const ENTREGA_ATUAL = 1;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const aba = new URL(request.url).searchParams.get("aba") === "pacote" ? "pacote" : "etapas";
  let pacote: Pacote | null = null;
  let erroPacote: string | null = null;
  try {
    pacote = await lerPacote();
  } catch (e) {
    erroPacote = String((e as Error)?.message ?? e).replace(/\/[^\s:]+/g, "").slice(0, 160);
    console.error(`[importacao] pacote: ${erroPacote}`);
  }
  let resumo: ResumoImportacao | null = null;
  try {
    resumo = await resumoImportacao();
  } catch (e) {
    console.error(`[importacao] resumo: ${String((e as Error)?.message ?? e).slice(0, 160)}`);
  }
  return { aba, pacote, erroPacote, resumo };
}

const fmt = new Intl.NumberFormat("pt-BR");
const dataBR = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(iso));
const ddmm = (iso: string) => dataBR(iso).slice(0, 5);
const mb = (b: number) => `${fmt.format(Math.round(b / 1048576))} MB`;

function nomeCurto(tabela: string) {
  return tabela.replace(/^public\./, "");
}

function EtapaCartao({ etapa, n, pacote, resumo, ultima }: { etapa: Etapa; n: number; pacote: Pacote | null; resumo: ResumoImportacao | null; ultima: boolean }) {
  const r = resumo?.ultimas[etapa.id];
  const importada = r?.aplicar?.status === "ok";
  const fontes = pacote?.tabelas.filter((t) => t.etapa === etapa.id) ?? [];
  const disponivel = etapa.entrega <= ENTREGA_ATUAL;
  const selo = importada ? (
    <Selo tom="ok">Importada {ddmm(r!.aplicar!.started_at)}</Selo>
  ) : !disponivel ? (
    <Selo>Chega na entrega {etapa.entrega}</Selo>
  ) : (
    <Selo>Ainda não rodada</Selo>
  );
  return (
    <li className="relative flex gap-3 sm:gap-4">
      {!ultima && <span aria-hidden className="absolute top-8 bottom-[-1rem] left-[13px] w-0.5 bg-line sm:left-[15px]" />}
      <span className={`relative grid size-7 shrink-0 place-items-center rounded-full text-[0.9rem] font-extrabold sm:size-8 ${importada ? "bg-ok text-white" : "bg-sunken text-ink-soft"}`}>
        {importada ? <Check className="size-4" aria-label="importada" /> : n}
      </span>
      <Cartao className="min-w-0 flex-1">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-2 text-[1rem] font-bold">
              {etapa.titulo} {selo}
            </h2>
            <p className="mt-0.5 text-[0.9rem] text-ink-soft">{etapa.desc}</p>
            {fontes.length > 0 && (
              <p className="mt-2 text-[0.8rem] text-ink-soft [overflow-wrap:anywhere]">
                {fontes.map((t, i) => (
                  <span key={t.tabela}>
                    {i > 0 && " · "}
                    <span className={t.linhas === null ? "line-through" : ""} title={t.linhas === null ? "não está no pacote" : t.destino === "arquivar" ? "guardada como veio" : undefined}>
                      {nomeCurto(t.tabela)} {t.linhas === null ? "" : fmt.format(t.linhas)}
                      {t.destino === "arquivar" && " (arquivo)"}
                    </span>
                  </span>
                ))}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <Botao icone={FlaskConical} disabled title={`Chega na entrega ${etapa.entrega}`}>
              Ensaiar
            </Botao>
            <Botao variante="primario" icone={Download} disabled title={`Chega na entrega ${etapa.entrega}`}>
              Importar
            </Botao>
          </div>
        </div>
      </Cartao>
    </li>
  );
}

export default function Importacao({ loaderData }: Route.ComponentProps) {
  const { aba, pacote, erroPacote, resumo } = loaderData;
  const feitas = ETAPAS.filter((e) => resumo?.ultimas[e.id]?.aplicar?.status === "ok");
  const ultimaFeita = feitas.at(-1);
  const contasOrigem = pacote?.tabelas.find((t) => t.tabela === "auth.users")?.linhas ?? null;

  return (
    <div className="space-y-5">
      <Cabecalho
        titulo="Importação do site antigo"
        desc="Cópia do banco de 15/11. Cada etapa tem um ensaio, que mostra o que aconteceria sem gravar nada. Ninguém entra no site por enquanto: isto só guarda os dados."
      />

      {erroPacote && <Aviso tom="erro">Não deu para ler o pacote: {erroPacote}.</Aviso>}
      {!resumo && <Aviso tom="erro">Não deu para ler o andamento da importação no banco agora.</Aviso>}
      {resumo && resumo.conflitos.bloqueiam > 0 && (
        <Aviso>
          <strong>{fmt.format(resumo.conflitos.bloqueiam)} conflitos</strong> impedem importar.
        </Aviso>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Numero
          escuro
          rotulo="Contas no banco"
          valor={resumo ? fmt.format(resumo.contas.total) : "—"}
          sub={contasOrigem !== null ? `de ${fmt.format(contasOrigem)} no site antigo` : undefined}
        />
        <Numero rotulo="Etapas importadas" valor={`${feitas.length} de ${ETAPAS.length}`} sub={ultimaFeita ? `última: ${ultimaFeita.titulo}` : "nenhuma ainda"} />
        <Numero
          rotulo="Conflitos pendentes"
          valor={<span className={resumo && resumo.conflitos.pendentes > 0 ? "text-warn" : ""}>{resumo ? fmt.format(resumo.conflitos.pendentes) : "—"}</span>}
          sub={resumo ? `${fmt.format(resumo.conflitos.bloqueiam)} bloqueiam` : undefined}
        />
        <Numero
          rotulo="Pacote"
          valor={pacote ? dataBR(`${pacote.manifesto.dump_data}T12:00:00Z`) : "—"}
          sub={pacote ? `gerado em ${ddmm(pacote.manifesto.gerado_em)} · ${pacote.tabelas.length} tabelas · ${mb(pacote.bytes)}` : "nenhum pacote"}
        />
      </div>

      <Abas
        ativo={aba}
        itens={[
          { id: "etapas", rotulo: "Etapas", href: "/admin/importacao" },
          { id: "pacote", rotulo: "Pacote", href: "/admin/importacao?aba=pacote", n: pacote?.tabelas.length },
        ]}
      />

      {!pacote && !erroPacote ? (
        <Cartao>
          <Vazio icone={PackageOpen} titulo="Nenhum pacote encontrado" texto="O pacote é gerado na VPS a partir da cópia de 15/11 (docs/plano-contas-fase2.md, passos 1.1 e 1.2)." />
        </Cartao>
      ) : aba === "etapas" ? (
        <ol className="space-y-4">
          {ETAPAS.map((e, i) => (
            <EtapaCartao key={e.id} etapa={e} n={i + 1} pacote={pacote} resumo={resumo} ultima={i === ETAPAS.length - 1} />
          ))}
        </ol>
      ) : (
        pacote && (
          <Cartao>
            <Tabela
              colunas={[{ rotulo: "Tabela do antigo" }, { rotulo: "Etapa" }, { rotulo: "Destino" }, { rotulo: "Linhas", alinhar: "dir" }, { rotulo: "Colunas", alinhar: "dir" }]}
              linhas={pacote.tabelas.map((t) => [
                nomeCurto(t.tabela),
                ETAPAS.find((e) => e.id === t.etapa)?.titulo ?? t.etapa,
                t.destino === "importar" ? "Importar" : "Arquivar",
                t.linhas === null ? <span className="text-ink-soft">ausente</span> : fmt.format(t.linhas),
                t.colunas.length ? (
                  <details>
                    <summary className="cursor-pointer tabular-nums">{t.colunas.length}</summary>
                    <p className="mt-1 text-left text-[0.75rem] text-ink-soft [overflow-wrap:anywhere]">{t.colunas.join(", ")}</p>
                  </details>
                ) : (
                  0
                ),
              ])}
            />
            <div className="mt-4 space-y-1 border-t border-line pt-3 text-[0.8rem] text-ink-soft">
              {pacote.buckets.map((b) => (
                <p key={b.bucket}>
                  Arquivos em <span className="font-semibold text-ink">{b.bucket}</span>: {fmt.format(b.arquivos)} ({mb(b.bytes)})
                </p>
              ))}
              <p className="font-mono text-[0.75rem] [overflow-wrap:anywhere]">{pacote.id}</p>
            </div>
          </Cartao>
        )
      )}
    </div>
  );
}
