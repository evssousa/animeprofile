// NÚCLEO (copiar igual para outro site)
// "Problemas com direitos autorais" do vídeo longo (docs/plano-reivindicacoes.md, parte 3): o dono anota os trechos que o
// YouTube reivindicou (começo, fim, vídeo ou áudio); o vídeo corrigido troca a imagem desses trechos por telas de informação e o
// som pela trilha, sem mudar a linha do tempo. Guardado em `video_longos.reivindicacoes`. Puro.
import type { CorrecaoTrecho } from "../../../scripts/video/horizontal-tv";
import type { MapaFontes } from "./fontes-video";

export interface ProblemaDireitos {
  id: string;
  ini: number;
  fim: number;
  tipo: "video" | "audio";
  criadoEm: string;
}

/** Lê a coluna: o formato novo e o antigo do passo 3 (reivindicação com `trechos` e tipo imagem/som/tudo). */
export function lerProblemas(x: unknown): ProblemaDireitos[] {
  if (!Array.isArray(x)) return [];
  const out: ProblemaDireitos[] = [];
  for (const [k, p] of (x as Record<string, unknown>[]).entries()) {
    if (!p || typeof p !== "object") continue;
    const criadoEm = typeof p.criadoEm === "string" ? p.criadoEm : typeof p.criadaEm === "string" ? p.criadaEm : "";
    if ((p.tipo === "video" || p.tipo === "audio") && Number.isFinite(p.ini) && Number.isFinite(p.fim)) {
      out.push({ id: String(p.id ?? `p${k}`), ini: Number(p.ini), fim: Number(p.fim), tipo: p.tipo, criadoEm });
      continue;
    }
    // Antigo: um problema por trecho; "tudo" vira dois (vídeo e áudio).
    const tipos: ("video" | "audio")[] = p.tipo === "som" ? ["audio"] : p.tipo === "tudo" ? ["video", "audio"] : ["video"];
    for (const [j, t] of ((p.trechos as { ini: number; fim: number }[]) ?? []).entries())
      for (const tipo of tipos) if (t && t.fim > t.ini) out.push({ id: `${String(p.id ?? k)}-${j}-${tipo[0]}`, ini: t.ini, fim: t.fim, tipo, criadoEm });
  }
  return out.sort((a, b) => a.ini - b.ini);
}

/** Trechos para o gerador. */
export const paraCorrecoes = (l: ProblemaDireitos[]): CorrecaoTrecho[] => l.map((p) => ({ ini: p.ini, fim: p.fim, tipo: p.tipo }));

/** Confere um trecho digitado: fim depois do começo, dentro do vídeo (com 2 s de folga), no máximo 10 min. */
export function problemaValido(p: { ini: number; fim: number }, total?: number | null): string | null {
  if (!Number.isFinite(p.ini) || !Number.isFinite(p.fim)) return "Use minutos e segundos, como 1:23.";
  if (p.fim <= p.ini) return "O fim precisa ser depois do começo.";
  if (total && p.ini > total + 2) return "Esse começo passa do fim do vídeo.";
  if (p.fim - p.ini > 600) return "Trecho longo demais (mais de 10 minutos).";
  return null;
}

/** O que aparece (vídeo) ou toca (áudio) no trecho, pelo mapa da última montagem: "trailer de Demon Slayer, ficha técnica". */
export function oQueTem(m: MapaFontes | null, p: { ini: number; fim: number; tipo: "video" | "audio" }): string | null {
  if (!m) return null;
  const lista = p.tipo === "video" ? m.imagem : m.som;
  const seg = new Map<string, number>();
  for (const t of lista) {
    const s = Math.max(0, Math.min(t.fim, p.fim) - Math.max(t.ini, p.ini));
    if (s < 0.05) continue;
    const nome = t.bloco !== undefined ? (m.itens[t.bloco]?.nome ?? `item ${t.bloco + 1}`) : "";
    const rotulo =
      t.fonte === "trailer" ? `trailer de ${nome || "um item"}` : t.fonte === "ficha" ? "tela de informação" : t.fonte === "trilha" ? "nossa trilha" : t.fonte === "musica" ? `música de fundo${m.musica ? ` (${m.musica})` : ""}` : t.fonte === "imagem" ? `imagem de ${nome || "um item"}` : "vinheta";
    seg.set(rotulo, (seg.get(rotulo) ?? 0) + s);
  }
  const ord = [...seg.entries()].sort((a, b) => b[1] - a[1]).map(([r]) => r);
  return ord.length ? ord.slice(0, 3).join(", ") : null;
}
