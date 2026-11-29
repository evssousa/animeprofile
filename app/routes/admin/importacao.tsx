// Importação do site antigo (/admin/importacao), docs/plano-contas-fase2.md. Cada etapa tem ensaio (roda tudo e desfaz
// no fim) e importação (grava e confere). Conflitos e log em abas. Nenhum dado pessoal inteiro aparece aqui.
import { useEffect, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import { Check, CheckCircle2, Download, FlaskConical, Loader2, PackageOpen, Wand2 } from "lucide-react";
import { z } from "zod";
import type { Route } from "./+types/importacao";
import { Abas, Aviso, Botao, Cabecalho, Cartao, Confirmar, Numero, Progresso, Selo, Tabela, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { aceitarSugestoes, contarConflitos, listarConflitos, resolver, ResolucaoInvalida, type Conflito } from "~/server/importacao/conflitos.server";
import { RESOLUCOES, ROTULO_CONFLITO } from "~/server/importacao/conflitos-tipos";
import { ETAPAS, etapaValida, type Etapa, type EtapaId } from "~/server/importacao/etapas";
import { idCurto } from "~/server/importacao/mascara";
import { lerPacote, type Pacote } from "~/server/importacao/pacote.server";
import { relatorioFinal } from "~/server/importacao/relatorio.server";
import { resumoImportacao, type ResumoImportacao } from "~/server/importacao/resumo.server";
import {
  etapaDisponivel, execucoes, ImportacaoRecusada, iniciar, lerLog, motivoRecusa, rodandoAgora, ultimosResultados,
  type EstadoExecucao, type Resultado,
} from "~/server/importacao/runner.server";

export const meta = () => adminMeta("Importação");

const ABAS = ["etapas", "relatorio", "conflitos", "log", "pacote"] as const;
type Aba = (typeof ABAS)[number];

const curto = (e: unknown) => String((e as Error)?.message ?? e).replace(/\/[^\s:]+/g, "").slice(0, 160);

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const url = new URL(request.url);
  const aba: Aba = (ABAS as readonly string[]).includes(url.searchParams.get("aba") ?? "") ? (url.searchParams.get("aba") as Aba) : "etapas";
  let pacote: Pacote | null = null;
  let erroPacote: string | null = null;
  try {
    pacote = await lerPacote();
  } catch (e) {
    erroPacote = curto(e);
    console.error(`[importacao] pacote: ${erroPacote}`);
  }
  try {
    const [resumo, resultados, rodando, nConflitos] = await Promise.all([resumoImportacao(), ultimosResultados(), rodandoAgora(), contarConflitos()]);
    const motivos: Partial<Record<EtapaId, { ensaio: string | null; aplicar: string | null }>> = {};
    for (const e of ETAPAS) {
      if (!etapaDisponivel(e.id)) continue;
      motivos[e.id] = { ensaio: await motivoRecusa(e.id, "ensaio", pacote?.id ?? null), aplicar: await motivoRecusa(e.id, "aplicar", pacote?.id ?? null) };
    }
    const filtro = (["pendentes", "resolvidos", "todos"] as const).find((f) => f === url.searchParams.get("filtro")) ?? "pendentes";
    const conflitos = aba === "conflitos" ? await listarConflitos(filtro) : [];
    const runs = aba === "log" ? await execucoes() : [];
    const runLog = Number(url.searchParams.get("run")) || runs[0]?.id || 0;
    const soAvisos = url.searchParams.get("so") === "avisos";
    const log = aba === "log" && runLog ? await lerLog(runLog, { soAvisos }) : [];
    const relatorio = aba === "relatorio" ? await relatorioFinal() : [];
    return { aba, pacote, erroPacote, resumo, resultados, rodando, nConflitos, motivos, filtro, conflitos, runs, runLog, soAvisos, log, relatorio, erroBanco: null };
  } catch (e) {
    console.error(`[importacao] banco: ${curto(e)}`);
    return { aba, pacote, erroPacote, resumo: null, resultados: {}, rodando: null, nConflitos: { pendentes: 0, resolvidos: 0 }, motivos: {}, filtro: "pendentes" as const, conflitos: [], runs: [], runLog: 0, soAvisos: false, log: [], relatorio: [], erroBanco: curto(e) };
  }
}

const Acao = z.discriminatedUnion("intent", [
  z.object({ intent: z.enum(["ensaiar", "importar"]), etapa: z.string().refine(etapaValida) }),
  z.object({ intent: z.literal("resolver"), id: z.coerce.number().int().positive(), resolucao: z.enum(["pendente", "pular", "renomear", "manter", "aceito"]), valor: z.string().max(40).optional() }),
  z.object({ intent: z.literal("aceitar_sugestoes") }),
]);

type Resp = { ok: boolean; erro?: string; runId?: number; msg?: string };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  const viewer = await requireAdmin(request);
  const p = Acao.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return { ok: false, erro: "Pedido inválido." };
  const a = p.data;
  try {
    if (a.intent === "ensaiar" || a.intent === "importar") return { ok: true, runId: await iniciar(a.etapa as EtapaId, a.intent === "ensaiar" ? "ensaio" : "aplicar", viewer.id) };
    if (a.intent === "resolver") {
      await resolver(a.id, a.resolucao, a.valor);
      return { ok: true };
    }
    return { ok: true, msg: `${await aceitarSugestoes()} sugestão(ões) aceita(s).` };
  } catch (e) {
    if (e instanceof ImportacaoRecusada || e instanceof ResolucaoInvalida) return { ok: false, erro: e.message };
    console.error(`[importacao] ação ${a.intent}: ${curto(e)}`);
    return { ok: false, erro: "Não deu certo agora. Tente de novo." };
  }
}

const fmt = new Intl.NumberFormat("pt-BR");
const brt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { ...o, timeZone: "America/Sao_Paulo" }).format(new Date(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`));
const dataBR = (iso: string) => brt(iso, { day: "2-digit", month: "2-digit", year: "numeric" });
const ddmm = (iso: string) => brt(iso, { day: "2-digit", month: "2-digit" });
const hora = (iso: string) => brt(iso, { hour: "2-digit", minute: "2-digit" });
const mb = (b: number) => `${fmt.format(Math.round(b / 1048576))} MB`;
const nomeCurto = (t: string) => t.replace(/^public\./, "");
const titulo = (id: string) => ETAPAS.find((e) => e.id === id)?.titulo ?? id;

const EXTRAS: Record<string, string> = {
  com_senha: "só senha", so_google: "só Google", senha_e_google: "senha e Google", sem_forma_de_entrar: "sem forma de entrar",
  nao_confirmados: "e-mail não confirmado", suspensos: "suspensos", fotos_storage_ok: "fotos do site antigo", fotos_google: "fotos do Google",
  fotos_sem_arquivo: "fotos sem arquivo", fotos_falha_download: "fotos do Google que falharam", fotos_invalida: "fotos inválidas",
  soma_ap_coins: "AP Coins no total", soma_rubis: "Rubis no total", soma_xp: "XP no total", saldo_negativo: "saldos negativos",
  imagens_ok: "imagens de catálogo", imagens_sem_arquivo: "imagens sem arquivo", itens_inexistentes: "itens fora do catálogo",
  equipado_sem_ter: "equipados sem ter", figurinhas_total: "figurinhas no total",
  mensagens_remetente_ausente: "mensagens de quem não está nas contas", comentarios_autor_ausente: "comentários de quem não está nas contas",
  posts_blog_autor_ausente: "posts do blog de quem não está nas contas", comentarios_blog_autor_ausente: "comentários do blog de quem não está nas contas",
  premium_ativo: "Premium ativo", premium_vencido: "Premium vencido", compras_nao_concluidas: "compras de Rubis não concluídas",
};

/** Consulta o andamento enquanto roda; no fim, recarrega a tela. */
function useAndamento(runId: number | null) {
  const [e, setE] = useState<EstadoExecucao | null>(null);
  const rev = useRevalidator();
  useEffect(() => {
    if (!runId) return;
    let vivo = true;
    const t = setInterval(async () => {
      const r = await fetch(`/admin/importacao/estado?run=${runId}`, { cache: "no-store" }).then((x) => (x.ok ? x.json() : null), () => null);
      if (!vivo || !r) return;
      setE(r);
      if (r.status !== "rodando") {
        clearInterval(t);
        rev.revalidate();
      }
    }, 1500);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, [runId]); // eslint-disable-line react-hooks/exhaustive-deps
  return e;
}

function ResultadoEtapa({ r }: { r: Resultado }) {
  const linhas = Object.entries(r.tabelas).map(([t, c]) => [t, fmt.format(c.origem), fmt.format(c.criar), fmt.format(c.atualizar), fmt.format(c.pular), fmt.format(c.orfaos), fmt.format(c.conflitos)]);
  const extras = Object.entries(r.extras).filter(([, v]) => v > 0);
  const dur = r.finished_at ? Math.max(1, Math.round((new Date(`${r.finished_at.replace(" ", "T")}Z`).getTime() - new Date(`${r.started_at.replace(" ", "T")}Z`).getTime()) / 1000)) : null;
  return (
    <details open className="mt-3 border-t border-line pt-3">
      <summary className="cursor-pointer text-[0.85rem] font-semibold">
        Último resultado: {r.modo === "ensaio" ? "ensaio" : "importação"}, {ddmm(r.started_at)} {hora(r.started_at)}
        {dur !== null && `, ${dur} s`}
      </summary>
      {r.modo === "ensaio" && r.status === "ok" && <p className="mt-2 text-[0.85rem] text-info">Ensaio: nada foi gravado.</p>}
      {linhas.length > 0 && (
        <div className="mt-2">
          <Tabela
            colunas={[{ rotulo: "Destino" }, { rotulo: "Origem", alinhar: "dir" }, { rotulo: "Criar", alinhar: "dir" }, { rotulo: "Atualizar", alinhar: "dir" }, { rotulo: "Pular", alinhar: "dir" }, { rotulo: "Órfãos", alinhar: "dir" }, { rotulo: "Conflitos", alinhar: "dir" }]}
            linhas={linhas}
          />
        </div>
      )}
      {extras.length > 0 && <p className="mt-2 text-[0.8rem] text-ink-soft">{extras.map(([k, v]) => `${fmt.format(v)} ${EXTRAS[k] ?? k}`).join(" · ")}</p>}
      {r.status === "ok" ? (
        r.modo === "aplicar" && (
          <p className="mt-2 flex items-center gap-1.5 text-[0.85rem] font-semibold text-ok">
            <CheckCircle2 className="size-4" aria-hidden /> Conferência bateu em todas as tabelas
          </p>
        )
      ) : (
        <div className="mt-2">
          <Aviso tom="erro">
            {r.erro ?? "Erro."}{" "}
            <Link to={`/admin/importacao?aba=log&run=${r.id}`} className="font-bold underline">
              Ver no log
            </Link>
          </Aviso>
        </div>
      )}
    </details>
  );
}

function EtapaCartao({ etapa, n, ultima, pacote, resumo, resultado, motivos, rodando, onRodar, ocupado }: {
  etapa: Etapa; n: number; ultima: boolean; pacote: Pacote | null; resumo: ResumoImportacao | null; resultado?: Resultado;
  motivos?: { ensaio: string | null; aplicar: string | null }; rodando: EstadoExecucao | null; onRodar: (e: Etapa, modo: "ensaiar" | "importar") => void; ocupado: boolean;
}) {
  const importada = resumo?.ultimas[etapa.id]?.aplicar?.status === "ok";
  const aqui = rodando?.etapa === etapa.id && rodando.status === "rodando";
  const fontes = pacote?.tabelas.filter((t) => t.etapa === etapa.id) ?? [];
  const ensaioOk = resultado?.modo === "ensaio" && resultado.status === "ok";
  const comConflito = ensaioOk && Object.values(resultado!.tabelas).some((c) => c.conflitos > 0);
  const selo = aqui ? (
    <Selo tom="erro">Rodando</Selo>
  ) : !motivos ? (
    <Selo>Chega na entrega {etapa.entrega}</Selo>
  ) : resultado?.status === "erro" ? (
    <Selo tom="erro">Erro</Selo>
  ) : importada && resultado?.modo === "aplicar" ? (
    <Selo tom="ok">Importada {ddmm(resumo!.ultimas[etapa.id]!.aplicar!.started_at)}</Selo>
  ) : ensaioOk ? (
    <Selo tom={comConflito ? "aviso" : "info"}>{comConflito ? "Ensaio com conflitos" : "Ensaio ok"}</Selo>
  ) : importada ? (
    <Selo tom="ok">Importada {ddmm(resumo!.ultimas[etapa.id]!.aplicar!.started_at)}</Selo>
  ) : motivos.ensaio?.startsWith("Importe antes") ? (
    <Selo>Depois de {titulo(etapa.depende!)}</Selo>
  ) : (
    <Selo>Ainda não rodada</Selo>
  );
  const circulo = aqui ? "bg-brand text-brand-ink" : importada ? "bg-ok text-white" : ensaioOk ? "bg-info-soft text-info" : "bg-sunken text-ink-soft";
  return (
    <li className="relative flex gap-3 sm:gap-4">
      {!ultima && <span aria-hidden className="absolute top-8 bottom-[-1rem] left-[13px] w-0.5 bg-line sm:left-[15px]" />}
      <span className={`relative grid size-7 shrink-0 place-items-center rounded-full text-[0.9rem] font-extrabold sm:size-8 ${circulo}`}>
        {aqui ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-label="rodando" /> : importada ? <Check className="size-4" aria-label="importada" /> : n}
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
                    <span className={t.linhas === null ? "line-through" : ""} title={t.linhas === null ? "não está no pacote" : undefined}>
                      {nomeCurto(t.tabela)} {t.linhas === null ? "" : fmt.format(t.linhas)}
                    </span>
                  </span>
                ))}
              </p>
            )}
          </div>
          {!aqui && (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <Botao icone={FlaskConical} disabled={!motivos || !!motivos.ensaio || ocupado} title={motivos?.ensaio ?? (!motivos ? `Chega na entrega ${etapa.entrega}` : undefined)} onClick={() => onRodar(etapa, "ensaiar")}>
                Ensaiar
              </Botao>
              <Botao variante="primario" icone={Download} disabled={!motivos || !!motivos.aplicar || ocupado} title={motivos?.aplicar ?? (!motivos ? `Chega na entrega ${etapa.entrega}` : undefined)} onClick={() => onRodar(etapa, "importar")}>
                Importar
              </Botao>
            </div>
          )}
        </div>
        {aqui && (
          <div className="mt-3">
            <Progresso feitos={rodando!.feitos} total={rodando!.total} rotulo={rodando!.fase ?? "Rodando"} />
            <p className="mt-1.5 text-[0.8rem] text-ink-soft">Pode sair desta tela; a importação continua.</p>
          </div>
        )}
        {!aqui && resultado && <ResultadoEtapa r={resultado} />}
      </Cartao>
    </li>
  );
}

function ResolverConflito({ c }: { c: Conflito }) {
  const f = useFetcher<Resp>();
  const [valor, setValor] = useState(c.valor ?? "");
  const enviar = (resolucao: string, v?: string) => f.submit({ intent: "resolver", id: String(c.id), resolucao, ...(v !== undefined ? { valor: v } : {}) }, { method: "post" });
  const ops = RESOLUCOES[c.tipo] ?? [];
  if (c.resolucao !== "pendente")
    return (
      <div className="flex items-center gap-2">
        <span className="text-[0.85rem] font-semibold text-ok">
          Resolvido: {c.resolucao === "renomear" ? `@${c.valor}` : { pular: "pular", manter: "manter este", aceito: c.tipo.endsWith("_inexistente") ? "importar mesmo assim" : "ok", renomear: "", pendente: "" }[c.resolucao]}
        </span>
        <Botao variante="fantasma" ocupado={f.state !== "idle"} onClick={() => enviar("pendente")}>
          Desfazer
        </Botao>
      </div>
    );
  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <div className="flex flex-wrap gap-2">
        {ops.includes("renomear") && (
          <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), enviar("renomear", valor))}>
            <label className="sr-only" htmlFor={`v${c.id}`}>Novo @</label>
            <input id={`v${c.id}`} value={valor} onChange={(e) => setValor(e.target.value)} maxLength={20} className="h-10 w-[180px] rounded-full border border-line bg-surface px-3 text-[0.9rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link max-sm:flex-1 max-sm:text-[16px]" />
            <Botao type="submit" ocupado={f.state !== "idle"}>Usar</Botao>
          </form>
        )}
        {ops.includes("manter") && <Botao ocupado={f.state !== "idle"} onClick={() => enviar("manter")}>Manter este</Botao>}
        {ops.includes("pular") && <Botao variante="fantasma" ocupado={f.state !== "idle"} onClick={() => enviar("pular")}>Pular</Botao>}
        {ops.includes("aceito") && (
          <Botao variante="fantasma" ocupado={f.state !== "idle"} onClick={() => enviar("aceito")}>
            {c.tipo.endsWith("_inexistente") ? "Importar mesmo assim" : "Ok, entendi"}
          </Botao>
        )}
      </div>
      {f.data?.erro && <p className="text-[0.8rem] text-brand dark:text-glow">{f.data.erro}</p>}
    </div>
  );
}

function descreverConflito(c: Conflito) {
  const d = c.detalhe as Record<string, string | number | null>;
  const quem = [d.username ? `@${d.username}` : null, d.email ?? null, `id ${idCurto(c.origem_id)}`].filter(Boolean).join(" · ");
  const det =
    c.tipo === "email_duplicado" ? `${d.contas} contas com este e-mail; criada ${d.criada ? ddmm(String(d.criada)) : "?"}, último acesso ${d.ultimo_acesso ? ddmm(String(d.ultimo_acesso)) : "nunca"}`
    : c.tipo === "email_ja_existe" ? "Já existe uma conta do site novo com este e-mail."
    : c.tipo === "sem_forma_de_entrar" ? "Sem senha do site antigo e sem Google: vai precisar criar senha pelo e-mail na abertura."
    : c.tipo === "banido" ? `Suspenso no antigo até ${d.ate ? dataBR(String(d.ate)) : "?"}; entra como suspenso.`
    : c.tipo === "sticker_inexistente" ? `A figurinha ${d.item} não está no catálogo do site novo. Pular tira das coleções; importar guarda para conferir depois.`
    : c.tipo === "item_inexistente" ? `O item ${d.item} não está no catálogo. Pular tira de quem tinha; importar guarda para conferir depois.`
    : c.tipo === "equipado_sem_ter" ? `Usava ${d.itens} sem ter na coleção: entra como estava.`
    : c.tipo === "saldo_negativo" ? `AP Coins ${d.ap_coins}, Rubis ${d.rubis}, XP ${d.xp}: entra como estava.`
    : c.tipo === "admin_ausente" ? "A conta do e-mail do administrador não tem papel de admin. Ok dá o papel."
    : `${d.motivo ?? ""}${d.sugestao ? ` · sugestão @${d.sugestao}` : ""}`;
  return { quem, det };
}

export default function Importacao({ loaderData }: Route.ComponentProps) {
  const { aba, pacote, erroPacote, resumo, resultados, rodando, nConflitos, motivos, filtro, conflitos, runs, runLog, soAvisos, log, relatorio, erroBanco } = loaderData;
  const algumaImportada = ETAPAS.some((e) => resumo?.ultimas[e.id]?.aplicar);
  const rodar = useFetcher<Resp>();
  const sugestoes = useFetcher<Resp>();
  const [confirmar, setConfirmar] = useState<Etapa | null>(null);
  const runAtivo = rodar.data?.runId ?? (rodando?.status === "rodando" ? rodando.id : null);
  const andamento = useAndamento(runAtivo);
  const atual = andamento ?? rodando;
  const ocupado = rodar.state !== "idle" || atual?.status === "rodando";
  const feitas = ETAPAS.filter((e) => resumo?.ultimas[e.id]?.aplicar?.status === "ok");
  const contasOrigem = pacote?.tabelas.find((t) => t.tabela === "auth.users")?.linhas ?? null;
  const conflitosEtapa = ETAPAS.filter((e) => conflitos.some((c) => c.etapa === e.id));

  const onRodar = (e: Etapa, modo: "ensaiar" | "importar") => (modo === "importar" ? setConfirmar(e) : rodar.submit({ intent: "ensaiar", etapa: e.id }, { method: "post" }));
  const linhasEtapa = (e: Etapa) => pacote?.tabelas.filter((t) => t.etapa === e.id).reduce((s, t) => s + (t.linhas ?? 0), 0) ?? 0;

  return (
    <div className="space-y-5">
      <Cabecalho
        titulo="Importação do site antigo"
        desc="Cópia do banco de 15/11. Cada etapa tem um ensaio, que mostra o que aconteceria sem gravar nada. Ninguém entra no site por enquanto: isto só guarda os dados."
      />

      {erroPacote && <Aviso tom="erro">Não deu para ler o pacote: {erroPacote}.</Aviso>}
      {erroBanco && <Aviso tom="erro">Não deu para ler o andamento da importação no banco agora.</Aviso>}
      {rodar.data?.erro && <Aviso tom="erro">{rodar.data.erro}</Aviso>}
      {resumo && resumo.conflitos.bloqueiam > 0 && (
        <Aviso>
          <strong>{fmt.format(resumo.conflitos.bloqueiam)} conflito(s)</strong> impedem importar.{" "}
          <Link to="/admin/importacao?aba=conflitos" className="font-bold underline">
            Resolver
          </Link>
        </Aviso>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Numero
          escuro
          rotulo="Contas no banco"
          valor={resumo ? fmt.format(resumo.contas.total) : "—"}
          sub={resumo && contasOrigem !== null ? `de ${fmt.format(contasOrigem)} · ${fmt.format(resumo.contas.comSenha)} com senha · ${fmt.format(resumo.contas.soGoogle)} só Google` : undefined}
        />
        <Numero rotulo="Etapas importadas" valor={`${feitas.length} de ${ETAPAS.length}`} sub={feitas.at(-1) ? `última: ${feitas.at(-1)!.titulo}` : "nenhuma ainda"} />
        <Numero
          rotulo="Conflitos pendentes"
          href="/admin/importacao?aba=conflitos"
          valor={<span className={resumo && resumo.conflitos.pendentes > 0 ? "text-warn" : ""}>{resumo ? fmt.format(resumo.conflitos.pendentes) : "—"}</span>}
          sub={resumo ? `${fmt.format(resumo.conflitos.bloqueiam)} bloqueiam` : undefined}
        />
        <Numero
          rotulo="Pacote"
          valor={pacote ? dataBR(`${pacote.manifesto.dump_data}T12:00:00Z`) : "—"}
          sub={pacote ? `gerado em ${ddmm(pacote.manifesto.gerado_em)} · ${pacote.tabelas.length} tabelas · ${mb(pacote.bytes)}` : algumaImportada ? "apagado depois da importação" : "nenhum pacote"}
        />
      </div>

      <Abas
        ativo={aba}
        itens={[
          { id: "etapas", rotulo: "Etapas", href: "/admin/importacao" },
          { id: "relatorio", rotulo: "Relatório", href: "/admin/importacao?aba=relatorio" },
          { id: "conflitos", rotulo: "Conflitos", href: "/admin/importacao?aba=conflitos", n: nConflitos.pendentes },
          { id: "log", rotulo: "Log", href: "/admin/importacao?aba=log" },
          { id: "pacote", rotulo: "Pacote", href: "/admin/importacao?aba=pacote", n: pacote?.tabelas.length },
        ]}
      />

      {aba === "etapas" &&
        (!pacote && !erroPacote ? (
          <Cartao>
            {algumaImportada ? (
              <Vazio icone={PackageOpen} titulo="Pacote apagado" texto="A cópia de 15/11 foi apagada da VPS depois da importação. O relatório e o log continuam nas outras abas." />
            ) : (
              <Vazio icone={PackageOpen} titulo="Nenhum pacote encontrado" texto="O pacote é gerado na VPS a partir da cópia de 15/11 (docs/plano-contas-fase2.md, passos 1.1 e 1.2)." />
            )}
          </Cartao>
        ) : (
          <ol className="space-y-4">
            {ETAPAS.map((e, i) => (
              <EtapaCartao
                key={e.id}
                etapa={e}
                n={i + 1}
                ultima={i === ETAPAS.length - 1}
                pacote={pacote}
                resumo={resumo}
                resultado={(resultados as Partial<Record<EtapaId, Resultado>>)[e.id]}
                motivos={(motivos as Partial<Record<EtapaId, { ensaio: string | null; aplicar: string | null }>>)[e.id]}
                rodando={atual}
                onRodar={onRodar}
                ocupado={ocupado}
              />
            ))}
          </ol>
        ))}

      {aba === "relatorio" && (
        <div className="space-y-4">
          {relatorio.every((e) => !e.importadaEm) ? (
            <Cartao>
              <Vazio icone={PackageOpen} titulo="Nenhuma etapa importada ainda" />
            </Cartao>
          ) : (
            relatorio.map((e) => {
              const ok = e.tabelas.every((t) => t.ok);
              const extras = Object.entries(e.extras).filter(([, v]) => v > 0);
              return (
                <Cartao
                  key={e.etapa}
                  titulo={e.titulo}
                  dica={e.importadaEm ? `importada em ${ddmm(e.importadaEm)} ${hora(e.importadaEm)}` : "ainda não importada"}
                  acao={e.importadaEm ? <Selo tom={ok ? "ok" : "aviso"}>{ok ? "Conferida" : "Conferir"}</Selo> : <Selo>Pendente</Selo>}
                >
                  {e.tabelas.length > 0 && (
                    <Tabela
                      colunas={[{ rotulo: "Tabela" }, { rotulo: "Do antigo", alinhar: "dir" }, { rotulo: "Gravadas", alinhar: "dir" }, { rotulo: "Puladas", alinhar: "dir" }, { rotulo: "Sem conta", alinhar: "dir" }, { rotulo: "No banco agora", alinhar: "dir" }]}
                      linhas={e.tabelas.map((t) => [
                        <span className={t.ok ? "" : "font-semibold text-warn"}>{t.tabela}</span>,
                        fmt.format(t.origem),
                        fmt.format(t.gravado),
                        fmt.format(t.pular),
                        fmt.format(t.orfaos),
                        fmt.format(t.agora),
                      ])}
                    />
                  )}
                  {extras.length > 0 && <p className="mt-2 text-[0.8rem] text-ink-soft">{extras.map(([k, v]) => `${fmt.format(v)} ${EXTRAS[k] ?? k}`).join(" · ")}</p>}
                </Cartao>
              );
            })
          )}
          <p className="text-[0.8rem] text-ink-soft">
            "Puladas" são linhas que não servem ao site novo (papel "usuário comum", nada equipado, conflito resolvido com "pular"); "sem conta" são linhas de contas que já não existiam no site antigo.
          </p>
        </div>
      )}

      {aba === "conflitos" && (
        <Cartao
          acao={
            conflitos.some((c) => c.resolucao === "pendente" && c.tipo.startsWith("username")) && (
              <Botao icone={Wand2} ocupado={sugestoes.state !== "idle"} onClick={() => sugestoes.submit({ intent: "aceitar_sugestoes" }, { method: "post" })}>
                Aceitar sugestões
              </Botao>
            )
          }
          titulo="Conflitos"
          dica="Resolvidos valem para as próximas execuções. Depois de resolver, rode o ensaio de novo."
        >
          <div className="mb-3 flex flex-wrap gap-2">
            {(["pendentes", "resolvidos", "todos"] as const).map((f) => (
              <Link
                key={f}
                to={`/admin/importacao?aba=conflitos&filtro=${f}`}
                aria-current={f === filtro ? "page" : undefined}
                className={`inline-flex h-9 items-center rounded-full px-3 text-[0.85rem] font-semibold ${f === filtro ? "bg-ink text-paper" : "border border-line text-ink-soft hover:text-ink"}`}
              >
                {{ pendentes: `Pendentes ${fmt.format(nConflitos.pendentes)}`, resolvidos: `Resolvidos ${fmt.format(nConflitos.resolvidos)}`, todos: "Todos" }[f]}
              </Link>
            ))}
          </div>
          {sugestoes.data?.msg && <p className="mb-2 text-[0.85rem] text-ok">{sugestoes.data.msg}</p>}
          {!conflitos.length ? (
            <Vazio icone={CheckCircle2} titulo={filtro === "pendentes" ? "Nenhum conflito pendente" : "Nada aqui"} />
          ) : (
            conflitosEtapa.map((e) => (
              <div key={e.id} className="mt-2">
                <h3 className="text-[0.7rem] font-bold tracking-[0.08em] text-ink-soft uppercase">{e.titulo}</h3>
                <ul className="divide-y divide-line">
                  {conflitos.filter((c) => c.etapa === e.id).map((c) => {
                    const { quem, det } = descreverConflito(c);
                    return (
                      <li key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <Selo tom={c.bloqueia && c.resolucao === "pendente" ? "aviso" : "neutro"}>{ROTULO_CONFLITO[c.tipo] ?? c.tipo}</Selo>
                          <div className="min-w-0">
                            <p className="font-semibold [overflow-wrap:anywhere]">{quem}</p>
                            <p className="text-[0.8rem] text-ink-soft">{det}</p>
                          </div>
                        </div>
                        <ResolverConflito c={c} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </Cartao>
      )}

      {aba === "log" && (
        <Cartao>
          {!runs.length ? (
            <Vazio titulo="Nenhuma execução ainda" />
          ) : (
            <>
              <form method="get" className="mb-3 flex flex-wrap items-center gap-3">
                <input type="hidden" name="aba" value="log" />
                <label className="sr-only" htmlFor="run">Execução</label>
                <select id="run" name="run" defaultValue={runLog} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="h-10 rounded-full border border-line bg-surface px-3 text-[0.9rem] max-sm:w-full max-sm:text-[16px]">
                  {runs.map((r) => (
                    <option key={r.id} value={r.id}>
                      #{r.id} {titulo(r.etapa)} · {r.modo === "ensaio" ? "ensaio" : "importação"} · {ddmm(r.started_at)} {hora(r.started_at)} · {r.status}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-[0.85rem]">
                  <input type="checkbox" name="so" value="avisos" defaultChecked={soAvisos} onChange={(e) => e.currentTarget.form?.requestSubmit()} /> Só avisos e erros
                </label>
              </form>
              {!log.length ? (
                <Vazio titulo="Nada no log" />
              ) : (
                <ul className="space-y-1 font-mono text-[0.8rem]">
                  {log.map((l) => (
                    <li key={l.id} className="flex items-start gap-2">
                      <span className="shrink-0 text-ink-soft tabular-nums">{brt(l.created_at, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                      <Selo tom={l.nivel === "erro" ? "erro" : l.nivel === "aviso" ? "aviso" : "neutro"}>{l.nivel}</Selo>
                      <span className="min-w-0 [overflow-wrap:anywhere]">{l.msg}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Cartao>
      )}

      {aba === "pacote" && pacote && (
        <Cartao>
          <Tabela
            colunas={[{ rotulo: "Tabela do antigo" }, { rotulo: "Etapa" }, { rotulo: "Linhas", alinhar: "dir" }, { rotulo: "Colunas", alinhar: "dir" }]}
            linhas={pacote.tabelas.map((t) => [
              nomeCurto(t.tabela),
              titulo(t.etapa),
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
      )}

      <Confirmar
        aberto={!!confirmar}
        titulo={`Importar ${confirmar?.titulo ?? ""}?`}
        texto={confirmar ? `${fmt.format(linhasEtapa(confirmar))} linhas do pacote. Dá para rodar de novo sem duplicar; o que for editado no site novo não é sobrescrito.` : ""}
        botao="Importar"
        tom="primario"
        onCancelar={() => setConfirmar(null)}
        onConfirmar={() => {
          if (confirmar) rodar.submit({ intent: "importar", etapa: confirmar.id }, { method: "post" });
          setConfirmar(null);
        }}
      />
    </div>
  );
}
