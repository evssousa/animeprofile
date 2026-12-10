// Contagem regressiva até uma data (ISO). Atualiza a cada 30 s com mais de 1 h restante e a cada 1 s abaixo disso.
// Ao chegar a 0, recarrega os dados da página (a virada aconteceu com a página aberta). Começa vazia no servidor (sem diferença de hidratação).
import { useEffect, useState } from "react";
import { useRevalidator } from "react-router";
import { tempoRestante } from "./textos";

export function useRegressiva(iso: string): string | null {
  const [ms, setMs] = useState<number | null>(null);
  const { revalidate } = useRevalidator();
  useEffect(() => {
    const alvo = Date.parse(iso);
    let avisou = false;
    const atualizar = () => {
      const resta = alvo - Date.now();
      setMs(Math.max(0, resta));
      if (resta <= 0 && !avisou) {
        avisou = true;
        revalidate();
      }
    };
    atualizar();
    const t = setInterval(atualizar, Math.max(0, alvo - Date.now()) > 3_600_000 ? 30_000 : 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso]);
  return ms === null ? null : tempoRestante(ms);
}
