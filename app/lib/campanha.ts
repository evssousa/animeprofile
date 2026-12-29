// De qual anúncio a pessoa veio (utm_campaign). Sem cookie e sem guardar nada no aparelho: fica só na memória da página
// enquanto ela navega; quem recarrega ou volta depois conta como "sem origem". docs/plano-divulgacao-instagram.md, "Medição".

export function lerCampanha(busca: string): string | null {
  const c = (new URLSearchParams(busca).get("utm_campaign") ?? "").trim().toLowerCase();
  return /^[a-z0-9-]{2,40}$/.test(c) ? c : null;
}

let guardada: string | null = null;

/** Chamar uma vez, na entrada do site (root.tsx), antes de a pessoa navegar. */
export function guardarCampanha(): void {
  if (typeof window !== "undefined") guardada ??= lerCampanha(window.location.search);
}

export const campanhaAtual = () => guardada;
