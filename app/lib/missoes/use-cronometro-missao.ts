// Cronômetro de leitura das Missões (docs/plano-missoes.md). O navegador só avisa "comecei" e "passou o tempo"; o servidor mede o
// tempo entre os dois e decide. Conta só os segundos com a aba visível e, na leitura, exige rolar pelo menos 30% do artigo.
// Só roda para quem tem sessão e com o sistema "Missões" visível para a conta; a página pública (em cache) não muda.
import { useEffect } from "react";
import { useSistemas } from "~/components/layout/UserMenu";
import { avisarMissao } from "./aviso";

let resumo: Promise<{ leituraSeg: number } | null> | null = null;
const lerResumo = () =>
  (resumo ??= fetch("/api/eu/missoes?resumo=1", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (j?.resumo && typeof j.resumo.leituraSeg === "number" ? (j.resumo as { leituraSeg: number }) : null))
    .catch(() => null));

const enviar = (intent: "inicio" | "fim", tipo: string, ref: string) =>
  fetch("/api/eu/missoes", {
    method: "POST",
    credentials: "same-origin",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intent, tipo, ref }),
  })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);

export function useCronometroMissao(tipo: "ler_materia", ref: string, ativo: boolean) {
  const sistema = useSistemas();
  const aberto = sistema("missoes").visivel;
  useEffect(() => {
    if (!ativo || !aberto || typeof document === "undefined" || !document.documentElement.dataset.logado) return;
    let vivo = true;
    let segundos = 0;
    let rolou = false;
    let enviado = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let minimo = 0;

    const rolagem = () => {
      const a = document.querySelector("article");
      if (!a) return;
      const r = a.getBoundingClientRect();
      const visto = window.innerHeight - r.top; // quanto do artigo já passou pela base da tela
      if (visto >= r.height * 0.3 || window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) rolou = true;
    };
    window.addEventListener("scroll", rolagem, { passive: true });

    lerResumo().then((r) => {
      if (!vivo || !r) return;
      minimo = r.leituraSeg;
      void enviar("inicio", tipo, ref);
      timer = setInterval(() => {
        if (document.visibilityState !== "visible") return;
        segundos += 1;
        rolagem();
        if (!enviado && rolou && segundos >= minimo + 2) {
          enviado = true;
          clearInterval(timer);
          void enviar("fim", tipo, ref).then((j) => avisarMissao(j?.completas));
        }
      }, 1000);
    });
    return () => {
      vivo = false;
      if (timer) clearInterval(timer);
      window.removeEventListener("scroll", rolagem);
    };
  }, [tipo, ref, ativo, aberto]);
}
