// Tela do check-in: a cena do baú, o próximo pacote, o atalho das missões, a cartela de 30 dias, seus números e as regras recolhidas.
import { useEffect, useMemo, useState } from "react";
import { useFetcher } from "react-router";
import { AtalhoMissoes } from "~/components/missoes/AtalhoMissoes";
import { ProximoPacote } from "~/components/recompensas/ProximoPacote";
import { recarregarViewer } from "~/components/layout/UserMenu";
import { PAGINA } from "~/lib/layout";
import type { EstadoCheckin, PreviaCheckin } from "~/server/economia/checkin.server";
import type { TopSequencia } from "~/server/ranking/sequencias.server";
import { CicloCalendario } from "./checkin/CicloCalendario";
import { ComoFunciona } from "./checkin/ComoFunciona";
import { HeroHoje, type Resposta } from "./checkin/HeroHoje";
import { SeusNumeros } from "./checkin/SeusNumeros";
import { TopSequencias } from "./checkin/TopSequencias";

export function CheckinTela({ inicial, previa, top }: { inicial: EstadoCheckin | null; previa: PreviaCheckin | null; top: TopSequencia[] }) {
  const fetcher = useFetcher<Resposta>();
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const resp = fetcher.data;
  const estado = resp?.estado ?? inicial;
  const resultado = resp?.intent === "resgatar" ? resp.resultado : undefined;
  const pedidoSave = useMemo(() => crypto.randomUUID(), [estado?.saves.tem]);
  useEffect(() => {
    if (resp?.ok) recarregarViewer();
  }, [resp]);

  return (
    <div className={`${PAGINA} flex flex-col gap-4 lg:gap-5`}>
      <h1 className="sr-only">Check-in diário</h1>
      <HeroHoje estado={estado} previa={previa} agora={agora} fetcher={fetcher} pedido={pedidoSave} resultado={resultado} erro={resp?.erro} />
      {estado && (
        <div className="flex flex-col gap-4 lg:flex-row lg:gap-5 lg:*:flex-1">
          <ProximoPacote ap={estado.apCoins} {...estado.metas.pacote} />
          <AtalhoMissoes comSessao versao={estado.totalCheckins} />
        </div>
      )}
      <CicloCalendario estado={estado} previa={previa} resgatadoAgora={Boolean(resultado)} />
      {estado && estado.inicio !== "nova" && <SeusNumeros estado={estado} />}
      <TopSequencias linhas={top} />
      <ComoFunciona estado={estado} previa={previa} />
    </div>
  );
}
