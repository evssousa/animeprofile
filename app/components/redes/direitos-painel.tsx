// NÚCLEO (copiar igual para outro site)
// Seção "Problemas com direitos autorais" da página do vídeo longo (docs/plano-reivindicacoes.md, parte 3): o dono anota os
// trechos que o YouTube reivindicou (começo, fim, vídeo ou áudio) e gera o vídeo corrigido para subir de novo.
import { useState } from "react";
import { Form } from "react-router";
import { Button, cx, inputCls } from "~/components/redes/admin-ui";
import { oQueTem, type ProblemaDireitos } from "~/video/longo/direitos";
import type { MapaFontes } from "~/video/longo/fontes-video";
import { lerTempo, mmss } from "~/video/longo/reivindicacoes";

interface Linha {
  ini: string;
  fim: string;
  tipo: "video" | "audio";
}

export function ProblemasDireitos({ lista, mapa, pronto, publicado, tv, busy }: { lista: ProblemaDireitos[]; mapa: MapaFontes | null; pronto: boolean; publicado: boolean; tv: boolean; busy: boolean }) {
  const [linhas, setLinhas] = useState<Linha[]>(lista.length ? lista.map((p) => ({ ini: mmss(p.ini), fim: mmss(p.fim), tipo: p.tipo })) : [{ ini: "", fim: "", tipo: "video" }]);
  const muda = (k: number, m: Partial<Linha>) => setLinhas((a) => a.map((x, j) => (j === k ? { ...x, ...m } : x)));
  const desvio = mapa?.desvioS;
  return (
    <section aria-labelledby="direitos" className="flex flex-col gap-3 border rounded-xl border-line bg-surface p-4">
      <div>
        <h2 id="direitos" className="font-display text-[1.1rem] font-bold">Problemas com direitos autorais</h2>
        <p className="mt-1 text-xs text-ink-soft">
          O YouTube reclamou de algum trecho? Anote o começo, o fim e se foi o vídeo (a imagem) ou o áudio. O vídeo corrigido troca a imagem desses trechos pela ficha
          técnica do anime (ou a lista de animes) e o áudio pela nossa trilha, sem mudar os tempos. Depois é só subir a versão nova no YouTube e ver se resolveu.
        </p>
      </div>
      {!!desvio && (
        <p role="alert" className="border rounded-xl border-warn/40 bg-warn/10 px-3 py-2 text-xs text-warn">
          A versão corrigida ficou {Math.abs(desvio).toLocaleString("pt-BR")} s {desvio > 0 ? "mais longa" : "mais curta"} que a anterior (a voz foi gravada de novo). Se o
          YouTube reclamar de novo, anote os tempos desta versão.
        </p>
      )}
      {!tv && <p className="text-xs text-warn">A correção automática só funciona no estilo Programa de TV (Vídeos → Configuração).</p>}
      <Form method="post" className="flex flex-col gap-3">
        <ul className="flex flex-col gap-2">
          {linhas.map((l, k) => {
            const ini = lerTempo(l.ini);
            const fim = lerTempo(l.fim);
            const tem = Number.isFinite(ini) && Number.isFinite(fim) && fim > ini ? oQueTem(mapa, { ini, fim, tipo: l.tipo }) : null;
            return (
              <li key={k} className="flex flex-col gap-2 border rounded-xl border-line p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-ink-soft">De</span>
                  <input name={`ini_${k}`} value={l.ini} onChange={(e) => muda(k, { ini: e.target.value })} placeholder="1:23" inputMode="numeric" aria-label={`Trecho ${k + 1}: começo`} className={cx(inputCls, "min-h-11 !w-24")} />
                  <span className="text-xs font-bold text-ink-soft">até</span>
                  <input name={`fim_${k}`} value={l.fim} onChange={(e) => muda(k, { fim: e.target.value })} placeholder="2:10" inputMode="numeric" aria-label={`Trecho ${k + 1}: fim`} className={cx(inputCls, "min-h-11 !w-24")} />
                  <div className="flex gap-2" role="radiogroup" aria-label={`Trecho ${k + 1}: tipo`}>
                    {(
                      [
                        ["video", "Vídeo"],
                        ["audio", "Áudio"],
                      ] as const
                    ).map(([v, rotulo]) => (
                      <label key={v} className="cursor-pointer">
                        <input type="radio" name={`tipo_${k}`} value={v} checked={l.tipo === v} onChange={() => muda(k, { tipo: v })} className="peer sr-only" />
                        <span className="flex min-h-11 items-center justify-center border rounded-xl border-line px-4 text-xs font-bold text-ink-soft transition-colors duration-150 peer-checked:bg-brand peer-checked:text-brand-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand">{rotulo}</span>
                      </label>
                    ))}
                  </div>
                  <button type="button" onClick={() => setLinhas((a) => (a.length > 1 ? a.filter((_, j) => j !== k) : [{ ini: "", fim: "", tipo: "video" }]))} className="min-h-11 px-2 text-xs font-semibold text-ink-soft underline hover:text-brand">
                    tirar
                  </button>
                </div>
                {tem && <p className="text-xs text-ink-soft">Nesse trecho: {tem}.</p>}
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => setLinhas((a) => [...a, { ini: "", fim: "", tipo: "video" }])} className="min-h-11 self-start text-xs font-semibold text-brand underline dark:text-glow">
          + outro trecho
        </button>
        <div className="flex flex-wrap gap-2">
          <Button
            tone="primary"
            name="intent"
            value="dir_corrigir"
            disabled={busy || !tv}
            onClick={(e) => {
              if (pronto && !confirm(`Gerar o vídeo corrigido? O MP4 atual é apagado${publicado ? " e a marca de publicado sai (a versão nova é outro envio)" : ""}; o vídeo volta para a fila.`)) e.preventDefault();
            }}
            className="min-h-11"
          >
            Gerar vídeo corrigido
          </Button>
          <Button name="intent" value="dir_salvar" disabled={busy} className="min-h-11">
            Só salvar
          </Button>
        </div>
        <p className="text-xs text-ink-soft">Os trechos ficam guardados: toda montagem deste vídeo já sai corrigida neles. A voz não é regravada.</p>
      </Form>
    </section>
  );
}
