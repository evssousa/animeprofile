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
