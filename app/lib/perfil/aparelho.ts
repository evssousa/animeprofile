// "Chrome no Windows" a partir do user-agent guardado na sessão (puro). Sem biblioteca: só o que a lista de aparelhos precisa.
export type Aparelho = { navegador: string; sistema: string; celular: boolean };

export function resumoAparelho(ua: string | null | undefined): Aparelho {
  const u = ua ?? "";
  const navegador = /Edg(e|A|iOS)?\//.test(u) ? "Edge" : /OPR\/|Opera/.test(u) ? "Opera" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /Firefox|FxiOS/.test(u) ? "Firefox" : /Chrome|CriOS/.test(u) ? "Chrome" : /Safari/.test(u) ? "Safari" : "Navegador";
  const sistema = /Windows/.test(u) ? "Windows" : /Android/.test(u) ? "Android" : /iPhone|iPad|iPod/.test(u) ? "iOS" : /Mac OS X|Macintosh/.test(u) ? "macOS" : /CrOS/.test(u) ? "ChromeOS" : /Linux/.test(u) ? "Linux" : "outro sistema";
  return { navegador, sistema, celular: /Android.*Mobile|iPhone|iPod/.test(u) };
}

/** "há 2 h", "há 3 dias"; menos de 2 min vira "agora". */
export function haQuanto(isoUtc: string, agora = Date.now()): string {
  const t = Date.parse(isoUtc.replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(isoUtc) ? "" : "Z"));
  if (!Number.isFinite(t)) return "";
  const min = Math.max(0, Math.floor((agora - t) / 60000));
  if (min < 2) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return `há ${d} ${d === 1 ? "dia" : "dias"}`;
}
