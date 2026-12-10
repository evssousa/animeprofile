// Tela das missões (docs/plano-missoes.md): resumo de hoje, diárias, semanais e únicas. Tudo é decidido no servidor; o navegador manda
// só a intenção (resgatar uma, resgatar todas, resgatar o bônus) e a página se atualiza com os dados novos do loader.
import { useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";
import { Award } from "lucide-react";
import { BOTAO_MARCA, CARTAO, CartaoDestaque, Vazio } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { recarregarViewer, useSistemas } from "~/components/layout/UserMenu";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import type { EstadoMissoes, MissaoVista } from "~/server/missoes/estado.server";
import { MissaoCartao, type AcaoMissao } from "./MissaoCartao";
import { ResumoHoje } from "./ResumoHoje";
import { useRegressiva } from "./useRegressiva";

export type Resposta = { ok?: true; intent?: "resgatar" | "resgatar-todas" | "bonus"; code?: string; coins?: number; xp?: number; cortado?: boolean; erro?: string };

function Bloco({ id, titulo, direita, vazio, grade, children, vazioTexto }: { id: string; titulo: string; direita?: string | null; vazio: boolean; grade: string; children: React.ReactNode; vazioTexto: string }) {
  return (
    <section aria-labelledby={id} className="mt-8">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id={id} className="font-display text-lg font-bold">
          {titulo}
        </h2>
        {direita && <span className="text-[0.8rem] text-ink-soft tabular-nums">{direita}</span>}
      </div>
      {vazio ? <Vazio>{vazioTexto}</Vazio> : <ul className={`grid gap-3 ${grade}`}>{children}</ul>}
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
  const cartoes = (lista: MissaoVista[]) => lista.map((m) => <MissaoCartao key={m.code} m={m} acao={acaoDe(m)} />);
  const erroGeral = !ocupado && resp?.erro && !alvo.current?.code ? resp.erro : null;

  return (
    <div>
      <PageHeader label="Recompensas" title="Missões" intro={`Complete tarefas do site e ganhe AP Coins e XP. As diárias viram ${horaTxt} e as semanais na segunda ${horaTxt} (horário de Brasília).`} />
      <div className={PAGINA_SEM_TOPO}>
        {estado ? (
          <>
            <ResumoHoje
              estado={estado}
              restante={regDia}
              animar={animar}
              ocupado={ocupado ? (alvo.current?.intent === "bonus" ? "bonus" : alvo.current?.intent === "resgatar-todas" ? "todas" : null) : null}
              onResgatarTodas={() => enviar("resgatar-todas")}
              onBonus={() => enviar("bonus")}
            />
            {erroGeral && (
              <p role="alert" className="mt-3 text-[0.85rem] text-brand dark:text-glow">
                {erroGeral}
              </p>
            )}
          </>
        ) : (
          <CartaoDestaque icone={Award}>
            <h2 className="font-display text-xl font-bold">Entre para fazer missões</h2>
            <p className="mt-2 max-w-[52ch] text-ink-soft">Ganhe AP Coins e XP lendo, jogando quizzes e completando o perfil.</p>
            {loginAberto && (
              <Link to="/login?redirect=/missoes" className={`${BOTAO_MARCA} mt-5`}>
                Entrar
              </Link>
            )}
          </CartaoDestaque>
        )}

        <div role="tablist" aria-label="Filtrar missões" className="mt-8 flex flex-wrap gap-2">
          {ABAS.map((a) => {
            const lista = a.id === "todas" ? [...dados.diarias, ...dados.semanais, ...dados.unicas] : dados[a.id];
            const prontas = lista.filter((m) => m.estado === "pronta").length;
            const ativa = aba === a.id;
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={ativa}
                onClick={() => setAba(a.id)}
                className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.85rem] font-semibold transition ${ativa ? "border-transparent bg-gradient-brand text-brand-ink shadow-glow" : "border-line bg-surface text-ink-soft hover:bg-sunken hover:text-ink"}`}
              >
                {a.rotulo}
                <span className={`rounded-md px-1.5 py-0.5 text-[0.65rem] tabular-nums ${ativa ? "bg-black/20" : "bg-sunken"}`} title="Prontas / total">
                  {prontas}/{lista.length}
                </span>
              </button>
            );
          })}
        </div>

        {(aba === "todas" || aba === "diarias") && <Bloco id="m-diarias" titulo="Diárias" direita={regDia && `vira em ${regDia}`} vazio={dados.diarias.length === 0} grade="md:grid-cols-2" vazioTexto="Nenhuma missão diária agora. Novas missões chegam com as próximas novidades do site.">
          {cartoes(dados.diarias)}
        </Bloco>}
        {(aba === "todas" || aba === "semanais") && <Bloco id="m-semanais" titulo="Semanais" direita={regSemana && `vira segunda ${horaTxt} · em ${regSemana}`} vazio={dados.semanais.length === 0} grade="md:grid-cols-2" vazioTexto="Nenhuma missão semanal agora. Novas missões chegam com as próximas novidades do site.">
          {cartoes(dados.semanais)}
        </Bloco>}
        {(aba === "todas" || aba === "unicas") && <Bloco id="m-unicas" titulo="Únicas" direita="Uma vez por conta" vazio={dados.unicas.length === 0} grade="md:grid-cols-2 xl:grid-cols-3" vazioTexto="Nenhuma missão única agora. Novas missões chegam com as próximas novidades do site.">
          {cartoes(dados.unicas)}
        </Bloco>}
        {dados.antigoResgatadas > 0 && <p className="mt-4 text-[0.8rem] text-ink-soft">No site antigo você resgatou {dados.antigoResgatadas} missões. Elas ficam no seu histórico.</p>}

        <details className={`${CARTAO} mt-8 mb-10 p-5`}>
          <summary className="cursor-pointer font-display font-semibold">Como funciona</summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.9rem] text-ink-soft">
            <li>As diárias viram {horaTxt} e as semanais na segunda {horaTxt}.</li>
            <li>Missão completa e não resgatada até a virada se perde. Resgate antes.</li>
            <li>A leitura conta depois de uns segundos na matéria, uma vez por matéria por dia.</li>
            <li>Há um teto de AP por dia e outro por semana: o que passar dele não é pago.</li>
            <li>Missões de partes do site em manutenção somem até voltarem.</li>
          </ul>
        </details>
      </div>
    </div>
  );
}
