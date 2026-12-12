// Janela da interação (Buddypoke, docs/plano-quarto-otaku-social.md): o palco 3D com os dois bonecos frente a frente, o
// balão de mangá e as partículas por cima, e a grade das 8 interações. "enviar": eu à esquerda, a outra pessoa à direita;
// tocar numa interação envia e toca a cena. "ver": quem mandou à esquerda, eu à direita, com "Retribuir".
import { lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Flame, Heart, Loader2, Lock, Music, PartyPopper, Star, X, Zap } from "lucide-react";
import { Link } from "react-router";
import { Palco } from "~/components/mundo/Palco";
import type { ItemVestivel } from "~/lib/mundo/avatar";
import { INTERACOES, interacaoPorId, type Interacao, type TipoInteracao } from "~/lib/mundo/interacoes";
import { LIBERA_EM, NIVEIS_LACO, podeUsar, soEntreAmigos, type LacoVisto } from "~/lib/mundo/lacos";
import { buscarBoneco, buscarLaco, iconeInteracao, pedirQuarto, type BonecoDados } from "./apoio";
import { BarraLaco } from "./Laco";
import { useSistemas } from "~/components/layout/UserMenu";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { ChipRelacao } from "~/components/social/ChipRelacao";
import { useRelacao } from "~/components/social/use-relacao";

const Interacao3D = lazy(() => import("~/components/mundo/3d/Interacao3D"));

export type Pessoa = { nome: string; username: string; boneco: BonecoDados | null };

const mapa = (b: BonecoDados) => ({ look: b.look, itens: new Map<number, ItemVestivel>(b.vestiveis.map((v) => [v.id, v])) });

const PARTICULA = { coracoes: { Icone: Heart, cor: "text-[#ff5c8a]" }, estrelas: { Icone: Star, cor: "text-[#ffc233]" }, notas: { Icone: Music, cor: "text-[#6aa8ff]" }, faiscas: { Icone: Zap, cor: "text-[#ff8a3d]" } } as const;

function Particulas({ efeito, chave }: { efeito: Interacao["efeito"]; chave: number }) {
  if (efeito === "nenhum") return null;
  const { Icone, cor } = PARTICULA[efeito];
  return (
    <div key={chave} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[22%] z-[5] flex justify-center">
      {Array.from({ length: 9 }, (_, i) => (
        <Icone
          key={i}
          className={`absolute size-5 fill-current ${cor} opacity-0 motion-safe:animate-[ap-flutua_1.8s_ease-out_infinite]`}
          style={{ left: `${30 + ((i * 37) % 40)}%`, animationDelay: `${(i * 0.21).toFixed(2)}s`, ["--dx" as string]: `${((i % 3) - 1) * 26}px`, ["--giro" as string]: `${((i % 2) * 2 - 1) * 18}deg` }}
        />
      ))}
    </div>
  );
}

function Balao({ texto, chave }: { texto: string; chave: number }) {
  return (
    <p
      key={chave}
      aria-hidden
      className="pointer-events-none absolute top-4 left-1/2 z-[6] -translate-x-1/2 -rotate-6 rounded-[22px] border-[3px] border-[#1c1414] bg-white px-5 py-1.5 font-display text-2xl font-black tracking-tight text-[#1c1414] shadow-[4px_4px_0_#1c1414] motion-safe:animate-[ap-balao_420ms_cubic-bezier(.2,1.6,.4,1)_both] sm:text-3xl"
    >
      {texto}
    </p>
  );
}

/** Seguir a outra pessoa sem sair da janela (some quando já são amigos). */
function Vinculo({ username, nome, onMudou }: { username: string; nome: string; onMudou: () => void }) {
  const v = useRelacao(username);
  const ultima = useRef<string | null>(null);
  useEffect(() => {
    if (!v.carregado || v.ocupado) return;
    if (ultima.current !== null && ultima.current !== v.relacao) onMudou(); // o laço muda ao virar (ou deixar de ser) amigo
    ultima.current = v.relacao;
  }, [v.carregado, v.ocupado, v.relacao, onMudou]);
  if (!v.logado || v.relacao === "eu" || v.relacao === "bloqueado") return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ChipRelacao relacao={v.relacao} />
      {v.relacao !== "amigos" && <BotaoSeguir v={v} username={username} nome={nome} compacto noite />}
    </div>
  );
}

export function JanelaInteracao({
  modo,
  eu,
  outro,
  tipoInicial,
  logado,
  enviarJa = true,
  onFechar,
}: {
  /** No "enviar": manda a interação inicial ao abrir (false = só abre a grade, botão "Mais"). */
  enviarJa?: boolean;
  modo: "enviar" | "ver";
  /** Meu boneco (null = sem conta ou ainda carregando). */
  eu: Pessoa | null;
  outro: Pessoa;
  tipoInicial: TipoInteracao;
  logado: boolean;
  onFechar: () => void;
}) {
  const [tipo, setTipo] = useState<TipoInteracao>(tipoInicial);
  const [chave, setChave] = useState(0);
  const [estado, setEstado] = useState<{ tipo: "ok" | "erro" | "enviando"; texto: string } | null>(null);
  const [bonecoOutro, setBonecoOutro] = useState<BonecoDados | null>(outro.boneco);
  const [enviadas, setEnviadas] = useState<Set<string>>(new Set());
  const [modoAtual, setModoAtual] = useState(modo);
  const [laco, setLaco] = useState<LacoVisto | null>(null);
  const [subiu, setSubiu] = useState<string | null>(null);
  const [marco, setMarco] = useState<{ dias: number; ap: number } | null>(null);
  const it = interacaoPorId(tipo)!;
  const social = useSistemas()("amigos").visivel;

  useEffect(() => {
    if (!logado) return;
    let vivo = true;
    void buscarLaco(outro.username).then((l) => vivo && l && setLaco((atual) => atual ?? l));
    return () => {
      vivo = false;
    };
  }, [logado, outro.username]);
  const travada = (t: TipoInteracao) => logado && laco !== null && !podeUsar(t, laco.nivel, laco.amigos);
  /** Por que está travada, em uma palavra (para baixo do ícone). */
  const trava = (t: TipoInteracao) => (laco && !laco.amigos && soEntreAmigos(t) ? "Só amigos" : NIVEIS_LACO[LIBERA_EM[t] ?? 0].nome);
  const recarregarLaco = useCallback(() => void buscarLaco(outro.username).then((l) => l && setLaco(l)), [outro.username]);

  useEffect(() => {
    if (bonecoOutro) return;
    let vivo = true;
    void buscarBoneco(outro.username).then((b) => vivo && b && setBonecoOutro(b));
    return () => {
      vivo = false;
    };
  }, [outro.username, bonecoOutro]);

  useEffect(() => {
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    document.addEventListener("keydown", fechar);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", fechar);
      document.body.style.overflow = antes;
    };
  }, [onFechar]);

  const enviar = async (t: TipoInteracao) => {
    setEstado({ tipo: "enviando", texto: "Enviando…" });
    const r = await pedirQuarto({ intent: "interagir", para: outro.username, tipo: t });
    if (r.ok) {
      if (r.laco) setLaco(r.laco);
      if (r.subiu) setSubiu(r.subiu);
      if (r.marco) setMarco(r.marco);
      setEnviadas((s) => new Set(s).add(t));
      setEstado({ tipo: "ok", texto: `${interacaoPorId(t)!.rotulo} enviado para ${outro.nome}!` });
    } else setEstado({ tipo: "erro", texto: r.erro });
  };

  const escolher = (t: TipoInteracao) => {
    setTipo(t);
    setChave((c) => c + 1);
    if (travada(t)) {
      // prévia: a cena toca, mas só envia quando o laço chegar lá
      setEstado({ tipo: "erro", texto: laco && !laco.amigos && soEntreAmigos(t) ? `Prévia. ${interacaoPorId(t)!.rotulo} é só entre amigos: sigam um ao outro.` : `Prévia. ${interacaoPorId(t)!.rotulo} libera quando o laço chegar a ${NIVEIS_LACO[LIBERA_EM[t] ?? 0].nome}.` });
      return;
    }
    if (modoAtual === "enviar" && logado) void enviar(t);
  };

  // primeira cena: no "enviar" já manda a interação escolhida no perfil
  useEffect(() => {
    if (modo === "enviar" && logado && enviarJa) void enviar(tipoInicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bEu = useMemo(() => (eu?.boneco ? mapa(eu.boneco) : null), [eu?.boneco]);
  const bOutro = useMemo(() => (bonecoOutro ? mapa(bonecoOutro) : null), [bonecoOutro]);
  const [esq, dir] = modoAtual === "enviar" ? [bEu, bOutro] : [bOutro, bEu];
  const [nomeEsq, nomeDir] = modoAtual === "enviar" ? ["Você", outro.nome] : [outro.nome, "Você"];
  // sem conta: só o boneco da outra pessoa, acenando no meio do palco
  const sozinho = !logado && bOutro ? bOutro : null;
  const pronto = Boolean((esq && dir) || sozinho);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${it.rotulo}: ${nomeEsq} e ${nomeDir}`} className="fixed inset-0 z-[60] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4" onClick={onFechar}>
      <div className="relative flex max-h-[100dvh] w-full max-w-3xl flex-col overflow-y-auto rounded-t-3xl bg-night text-night-ink shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <p className="min-w-0 truncate font-display text-lg font-bold">
            {nomeEsq} <span className="text-glow">→</span> {nomeDir}
          </p>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="relative px-3 sm:px-5">
          <Palco className="h-[42dvh] min-h-[280px] sm:h-[400px]">
            {sozinho ? (
              <Interacao3D esquerda={null} direita={sozinho} anims={["oi", "oi"]} distancia={0} chave={chave} />
            ) : esq && dir ? (
              <Interacao3D esquerda={esq} direita={dir} anims={it.anims} distancia={it.distancia} chave={chave} />
            ) : <div className="grid h-full place-items-center"><Loader2 className="size-7 animate-spin text-[#1c1414]/50" aria-label="Carregando os bonecos" /></div>}
          </Palco>
          {pronto && <Balao texto={it.onomatopeia} chave={chave} />}
          {pronto && <Particulas efeito={it.efeito} chave={chave} />}
          <div aria-hidden className="pointer-events-none absolute inset-x-3 top-3 z-[6] flex justify-between px-1 text-[0.75rem] font-bold sm:inset-x-5">
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-white">{nomeEsq}</span>
            <span className="rounded-full bg-black/55 px-2.5 py-1 text-white">{nomeDir}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 px-5 pt-4 pb-5">
          {subiu && (
            <p role="status" className="flex items-center gap-2 rounded-2xl bg-gradient-brand px-4 py-2.5 text-[0.9rem] font-bold text-white shadow-glow motion-safe:animate-[ap-balao_420ms_cubic-bezier(.2,1.6,.4,1)_both]">
              <PartyPopper className="size-5 shrink-0" aria-hidden /> O laço de vocês subiu para {subiu}!
            </p>
          )}
          {marco && (
            <p role="status" className="flex items-center gap-2 rounded-2xl bg-[#ff7a2f]/20 px-4 py-2.5 text-[0.9rem] font-bold text-[#ffb27a]">
              <Flame className="size-5 shrink-0 fill-current" aria-hidden /> {marco.dias} dias seguidos!{marco.ap > 0 ? ` +${marco.ap} AP para você.` : ""}
            </p>
          )}
          {logado && social && <Vinculo username={outro.username} nome={outro.nome} onMudou={recarregarLaco} />}
          {logado && laco && <BarraLaco laco={laco} nome={outro.nome} />}
          {!logado ? (
            <div className="flex flex-col items-start gap-3 rounded-2xl bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[0.9rem] text-white/80">Entre para interagir com {outro.nome} usando o seu boneco.</p>
              <Link to={`/login?redirect=${encodeURIComponent(typeof location !== "undefined" ? location.pathname : "/")}`} className="inline-flex h-10 items-center rounded-full bg-gradient-brand px-5 text-[0.85rem] font-bold text-white shadow-glow">
                Entrar
              </Link>
            </div>
          ) : modoAtual === "ver" ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.9rem] text-white/80">{outro.nome} {it.verbo}.</p>
              <button
                type="button"
                onClick={() => {
                  setModoAtual("enviar");
                  setChave((c) => c + 1);
                  void enviar(tipo);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-brand px-5 text-[0.85rem] font-bold text-white shadow-glow"
              >
                Retribuir
              </button>
            </div>
          ) : (
            <p role="status" aria-live="polite" className={`min-h-6 text-[0.88rem] font-semibold ${estado?.tipo === "erro" ? "text-[#ff9a90]" : estado?.tipo === "ok" ? "text-[#8be3b5]" : "text-white/70"}`}>
              {estado?.tipo === "enviando" && <Loader2 className="mr-1.5 inline size-4 animate-spin" aria-hidden />}
              {estado?.tipo === "ok" && <Check className="mr-1.5 inline size-4" aria-hidden />}
              {estado?.texto ?? "Escolha uma interação."}
            </p>
          )}

          <ul className="mt-1 grid grid-cols-4 gap-2" aria-label="Interações">
            {INTERACOES.map((i) => {
              const Icone = iconeInteracao(i.icone);
              const ativa = i.id === tipo;
              const presa = travada(i.id);
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => escolher(i.id)}
                    aria-pressed={ativa}
                    title={presa ? `Trancada: ${trava(i.id)} (toque para ver a prévia)` : undefined}
                    className={`flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center transition ${ativa ? "bg-white/15 ring-2 ring-glow" : "bg-white/5 hover:bg-white/10"}`}
                  >
                    <span className={`relative grid size-10 place-items-center rounded-xl ${i.cor} ${presa ? "opacity-45 grayscale" : ""}`}>
                      <Icone className="size-5" aria-hidden />
                      {presa && <Lock className="absolute -top-1 -right-1 size-4 rounded-full bg-night p-0.5 text-white" aria-label="bloqueada" />}
                      {enviadas.has(i.id) && <Check className="absolute -top-1 -right-1 size-4 rounded-full bg-ok p-0.5 text-white" aria-label="enviada" />}
                    </span>
                    <span className="text-[0.72rem] leading-tight font-semibold text-white/90">{i.rotulo}</span>
                    {presa && <span className="text-[0.62rem] leading-tight text-white/50">{trava(i.id)}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>,
    document.body,
  );
}
