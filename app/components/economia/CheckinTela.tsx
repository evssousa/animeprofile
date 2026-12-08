// Tela do check-in (docs/plano-checkin-v2.md): cabeçalho curto, cartão herói "Hoje", "Rumo a", calendário leve e regras recolhidas.
import { useEffect, useMemo, useState } from "react";
import { useFetcher } from "react-router";
import { CalendarCheck } from "lucide-react";
import { Eyebrow } from "~/components/base";
import { recarregarViewer } from "~/components/layout/UserMenu";
import { PAGINA } from "~/lib/layout";
import type { EstadoCheckin, PreviaCheckin } from "~/server/economia/checkin.server";
import { CicloCalendario } from "./checkin/CicloCalendario";
import { ComoFunciona } from "./checkin/ComoFunciona";
import { HeroHoje, type Resposta } from "./checkin/HeroHoje";
import { RumoA } from "./checkin/RumoA";

export function CheckinTela({ inicial, previa }: { inicial: EstadoCheckin | null; previa: PreviaCheckin | null }) {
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
    <div className={PAGINA}>
      <header>
        <Eyebrow icone={CalendarCheck}>Recompensa diária</Eyebrow>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">Check-in diário</h1>
        <p className="mt-1.5 text-sm text-ink-soft">Um resgate por dia. O dia vira {hora === 12 ? "ao meio-dia" : `às ${hora} h`} (horário de Brasília).</p>
      </header>

      <div className="mt-6 grid gap-4 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-stretch lg:gap-6">
        <HeroHoje estado={estado} previa={previa} agora={agora} fetcher={fetcher} pedido={pedidoSave} resultado={resultado} erro={resp?.erro} />
        {estado && <RumoA estado={estado} />}
      </div>

      <div className="mt-6 lg:mt-8">
        <CicloCalendario estado={estado} previa={previa} resgatadoAgora={Boolean(resultado)} />
      </div>
      <div className="mt-6 lg:mt-8">
        <ComoFunciona estado={estado} previa={previa} />
      </div>
    </div>
  );
}
