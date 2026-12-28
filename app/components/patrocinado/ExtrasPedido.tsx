// "Destaques" do link do cliente: no envio (dentro do formulário) e na compra posterior (tem o próprio formulário).
// ESPECÍFICO DO SITE (visual). Plano: docs/plano-extras-patrocinado.md.
import { useState } from "react";
import { Form, useNavigation } from "react-router";
import { BOTAO_MARCA_QUADRADO } from "~/components/base";
import { CAPA_MIN_DESTAQUE, EXTRAS } from "~/patrocinado/config";
import { formatarReais, quandoBR } from "~/patrocinado/precos";
import type { ExtraCodigo, ExtraPedido, Pacote } from "~/patrocinado/tipos";
import { precoNoMeio, type ConfigPaypal, type Meio } from "~/patrocinado/paypal";
import { EscolhaMeio } from "./MeioPagamento";
import { inputCls, Opcao } from "./form-ui";

export interface ItemCatalogo {
  codigo: ExtraCodigo;
  nome: string;
  descricao: string;
  opcoes: { id: string; rotulo: string; centavos: number }[];
  soNaoVitrine?: boolean;
}

interface Props {
  catalogo: ItemCatalogo[];
  /** Início estimado da vaga de cada destaque com período (ISO) e a hora do servidor. */
  vagas: Partial<Record<ExtraCodigo, string | null>>;
  agora: string;
  pacote: Pacote;
  capaLargura: number | null;
  modo: "envio" | "depois";
  jaTemBotao?: boolean;
  /** Só na compra posterior: PayPal disponível. */
  paypal?: ConfigPaypal | null;
  /** Controlado pelo formulário de envio; na compra posterior o componente guarda a própria seleção. */
  selecionados?: ExtraPedido[];
  onChange?: (e: ExtraPedido[]) => void;
}

/** Miniatura do lugar onde o destaque aparece: a página em cinza e o lugar dele na cor da marca. */
function Esquema({ codigo }: { codigo: ExtraCodigo }) {
  const b = (classes: string, marca = false) => <span className={`absolute rounded-[3px] ${marca ? "bg-brand" : "bg-line"} ${classes}`} />;
  const linhas = (
    <>
      {b("top-1.5 right-1 left-1 h-1")}
      {b("top-[15px] right-3 left-1 h-1")}
      {b("top-[24px] right-1 left-1 h-1")}
    </>
  );
  const desenho: Record<ExtraCodigo, React.ReactNode> = {
    home_principal: (
      <>
        {b("top-1 bottom-1 left-1 w-[42px]", true)}
        {b("top-1 right-1 h-[18px] w-[19px]")}
        {b("right-1 bottom-1 h-[18px] w-[19px]")}
      </>
    ),
    home_log: (
      <>
        {b("top-1 right-1 left-1 h-[18px]")}
        {b("bottom-1.5 left-1 h-3 w-3.5")}
        {b("bottom-1.5 left-[21px] h-3 w-3.5")}
        {b("bottom-1.5 left-[38px] h-3 w-3.5", true)}
        {b("bottom-1.5 left-[55px] h-3 w-3")}
      </>
    ),
    capa_lista: (
      <>
        {b("top-1 right-1 left-1 h-[24px]", true)}
        {b("bottom-[11px] right-1 left-1 h-1")}
        {b("bottom-1 right-5 left-1 h-1")}
      </>
    ),
    lateral: (
      <>
        {b("top-1 bottom-1 left-1 w-[40px]")}
        {b("top-1 right-1 size-[20px]", true)}
        {b("top-[28px] right-1 h-1.5 w-[20px]")}
      </>
    ),
    leia_tambem: (
      <>
        {linhas}
        {b("bottom-1 left-1 h-2.5 w-3.5")}
        {b("bottom-1 left-[21px] h-2.5 w-3.5")}
        {b("bottom-1 left-[38px] h-2.5 w-3.5")}
        {b("bottom-1 left-[55px] h-2.5 w-3", true)}
      </>
    ),
    botao: (
      <>
        {linhas}
        {b("right-1 bottom-1 left-1 h-2.5", true)}
      </>
    ),
  };
  return (
    <span aria-hidden className="relative block h-12 w-[72px] shrink-0 rounded-md border border-line bg-sunken">
      {desenho[codigo]}
    </span>
  );
}

function Lista({ catalogo, vagas, agora, pacote, capaLargura, modo, jaTemBotao, sel, set }: Props & { sel: ExtraPedido[]; set: (e: ExtraPedido[]) => void }) {
  const itens = catalogo.filter((c) => !(c.soNaoVitrine && pacote === "vitrine") && !(c.codigo === "botao" && jaTemBotao));
  const alternar = (c: ItemCatalogo, ligado: boolean) =>
    set(ligado ? [...sel, { codigo: c.codigo, opcao: c.opcoes[0].id, ...(c.codigo === "botao" ? { url: "", label: "" } : {}) }] : sel.filter((e) => e.codigo !== c.codigo));
  const mudar = (codigo: ExtraCodigo, parte: Partial<ExtraPedido>) => set(sel.map((e) => (e.codigo === codigo ? { ...e, ...parte } : e)));
  const quando = (codigo: ExtraCodigo) => {
    const v = vagas[codigo];
    if (!v || Date.parse(v) <= Date.parse(agora) + 60_000) return modo === "envio" ? "assim que a matéria entrar no ar" : "assim que o pagamento for confirmado";
    return `a partir de ${quandoBR(v)}`;
  };

  return (
    <ul className="flex flex-col gap-3">
      {itens.map((c) => {
        const atual = sel.find((e) => e.codigo === c.codigo);
        const capacidade = EXTRAS[c.codigo].capacidade;
        return (
          <li key={c.codigo} className={`flex flex-col gap-3 rounded-2xl border-2 p-4 transition-colors ${atual ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/40"}`}>
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
              <Esquema codigo={c.codigo} />
              <label className="flex min-w-0 flex-1 basis-40 cursor-pointer items-start gap-3">
                <input type="checkbox" checked={Boolean(atual)} onChange={(e) => alternar(c, e.target.checked)} className="mt-1 size-4 shrink-0 accent-[var(--brand)]" />
                <span className="flex flex-col">
                  <span className="text-sm font-semibold">{c.nome}</span>
                  <span className="text-xs text-ink-soft">{c.descricao}</span>
                </span>
              </label>
              <p className="ml-auto text-right">
                <span className="block text-[11px] text-ink-soft">{c.opcoes.length > 1 ? "a partir de" : "preço"}</span>
                <span className="font-display text-2xl font-bold tabular-nums">{formatarReais(Math.min(...c.opcoes.map((o) => o.centavos)))}</span>
              </p>
            </div>

            {atual && c.codigo !== "botao" && (
              <>
                <div role="radiogroup" aria-label={`Período: ${c.nome}`} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {c.opcoes.map((o) => (
                    <Opcao key={o.id} name={`extra_${c.codigo}`} value={o.id} checked={atual.opcao === o.id} onChange={() => mudar(c.codigo, { opcao: o.id })}>
                      <span className="text-xs font-semibold">{o.rotulo}</span>
                      <span className="text-base font-bold whitespace-nowrap tabular-nums sm:text-lg">{formatarReais(o.centavos)}</span>
                    </Opcao>
                  ))}
                </div>
                <p className="text-xs text-ink-soft">
                  Próxima vaga: {quando(c.codigo)}
                  {capacidade && capacidade > 1 ? ` · até ${capacidade} anunciantes dividem as exibições` : ""}
                </p>
                {EXTRAS[c.codigo].capaMin && modo === "envio" && (capaLargura ?? 0) < CAPA_MIN_DESTAQUE && (
                  <p className="text-xs font-semibold text-warn">A capa precisa ter pelo menos {EXTRAS[c.codigo].capaMin} px de largura para este destaque.</p>
                )}
              </>
            )}

            {atual && c.codigo === "botao" && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_220px]">
                <input name="botao_url" type="url" required placeholder="https://..." value={atual.url ?? ""} onChange={(e) => mudar("botao", { url: e.target.value })} className={inputCls} aria-label="Endereço do botão" />
                <input name="botao_label" required minLength={2} maxLength={30} placeholder="Comprar agora" value={atual.label ?? ""} onChange={(e) => mudar("botao", { label: e.target.value })} className={inputCls} aria-label="Texto do botão (até 30 caracteres)" />
              </div>
            )}

            {atual && <input type="hidden" name="extra" value={c.codigo} />}
            {atual && c.codigo === "botao" && <input type="hidden" name="extra_botao" value="sempre" />}
          </li>
        );
      })}
    </ul>
  );
}

const TEXTO = "Apareça mais por pouco tempo. Os espaços são poucos e sempre levam o selo Publicidade.";

/** No envio: só a lista, dentro do formulário principal. Na compra posterior: formulário próprio com o botão de pagar. */
export function ExtrasPedido(props: Props) {
  const [interno, setInterno] = useState<ExtraPedido[]>([]);
  const [meio, setMeio] = useState<Meio>("mp");
  const ocupado = useNavigation().state !== "idle";
  const sel = props.selecionados ?? interno;
  const set = props.onChange ?? setInterno;

  if (props.modo === "envio")
    return (
      <>
        <p className="text-sm text-ink-soft">{TEXTO}</p>
        <Lista {...props} sel={sel} set={set} />
      </>
    );

  const total = sel.reduce((s, e) => s + (props.catalogo.find((c) => c.codigo === e.codigo)?.opcoes.find((o) => o.id === e.opcao)?.centavos ?? 0), 0);
  return (
    <Form method="post" className="flex flex-col gap-3">
      <input type="hidden" name="intent" value="extras" />
      <p className="text-sm text-ink-soft">{TEXTO}</p>
      <Lista {...props} sel={sel} set={set} />
      <EscolhaMeio nome="meio" cfg={props.paypal ?? null} valor={meio} onChange={setMeio} />
      <button disabled={!sel.length || ocupado} className={`${BOTAO_MARCA_QUADRADO} min-h-14 w-full text-base`}>
        {ocupado ? "Abrindo o pagamento…" : `Pagar destaques: ${precoNoMeio(total, sel.length ? meio : "mp", props.paypal ?? null)}`}
      </button>
    </Form>
  );
}
