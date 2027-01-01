// NÚCLEO (copiar igual para outro site)
// Seção "Problemas com direitos autorais" da página do vídeo longo (docs/plano-reivindicacoes.md, parte 3): o dono anota os
// trechos que o YouTube reivindicou (começo, fim, vídeo ou áudio) e gera o vídeo corrigido para subir de novo.
import { useState } from "react";
import { Form } from "react-router";
import { Button, cx, inputCls } from "~/components/redes/admin-ui";
import { oQueTem, type ProblemaDireitos } from "~/video/longo/direitos";
import type { MapaFontes } from "~/video/longo/fontes-video";
import { lerTempo, mmss } from "~/video/longo/reivindicacoes";

/** Material de correção de um anime, para a tela (endereços públicos). */
export interface MaterialItem {
  item: number;
  nome: string;
  posicao: number;
  fotos: string[];
  video?: string;
}

/** Por anime: até 5 imagens e um vídeo substituto, que entram só nos trechos com problema, no lugar do trailer dele. */
function Materiais({ itens, busy }: { itens: MaterialItem[]; busy: boolean }) {
  const algum = itens.some((i) => i.fotos.length || i.video);
  return (
    <details open={algum} className="border rounded-xl border-line">
      <summary className="flex min-h-11 cursor-pointer items-center px-3 text-[0.8rem] font-bold text-ink-soft hover:text-brand dark:hover:text-glow">Imagens e vídeo substituto de cada anime (para os trechos com problema)</summary>
      <div className="flex flex-col gap-1 border-t border-line p-3">
        <p className="text-xs text-ink-soft">
          Nos trechos anotados, o vídeo do anime é trocado por: o <strong>vídeo substituto</strong> que você enviar (em cortes curtos); sem ele, as <strong>imagens</strong> que você enviar
          (até 5, com movimento); sem elas, a capa e o banner do catálogo. Envie antes de gerar o vídeo corrigido.
        </p>
        <ul className="flex flex-col divide-y divide-line">
          {itens.map((it) => (
            <li key={it.item} className="flex flex-col gap-2 py-3">
              <span className="text-sm font-semibold text-ink">
                #{it.posicao} {it.nome}
                {it.video && <span className="ml-2 text-[11px] font-bold text-brand dark:text-glow">vídeo substituto enviado</span>}
              </span>
              {it.fotos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {it.fotos.map((f) => (
                    <img key={f} src={f} alt="" className="h-16 w-28 rounded-lg border border-line object-cover" loading="lazy" />
                  ))}
                </div>
              )}
              <Form method="post" encType="multipart/form-data" className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
                <input type="hidden" name="item" value={it.item} />
                <label className="flex flex-col gap-1 text-xs text-ink-soft">
                  Imagens (até 5; trocam as atuais)
                  <input type="file" name="fotos" multiple accept="image/jpeg,image/png,image/webp" className="max-w-full text-xs" />
                </label>
                <label className="flex flex-col gap-1 text-xs text-ink-soft">
                  Vídeo substituto (MP4, WebM ou MOV)
                  <input type="file" name="video" accept="video/mp4,video/webm,video/quicktime" className="max-w-full text-xs" />
                </label>
                <Button name="intent" value="mat_enviar" disabled={busy} className="min-h-11">Enviar</Button>
                {it.fotos.length > 0 && <Button name="intent" value="mat_tirar_fotos" disabled={busy} className="min-h-11">Tirar imagens</Button>}
                {it.video && <Button name="intent" value="mat_tirar_video" disabled={busy} className="min-h-11">Tirar vídeo</Button>}
              </Form>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

interface Linha {
  ini: string;
  fim: string;
  tipo: "video" | "audio";
}

export function ProblemasDireitos({ lista, mapa, pronto, publicado, tv, busy, materiais = [] }: { lista: ProblemaDireitos[]; mapa: MapaFontes | null; pronto: boolean; publicado: boolean; tv: boolean; busy: boolean; materiais?: MaterialItem[] }) {
  const [linhas, setLinhas] = useState<Linha[]>(lista.length ? lista.map((p) => ({ ini: mmss(p.ini), fim: mmss(p.fim), tipo: p.tipo })) : [{ ini: "", fim: "", tipo: "video" }]);
  const muda = (k: number, m: Partial<Linha>) => setLinhas((a) => a.map((x, j) => (j === k ? { ...x, ...m } : x)));
  const desvio = mapa?.desvioS;
  return (
    <section aria-labelledby="direitos" className="flex flex-col gap-3 border rounded-xl border-line bg-surface p-4">
      <div>
        <h2 id="direitos" className="font-display text-[1.1rem] font-bold">Problemas com direitos autorais</h2>
        <p className="mt-1 text-xs text-ink-soft">
          O YouTube reclamou de algum trecho? Anote o começo, o fim e se foi o vídeo (a imagem) ou o áudio. O vídeo corrigido troca a imagem desses trechos pelo vídeo
          substituto ou pelas imagens do anime (veja abaixo) e o áudio pela nossa trilha, sem mudar os tempos. Depois é só subir a versão nova no YouTube e ver se resolveu.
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
      {materiais.length > 0 && <Materiais itens={materiais} busy={busy} />}
    </section>
  );
}
