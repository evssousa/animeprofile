// O iPhone não encolhe a tela quando o teclado abre: a conversa (fixa no celular) segue a área que sobrou.
import { useEffect, type RefObject } from "react";

export function useAreaVisivel(ref: RefObject<HTMLElement | null>, aoMudar: () => void) {
  useEffect(() => {
    const vv = window.visualViewport;
    const el = ref.current;
    if (!vv || !el) return;
    const ajustar = () => {
      el.style.setProperty("--alt-visivel", `${vv.height}px`);
      el.style.setProperty("--topo-visivel", `${vv.offsetTop}px`);
      // Teclado aberto: a folga de baixo do iPhone não se aplica.
      el.dataset.teclado = window.innerHeight - vv.height > 120 ? "1" : "";
      aoMudar();
    };
    ajustar();
    vv.addEventListener("resize", ajustar);
    vv.addEventListener("scroll", ajustar);
    return () => {
      vv.removeEventListener("resize", ajustar);
      vv.removeEventListener("scroll", ajustar);
    };
  }, [ref, aoMudar]);
}
