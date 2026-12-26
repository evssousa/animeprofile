// Janela da interação (perfil e início do quarto): os dois bonecos no palco creme e as 8 interações. "enviar": eu à esquerda, a outra
// pessoa à direita; tocar numa interação envia e toca a cena. "ver": quem mandou à esquerda, eu à direita, com "Retribuir".
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { Flame, Loader2, PartyPopper, X } from "lucide-react";
import { useSistemas } from "~/components/layout/UserMenu";
import { Palco } from "~/components/mundo/Palco";
import { BotaoSeguir } from "~/components/social/BotaoSeguir";
import { ChipRelacao } from "~/components/social/ChipRelacao";
import { useRelacao } from "~/components/social/use-relacao";
import type { LacoVisto } from "~/lib/mundo/lacos";
import type { TipoInteracao } from "~/lib/mundo/interacoes";
import { CenaInteracao } from "./CenaInteracao";
import { GradeInteracoes } from "./GradeInteracoes";
import { BarraLaco } from "./Laco";
import { useInteracao, type Pessoa } from "./usar-interacao";

export type { Pessoa };

/** Seguir a outra pessoa sem sair da tela (some quando já são amigos). */
export function Vinculo({ username, nome, onMudou }: { username: string; nome: string; onMudou: () => void }) {
  const v = useRelacao(username);
  const ultima = useRef<string | null>(null);
  useEffect(() => {
    if (!v.carregado || v.ocupado) return;
    if (ultima.current !== null && ultima.current !== v.relacao) onMudou(); // o laço muda ao virar (ou deixar de ser) amigo
    ultima.current = v.relacao;
  }, [v.carregado, v.ocupado, v.relacao, onMudou]);
  if (!v.logado || v.relacao === "eu" || v.relacao === "bloqueado" || v.relacao === "amigos") return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ChipRelacao relacao={v.relacao} />
      <BotaoSeguir v={v} username={username} nome={nome} compacto />
    </div>
  );
}

/** "Parceiros, 3 dias seguidos" ou quanto falta para o próximo nível. */
export function TextoLaco({ laco: l }: { laco: LacoVisto }) {
  return (
    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
      {l.sequencia > 0 && l.estado !== "nenhuma" && <Flame className="size-4 shrink-0 fill-current text-coin" aria-hidden />}
      {l.nome}
      {l.estado !== "nenhuma" ? `, ${l.sequencia} ${l.sequencia === 1 ? "dia seguido" : "dias seguidos"}` : l.proximo ? `, ${l.falta === 1 ? "falta 1 ponto" : `faltam ${l.falta} pontos`} para ${l.proximo}` : ""}
    </p>
  );
}

/** Conquistas do envio: o laço subiu ou a sequência bateu um marco. */
export function Conquistas({ subiu, marco }: { subiu: string | null; marco: { dias: number; ap: number } | null }) {
  return (
    <>
      {subiu && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-gradient-brand px-4 py-2.5 text-[0.9rem] font-bold text-white motion-safe:animate-[ap-balao_420ms_cubic-bezier(.2,1.6,.4,1)_both]">
          <PartyPopper className="size-5 shrink-0" aria-hidden /> O laço de vocês subiu para {subiu}!
        </p>
      )}
      {marco && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-coin-soft px-4 py-2.5 text-[0.9rem] font-bold text-coin">
          <Flame className="size-5 shrink-0 fill-current" aria-hidden /> {marco.dias} dias seguidos!{marco.ap > 0 ? ` +${marco.ap} AP para você.` : ""}
        </p>
      )}
    </>
  );
}

export function JanelaInteracao({ modo, eu, outro, tipoInicial, logado, enviarJa = true, onFechar }: {
  modo: "enviar" | "ver";
  /** Meu boneco (null = sem conta ou ainda carregando). */
  eu: Pessoa | null;
  outro: Pessoa;
  tipoInicial: TipoInteracao;
  logado: boolean;
  /** No "enviar": manda a interação inicial ao abrir (false = só abre a grade). */
  enviarJa?: boolean;
  onFechar: () => void;
}) {
  const x = useInteracao({ eu, outro, logado, tipoInicial });
  const [modoAtual, setModoAtual] = useState(modo);
  const caixa = useRef<HTMLDivElement>(null);
  const social = useSistemas()("amigos").visivel;

  useEffect(() => {
    const volta = document.activeElement as HTMLElement | null;
    caixa.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onFechar();
      if (e.key !== "Tab" || !caixa.current) return;
      const f = [...caixa.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      const [primeiro, ultimo] = [f[0], f[f.length - 1]];
      if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === caixa.current)) e.preventDefault(), ultimo?.focus();
      else if (!e.shiftKey && document.activeElement === ultimo) e.preventDefault(), primeiro?.focus();
    };
    document.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = antes;
      volta?.focus();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // no "enviar", já manda a interação escolhida no perfil
  useEffect(() => {
    if (modo === "enviar" && logado && enviarJa) void x.enviar(tipoInicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nome = outro.nome.split(" ")[0];
  const [esq, dir] = modoAtual === "enviar" ? [x.meu, x.dele] : [x.dele, x.meu];
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onFechar}>
      <div ref={caixa} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Interagir com ${outro.nome}`} className="relative flex max-h-[100dvh] w-full max-w-2xl flex-col overflow-y-auto rounded-t-[30px] bg-paper text-ink shadow-2xl outline-none sm:rounded-[30px]" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <Palco claro className="h-[40dvh] min-h-[250px] !mx-0 !rounded-none sm:h-[360px]">
            <CenaInteracao esq={esq} dir={logado ? dir : x.dele} it={x.it} chave={x.chave} sozinho={!logado} />
          </Palco>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="absolute top-3 left-3 z-10 grid size-11 place-items-center rounded-full bg-white/90 text-[#2a1f1c] shadow-[0_2px_10px_rgb(96_70_40/.16)]">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="flex flex-col gap-3.5 px-4 pt-4 pb-6 sm:px-6">
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
            <h2 className="min-w-0 font-display text-xl leading-tight font-bold">{modoAtual === "ver" ? `${outro.nome} ${x.it.verbo}` : `Interagir com ${nome}`}</h2>
            {modoAtual === "ver" && logado && (
              <button type="button" onClick={() => { setModoAtual("enviar"); x.escolher(x.tipo); }} className="inline-flex h-11 items-center rounded-full bg-gradient-brand px-5 text-sm font-bold">Retribuir</button>
            )}
            {!logado && (
              <Link to={`/login?redirect=${encodeURIComponent(location.pathname)}`} className="inline-flex h-11 items-center rounded-full bg-gradient-brand px-5 text-sm font-bold">Entrar</Link>
            )}
          </div>
          {!logado && <p className="-mt-2 text-sm text-ink-soft">Entre na sua conta para mandar pelo seu boneco.</p>}
          {x.estado && (
            <p role="status" aria-live="polite" className={`text-[0.9rem] font-semibold ${x.estado.tipo === "erro" ? "text-link" : x.estado.tipo === "ok" ? "text-ok" : "text-ink-soft"}`}>
              {x.estado.tipo === "enviando" && <Loader2 className="mr-1.5 inline size-4 animate-spin" aria-hidden />}
              {x.estado.texto}
            </p>
          )}
          <Conquistas subiu={x.subiu} marco={x.marco} />
          {logado && social && <Vinculo username={outro.username} nome={outro.nome} onMudou={x.recarregarLaco} />}
          {logado && x.laco && <BarraLaco laco={x.laco} nome={nome} />}
          {logado && modoAtual === "enviar" && <GradeInteracoes ativa={x.tipo} travada={x.travada} trava={x.trava} enviadas={x.enviadas} onEscolher={x.escolher} />}
        </div>
      </div>
    </div>,
    document.body,
  );
}
