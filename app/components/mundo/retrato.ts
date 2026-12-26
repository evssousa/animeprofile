/** Envia o retrato do boneco (PNG tirado no navegador) para a rota que guarda. Null se não deu. */
export async function mandarRetrato(acao: string, png: string, parte: "rosto" | "corpo"): Promise<{ faceUrl?: string; corpoUrl?: string } | null> {
  try {
    const fd = new FormData();
    fd.set("arquivo", await (await fetch(png)).blob(), `${parte}.png`);
    fd.set("parte", parte);
    const r = await fetch(acao, { method: "POST", body: fd, credentials: "same-origin" });
    return (await r.json().catch(() => null)) as { faceUrl?: string; corpoUrl?: string } | null;
  } catch {
    return null;
  }
}
