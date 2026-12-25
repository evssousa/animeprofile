// Tela das missões: a trilha do dia até o baú, as abas (Hoje, Semana, Conquistas) com a lista e, ao lado, o próximo pacote. Tudo é decidido
// no servidor; o navegador manda só a intenção (resgatar uma, resgatar todas, o bônus) e a página se atualiza com os dados novos do loader.
import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { Check, ChevronDown, Clock, Loader2 } from "lucide-react";
import { Eyebrow, Vazio } from "~/components/base";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { recarregarViewer } from "~/components/layout/UserMenu";
import { BOTAO_OURO } from "~/components/recompensas/Bau";
import { ProximoPacote, type MetaPacote } from "~/components/recompensas/ProximoPacote";
import { PAGINA } from "~/lib/layout";
import type { EstadoMissoes, MissaoVista } from "~/server/missoes/estado.server";
import { DiaCompleto } from "./DiaCompleto";
import { MissaoLinha, type AcaoMissao } from "./MissaoLinha";
import { useRegressiva } from "./useRegressiva";

export type Resposta = { ok?: true; intent?: "resgatar" | "resgatar-todas" | "bonus"; code?: string; coins?: number; xp?: number; cortado?: boolean; erro?: string };

type Aba = "diarias" | "semanais" | "unicas";
const ABAS: { id: Aba; rotulo: string; vazio: string }[] = [
  { id: "diarias", rotulo: "Hoje", vazio: "Nenhuma missão para hoje. Novas chegam com as próximas novidades do site." },
  { id: "semanais", rotulo: "Semana", vazio: "Nenhuma missão semanal agora. Novas chegam com as próximas novidades do site." },
  { id: "unicas", rotulo: "Conquistas", vazio: "Nenhuma conquista agora. Novas chegam com as próximas novidades do site." },
];
/** Quantas abertas aparecem antes de "Ver mais" (as conquistas passam de 30). */
const PRIMEIRAS = 8;

/** Prontas primeiro, depois em andamento (as mais perto do fim antes) e por fim as bloqueadas. */
const PESO = { pronta: 0, andamento: 1, bloqueada: 2, resgatada: 3 } as const;
const ordenadas = (l: MissaoVista[]) => [...l].sort((a, b) => PESO[a.estado] - PESO[b.estado] || (b.meta ? b.progresso / b.meta : 0) - (a.meta ? a.progresso / a.meta : 0));

export function MissoesTela({ estado, previa, pacote = null }: { estado: EstadoMissoes | null; previa: EstadoMissoes | null; pacote?: MetaPacote | null }) {
  const fetcher = useFetcher<Resposta>();
  const dados = estado ?? previa!;
  const resp = fetcher.data;
  const alvo = useRef<{ intent: string; code?: string } | null>(null);
  const [aba, setAba] = useState<Aba>("diarias");
  const [todas, setTodas] = useState(false);
  const [ganho, setGanho] = useState<string | null>(null);
  const regDia = useRegressiva(dados.viradaDia);
  const regSemana = useRegressiva(dados.viradaSemana);

  useEffect(() => {
    if (!resp?.ok) return;
    recarregarViewer();
    const partes = [resp.coins && `+${resp.coins} AP`, resp.xp && `+${resp.xp} XP`].filter(Boolean).join(" e ");
    setGanho(`${partes ? `Você pegou ${partes}.` : "Prêmio resgatado."}${resp.cortado ? " Pago até o teto de hoje." : ""}`);
    const t = setTimeout(() => setGanho(null), 5000);
    return () => clearTimeout(t);
  }, [resp]);

  const ocupado = fetcher.state !== "idle";
  const ocupadoEm = ocupado ? alvo.current?.intent : null;
  const enviar = (intent: "resgatar" | "resgatar-todas" | "bonus", code?: string) => {
    alvo.current = { intent, code };
    const f = new FormData();
    f.set("intent", intent);
    if (code) f.set("code", code);
    fetcher.submit(f, { method: "post" });
  };
  const acaoDe = (m: MissaoVista): AcaoMissao | undefined =>
    estado
      ? {
          carregando: ocupado && (alvo.current?.code === m.code || ocupadoEm === "resgatar-todas"),
          erro: !ocupado && resp?.erro && alvo.current?.code === m.code ? resp.erro : undefined,
          onResgatar: () => enviar("resgatar", m.code),
        }
      : undefined;

  const atual = ABAS.find((a) => a.id === aba)!;
  const lista = ordenadas(dados[aba]);
  const abertas = lista.filter((m) => m.estado !== "resgatada");
  const feitas = lista.filter((m) => m.estado === "resgatada");
  const visiveis = todas ? abertas : abertas.slice(0, PRIMEIRAS);
  const prontas = estado?.prontas ?? 0;
  const erroGeral = !ocupado && resp?.erro && !alvo.current?.code ? resp.erro : null;
  const prazo = aba === "diarias" ? regDia && `Novas em ${regDia}` : aba === "semanais" ? regSemana && `Novas em ${regSemana}` : "Uma vez por conta";
  const horaTxt = dados.viradaHora === 12 ? "ao meio-dia" : `às ${dados.viradaHora} h`;

  return (
    <div className={`${PAGINA} relative flex flex-col gap-4 lg:gap-5`}>
      <BrilhoTopo />
      <header className="relative mb-2">
        <Eyebrow>Central de missões</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold text-balance md:text-4xl">
          Aceite o desafio. <span className="text-gradient-brand">Conquiste o loot.</span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Complete tarefas do site e ganhe AP Coins e XP para abrir pacotes de figurinhas. As de hoje mudam {horaTxt} e as da semana, na segunda {horaTxt} (horário de Brasília).
        </p>
      </header>
      <DiaCompleto dados={dados} comSessao={Boolean(estado)} ocupado={ocupadoEm === "bonus"} onBonus={() => enviar("bonus")} regDia={regDia} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start lg:gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <div role="tablist" aria-label="Missões" className="flex gap-1 rounded-2xl border border-line bg-surface p-1">
            {ABAS.map((a) => {
              const n = dados[a.id].filter((m) => m.estado === "pronta").length;
              return (
                <button
                  key={a.id}
                  id={`aba-${a.id}`}
                  type="button"
                  role="tab"
                  aria-selected={aba === a.id}
                  aria-controls="lista-missoes"
                  onClick={() => {
                    setAba(a.id);
                    setTodas(false);
                  }}
                  className={`flex h-11 flex-auto items-center justify-center gap-1.5 rounded-xl px-1.5 text-sm font-semibold transition-colors ${aba === a.id ? "bg-sunken text-ink" : "text-ink-soft hover:text-ink"}`}
                >
                  {a.rotulo}
                  {n > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#ffb330] px-1.5 text-xs font-bold text-[#3a1d00]" title={`${n} para pegar`}>
                      {n}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div id="lista-missoes" role="tabpanel" aria-labelledby={`aba-${aba}`} className="flex flex-col gap-2.5">
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 px-1 text-[13px] text-ink-soft">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                {prazo && (
                  <>
                    <Clock className="size-3.5" aria-hidden /> {prazo}
                  </>
                )}
              </span>
              {prontas >= 2 && (
                <button type="button" onClick={() => enviar("resgatar-todas")} disabled={ocupado} aria-busy={ocupadoEm === "resgatar-todas" || undefined} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-coin px-3.5 font-semibold text-coin transition-colors hover:bg-coin-soft disabled:opacity-60">
                  {ocupadoEm === "resgatar-todas" && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
                  Pegar todas ({prontas})
                </button>
              )}
            </div>
            <p role="status" className={ganho ? "rounded-2xl bg-coin-soft px-4 py-2.5 text-sm font-semibold text-coin motion-safe:animate-[ap-pop_200ms_ease-out]" : "sr-only"}>
              {ganho}
            </p>
            {erroGeral && (
              <p role="alert" className="rounded-2xl bg-brand-soft px-4 py-2.5 text-sm text-link">
                {erroGeral}
              </p>
            )}
            {lista.length === 0 ? <Vazio>{atual.vazio}</Vazio> : abertas.length === 0 && <p className="rounded-[20px] border border-line bg-surface px-4 py-6 text-center font-semibold">Tudo feito por aqui!</p>}
            <ul className="flex flex-col gap-2.5">
              {visiveis.map((m) => (
                <MissaoLinha key={m.code} m={m} acao={acaoDe(m)} />
              ))}
            </ul>
            {abertas.length > visiveis.length && (
              <button type="button" onClick={() => setTodas(true)} className="min-h-11 rounded-2xl border border-line bg-surface text-sm font-semibold transition-colors hover:bg-sunken">
                Ver mais {abertas.length - visiveis.length}
              </button>
            )}
            {feitas.length > 0 && (
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 px-1.5 text-sm font-semibold text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
                  <Check className="size-5 text-ok" aria-hidden /> {feitas.length} {feitas.length === 1 ? "concluída" : "concluídas"}
                  <ChevronDown className="ml-auto size-5 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <ul className="mt-1 flex flex-col gap-2.5">
                  {feitas.map((m) => (
                    <MissaoLinha key={m.code} m={m} />
                  ))}
                </ul>
              </details>
            )}
            {aba === "unicas" && dados.antigoResgatadas > 0 && <p className="px-1.5 text-[13px] text-ink-soft">No site antigo você resgatou {dados.antigoResgatadas} missões. Elas ficam no seu histórico.</p>}
          </div>
        </div>
        <aside className="flex flex-col gap-3 lg:sticky lg:top-20">
          {pacote && <ProximoPacote {...pacote} lateral />}
          <ComoFunciona dados={dados} comSessao={Boolean(estado)} />
        </aside>
      </div>
    </div>
  );
}

function ComoFunciona({ dados, comSessao }: { dados: EstadoMissoes; comSessao: boolean }) {
  const horaTxt = dados.viradaHora === 12 ? "ao meio-dia" : `às ${dados.viradaHora} h`;
  return (
    <details className="group px-1.5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
        Como funciona
        <ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="mt-1 list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
        <li>As missões de hoje mudam {horaTxt} e as da semana, na segunda {horaTxt} (Brasília).</li>
        <li>Pegue o prêmio antes da virada: missão pronta e não resgatada se perde.</li>
        <li>A leitura conta depois de uns segundos na matéria, uma vez por matéria por dia.</li>
        <li>
          As missões pagam até {dados.hoje.tetoAp} AP por dia e {dados.semana.tetoAp} AP por semana.
          {comSessao && ` Hoje você já ganhou ${dados.hoje.ap} AP.`}
        </li>
      </ul>
    </details>
  );
}
