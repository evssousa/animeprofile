// Tela do check-in (docs/plano-checkin-v2.md): cabeçalho curto, cartão herói "Hoje", "Rumo a", calendário leve e regras recolhidas.
import { useEffect, useMemo, useState } from "react";
import { useFetcher } from "react-router";
import { CARTAO } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { AtalhoMissoes } from "~/components/missoes/AtalhoMissoes";
import { recarregarViewer } from "~/components/layout/UserMenu";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import type { EstadoCheckin, PreviaCheckin } from "~/server/economia/checkin.server";
import type { TopSequencia } from "~/server/ranking/sequencias.server";
import { CicloCalendario } from "./checkin/CicloCalendario";
import { ComoFunciona } from "./checkin/ComoFunciona";
import { HeroHoje, type Resposta } from "./checkin/HeroHoje";
import { RumoA } from "./checkin/RumoA";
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
  const hora = estado?.viradaHora ?? previa?.viradaHora ?? 12;

  return (
    <div>
      <PageHeader label="Recompensa diária" title="Volte todo dia," destaque="cresça mais rápido" intro={`Check-in diário: um resgate por dia. O dia vira ${hora === 12 ? "ao meio-dia" : `às ${hora} h`} (horário de Brasília).`} />
      <div className={PAGINA_SEM_TOPO}>
        <HeroHoje estado={estado} previa={previa} agora={agora} fetcher={fetcher} pedido={pedidoSave} resultado={resultado} erro={resp?.erro} />
        <AtalhoMissoes comSessao={Boolean(estado)} />
        <div className={`${CARTAO} mt-4 p-5 sm:p-6`}>
          {estado && (
            <>
              <RumoA estado={estado} />
              <div className="mt-5 border-t border-line pt-5">
                <CicloCalendario estado={estado} previa={previa} resgatadoAgora={Boolean(resultado)} />
              </div>
            </>
          )}
          {!estado && <CicloCalendario estado={estado} previa={previa} resgatadoAgora={false} />}
          <TopSequencias linhas={top} />
        </div>
        <div className="mt-4">
          <ComoFunciona estado={estado} previa={previa} />
        </div>
      </div>
    </div>
  );
}
