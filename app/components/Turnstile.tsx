// Widget do Cloudflare Turnstile. Só aparece quando há chave; põe o campo `cf-turnstile-response` dentro do formulário.
import { useEffect, useRef, useState } from "react";

type Api = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void };
declare global {
  interface Window {
    turnstile?: Api;
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let carregando: Promise<void> | null = null;
function carregar() {
  return (carregando ??= new Promise<void>((ok, erro) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      carregando = null;
      s.remove();
      erro(new Error("turnstile"));
    };
    document.head.appendChild(s);
  }));
}

/** `tentativa` muda a cada resposta do servidor: o token só vale uma vez. */
export function Turnstile({ siteKey, tentativa }: { siteKey: string | null; tentativa?: unknown }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!siteKey) return;
    let fora = false;
    carregar().then(
      () => {
        if (fora || !ref.current || !window.turnstile) return;
        id.current = window.turnstile.render(ref.current, {
          sitekey: siteKey, appearance: "interaction-only", theme: "auto", language: "pt-br", size: "flexible",
          "error-callback": () => setFalhou(true),
        });
      },
      () => setFalhou(true),
    );
    return () => {
      fora = true;
      if (id.current) window.turnstile?.remove(id.current);
      id.current = null;
    };
  }, [siteKey]);
  useEffect(() => {
    if (tentativa && id.current) window.turnstile?.reset(id.current);
  }, [tentativa]);
  if (!siteKey) return null;
  return (
    <div>
      <div ref={ref} />
      {falhou && <p className="text-[0.82rem] text-brand dark:text-glow">Não conseguimos carregar a verificação. Recarregue a página.</p>}
    </div>
  );
}
