// "Seu dia no quarto" (hub): a Rodada dos amigos com o baú do dia, as sequências que acabam hoje e o teto da semana.
import { useState } from "react";
import { useRevalidator, Link } from "react-router";
import { Check, Flame, Gift, Loader2 } from "lucide-react";
import { Barra, BOTAO_MARCA, CARTAO } from "~/components/base";
import type { MeuLaco } from "~/server/mundo/interacoes.server";
import type { Rodada } from "~/server/mundo/rodada.server";
import { pedirQuarto, Rosto } from "./apoio";

function Bau({ r }: { r: Rodada }) {
  const revalidar = useRevalidator();
  const [abrindo, setAbrindo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const pronto = r.amigos.length >= r.meta;
  const abrir = async () => {
    setAbrindo(true);
    setAviso(null);
    const j = (await pedirQuarto({ intent: "abrir_bau" })) as { ok: boolean; erro?: string };
    setAbrindo(false);
    if (!j.ok) return setAviso(j.erro ?? "Não deu agora. Tente de novo.");
    void revalidar.revalidate();
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <ul className="flex gap-2" aria-label={`${Math.min(r.amigos.length, r.meta)} de ${r.meta} amigos hoje`}>
          {Array.from({ length: r.meta }, (_, i) => {
            const a = r.amigos[i];
            return (
              <li key={a?.username ?? i} title={a?.nome}>
                {a ? <Rosto url={a.retrato} nome={a.nome} tamanho="size-11" className="!ring-2 !ring-ok" /> : <span aria-hidden className="block size-11 rounded-full border-2 border-dashed border-line" />}
              </li>
            );
          })}
        </ul>
        <span aria-hidden className={`grid size-12 shrink-0 place-items-center rounded-2xl bg-coin-soft text-coin ${pronto && !r.aberto ? "motion-safe:animate-pulse" : ""}`}>
          {r.aberto ? <Check className="size-7" /> : <Gift className="size-7" />}
        </span>
      </div>
      <div className="mt-3">
        {r.aberto ? (
          <p className="text-[0.85rem] font-semibold text-ok">Baú de hoje aberto. Renova à meia-noite.</p>
        ) : r.semAp === "conta" ? (
          <p className="text-[0.85rem] text-ink-soft">Os prêmios liberam quando sua conta tiver alguns dias e um pouco de nível.</p>
        ) : r.semAp === "teto" ? (
          <p className="text-[0.85rem] text-ink-soft">Teto de AP social da semana atingido. Os laços continuam subindo.</p>
        ) : pronto ? (
          <button type="button" onClick={abrir} disabled={abrindo} className={BOTAO_MARCA}>
            {abrindo && <Loader2 className="size-4 animate-spin" aria-hidden />} Abrir baú (+{r.ap} AP)
          </button>
        ) : r.amigos.length === 0 ? (
          <p className="text-[0.85rem] text-ink-soft">Interaja com {r.meta} amigos hoje e o baú abre. Amigos são os que você segue e que seguem você.</p>
        ) : (
          <p className="text-[0.85rem] text-ink-soft">
            {r.meta - r.amigos.length === 1 ? "Falta 1 amigo" : `Faltam ${r.meta - r.amigos.length} amigos`} para abrir o baú de {r.ap} AP.
          </p>
        )}
        {aviso && <p role="alert" className="mt-2 text-[0.82rem] font-semibold text-brand">{aviso}</p>}
      </div>
    </div>
  );
}

export function SeuDiaNoQuarto({ r, lacos, onInteragir }: { r: Rodada; lacos: MeuLaco[]; onInteragir: (l: MeuLaco) => void }) {
  const risco = lacos.filter((l) => l.laco.estado === "risco");
  return (
    <section aria-labelledby="h-dia" className={`${CARTAO} grid gap-5 p-4 sm:p-5 lg:grid-cols-[1.2fr_1fr]`}>
      <div>
        <h2 id="h-dia" className="mb-3 font-display text-lg font-bold">Seu dia no quarto</h2>
        <Bau r={r} />
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-[0.82rem] font-semibold text-ink-soft">Sequências que acabam hoje</h3>
        {risco.length === 0 ? (
          <p className="text-[0.85rem] text-ink-soft">Nenhuma em risco. <Link to="/quarto/amigos" className="font-semibold text-link hover:underline">Ver amigos</Link></p>
        ) : (
          <ul className="flex flex-col gap-2">
            {risco.slice(0, 3).map((l) => (
              <li key={l.username} className="flex items-center gap-2.5">
                <Rosto url={l.retrato} nome={l.nome} tamanho="size-9" />
                <p className="min-w-0 flex-1 truncate text-[0.85rem]">
                  <strong>{l.nome}</strong>
                  <span className="ml-1.5 inline-flex items-center gap-1 text-warn">
                    <Flame className="size-3.5 fill-current motion-safe:animate-pulse" aria-hidden /> {l.laco.sequencia} dias
                  </span>
                </p>
                {l.laco.faltaEu ? (
                  <button type="button" onClick={() => onInteragir(l)} className="h-8 shrink-0 rounded-full bg-gradient-brand px-3 text-[0.75rem] font-bold text-white shadow-glow">Interagir</button>
                ) : (
                  <span className="shrink-0 text-[0.72rem] text-ink-soft">Esperando {l.nome.split(" ")[0]}</span>
                )}
              </li>
            ))}
            {risco.length > 3 && <li className="text-[0.75rem] text-ink-soft">E mais {risco.length - 3} em “Seus laços”.</li>}
          </ul>
        )}
        <div className="mt-auto">
          <p className="mb-1 text-[0.72rem] text-ink-soft">AP social na semana: <strong className="text-coin tabular-nums">{r.semana.ganho}/{r.semana.teto}</strong></p>
          <Barra valor={r.semana.ganho} max={r.semana.teto} rotulo="AP social na semana" fina />
        </div>
      </div>
    </section>
  );
}
