// Cenas de visita: o efeito animado que passa por cima do perfil uma vez, quando alguém abre a página. Também o espelho e o cartão da
// Loja. Os desenhos (cenas/) só são baixados quando há uma cena para mostrar. Com "reduzir movimento": nada no perfil, quadro parado na Loja.
import { useEffect, useRef } from "react";
import type { ChaveCena } from "~/lib/visual-registro";

const parado = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ESPERA_FOTO = 1200, INTERVALO = 1300;

/** `onde`: "pagina" toca uma vez na tela inteira; "caixa" repete dentro do elemento pai (que precisa de `relative`). Quem treme é `[data-cena]` e quem reage é `[data-foto-perfil]`. */
export function CenaVisita({ chave, onde }: { chave: ChaveCena; onde: "pagina" | "caixa" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pagina = onde === "pagina";
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || parado()) return;
    let vivo = true, visivel = true, parar: (() => void) | null = null, relogio: ReturnType<typeof setTimeout> | undefined;
    const escopo: ParentNode = pagina ? document : canvas.parentElement!;
    const observa = pagina ? null : new IntersectionObserver(([e]) => { visivel = e.isIntersecting; });
    observa?.observe(canvas);
    (async () => {
      const { tocarCena } = await import("./cenas/motor");
      const foto = escopo.querySelector<HTMLElement>("[data-foto-perfil]");
      const img = foto?.querySelector<HTMLImageElement>("img[data-foto]");
      if (img && !img.complete) await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, ESPERA_FOTO))]);
      const tocar = () => {
        if (!vivo) return;
        if (!visivel) { relogio = setTimeout(tocar, 400); return; }
        parar = tocarCena(chave, { canvas, cena: escopo.querySelector<HTMLElement>("[data-cena]"), foto, fixo: pagina }, () => {
          parar = null;
          if (!pagina) relogio = setTimeout(tocar, INTERVALO);
        });
      };
      tocar();
    })().catch(() => {}); // sem a cena, o perfil segue normal
    return () => {
      vivo = false;
      clearTimeout(relogio);
      observa?.disconnect();
      parar?.();
    };
  }, [chave, pagina]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none inset-0 size-full motion-reduce:hidden ${pagina ? "fixed z-40" : "absolute z-20"}`} />;
}

/** A cena no cartão da Loja, com a foto da pessoa. Parada no melhor quadro; `tocando` a anima em repetição. */
export function CenaAmostra({ chave, avatar, nome, tocando = false }: { chave: ChaveCena; avatar: string | null; nome: string; tocando?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let vivo = true, quadro = 0;
    (async () => {
      const { CENAS_DESENHO, desenharAmostra, tempoDaCena } = await import("./cenas/motor");
      let img: HTMLImageElement | null = null;
      if (avatar) {
        img = new Image();
        img.src = avatar;
        await img.decode().catch(() => { img = null; });
      }
      if (!vivo) return;
      const foto = { img, letra: nome.trim().charAt(0).toUpperCase() || "?" };
      desenharAmostra(chave, canvas, foto);
      if (!tocando || parado()) return;
      const f = CENAS_DESENHO[chave];
      let inicio = 0;
      const passo = (agora: number) => {
        if (!vivo) return;
        inicio ||= agora;
        const t = tempoDaCena(f, (agora - inicio) / 1000);
        if (t > f.D + 0.7) inicio = agora;
        desenharAmostra(chave, canvas, foto, Math.min(Math.max(0, t), f.D - 0.001));
        quadro = requestAnimationFrame(passo);
      };
      quadro = requestAnimationFrame(passo);
    })().catch(() => {});
    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
    };
  }, [chave, avatar, nome, tocando]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full rounded-[inherit]" />;
}
