// Tela das missões (docs/plano-missoes.md), no formato da "Central de missões" do site antigo: título, números, faixa "Dia completo",
// abas com "Resgatar todas", blocos por período em grade e uma lateral com o seu dia e "Como funciona". Tudo é decidido no servidor;
// o navegador manda só a intenção (resgatar uma, resgatar todas, resgatar o bônus) e a página se atualiza com os dados novos do loader.
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { Award, Clock, Gift, Info } from "lucide-react";
import { BOTAO_MARCA, BotaoMarca, CARTAO, CartaoDestaque, Eyebrow, Vazio } from "~/components/base";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { recarregarViewer, useSistemas } from "~/components/layout/UserMenu";
import { PAGINA } from "~/lib/layout";
import type { EstadoMissoes, MissaoVista } from "~/server/missoes/estado.server";
import { MissaoCartao, type AcaoMissao } from "./MissaoCartao";
import { DiaCompleto, NumerosMissoes, SeuDia } from "./ResumoHoje";
import { useRegressiva } from "./useRegressiva";

export type Resposta = { ok?: true; intent?: "resgatar" | "resgatar-todas" | "bonus"; code?: string; coins?: number; xp?: number; cortado?: boolean; erro?: string };

function Bloco({ id, titulo, direita, vazio, children, vazioTexto }: { id: string; titulo: string; direita?: string | null; vazio: boolean; children: React.ReactNode; vazioTexto: string }) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="font-display text-xl font-bold">
          {titulo}
        </h2>
        {direita && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1 text-[0.75rem] font-semibold text-ink-soft tabular-nums">
            <Clock className="size-3.5" aria-hidden /> {direita}
          </span>
        )}
      </div>
      {vazio ? <Vazio>{vazioTexto}</Vazio> : <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</ul>}
    </section>
  );
}

function ComoFunciona({ horaTxt }: { horaTxt: string }) {
  return (
    <section aria-labelledby="m-como" className={`${CARTAO} p-5`}>
      <h2 id="m-como" className="flex items-center gap-2 font-display font-bold">
        <Info className="size-4 text-brand dark:text-glow" aria-hidden /> Como funciona
      </h2>
      <ul className="mt-3 space-y-2 text-[0.85rem] leading-relaxed text-ink-soft">
        <li>As diárias viram {horaTxt} e as semanais na segunda {horaTxt}.</li>
        <li>Missão completa e não resgatada até a virada se perde. Resgate antes.</li>
        <li>A leitura conta depois de uns segundos na matéria, uma vez por matéria por dia.</li>
        <li>Há um teto de AP por dia e outro por semana: o que passar dele não é pago.</li>
        <li>Missões de partes do site em manutenção somem até voltarem.</li>
      </ul>
    </section>
  );
}

type Aba = "todas" | "diarias" | "semanais" | "unicas";
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "todas", rotulo: "Todas" },
  { id: "diarias", rotulo: "Diárias" },
  { id: "semanais", rotulo: "Semanais" },
  { id: "unicas", rotulo: "Únicas" },
];

/** Prontas primeiro, depois em andamento (as mais perto do fim antes), bloqueadas e por fim as resgatadas, como no site antigo. */
const PESO = { pronta: 0, andamento: 1, bloqueada: 2, resgatada: 3 } as const;
const ordenadas = (l: MissaoVista[]) =>
  [...l].sort((a, b) => (PESO[a.estado] ?? 1) - (PESO[b.estado] ?? 1) || (b.meta ? b.progresso / b.meta : 0) - (a.meta ? a.progresso / a.meta : 0));

export function MissoesTela({ estado, previa }: { estado: EstadoMissoes | null; previa: EstadoMissoes | null }) {
  const fetcher = useFetcher<Resposta>();
  const sistema = useSistemas();
  const dados = estado ?? previa!;
  const resp = fetcher.data;
  const alvo = useRef<{ intent: string; code?: string } | null>(null);
  const [flutua, setFlutua] = useState<{ code: string; texto: string } | null>(null);
  const [animar, setAnimar] = useState(false);
  const [aba, setAba] = useState<Aba>("todas");

  const regDia = useRegressiva(dados.viradaDia);
  const regSemana = useRegressiva(dados.viradaSemana);
  const horaTxt = dados.viradaHora === 12 ? "ao meio-dia" : `às ${dados.viradaHora} h`;

  useEffect(() => {
    if (!resp?.ok) return;
    recarregarViewer();
    setAnimar(true);
    const c = resp.intent === "resgatar" ? resp.code : undefined;
    if (c && resp.coins) {
      setFlutua({ code: c, texto: `+${resp.coins} AP` });
      const t = setTimeout(() => setFlutua(null), 800);
      return () => clearTimeout(t);
    }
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
          carregando: ocupado && alvo.current?.code === m.code,
          erro: !ocupado && resp?.erro && alvo.current?.code === m.code ? resp.erro : undefined,
          flutuante: flutua?.code === m.code ? flutua.texto : undefined,
          cortado: resp?.ok && resp.code === m.code ? resp.cortado : undefined,
          onResgatar: () => enviar("resgatar", m.code),
        }
      : undefined;

  const loginAberto = sistema("perfil").visivel;
  const cartoes = (lista: MissaoVista[]) => ordenadas(lista).map((m) => <MissaoCartao key={m.code} m={m} acao={acaoDe(m)} />);
  const erroGeral = !ocupado && resp?.erro && !alvo.current?.code ? resp.erro : null;
  const prontas = estado?.prontas ?? 0;

  return (
    <div className={`${PAGINA} relative flex flex-col gap-8`}>
      <BrilhoTopo />
      <header className="relative">
        <Eyebrow>Central de missões</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">
          Aceite o desafio. <span className="text-gradient-brand">Conquiste o loot.</span>
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Complete tarefas do site e ganhe AP Coins e XP. As diárias viram {horaTxt} e as semanais na segunda {horaTxt} (horário de Brasília).
        </p>
      </header>

      {estado ? (
        <div className="flex flex-col gap-4">
          <NumerosMissoes estado={estado} />
          <DiaCompleto estado={estado} ocupado={ocupadoEm === "bonus"} onBonus={() => enviar("bonus")} />
          {erroGeral && (
            <p role="alert" className="text-[0.85rem] text-brand dark:text-glow">
              {erroGeral}
            </p>
          )}
        </div>
      ) : (
        <CartaoDestaque icone={Award}>
          <h2 className="font-display text-xl font-bold">Entre para fazer missões</h2>
          <p className="mt-2 max-w-[52ch] text-ink-soft">Ganhe AP Coins e XP lendo, comentando e completando o perfil.</p>
          {loginAberto && (
            <div className="mt-5">
              <BotoesConta redirect="/missoes" className={BOTAO_MARCA} />
            </div>
          )}
        </CartaoDestaque>
      )}

      <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label="Filtrar missões" className="flex flex-wrap gap-2">
              {ABAS.map((a) => {
                const lista = a.id === "todas" ? [...dados.diarias, ...dados.semanais, ...dados.unicas] : dados[a.id];
                const prontasAba = lista.filter((m) => m.estado === "pronta").length;
                const ativa = aba === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="tab"
                    aria-selected={ativa}
                    onClick={() => setAba(a.id)}
                    className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-[0.85rem] font-semibold transition ${ativa ? "border-transparent bg-gradient-brand text-brand-ink shadow-glow" : "border-line bg-surface text-ink-soft hover:border-brand/40 hover:text-ink"}`}
                  >
                    {a.rotulo}
                    <span className={`rounded-md px-1.5 py-0.5 text-[0.7rem] tabular-nums ${ativa ? "bg-black/20" : "bg-sunken"}`} title="Prontas / total">
                      {prontasAba}/{lista.length}
                    </span>
                  </button>
                );
              })}
            </div>
            {prontas >= 1 && (
              <BotaoMarca quadrado onClick={() => enviar("resgatar-todas")} carregando={ocupadoEm === "resgatar-todas"} className="sm:ml-auto">
                <Gift className="size-4" aria-hidden /> {prontas === 1 ? "Resgatar" : `Resgatar todas (${prontas})`}
              </BotaoMarca>
            )}
          </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          {(aba === "todas" || aba === "diarias") && (
            <Bloco id="m-diarias" titulo="Diárias" direita={regDia && `Novas em ${regDia}`} vazio={dados.diarias.length === 0} vazioTexto="Nenhuma missão diária agora. Novas missões chegam com as próximas novidades do site.">
              {cartoes(dados.diarias)}
            </Bloco>
          )}
          {(aba === "todas" || aba === "semanais") && (
            <Bloco id="m-semanais" titulo="Semanais" direita={regSemana && `Viram segunda ${horaTxt} · em ${regSemana}`} vazio={dados.semanais.length === 0} vazioTexto="Nenhuma missão semanal agora. Novas missões chegam com as próximas novidades do site.">
              {cartoes(dados.semanais)}
            </Bloco>
          )}
          {(aba === "todas" || aba === "unicas") && (
            <Bloco id="m-unicas" titulo="Únicas" direita="Uma vez por conta" vazio={dados.unicas.length === 0} vazioTexto="Nenhuma missão única agora. Novas missões chegam com as próximas novidades do site.">
              {cartoes(dados.unicas)}
            </Bloco>
          )}
          {dados.antigoResgatadas > 0 && <p className="text-[0.8rem] text-ink-soft">No site antigo você resgatou {dados.antigoResgatadas} missões. Elas ficam no seu histórico.</p>}
        </div>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-20">
          {estado && <SeuDia estado={estado} animar={animar} regDia={regDia} regSemana={regSemana} />}
          <ComoFunciona horaTxt={horaTxt} />
        </aside>
      </div>
      </div>
    </div>
  );
}
