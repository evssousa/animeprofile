// Janela de uma medalha ou de um emblema de data: o que é, como ganhar, quanto falta e o caminho.
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Link } from "react-router";
import { BOTAO_MARCA } from "~/components/base";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { METAL } from "~/components/perfil/Conquistas";
import { mini } from "~/lib/images";
import { diaBR } from "~/lib/mundo/lacos";
import { falta, parte, RARIDADE_MEDALHA, type Acao, type EmblemaVisto, type MedalhaVista } from "~/lib/perfil/trilhas";
import { MedalhaEstado } from "./MedalhaEstado";

export type Aberto = { medalha: MedalhaVista } | { emblema: EmblemaVisto };
const n = (v: number) => v.toLocaleString("pt-BR");
const data = (iso: string) => diaBR(new Date(iso)).split("-").reverse().join("/");

function Progresso({ valor, meta, cor }: { valor: number; meta: number; cor: string }) {
  const m = { valor, meta };
  return (
    <div className="mt-5">
      <div className="h-2.5 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full" style={{ width: `${parte({ ...m, estado: "proxima" }) * 100}%`, background: cor }} /></div>
      <p className="mt-2 flex justify-between gap-3 text-sm text-ink-soft tabular-nums"><b className="text-ink">{n(valor)} de {n(meta)}</b><span>{falta(m)}</span></p>
    </div>
  );
}

function Botao({ sessao, acao }: { sessao: boolean; acao: Acao | null }) {
  if (!sessao) return <div className="mt-5 flex justify-center"><BotoesConta redirect="/conquistas" criar="Criar conta grátis" className={BOTAO_MARCA} /></div>;
  return acao && <Link to={acao.to} className={`${BOTAO_MARCA} mt-5 w-full`}>{acao.rotulo}</Link>;
}

export function Detalhe({ aberto, sessao, onFechar }: { aberto: Aberto; sessao: boolean; onFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  let miolo: ReactNode;
  if ("medalha" in aberto) {
    const m = aberto.medalha;
    const [, metal, , desenho] = METAL[m.raridade];
    miolo = (
      <>
        <MedalhaEstado m={m} aberta className="mx-auto w-[150px]" />
        <h2 id="h-detalhe" className="mt-4 font-display text-[1.6rem] leading-tight font-bold text-balance">{m.nome}</h2>
        <span className="mt-3 inline-block rounded-full px-3 py-0.5 text-[13px] font-bold" style={{ background: metal, color: desenho }}>{RARIDADE_MEDALHA[m.raridade]}</span>
        <p className="mt-2 text-ink-soft">{m.como}{m.reliquia && " Não dá mais para ganhar."}</p>
        {m.estado === "tem" ? (
          <p className="mt-3 font-semibold text-ok">{m.ganhaEm ? `Ganha em ${data(m.ganhaEm)}` : "Ganha"}</p>
        ) : m.estado === "pronta" ? (
          <p className="mt-3 font-semibold text-ok">Você conseguiu! Ela chega em até 10 minutos.</p>
        ) : (
          <>
            {sessao && <Progresso valor={m.valor} meta={m.meta} cor={metal} />}
            <Botao sessao={sessao} acao={m.acao} />
          </>
        )}
      </>
    );
  } else {
    const e = aberto.emblema;
    const cumpriu = e.valor >= e.meta;
    miolo = (
      <>
        {e.imagem && <img src={mini(e.imagem, 640)} alt="" className="mx-auto aspect-square w-[210px] object-contain" />}
        <h2 id="h-detalhe" className="mt-3 font-display text-[1.6rem] leading-tight font-bold text-balance">{e.nome}</h2>
        <p className="mt-2 text-ink-soft">{e.como}</p>
        {e.tem || cumpriu ? (
          <p className="mt-3 font-semibold text-ok">{e.tem ? "Você já tem este" : "Você conseguiu! Ele chega em até 10 minutos."}</p>
        ) : (
          <>
            <p className="mt-3 font-semibold text-coin">{e.em === 0 ? (e.data.includes(" a ") ? `Valendo: ${e.data}` : `É hoje, ${e.data}`) : e.em === 1 ? `Começa amanhã, ${e.data}` : `Próxima vez: ${e.data}`}</p>
            {e.em === 0 && sessao && e.meta > 1 && <Progresso valor={e.valor} meta={e.meta} cor="#eeb52f" />}
            {(e.em === 0 || !sessao) && <Botao sessao={sessao} acao={e.acao} />}
          </>
        )}
      </>
    );
  }
  return (
    <dialog ref={ref} onClose={onFechar} onClick={(ev) => ev.target === ev.currentTarget && ev.currentTarget.close()} aria-labelledby="h-detalhe" className="m-auto w-[min(26rem,calc(100vw-1.5rem))] max-w-none rounded-[26px] bg-surface p-0 text-ink shadow-card backdrop:bg-black/65">
      <div className="relative px-6 pt-8 pb-7 text-center">
        <button type="button" onClick={() => ref.current?.close()} aria-label="Fechar" className="absolute top-3 right-3 grid size-11 place-items-center rounded-full hover:bg-sunken"><X className="size-5" aria-hidden /></button>
        {miolo}
      </div>
    </dialog>
  );
}
