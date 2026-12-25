// Baú dos amigos (início do quarto): interagir com 3 amigos no dia abre e paga AP. Mesma cena vermelha do check-in e das missões;
// o botão só fica dourado quando há prêmio para pegar.
import { useState } from "react";
import { Link, useRevalidator } from "react-router";
import { Check, Loader2, Plus } from "lucide-react";
import { BOTAO_BRANCO } from "~/components/home/SeuDia";
import { Bau, BOTAO_OURO, Cena } from "~/components/recompensas/Bau";
import type { MeuLaco } from "~/server/mundo/interacoes.server";
import type { Rodada } from "~/server/mundo/rodada.server";
import { pedirQuarto, Rosto } from "./apoio";

export function BauAmigos({ r, lacos, onInteragir }: { r: Rodada; lacos: MeuLaco[]; onInteragir: (l: MeuLaco) => void }) {
  const revalidar = useRevalidator();
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ganhou, setGanhou] = useState(false);
  const faltam = Math.max(0, r.meta - r.amigos.length);
  const pronto = !faltam && !r.aberto && !r.semAp;
  const proximo = lacos.find((l) => l.relacao === "amigos" && !r.amigos.some((a) => a.username === l.username));
  const abrir = async () => {
    setAbrindo(true);
    setErro(null);
    const j = (await pedirQuarto({ intent: "abrir_bau" })) as { ok: boolean; erro?: string };
    setAbrindo(false);
    if (!j.ok) return setErro(j.erro ?? "Não deu agora. Tente de novo.");
    setGanhou(true);
    void revalidar.revalidate();
  };
  const texto = r.aberto
    ? ganhou ? `Você ganhou ${r.ap} AP. Tem baú novo amanhã.` : "O baú de hoje já foi aberto. Tem outro amanhã."
    : r.semAp === "conta" ? "Os prêmios liberam quando a sua conta tiver alguns dias e um pouco de nível."
    : r.semAp === "teto" ? "Você já ganhou todo o AP de amigos desta semana. Os laços continuam subindo."
    : pronto ? `${r.meta === 3 ? "Os 3" : "Todos"} já foram. O baú é seu!`
    : r.amigos.length === 0 ? `Mande um oi para ${r.meta} amigos hoje e ganhe ${r.ap} AP.`
    : `${faltam === 1 ? "Falta 1 amigo" : `Faltam ${faltam} amigos`} para abrir e ganhar ${r.ap} AP.`;
  return (
    <Cena aria-label="Baú dos amigos" aberta={pronto} className="flex items-center gap-3 py-5 pr-4 pl-3 [--raio-x:20%] [--raio-y:45%] lg:flex-col lg:justify-center lg:p-6 lg:text-center lg:[--raio-x:50%] lg:[--raio-y:32%]">
      <Bau aberto={pronto || (r.aberto && ganhou)} className="w-[116px] shrink-0 max-[359px]:w-[88px] lg:w-[200px]" />
      <div className="min-w-0 lg:w-full">
        <h2 className="font-display text-[1.4rem] leading-tight font-bold max-[359px]:text-xl lg:text-[1.75rem]">Baú dos amigos</h2>
        <p aria-live="polite" className="mt-1.5 text-sm text-balance text-[#ffdcd2] lg:text-[0.95rem]">{texto}</p>
        {!r.semAp && (
          <ul className="mt-3 flex gap-2.5 lg:justify-center" aria-label={`${Math.min(r.amigos.length, r.meta)} de ${r.meta} amigos hoje`}>
            {Array.from({ length: r.meta }, (_, i) => {
              const a = r.amigos[i];
              return (
                <li key={a?.username ?? i} title={a?.nome} className="relative">
                  {a ? (
                    <>
                      <Rosto url={a.retrato} nome={a.nome} tamanho="size-[46px] lg:size-[54px]" className="!ring-0" />
                      <span aria-hidden className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-[#1f9d57] text-white"><Check className="size-3" strokeWidth={3.5} /></span>
                    </>
                  ) : (
                    <span aria-hidden className="grid size-[46px] place-items-center rounded-full bg-white/15 text-[#ffdcd2] lg:size-[54px]"><Plus className="size-5" /></span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {pronto ? (
          <button type="button" onClick={abrir} disabled={abrindo} className={`${BOTAO_OURO} mt-4 min-h-12 rounded-2xl px-4 text-base max-[359px]:text-sm`}>
            {abrindo && <Loader2 className="size-4 animate-spin" aria-hidden />} Abrir e ganhar {r.ap} AP
          </button>
        ) : !r.aberto && !r.semAp && faltam > 0 ? (
          proximo ? (
            <button type="button" onClick={() => onInteragir(proximo)} className={`${BOTAO_BRANCO} mt-4 max-w-full px-4 max-[359px]:text-sm`}>
              <span className="truncate">Dar oi para {proximo.nome.split(" ")[0]}</span>
            </button>
          ) : (
            <Link to="/quartos#conhecer" className={`${BOTAO_BRANCO} mt-4`}>Fazer amigos</Link>
          )
        ) : null}
        {erro && <p role="alert" className="mt-2 text-sm font-semibold text-[#ffd0cb]">{erro}</p>}
      </div>
    </Cena>
  );
}
