// NÚCLEO (copiar igual para outro site)
// Seção "Reivindicações do YouTube" da página do vídeo longo (docs/plano-reivindicacoes.md, passo 3): o dono cola o texto de
// "Mais detalhes", vê de qual item veio cada reivindicação e corrige (só imagens, sem som, outro vídeo) montando de novo.
import { useState, type ReactNode } from "react";
import { Form } from "react-router";
import { Button, cx, Field, inputCls } from "~/components/redes/admin-ui";
import { lerReivindicacao, mmss, type AcaoReiv, type EfeitoReiv, type Reivindicacao, type TipoReiv } from "~/video/longo/reivindicacoes";

const TIPOS: [TipoReiv, string][] = [
  ["imagem", "Imagem"],
  ["som", "Som"],
  ["tudo", "Imagem e som"],
];
const EFEITOS: [EfeitoReiv, string][] = [
  ["mundo", "Bloqueado no mundo"],
  ["paises", "Bloqueado em alguns países"],
  ["nenhum", "Sem impacto no vídeo"],
];
const ACOES: Record<AcaoReiv, string> = {
  outro: "Trocar por outro vídeo",
  mudo: "Tirar o som do trailer deste item",
  nada: "Deixar como está",
  imagens: "Trocar por outro vídeo", // antigo "só imagens": o vídeo nunca fica sem vídeo (2026-12-31)
};
const OPCOES: AcaoReiv[] = ["outro", "mudo", "nada"];
const ONDE: Record<string, string> = { gancho: "abertura", desfile: "abertura", bloco: "no item", fechamento: "fechamento", telaFinal: "tela final", vinheta: "vinheta", sting: "abertura", previa: "prévia" };
const rotuloTipo = (t: TipoReiv) => TIPOS.find((x) => x[0] === t)?.[1] ?? t;
const rotuloEfeito = (e: EfeitoReiv) => EFEITOS.find((x) => x[0] === e)?.[1] ?? e;

function Opcoes<T extends string>({ nome, valor, opcoes, mudar }: { nome: string; valor: T | ""; opcoes: [T, string][]; mudar: (v: T) => void }) {
  return (
    <div className={cx("grid gap-2", opcoes.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2")} role="radiogroup">
      {opcoes.map(([v, rotulo]) => (
        <label key={v} className="cursor-pointer">
          <input type="radio" name={nome} value={v} checked={valor === v} onChange={() => mudar(v)} className="peer sr-only" required />
          <span className="flex min-h-11 items-center justify-center border rounded-xl border-line px-2 text-center text-xs font-bold text-ink-soft transition-colors duration-150 peer-checked:bg-brand peer-checked:text-brand-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand">{rotulo}</span>
        </label>
      ))}
    </div>
  );
}

/** Formulário de uma reivindicação nova: colar o texto preenche; o dono confere. */
function Adicionar({ busy, aberto }: { busy: boolean; aberto: boolean }) {
  const [texto, setTexto] = useState("");
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<TipoReiv | "">("");
  const [efeito, setEfeito] = useState<EfeitoReiv | "">("");
  const [trechos, setTrechos] = useState<{ ini: string; fim: string }[]>([{ ini: "", fim: "" }]);
  const [lido, setLido] = useState<string | null>(null);
  const preencher = () => {
    const r = lerReivindicacao(texto);
    if (r.nome) setNome(r.nome);
    if (r.tipo) setTipo(r.tipo);
    if (r.efeito) setEfeito(r.efeito);
    if (r.trechos.length) setTrechos(r.trechos.map((t) => ({ ini: mmss(t.ini), fim: mmss(t.fim) })));
    const faltou = [!r.nome && "nome", !r.tipo && "tipo", !r.efeito && "efeito", !r.trechos.length && "trechos"].filter(Boolean);
    setLido(faltou.length ? `Preenchi o que achei. Falta conferir: ${faltou.join(", ")}.` : "Preenchi tudo. Confira antes de adicionar.");
  };
  return (
    <details open={aberto} className="border rounded-xl border-line">
      <summary className="flex min-h-11 cursor-pointer items-center px-3 text-[0.8rem] font-bold text-ink-soft hover:text-brand dark:hover:text-glow">+ Adicionar uma reivindicação</summary>
      <Form method="post" className="flex flex-col gap-4 border-t border-line p-3">
        <Field label="1. Cole o texto de “Mais detalhes” (opcional)" hint="No YouTube Studio: Direitos autorais → Mais detalhes. Selecione tudo, copie e cole aqui.">
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} className={cx(inputCls, "min-h-24 py-2")} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={preencher} disabled={!texto.trim()} className="min-h-11">Preencher pelo texto</Button>
          {lido && <span role="status" className="text-xs text-ink-soft">{lido}</span>}
        </div>
        <Field label="2. Nome (como o YouTube mostra)">
          <input name="nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={140} className={cx(inputCls, "min-h-11")} />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-[0.8rem] font-bold text-ink-soft">3. O que o YouTube achou</legend>
          <Opcoes nome="tipo" valor={tipo} opcoes={TIPOS} mudar={setTipo} />
          <p className="mt-1 text-xs text-ink-soft">No YouTube: “Visual” é imagem, “Áudio” é som.</p>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-[0.8rem] font-bold text-ink-soft">4. O que aconteceu com o vídeo</legend>
          <Opcoes nome="efeito" valor={efeito} opcoes={EFEITOS} mudar={setEfeito} />
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[0.8rem] font-bold text-ink-soft">5. Trechos no seu vídeo</legend>
          {trechos.map((t, k) => (
            <div key={k} className="flex flex-wrap items-center gap-2">
              <input name={`ini_${k}`} value={t.ini} onChange={(e) => setTrechos((a) => a.map((x, j) => (j === k ? { ...x, ini: e.target.value } : x)))} placeholder="1:23" inputMode="numeric" aria-label={`Trecho ${k + 1}: começo`} className={cx(inputCls, "min-h-11 !w-24")} required />
              <span className="text-xs text-ink-soft">até</span>
              <input name={`fim_${k}`} value={t.fim} onChange={(e) => setTrechos((a) => a.map((x, j) => (j === k ? { ...x, fim: e.target.value } : x)))} placeholder="2:10" inputMode="numeric" aria-label={`Trecho ${k + 1}: fim`} className={cx(inputCls, "min-h-11 !w-24")} required />
              {trechos.length > 1 && (
                <button type="button" onClick={() => setTrechos((a) => a.filter((_, j) => j !== k))} className="min-h-11 px-2 text-xs font-semibold text-ink-soft underline hover:text-brand">tirar</button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => setTrechos((a) => [...a, { ini: "", fim: "" }])} className="min-h-11 self-start text-xs font-semibold text-brand underline dark:text-glow">+ outro trecho</button>
        </fieldset>
        <Button tone="primary" name="intent" value="reiv_add" disabled={busy || !tipo || !efeito} className="min-h-11 self-start">Adicionar e ver de onde veio</Button>
      </Form>
    </details>
  );
}

function Diagnostico({ rv }: { rv: Reivindicacao }) {
  const d = rv.diag;
  const c = d.candidatos[0];
  const outrosItens = d.candidatos.slice(1).filter((x) => x.fracao >= 0.1);
  return (
    <div className="flex flex-col gap-1 text-sm text-ink">
      {c ? (
        <p>
          Vem do trailer de <strong>{c.nome}</strong>
          {c.canal ? <> (canal {c.canal})</> : null}: {Math.round(c.fracao * 100)}% do trecho reivindicado.
          {c.youtubeId && (
            <>
              {" "}
              <a href={`https://youtu.be/${c.youtubeId}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-brand underline dark:text-glow">ver o trailer ↗</a>
            </>
          )}
        </p>
      ) : null}
      {outrosItens.length > 0 && <p className="text-xs text-ink-soft">Também pega: {outrosItens.map((x) => `${x.nome} (${Math.round(x.fracao * 100)}%)`).join(", ")}.</p>}
      {d.aparicoes.length > 1 && (
        <p className="text-xs text-ink-soft">Esse trailer aparece em: {d.aparicoes.map((a) => `${mmss(a.ini)}–${mmss(a.fim)} (${ONDE[a.onde] ?? a.onde})`).join(", ")}. A correção vale para todos.</p>
      )}
      {d.aviso && <p className="text-xs text-warn">{d.aviso}</p>}
    </div>
  );
}

/** Receita para o editor do YouTube Studio (corrigir sem subir de novo). */
function Receita({ rv }: { rv: Reivindicacao }) {
  if (!rv.diag.aparicoes.length) return null;
  const som = rv.tipo === "som";
  return (
    <details className="text-xs text-ink-soft">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold hover:text-brand dark:hover:text-glow">Corrigir no YouTube Studio, sem subir de novo</summary>
      <div className="flex flex-col gap-1 pb-2">
        <p>Em “Tomar providências” ou no Editor do Studio:</p>
        <ul className="list-disc pl-5">
          {rv.diag.aparicoes.map((a, k) => (
            <li key={k}>
              {som ? "Silenciar (ou remover a música) de" : "Cortar o segmento de"} {mmss(a.ini)} a {mmss(a.fim)} ({ONDE[a.onde] ?? a.onde})
            </li>
          ))}
        </ul>
        {!som && <p>Cortar tira também a narração desse trecho. Montar de novo fica melhor.</p>}
      </div>
    </details>
  );
}

function Cartao({ rv, busy, publicado }: { rv: Reivindicacao; busy: boolean; publicado: boolean }) {
  const [acao, setAcao] = useState<AcaoReiv>(rv.acao);
  const feita = !!rv.aplicadaEm;
  const selo = (txt: ReactNode, forte: boolean) => <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-bold", forte ? "bg-warn/15 text-warn" : "bg-sunken text-ink-soft")}>{txt}</span>;
  return (
    <li className="flex flex-col gap-3 border rounded-xl border-line p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap gap-1.5">
            {selo(rotuloTipo(rv.tipo), false)}
            {selo(rotuloEfeito(rv.efeito), rv.efeito !== "nenhum")}
            {feita && selo(`Corrigida em ${new Date(rv.aplicadaEm!).toLocaleDateString("pt-BR")}: ${ACOES[rv.acao].toLowerCase()}`, false)}
          </div>
          <p className="break-words text-sm font-semibold text-ink">{rv.nome}</p>
          <p className="text-xs text-ink-soft">Trecho{rv.trechos.length > 1 ? "s" : ""}: {rv.trechos.map((t) => `${mmss(t.ini)}–${mmss(t.fim)}`).join(", ")}</p>
        </div>
        <button name="intent" value={`reiv_del:${rv.id}`} disabled={busy} onClick={(e) => { if (!confirm("Tirar esta reivindicação da lista?")) e.preventDefault(); }} className="min-h-11 px-2 text-xs font-semibold text-ink-soft underline hover:text-brand">excluir</button>
      </div>
      <Diagnostico rv={rv} />
      {!feita && (
        <>
          {rv.itens.length > 0 && (
            <Field label="De qual item veio">
              <select name={`bloco_${rv.id}`} defaultValue={rv.bloco ?? ""} className={cx(inputCls, "min-h-11")}>
                <option value="">Não sei / nenhum item</option>
                {rv.itens.map((it, k) => (
                  <option key={k} value={k}>{k + 1}. {it.nome}</option>
                ))}
              </select>
            </Field>
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[0.8rem] font-bold text-ink-soft">O que fazer</legend>
            {OPCOES.map((a) => (
              <label key={a} className="flex min-h-11 cursor-pointer items-center gap-2 border rounded-xl border-line px-3 text-sm text-ink has-[:checked]:border-brand">
                <input type="radio" name={`acao_${rv.id}`} value={a} checked={acao === a} onChange={() => setAcao(a)} className="h-4 w-4 accent-brand" />
                <span>{ACOES[a]}{a === rv.diag.sugestao ? <span className="ml-1 text-xs font-bold text-brand dark:text-glow">(recomendado)</span> : null}</span>
              </label>
            ))}
            {(acao === "outro" || acao === "imagens") && (
              <>
                <input name={`link_${rv.id}`} defaultValue={rv.youtube ? `https://youtu.be/${rv.youtube}` : ""} inputMode="url" placeholder="Link de um vídeo do YouTube (opcional)" aria-label="Link de outro vídeo do YouTube (opcional)" className={cx(inputCls, "min-h-11")} />
                <p className="text-xs text-ink-soft">Sem link, a montagem procura sozinha outro trailer deste anime, de um vídeo e canal que nunca bloquearam. Cuidado: o YouTube reconhece as cenas, não quem subiu; o mesmo trailer em outro canal costuma ser bloqueado também.</p>
              </>
            )}
          </fieldset>
          {rv.efeito !== "nenhum" && rv.diag.candidatos.find((x) => x.bloco === rv.bloco)?.canal && (
            <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm text-ink">
              <input type="checkbox" name={`canal_${rv.id}`} className="mt-1 h-4 w-4 accent-brand" />
              <span>
                Evitar todos os vídeos do canal <strong>{rv.diag.candidatos.find((x) => x.bloco === rv.bloco)!.canal}</strong> nos próximos vídeos
                <span className="block text-xs text-ink-soft">Marque se esse canal costuma bloquear (como a Aniplex). Dá para desfazer em Vídeos → Configuração.</span>
              </span>
            </label>
          )}
          {publicado && <Receita rv={rv} />}
        </>
      )}
    </li>
  );
}

export function Reivindicacoes({ lista, temMapa, publicado, pronto, busy }: { lista: Reivindicacao[]; temMapa: boolean; publicado: boolean; pronto: boolean; busy: boolean }) {
  const pendentes = lista.filter((x) => !x.aplicadaEm);
  return (
    <section aria-labelledby="reivindicacoes" className="flex flex-col gap-3 border rounded-xl border-line bg-surface p-4">
      <div>
        <h2 id="reivindicacoes" className="font-display text-[1.1rem] font-bold">Reivindicações do YouTube</h2>
        <p className="mt-1 text-xs text-ink-soft">
          Recebeu um aviso de direitos autorais no YouTube Studio? Registre aqui. A ferramenta mostra de qual item veio e corrige no vídeo.
          {!temMapa && " Este vídeo não tem mapa de onde veio cada trecho; a ferramenta usa os capítulos, sem contar abertura e fechamento."}
        </p>
      </div>
      <Adicionar key={lista.length} busy={busy} aberto={!lista.length} />
      {lista.length > 0 && (
        <Form method="post" className="flex flex-col gap-3">
          <ul className="flex flex-col gap-3">
            {lista.map((rv) => (
              <Cartao key={rv.id} rv={rv} busy={busy} publicado={publicado} />
            ))}
          </ul>
          {pendentes.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                {!publicado && (
                  <Button
                    tone="primary"
                    name="intent"
                    value="reiv_corrigir"
                    disabled={busy}
                    onClick={(e) => {
                      if (pronto && !confirm("Corrigir e montar de novo? O MP4 e as miniaturas atuais são apagados e o vídeo volta para a fila.")) e.preventDefault();
                    }}
                    className="min-h-11"
                  >
                    Corrigir e montar de novo
                  </Button>
                )}
                <Button name="intent" value="reiv_salvar" disabled={busy} className="min-h-11">Só salvar as escolhas</Button>
              </div>
              <p className="text-xs text-ink-soft">
                {publicado
                  ? "O vídeo está marcado como publicado: use os cortes de cada cartão no YouTube Studio, ou desmarque “publicado” para montar uma versão corrigida."
                  : "Os vídeos bloqueados ficam guardados e não voltam nos próximos vídeos. As mudanças entram no roteiro e o vídeo é montado de novo; a voz não é regravada."}
              </p>
            </div>
          )}
        </Form>
      )}
    </section>
  );
}
