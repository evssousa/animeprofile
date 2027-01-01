// NÚCLEO (copiar igual para outro site)
// Salvar os "problemas com direitos autorais" e gerar o vídeo corrigido (docs/plano-reivindicacoes.md, parte 3).
import { randomUUID } from "node:crypto";
import { exec } from "../db";
import { aprovarLongo, desmarcarPublicado, obterLongo, reabrirLongo, type Longo } from "./fila-longo.server";
import { problemaValido, type ProblemaDireitos } from "./direitos";
import { lerTempo } from "./reivindicacoes";

/** Lê as linhas do formulário (`ini_k`, `fim_k`, `tipo_k`, até 40) e grava. Linha toda vazia é ignorada. */
export async function salvarProblemas(l: Longo, get: (k: string) => string | null): Promise<{ ok: true; lista: ProblemaDireitos[] } | { erro: string }> {
  const antigos = new Map(l.problemas.map((p) => [`${p.ini}|${p.fim}|${p.tipo}`, p]));
  const lista: ProblemaDireitos[] = [];
  for (let k = 0; k < 40; k++) {
    const a = get(`ini_${k}`);
    const b = get(`fim_${k}`);
    if (a === null && b === null) continue;
    if (!(a ?? "").trim() && !(b ?? "").trim()) continue;
    const tipo = get(`tipo_${k}`) === "audio" ? "audio" : "video";
    const p = { ini: lerTempo(a ?? ""), fim: lerTempo(b ?? ""), tipo } as const;
    const erro = problemaValido(p, l.duration_s);
    if (erro) return { erro: `Linha ${lista.length + 1} (${(a ?? "").trim() || "?"} até ${(b ?? "").trim() || "?"}): ${erro}` };
    const ja = antigos.get(`${p.ini}|${p.fim}|${p.tipo}`);
    lista.push(ja ?? { id: randomUUID().slice(0, 8), ...p, criadoEm: new Date().toISOString() });
  }
  lista.sort((x, y) => x.ini - y.ini);
  await exec("UPDATE video_longos SET reivindicacoes = ? WHERE id = ?", [lista.length ? JSON.stringify(lista) : null, l.id]);
  return { ok: true, lista };
}

/**
 * Gera o vídeo corrigido: volta ao rascunho (desmarcando "publicado", se estava: a versão nova é outro envio ao YouTube) e
 * aprova. A montagem aplica os trechos com os mesmos vídeos da versão anterior e a mesma semente, então os tempos continuam.
 */
export async function gerarCorrigido(id: number): Promise<string> {
  const l = await obterLongo(id);
  if (!l) return "Vídeo não encontrado.";
  if (!l.script) return "Este vídeo não tem roteiro.";
  if (l.script.estilo !== "tv") return "A correção automática só funciona no estilo Programa de TV.";
  if (!l.problemas.length) return "Anote pelo menos um trecho com problema antes de gerar o vídeo corrigido.";
  if (l.status === "aprovado" || l.status === "gerando") return "O vídeo já está na fila ou montando.";
  if (l.status === "pronto") {
    if (l.youtube_status === "publicado") await desmarcarPublicado(l.id);
    const s = await reabrirLongo(l.id);
    if (s !== "ok") return s;
  }
  return aprovarLongo(l.id);
}
