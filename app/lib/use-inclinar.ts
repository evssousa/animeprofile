// Inclinação que segue o mouse ou o dedo, como se a pessoa segurasse a carta. O elemento de fora (o `ref`) fica parado e recebe o ponteiro;
// os de dentro usam as variáveis que ele define: --px e --py (0 a 1, onde está o ponteiro) e --pf (0 a 1, força do brilho).
// Nada passa pelo React a cada quadro. Classes prontas no app.css: `.inclina` (gira) e `.foil-vivo` (o foil obedece ao ponteiro).
import { useEffect, useRef } from "react";

export const menosMovimento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useInclinar<T extends HTMLElement>(ativo = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !ativo) return;
    const calmo = menosMovimento();
    let alvo = { x: 0.5, y: 0.5, f: 0.4 };
    const at = { ...alvo };
    let raf = 0;
    let segurando = false;

    const quadro = (t: number) => {
      // Sem ninguém mexendo, balança de leve para mostrar que o foil reage (menos para quem pediu menos movimento).
      if (!segurando) alvo = calmo ? { x: 0.5, y: 0.5, f: 0.4 } : { x: 0.5 + 0.3 * Math.sin(t / 1100), y: 0.5 + 0.2 * Math.cos(t / 1500), f: 0.55 };
      const passo = segurando ? 0.2 : 0.06;
      at.x += (alvo.x - at.x) * passo;
      at.y += (alvo.y - at.y) * passo;
      at.f += (alvo.f - at.f) * passo;
      el.style.setProperty("--px", at.x.toFixed(4));
      el.style.setProperty("--py", at.y.toFixed(4));
      el.style.setProperty("--pf", at.f.toFixed(3));
      raf = requestAnimationFrame(quadro);
    };
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      segurando = true;
      alvo = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), f: 1 };
    };
    const soltar = () => {
      segurando = false;
    };
    const subiu = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") soltar();
    };
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerdown", mover);
    el.addEventListener("pointerleave", soltar);
    el.addEventListener("pointercancel", soltar);
    el.addEventListener("pointerup", subiu);
    raf = requestAnimationFrame(quadro);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", mover);
      el.removeEventListener("pointerdown", mover);
      el.removeEventListener("pointerleave", soltar);
      el.removeEventListener("pointercancel", soltar);
      el.removeEventListener("pointerup", subiu);
    };
  }, [ativo]);
  return ref;
}

/**
 * O mesmo foil numa lista de cartões (`[data-foil]` dentro do `ref`): a luz acompanha a rolagem da página e o mouse. Um só cálculo por quadro,
 * só nos cartões visíveis e só quando algo mexe: parado, não gasta bateria. O cartão com o mouse em cima também gira (`--giro`).
 */
export function useLuzDaLista<T extends HTMLElement>(quando: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const lista = ref.current;
    if (!lista) return;
    const visiveis = new Set<HTMLElement>();
    const calmo = menosMovimento();
    let mouse: { x: number; y: number } | null = null;
    let raf = 0;
    const pintar = () => {
      raf = 0;
      const alto = window.innerHeight;
      const medidas = [...visiveis].map((el) => [el, el.getBoundingClientRect()] as const);
      for (const [el, r] of medidas) {
        const dentro = mouse && mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom;
        const meio = (r.top + r.height / 2) / alto;
        const px = dentro ? (mouse!.x - r.left) / r.width : 0.5 + 0.38 * Math.sin(meio * 5 + r.left / 130);
        const py = dentro ? (mouse!.y - r.top) / r.height : Math.min(1, Math.max(0, meio));
        // Só nas folhas do foil: pôr a variável na carta faria o navegador redesenhar tudo dentro dela a cada quadro.
        for (const folha of el.querySelectorAll<HTMLElement>(".foil-lista")) {
          folha.style.setProperty("--px", px.toFixed(3));
          folha.style.setProperty("--py", py.toFixed(3));
          folha.style.setProperty("--pf", dentro ? "1" : "0.6");
        }
        // A carta sob o mouse gira e ganha fundura (`data-gira`); as outras ficam planas, que é bem mais leve.
        const carta = calmo ? null : el.querySelector<HTMLElement>(".inclina--lista");
        if (carta && dentro) {
          carta.dataset.gira = "";
          carta.style.setProperty("--px", px.toFixed(3));
          carta.style.setProperty("--py", py.toFixed(3));
        } else if (carta && "gira" in carta.dataset) {
          delete carta.dataset.gira;
        }
      }
    };
    const pedir = () => {
      raf ||= requestAnimationFrame(pintar);
    };
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) visiveis.add(e.target as HTMLElement);
          else visiveis.delete(e.target as HTMLElement);
        }
        pedir();
      },
      { rootMargin: "80px" },
    );
    for (const el of lista.querySelectorAll<HTMLElement>("[data-foil]")) io.observe(el);
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse = { x: e.clientX, y: e.clientY };
      pedir();
    };
    const saiu = () => {
      mouse = null;
      pedir();
    };
    lista.addEventListener("pointermove", mover);
    lista.addEventListener("pointerleave", saiu);
    window.addEventListener("scroll", pedir, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      lista.removeEventListener("pointermove", mover);
      lista.removeEventListener("pointerleave", saiu);
      window.removeEventListener("scroll", pedir);
    };
  }, [quando]);
  return ref;
}
