// Botão "Voltar ao topo" (celular e computador): aparece depois de 2 telas rolando e quando a pessoa está subindo ou parada; some no topo e
// enquanto o banner de cookies está aberto. docs/plano-navegacao-celular.md, 3.3.
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export function VoltarTopo() {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    let ultimo = window.scrollY;
    let quadro = 0;
    const atualizar = () => {
      quadro = 0;
      const y = window.scrollY;
      const descendo = y > ultimo + 4;
      const subindoOuParado = !descendo;
      const cookies = Boolean(document.querySelector('[aria-labelledby="cookies-titulo"]'));
      setVisivel(y > window.innerHeight * 2 && subindoOuParado && !cookies);
      if (Math.abs(y - ultimo) > 4) ultimo = y;
    };
    const aoRolar = () => {
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => {
      window.removeEventListener("scroll", aoRolar);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, []);
  if (!visivel) return null;
  return (
    <button
      type="button"
      aria-label="Voltar ao topo"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        document.getElementById("conteudo")?.focus({ preventScroll: true });
      }}
      className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 grid size-11 place-items-center rounded-full border border-line bg-surface/95 text-ink shadow-[0_8px_24px_rgba(28,20,20,.18)] backdrop-blur hover:bg-sunken lg:right-6 lg:bottom-6"
    >
      <ArrowUp className="size-5" aria-hidden />
    </button>
  );
}
