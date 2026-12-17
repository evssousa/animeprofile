// Cloudflare Turnstile (verificação contra robôs). Só vale quando as duas variáveis existem; sem elas, nada muda.
export function turnstileChaves(): { siteKey: string } | null {
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim();
  return siteKey && process.env.TURNSTILE_SECRET?.trim() ? { siteKey } : null;
}

/** "fora" = a Cloudflare não respondeu: quem chama segue (os limites continuam valendo) e registra. */
export async function conferirTurnstile(token: string, ip: string): Promise<"ok" | "recusado" | "fora"> {
  if (!token) return "recusado";
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET!.trim(), response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return "fora";
    return ((await res.json()) as { success?: boolean }).success ? "ok" : "recusado";
  } catch {
    return "fora";
  }
}
