// NÚCLEO (copiar igual para outro site; cores e fontes vêm dos tokens do tema em app/app.css)
// Peças da página do YouTube no painel (docs/video-horizontal-pagina.md, YP3): passos, situação do vídeo, selos de trailer,
// medidores, lista de problemas, barra de ação e checklist. Só interface: nada de servidor aqui.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Notice } from "./admin-ui";
import { cx } from "./admin-ui";
import type { Problema, Situacao } from "~/video/longo/painel-longo";
import { faixaEmSegundos, segundosDaFala } from "~/video/longo/painel-longo";
import { limitesDoBloco } from "~/video/longo/roteiro-longo";

// ---------------------------------------------------------------- 1. Passos

const PASSOS = ["Escolher", "Conferir", "Montar", "Publicar"];
const PASSOS_LONGOS = ["ESCOLHER", "CONFERIR O ROTEIRO", "MONTAR", "PUBLICAR"];

/** Faixa dos 4 passos. No celular vira "PASSO 2 DE 4 · CONFERIR O ROTEIRO" com 4 segmentos. Não é navegação. */
export function Passos({ atual, feitos = [] }: { atual: 1 | 2 | 3 | 4; feitos?: number[] }) {
  const feito = (n: number) => feitos.includes(n);
  return (
    <div>
      <ol aria-label="Passos do vídeo" className="hidden items-center sm:flex">
        {PASSOS.map((nome, i) => {
          const n = i + 1;
          const estado = feito(n) ? "feito" : n === atual ? "atual" : "futuro";
          return (
            <li key={nome} aria-current={n === atual ? "step" : undefined} className="flex items-center">
              {i > 0 && <span aria-hidden className={cx("mx-2 h-0.5 w-8 lg:w-14", feito(n - 1) ? "bg-brand" : "bg-sunken")} />}
              <span
                className={cx(
                  "inline-flex h-7 w-7 items-center justify-center font-semibold text-xs font-bold",
                  estado === "feito" && "bg-brand text-brand-ink",
                  estado === "atual" && "border-2 border-brand text-brand dark:text-glow",
                  estado === "futuro" && "border rounded-xl border-line text-ink-soft",
                )}
              >
                {estado === "feito" ? "✓" : n}
              </span>
              <span className={cx("ml-2 font-semibold text-[11px] uppercase", estado === "atual" ? "font-bold text-ink" : estado === "feito" ? "text-ink" : "text-ink-soft")}>
                {nome}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="sm:hidden" aria-label={`Passo ${atual} de 4`} role="group">
        <p className="font-semibold text-[11px] uppercase text-ink">
          PASSO <span className="text-brand dark:text-glow">{atual} DE 4</span> · {PASSOS_LONGOS[atual - 1]}
        </p>
        <div aria-hidden className="mt-1.5 flex gap-1">
          {PASSOS.map((nome, i) => (
            <span key={nome} className={cx("h-1 flex-1", feito(i + 1) || i + 1 === atual ? "bg-brand" : "bg-sunken")} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 2. Situação

const TOM_SELO: Record<Situacao["tom"], string> = { acc: "bg-brand text-brand-ink", warn: "bg-warn text-brand-ink", neutro: "bg-sunken text-ink" };
const TOM_BORDA: Record<Situacao["tom"], string> = { acc: "border-brand", warn: "border-warn", neutro: "border-line" };

/** O selo e a frase que contam onde o vídeo está. `compacta` (no Início) tira o fundo. */
export function FaixaSituacao({ s, compacta = false }: { s: Pick<Situacao, "selo" | "tom" | "frase" | "prazo">; compacta?: boolean }) {
  return (
    <div role="status" className={cx("flex flex-wrap items-start gap-x-3 gap-y-1 border-l-4 py-2 pl-3", TOM_BORDA[s.tom], !compacta && "bg-surface pr-3")}>
      <span className={cx("shrink-0 px-2 py-0.5 font-semibold text-[11px] font-bold uppercase", TOM_SELO[s.tom])}>{s.selo}</span>
      <p className="min-w-0 flex-1 basis-56 text-sm text-ink-soft">{s.frase}</p>
      {s.prazo && <span className={cx("font-semibold text-xs", s.prazo.faltaH < 12 ? "text-warn" : "text-ink-soft")}>{s.prazo.contagem}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- 3. Selo de trailer

const IconePlay = () => (
  <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
    <path d="M2 1l7 4-7 4z" />
  </svg>
);
const IconeImagens = () => (
  <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
    <rect x="0" y="1" width="6" height="5" />
    <rect x="4" y="4" width="6" height="5" opacity=".6" />
  </svg>
);

export function Selo({ tipo }: { tipo: "trailer" | "materia" | "imagens" }) {
  if (tipo === "materia")
    return (
      <span title="O vídeo incorporado na própria matéria entra como trailer (o canal vai nos créditos da descrição)" className="inline-flex shrink-0 items-center gap-1 border rounded-full border-brand/60 px-1.5 py-0.5 font-semibold text-[10px] font-bold text-brand dark:text-glow">
        <IconePlay /> VÍDEO DA MATÉRIA
      </span>
    );
  return tipo === "trailer" ? (
    <span title="Tem trailer oficial do anime" className="inline-flex shrink-0 items-center gap-1 border rounded-full border-brand px-1.5 py-0.5 font-semibold text-[10px] font-bold text-brand dark:text-glow">
      <IconePlay /> TRAILER
    </span>
  ) : (
    <span title="Sem trailer: o item usa as imagens da matéria" className="inline-flex shrink-0 items-center gap-1 bg-warn/15 px-1.5 py-0.5 font-semibold text-[10px] font-bold text-warn">
      <IconeImagens /> SÓ IMAGENS
    </span>
  );
}

// ---------------------------------------------------------------- 4. Capinha

/** Miniatura do anime (arte do catálogo); sem anime ou se a imagem falhar, um quadro vazio. */
export function Capinha({ appid, alt, grande = false, className }: { appid?: number | null; alt: string; grande?: boolean; className?: string }) {
  const [falhou, setFalhou] = useState(false);
  const caixa = cx("aspect-[460/215] shrink-0", grande ? "w-[120px] sm:w-[160px]" : "w-[72px] sm:w-[92px]", className);
  if (!appid || falhou)
    return (
      <span role="img" aria-label={alt} className={cx(caixa, "flex items-center justify-center border rounded-xl border-line bg-sunken text-ink-soft")}>
        <IconeImagens />
      </span>
    );
  return <img src={`/admin/videos/anime/${appid}`} alt={alt} loading="lazy" onError={() => setFalhou(true)} className={cx(caixa, "object-cover")} />;
}

// ---------------------------------------------------------------- 5. Medidor de trailers

export function MedidorTrailer({ comTrailer, total, semAviso = false }: { comTrailer: number; total: number; semAviso?: boolean }) {
  const fraco = total > 0 && comTrailer * 2 < total;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden className="flex gap-[3px]">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cx("h-2.5 w-2.5", i < comTrailer ? "bg-brand" : "border rounded-xl border-warn")} />
          ))}
        </span>
        <span className="font-semibold text-[11px] text-ink-soft">
          {comTrailer} de {total} com trailer
        </span>
      </div>
      {fraco && !semAviso && <Notice tone="warn">Mais da metade sem trailer: o vídeo fica mais parado que o padrão. Dá para aprovar assim mesmo.</Notice>}
    </div>
  );
}

// ---------------------------------------------------------------- 6. Linha de item

/** Linha de item: [marcar/posição] [capinha] [título e apoio] [selo] [ações]. */
export function LinhaItem({
  posicao,
  marcar,
  appid,
  videoMateria = false,
  titulo,
  apoio,
  acoes,
  className,
}: {
  posicao?: number | string;
  marcar?: { name: string; value: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; rotulo: string };
  appid?: number | null;
  /** Sem appid, mas a matéria tem vídeo do YouTube que entra como trailer. */
  videoMateria?: boolean;
  titulo: ReactNode;
  apoio?: ReactNode;
  acoes?: ReactNode;
  className?: string;
}) {
  return (
    <li className={cx("flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 px-2 py-2 hover:bg-sunken sm:flex-nowrap", className)}>
      {marcar && (
        <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            name={marcar.name}
            value={marcar.value}
            checked={marcar.checked}
            disabled={marcar.disabled}
            onChange={(e) => marcar.onChange(e.target.checked)}
            aria-label={marcar.rotulo}
            className="h-5 w-5 accent-brand"
          />
        </label>
      )}
      {posicao != null && <span className="w-10 shrink-0 font-display text-2xl leading-none text-brand dark:text-glow">{posicao}</span>}
      <Capinha appid={appid} alt="" />
      <span className="min-w-0 flex-1 basis-40">
        <span className="line-clamp-2 text-sm text-ink">{titulo}</span>
        {apoio && <span className="mt-0.5 block font-semibold text-[11px] text-ink-soft">{apoio}</span>}
      </span>
      <Selo tipo={appid ? "trailer" : videoMateria ? "materia" : "imagens"} />
      {acoes && <span className="ml-auto flex shrink-0 items-center gap-1">{acoes}</span>}
    </li>
  );
}

// ---------------------------------------------------------------- 7. Medidor da fala

/** "≈ 37 s" + barra + a faixa ideal. Verde dentro do alvo, neutro dentro do aceito, amarelo fora. */
export function MedidorFala({ palavras, tipo, gancho = false }: { palavras: number; tipo: "resumo" | "lista"; gancho?: boolean }) {
  const seg = segundosDaFala(palavras);
  const f = faixaEmSegundos(tipo);
  const aceito = limitesDoBloco(tipo).aceito;
  const [alvoIni, alvoFim] = gancho ? [0, 10] : f.alvo;
  const dentro = gancho ? palavras <= 26 : palavras >= limitesDoBloco(tipo).alvo[0] && palavras <= limitesDoBloco(tipo).alvo[1];
  const aceitoOk = gancho ? palavras <= 26 : palavras >= aceito[0] && palavras <= aceito[1];
  const cor = dentro ? "text-brand dark:text-glow" : aceitoOk ? "text-ink-soft" : "text-warn";
  const teto = Math.max(alvoFim * 1.4, seg + 2);
  const pctIdeal = [(alvoIni / teto) * 100, ((alvoFim - alvoIni) / teto) * 100];
  const dica = gancho ? "máx. 26 palavras" : dentro ? `ideal ${alvoIni}–${alvoFim} s` : aceitoOk ? `dá, mas o ideal é ${alvoIni}–${alvoFim} s` : "precisa ajustar";
  return (
    <span className="flex flex-col items-end gap-1" aria-live="off">
      <span className={cx("font-semibold text-xs font-bold", cor)}>
        ≈ {seg} s <span className="font-normal text-ink-soft">· {dica}</span>
      </span>
      <span aria-hidden className="relative block h-1 w-28 bg-sunken">
        <span className="absolute inset-y-0 bg-brand/30" style={{ left: `${pctIdeal[0]}%`, width: `${pctIdeal[1]}%` }} />
        <span className={cx("absolute inset-y-0 left-0", dentro ? "bg-brand" : aceitoOk ? "bg-ink-soft" : "bg-warn")} style={{ width: `${Math.min(100, (seg / teto) * 100)}%` }} />
      </span>
    </span>
  );
}

// ---------------------------------------------------------------- 8. Lista de problemas

/** Rola até o campo, abre o <details> que o contém e dá foco. */
export function irAteOCampo(nome: string) {
  const el = (document.getElementById(nome) ?? document.querySelector(`[name="${nome}"]`)) as HTMLElement | null;
  if (!el) return;
  el.closest("details")?.setAttribute("open", "");
  el.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  el.focus({ preventScroll: true });
}

export function ListaProblemas({ problemas, id = "falta-corrigir" }: { problemas: Problema[]; id?: string }) {
  if (!problemas.length) return <div id={id} aria-live="polite" />;
  return (
    <section id={id} tabIndex={-1} aria-live="polite" className="border border-line border-l-4 border-l-warn bg-surface p-3 sm:p-4">
      <h2 className="mb-2 font-semibold text-xs font-bold uppercase text-warn">&gt; FALTA CORRIGIR ({problemas.length})</h2>
      <ul className="flex flex-col divide-y divide-line">
        {problemas.map((p, i) => (
          <li key={`${p.campo}-${i}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
            <span className="min-w-0 flex-1 basis-60 text-sm text-ink">{p.texto}</span>
            <button type="button" onClick={() => irAteOCampo(p.campo)} className="min-h-11 font-semibold text-[11px] font-bold uppercase text-brand dark:text-glow hover:text-ink">
              Ir até lá →
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- 9. Barra do pé

/** Barra fixa com o próximo passo: secundário à esquerda, resumo no meio, botão principal à direita. */
export function BarraPe({ esquerda, meio, direita }: { esquerda?: ReactNode; meio?: ReactNode; direita: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        {meio && <div className="order-first text-xs text-ink-soft sm:order-none sm:flex-1 sm:text-center">{meio}</div>}
        <div className="flex gap-2 sm:contents">
          {esquerda && <div className="flex-[1] sm:order-first sm:flex-none">{esquerda}</div>}
          <div className="flex-[2] sm:flex-none [&>*]:w-full sm:[&>*]:w-auto">{direita}</div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 10. Checklist

/** Item do checklist "Publicar": quadrado clicável (marca feito), número, título, dica e os botões do item. */
export function ItemChecklist({
  n,
  titulo,
  dica,
  feito,
  onFeito,
  children,
}: {
  n: number;
  titulo: ReactNode;
  dica?: ReactNode;
  feito: boolean;
  onFeito: (v: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <button
          type="button"
          aria-pressed={feito}
          aria-label={`Marcar o passo ${n} como feito`}
          onClick={() => onFeito(!feito)}
          className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center"
        >
          <span className={cx("flex h-7 w-7 items-center justify-center font-semibold text-xs font-bold transition-colors duration-150", feito ? "bg-brand text-brand-ink" : "border rounded-xl border-line text-ink-soft")}>
            {feito ? "✓" : n}
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className={cx("text-sm", feito ? "text-ink-soft line-through" : "text-ink")}>
            <span className="mr-1 font-semibold text-[11px] text-ink-soft">{n}</span>
            {titulo}
          </p>
          {dica && <p className="mt-0.5 text-xs text-ink-soft">{dica}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2 pl-10">{children}</div>}
    </li>
  );
}

// ---------------------------------------------------------------- 11. Copiar

/** Copia o texto; vira "COPIADO ✓" por 2 s. Se a área de transferência falhar, avisa para copiar à mão. */
export function Copiar({ texto, rotulo = "Copiar", aoCopiar, className }: { texto: string; rotulo?: string; aoCopiar?: () => void; className?: string }) {
  const [estado, setEstado] = useState<"" | "ok" | "falhou">("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return (
    <Button
      type="button"
      className={cx("min-h-11", className)}
      onClick={() => {
        void navigator.clipboard
          .writeText(texto)
          .then(() => {
            setEstado("ok");
            aoCopiar?.();
          })
          .catch(() => setEstado("falhou"))
          .finally(() => {
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => setEstado(""), 2000);
          });
      }}
    >
      {estado === "ok" ? "COPIADO ✓" : estado === "falhou" ? "Selecione e Ctrl+C" : rotulo}
    </Button>
  );
}

// ---------------------------------------------------------------- 12. Outras ações

/** Menu recolhido com as ações raras (pedir outro roteiro, trocar notícias, excluir). */
export function MenuOutrasAcoes({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <details id="outras-acoes" className={cx("border rounded-xl border-line bg-surface", className)}>
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold text-xs font-bold uppercase text-ink-soft hover:text-brand dark:text-glow">Outras ações</summary>
      <div className="flex flex-col gap-3 border-t border-line p-4">{children}</div>
    </details>
  );
}
