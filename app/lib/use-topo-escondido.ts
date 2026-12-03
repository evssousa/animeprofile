// Topo que some ao rolar para baixo no celular (abaixo de 1024 px) e volta ao rolar para cima. Põe `data-topo="oculto"` no <html> para outras peças
// fixas (abas do calendário) subirem junto. Nunca some com gaveta/busca abertas nem com foco dentro do topo. docs/plano-navegacao-celular.md, 3.2.
import { useEffect, useState } from "react";

export function useTopoEscondido(): boolean {
  const [oculto, setOculto] = useState(false);
  useEffect(() => {
    const celular = window.matchMedia("(max-width: 1023.98px)");
    let ultimo = window.scrollY;
    let quadro = 0;
    const aplicar = (v: boolean) => {
      setOculto(v);
      if (v) document.documentElement.dataset.topo = "oculto";
      else delete document.documentElement.dataset.topo;
    };
    const atualizar = () => {
      quadro = 0;
      if (!celular.matches) return aplicar(false);
      const y = window.scrollY;
      const travado = Boolean(document.querySelector("dialog[open]")) || Boolean(document.querySelector("header:focus-within input, header:focus-within button:focus-visible"));
      if (travado || y < 120) {
        ultimo = y;
        return aplicar(false);
      }
      if (y > ultimo + 8) {
        aplicar(true);
        ultimo = y;
      } else if (y < ultimo - 8) {
        aplicar(false);
        ultimo = y;
      }
    };
    const aoRolar = () => {
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    return () => {
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      if (quadro) cancelAnimationFrame(quadro);
      delete document.documentElement.dataset.topo;
    };
  }, []);
  return oculto;
}
