// Número que conta de 0 até o valor; "reduzir movimento" mostra o valor direto.
import { useEffect, useState } from "react";

export function useReduzirMovimento() {
  const [reduz, setReduz] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduz(m.matches);
    const f = () => setReduz(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return reduz;
}

export function useContagem(alvo: number, ativo: boolean, ms = 600) {
  const reduz = useReduzirMovimento();
  const [v, setV] = useState(alvo);
  useEffect(() => {
    if (!ativo || reduz) {
      setV(alvo);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const passo = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(alvo * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(passo);
    };
    setV(0);
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [alvo, ativo, ms, reduz]);
  return v;
}
