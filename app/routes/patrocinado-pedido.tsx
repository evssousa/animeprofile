// Link pessoal do cliente de matéria patrocinada (docs/plano-anuncie.md, Tela 3). Fora do menu e do sitemap, noindex,
// Disallow no robots.txt, sem contagem de visitas, sem GA e sem anúncios. Só formato "Matéria patrocinada" (sem extras).
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ImagePlus } from "lucide-react";
import { data, Form, Link, redirect, useFetcher, useNavigation } from "react-router";
import type { Route } from "./+types/patrocinado-pedido";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO, BotaoMarca, Cartao, Eyebrow, Pilula } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { Faixa, Grupo, inputCls, Opcao, rotulo } from "~/components/patrocinado/form-ui";
import { CONTEINER, PAGINA_SEM_TOPO } from "~/lib/layout";
import { apagarImagem, guardarImagem, urlCliente } from "~/patrocinado/arquivos.server";
import { confirmarAbertura } from "~/patrocinado/autoatendimento.server";
import { avisarCliente, avisarDono } from "~/patrocinado/avisos.server";
import { blocosParaHtml } from "~/patrocinado/blocos";
import { validarEnvio, ERRO_TEXTO_LONGO, MAX_CARACTERES_TEXTO } from "~/patrocinado/checagem";
import {
  DURACOES,
  EDITORIAS,
  FRASE_FATURA,
  MAX_ENVIO_BYTES,
  MOTIVOS_AJUSTE,
  MOTIVOS_RECUSA,
  PACOTES,
  PACOTES_A_VENDA,
  RESPOSTA_DIAS_UTEIS,
  ROTA_INICIO,
  ROTA_TERMOS,
  SECAO_DESTINO,
  SITE_NOME,
} from "~/patrocinado/config";
import { idDaImagem, marcaImagem, textoParaBlocos, tirarMarca } from "~/patrocinado/formato";
import { adicionarImagem, pedidoPorToken, removerImagem, salvarEnvio } from "~/patrocinado/pedidos.server";
import { contarPalavras, diaBR, formatarReais, precoCentavos, quandoBR } from "~/patrocinado/precos";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { iniciarProrrogacao, podeProrrogar } from "~/patrocinado/prorrogacao.server";
import { conciliar, conciliarPagamentosAvulsos } from "~/patrocinado/publicar.server";
import type { Duracao, ImagemPedido, LinkPedido, Pacote, Status } from "~/patrocinado/tipos";
import { hasDatabase, query } from "~/server/db.server";
import { sameOrigin } from "~/server/http.server";

const NOINDEX = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "private, no-store" };

export const meta = () => [{ title: `Seu pedido de publicidade | ${SITE_NOME}` }, { name: "robots", content: "noindex, nofollow" }];

export function headers({ loaderHeaders, actionHeaders }: Route.HeadersArgs) {
  // Junta os dois: no GET o actionHeaders vem vazio e não pode apagar o Cache-Control/X-Robots-Tag do loader.
  const h = new Headers(loaderHeaders);
  actionHeaders?.forEach((v, k) => h.set(k, v));
  return h;
}

async function carregar(token: string) {
  const p = hasDatabase() ? await pedidoPorToken(token) : null;
  if (!p) throw data(null, { status: 404, headers: NOINDEX });
  return p;
}

export async function loader({ request, params }: Route.LoaderArgs) {
  let p = await carregar(params.token);
  // Pedido feito pelo site: abrir o link confirma o e-mail e avisa o dono.
  if (p.origin === "site" && !p.emailConfirmedAt && ["aguardando_envio", "ajuste"].includes(p.status)) {
    await confirmarAbertura(p).catch((e) => console.error("[patrocinado] confirmar abertura:", e));
    p = await carregar(params.token);
  }
  // Volta do Mercado Pago (o link de retorno chega com parâmetros): confere a order na hora para já mostrar "confirmado".
  const voltou = new URL(request.url).search.length > 1;
  if (voltou && p.status === "aguardando_pagamento") {
    await conciliar(p.id).catch((e) => console.error("[patrocinado] volta do checkout:", e));
    p = await carregar(params.token);
  } else if (voltou && (p.status === "no_ar" || p.status === "encerrado")) {
    await conciliarPagamentosAvulsos(p.id).catch((e) => console.error("[patrocinado] volta da prorrogação:", e));
    p = await carregar(params.token);
  }
  let urlMateria: string | null = null;
  if (p.postId && p.status === "no_ar") {
    const [post] = await query<{ post_type: string; slug: string }>("SELECT post_type, slug FROM posts WHERE id = ?", [p.postId]);
    if (post) urlMateria = `/${post.post_type === "article" ? "artigos" : "noticias"}/${post.slug}`;
  }
  // Só o que o cliente pode ver (nunca a checagem, a observação interna ou o nome do contato).
  return data(
    {
      id: p.id,
      status: p.status,
      origin: p.origin,
      naoAberto: p.status === "cancelado" && p.origin === "site" && !p.emailConfirmedAt,
      email: p.contactEmail,
      advertiser: p.advertiser ?? "",
      pacote: p.package,
      secao: p.section,
      duracao: p.duration,
      publishAt: p.publishAt,
      titulo: p.title ?? "",
      texto: p.bodyText ?? "",
      videoUrl: p.videoUrl ?? "",
      links: p.links,
      imagens: p.images.map((i) => ({ ...i, src: urlCliente(p.token, i.file) })),
      linkExpiresAt: p.linkExpiresAt,
      submittedAt: p.submittedAt,
      motivos: p.decisionReasons.map((c) => [...MOTIVOS_AJUSTE, ...MOTIVOS_RECUSA].find((m) => m.code === c)?.text).filter(Boolean) as string[],
      nota: p.decisionNote,
      preco: p.priceCents,
      pagarUrl: p.status === "aguardando_pagamento" ? p.mpInitPoint : null,
      pagarAte: p.mpPrefExpiresAt,
      liveUntil: p.liveUntil,
      closedAt: p.closedAt,
      urlMateria,
      precos: await carregarPrecos(),
      podeProrrogar: await podeProrrogar(p),
    },
    { headers: NOINDEX },
  );
}

/** "2026-12-02T10:00" (horário de Brasília) → Date. */
const horarioBR = (v: string) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? new Date(`${v}:00-03:00`) : null);
/** Date → valor de <input type="datetime-local"> no horário de Brasília. */
const paraCampo = (ms: number) => new Date(ms - 3 * 3600_000).toISOString().slice(0, 16);

const resposta = (erros: string[], status = 200, extra: { erroImagem?: string } = {}) => data({ erros, ...extra }, { status, headers: NOINDEX });

export async function action({ request, params }: Route.ActionArgs) {
  if (!sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_ENVIO_BYTES) return resposta(["O envio passou de 20 MB. Diminua as imagens e tente de novo."], 413);
  const p = await carregar(params.token);
  const f = await request.formData();
  const str = (k: string) => String(f.get(k) ?? "").trim();

  // Prorrogação (matéria no ar perto de vencer, ou vencida há pouco): cria a cobrança e manda para o checkout.
  if (str("intent") === "prorrogar") {
    const opcao = str("opcao") as Duracao;
    if (!Object.hasOwn(DURACOES, opcao)) return resposta(["Opção de prorrogação inválida."], 400);
    const r = await iniciarProrrogacao(p, opcao, await carregarPrecos());
    if ("erro" in r) return resposta([r.erro], 400);
    return redirect(r.url);
  }

  if (!["aguardando_envio", "ajuste"].includes(p.status) || Date.parse(p.linkExpiresAt) < Date.now())
    return resposta(["Este pedido não aceita mais envios. Recarregue a página."], 400);

  // Imagens enviadas na hora (fetcher): adicionar ou remover, sem mexer no resto do pedido.
  if (str("intent") === "imagem") {
    const file = f.get("imagem");
    if (!(file && typeof file === "object" && file.size > 0)) return resposta([], 200, { erroImagem: "Escolha uma imagem." });
    const r = await guardarImagem(p.id, file);
    if ("erro" in r) return resposta([], 200, { erroImagem: r.erro });
    const erro = await adicionarImagem(p, { ...r, credit: "" });
    if (erro) await apagarImagem(p.id, r.file);
    return resposta([], 200, { erroImagem: erro ?? undefined });
  }
  if (str("intent") === "remover") return resposta([], 200, { erroImagem: (await removerImagem(p, str("file"))) ?? undefined });

  const pedido = str("pacote") as Pacote;
  const pacote: Pacote = PACOTES_A_VENDA.includes(pedido) ? pedido : "pequena";
  const duracao = (Object.hasOwn(DURACOES, str("duracao")) ? str("duracao") : "6m") as Duracao;
  const secao = EDITORIAS.some((e) => e.slug === str("secao")) ? str("secao") : SECAO_DESTINO;
  const advertiser = str("advertiser").slice(0, 80);
  // Pedido do site: o e-mail foi confirmado ao abrir o link; trocar aqui furaria a confirmação.
  const email = p.origin === "site" ? p.contactEmail : str("email").slice(0, 190);
  const videoUrl = str("video").slice(0, 300);
  const titulo = str("titulo").replace(/\s+/g, " ");
  const texto = str("texto").replace(/\r/g, "");
  if (texto.length > MAX_CARACTERES_TEXTO) return resposta([ERRO_TEXTO_LONGO], 400);
  const rotulos = f.getAll("link_label").map((v) => String(v).trim().slice(0, 60));
  const links: LinkPedido[] = f
    .getAll("link_url")
    .map((v, i) => ({ url: String(v).trim(), label: rotulos[i] ?? "" }))
    .filter((l) => l.url);
  const publishAt = str("quando") === "data" ? horarioBR(str("data")) : null;

  const erros: string[] = [];
  if (pedido !== pacote) erros.push("Escolha um dos pacotes disponíveis.");
  if (advertiser.length < 2) erros.push("Informe o nome da marca, produto ou pessoa (aparece no selo).");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erros.push("Informe um e-mail válido para os avisos.");
  if (str("quando") === "data") {
    const min = Date.now() + 12 * 3600_000;
    if (!publishAt || publishAt.getTime() < min || publishAt.getTime() > Date.now() + 60 * 86400_000) erros.push("Escolha uma data de publicação entre amanhã e 60 dias.");
  }
  if (str("direitos") !== "1") erros.push("Confirme que você tem direito de usar as imagens.");
  if (str("termos") !== "1") erros.push("Aceite as regras do conteúdo patrocinado.");

  // Imagens: as que estão no pedido (enviadas na hora), com a capa escolhida em primeiro.
  const capa = str("capa");
  const imagens: ImagemPedido[] = [...p.images]
    .sort((a, b) => Number(b.file === capa) - Number(a.file === capa))
    .map((i) => ({ ...i, credit: str(`credito_${i.file}`).slice(0, 120) }));
  erros.push(...validarEnvio({ pacote, titulo, texto, links, imagens: imagens.length, ficha: null, videoUrl, extras: [], capaLargura: imagens[0]?.w ?? null }));
  if (erros.length) return resposta(erros, 400);

  const ok = await salvarEnvio(p, { advertiser, contactEmail: email, pacote, duracao, secao, publishAt, titulo, texto, links, game: null, videoUrl: videoUrl || null, extras: [], imagens, rightsOk: true });
  if (!ok) return resposta(["Não foi possível salvar. Recarregue a página e tente de novo."], 400);
  void avisarCliente(p.id);
  void avisarDono(p.id);
  return resposta([]);
}

// ───────────── Tela ─────────────

type D = Route.ComponentProps["loaderData"];

const ETAPAS = ["Envio", "Análise", "Pagamento", "No ar"];
const ETAPA_DE: Partial<Record<Status, number>> = { aguardando_envio: 0, ajuste: 0, em_analise: 1, aguardando_pagamento: 2, pago: 3, no_ar: 3 };

const link = "font-semibold text-brand underline underline-offset-4 dark:text-glow";

export default function PedidoPatrocinado({ loaderData: d, actionData }: Route.ComponentProps) {
  const formulario = d.status === "aguardando_envio" || d.status === "ajuste";
  const etapa = ETAPA_DE[d.status] ?? -1;

  return (
    <div className={PAGINA_SEM_TOPO}>
      <PageHeader
        label={`Pedido de publicidade · #${d.id}`}
        title="Sua matéria no"
        destaque={SITE_NOME}
        intro="Envie o texto, as imagens e os links. A gente revisa e, se aprovar, você paga e a matéria entra no ar marcada como publicidade."
      >
        {formulario && (
          <p className="mt-3 text-xs font-bold tracking-wider text-ink-soft uppercase">Link pessoal · válido até {quandoBR(d.linkExpiresAt)} · não compartilhe</p>
        )}
      </PageHeader>

      <div className={`${CONTEINER} flex flex-col gap-8 pb-16`}>
        {etapa >= 0 && (
          <ol className="grid grid-cols-4 gap-2" aria-label="Etapas do pedido">
            {ETAPAS.map((e, i) => {
              const feito = i < etapa || (i === 3 && d.status === "no_ar");
              const atual = i === etapa && !feito;
              return (
                <li
                  key={e}
                  aria-current={atual ? "step" : undefined}
                  className={`rounded-full px-1 py-2 text-center text-[11px] font-bold tracking-wide uppercase sm:tracking-wider ${
                    feito ? "bg-gradient-brand" : atual ? "border-2 border-brand text-brand dark:text-glow" : "border border-line text-ink-soft"
                  }`}
                >
                  {feito ? "✓ " : ""}
                  {i === 0 && d.status === "ajuste" ? "Ajuste" : e}
                </li>
              );
            })}
          </ol>
        )}

        {formulario ? <Formulario d={d} erros={actionData?.erros ?? []} /> : <Situacao d={d} erros={actionData?.erros ?? []} />}

        <Perguntas />
      </div>
    </div>
  );
}

function Linha({ termo, children }: { termo: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-ink-soft">{termo}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </>
  );
}

function Dados({ pacote, duracao, secao, quando }: { pacote: Pacote; duracao: Duracao; secao: string | null; quando: string }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <Linha termo="Pacote">{PACOTES[pacote].nome}</Linha>
      <Linha termo="Tempo no ar">{DURACOES[duracao].nome}</Linha>
      <Linha termo="Editoria">{EDITORIAS.find((e) => e.slug === (secao ?? SECAO_DESTINO))?.nome}</Linha>
      <Linha termo="Publicação">{quando}</Linha>
    </dl>
  );
}

/** Resumo do que já foi enviado (fora do formulário). */
function Enviado({ d }: { d: D }) {
  if (!d.pacote || !d.duracao) return null;
  return (
    <div className="flex flex-col gap-2 border-t border-dashed border-line pt-4">
      <Dados pacote={d.pacote} duracao={d.duracao} secao={d.secao} quando={d.publishAt ? quandoBR(d.publishAt) : "Assim que pagar"} />
      <p className="flex justify-between text-sm">
        <span className="text-ink-soft">Total</span>
        <strong className="tabular-nums">{formatarReais(d.preco ?? precoCentavos(d.pacote, d.duracao, d.precos))}</strong>
      </p>
    </div>
  );
}

function Situacao({ d, erros }: { d: D; erros: string[] }) {
  if (d.status === "em_analise")
    return (
      <Cartao className="flex max-w-[720px] flex-col gap-4">
        <Eyebrow>Recebido em {quandoBR(d.submittedAt)}</Eyebrow>
        <p>Vamos revisar em até {RESPOSTA_DIAS_UTEIS} dias úteis. Você recebe a resposta por e-mail e pode acompanhar por este link.</p>
        <Enviado d={d} />
      </Cartao>
    );
  if (d.status === "aguardando_pagamento")
    return (
      <Cartao className="flex max-w-[720px] flex-col gap-4 !border-brand">
        <Eyebrow>Aprovado</Eyebrow>
        <p className="font-display text-6xl font-bold tabular-nums">{formatarReais(d.preco ?? 0)}</p>
        {d.pagarUrl ? (
          <a href={d.pagarUrl} className={`${BOTAO_MARCA_QUADRADO} min-h-14 w-full text-base`}>
            Pagar com Pix ou cartão
          </a>
        ) : (
          <p className="text-sm text-warn">O pagamento está sendo preparado. Recarregue a página em alguns minutos.</p>
        )}
        <p className="text-sm text-ink-soft">
          Pagamento seguro pelo Mercado Pago. O cartão não passa pelo nosso site.{d.pagarAte ? ` Este pagamento vale até ${quandoBR(d.pagarAte)}.` : ""}
        </p>
        <p className="text-sm text-ink-soft">{FRASE_FATURA}</p>
        <Enviado d={d} />
      </Cartao>
    );
  if (d.status === "pago")
    return (
      <Faixa tom="ok" titulo="Pagamento confirmado">
        <p>{d.publishAt ? `A matéria será publicada em ${quandoBR(d.publishAt)}.` : "A matéria entra no ar em instantes."}</p>
        <p className="text-sm text-ink-soft">{FRASE_FATURA}</p>
      </Faixa>
    );
  if (d.status === "no_ar")
    return (
      <Faixa tom="ok" titulo="No ar">
        {d.urlMateria && (
          <p>
            <Link to={d.urlMateria} className={link}>
              Ver a matéria
            </Link>
          </p>
        )}
        <p>{d.liveUntil ? `Fica no ar até ${diaBR(d.liveUntil)}.` : "Permanente."}</p>
        {d.podeProrrogar && <Prorrogar d={d} erros={erros} />}
      </Faixa>
    );
  if (d.status === "encerrado")
    return (
      <Faixa tom="aviso" titulo="Encerrado">
        <p>Esta publicação terminou em {diaBR(d.closedAt)}.</p>
        {d.podeProrrogar && <Prorrogar d={d} erros={erros} />}
      </Faixa>
    );
  if (d.status === "recusado")
    return (
      <Faixa tom="aviso" titulo="Não aprovado">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {d.motivos.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        {d.nota && <p>{d.nota}</p>}
        <p>Nada foi cobrado.</p>
      </Faixa>
    );
  if (d.status === "expirado")
    return (
      <Faixa tom="aviso" titulo="Link expirado">
        <p>Este link expirou. Responda o e-mail para pedir outro.</p>
      </Faixa>
    );
  return (
    <Faixa tom="aviso" titulo={d.naoAberto ? "Link cancelado" : "Cancelado"}>
      {d.naoAberto ? (
        <p>
          Este link não foi aberto em 48 horas e foi cancelado.{" "}
          <Link to={ROTA_INICIO} className={link}>
            Peça outro
          </Link>
          .
        </p>
      ) : (
        <p>Este pedido foi cancelado.</p>
      )}
    </Faixa>
  );
}

/** Opções de prorrogação (cada uma leva ao checkout do Mercado Pago). */
function Prorrogar({ d, erros }: { d: D; erros: string[] }) {
  const ocupado = useNavigation().state !== "idle";
  const opcoes: [Duracao, string][] = [
    ["6m", "+6 meses"],
    ["12m", "+12 meses"],
    ["perm", "Permanente"],
  ];
  return (
    <div className="mt-2 flex flex-col gap-3 border-t border-line pt-4">
      <h3 className="font-display text-lg font-bold">{d.status === "encerrado" ? "Voltar ao ar" : "Prorrogar"}</h3>
      <p className="text-sm text-ink-soft">
        {d.status === "encerrado"
          ? "A matéria volta ao ar no mesmo endereço assim que o pagamento for confirmado."
          : "O tempo novo é somado ao prazo atual. Pix ou cartão, pelo Mercado Pago."}
      </p>
      {erros.map((e) => (
        <p key={e} role="alert" className="text-sm font-semibold text-warn">
          {e}
        </p>
      ))}
      <div className="grid gap-2 sm:grid-cols-3">
        {opcoes.map(([k, nome]) => (
          <Form key={k} method="post">
            <input type="hidden" name="intent" value="prorrogar" />
            <input type="hidden" name="opcao" value={k} />
            <button disabled={ocupado} className={`${BOTAO_SECUNDARIO} w-full flex-col !gap-0`}>
              <span className="text-xs text-ink-soft">{nome}</span>
              <span className="font-display text-2xl tabular-nums">{formatarReais(d.precos.prorrogacao[k])}</span>
            </button>
          </Form>
        ))}
      </div>
      <p className="text-xs text-ink-soft">{FRASE_FATURA}</p>
    </div>
  );
}

const FERRAMENTAS: { rotulo: string; titulo: string; envolve?: string; prefixo?: string; exemplo: string }[] = [
  { rotulo: "Negrito", titulo: "**texto**", envolve: "**", exemplo: "negrito" },
  { rotulo: "Itálico", titulo: "*texto*", envolve: "*", exemplo: "itálico" },
  { rotulo: "Intertítulo", titulo: "## no começo da linha", prefixo: "## ", exemplo: "Intertítulo" },
  { rotulo: "Lista", titulo: "- no começo da linha", prefixo: "- ", exemplo: "item" },
  { rotulo: "Citação", titulo: "> no começo da linha", prefixo: "> ", exemplo: "citação" },
];

const botaoPequeno = "min-h-9 rounded-lg border border-line bg-surface px-3 text-xs font-semibold transition-colors hover:border-brand/50 disabled:opacity-50";

function Formulario({ d, erros }: { d: D; erros: string[] }) {
  const enviando = useNavigation().state !== "idle";
  const [pacote, setPacote] = useState<Pacote>(d.pacote && PACOTES_A_VENDA.includes(d.pacote) ? d.pacote : "pequena");
  const [duracao, setDuracao] = useState<Duracao>(d.duracao ?? "6m");
  const [secao, setSecao] = useState(d.secao ?? SECAO_DESTINO);
  const [quando, setQuando] = useState(d.publishAt ? "data" : "pagar");
  const [titulo, setTitulo] = useState(d.titulo);
  const [texto, setTexto] = useState(d.texto);
  const [previa, setPrevia] = useState(false);
  const [links, setLinks] = useState<LinkPedido[]>(d.links.length ? d.links : [{ url: "", label: "" }]);
  const [fila, setFila] = useState<File[]>([]);
  const [capa, setCapa] = useState<string | null>(d.imagens[0]?.file ?? null);
  // Limites da data só depois de montar: no servidor e no navegador o "agora" é diferente.
  const [limites, setLimites] = useState<{ min?: string; max?: string }>({});
  const areaTexto = useRef<HTMLTextAreaElement>(null);
  const caixaErros = useRef<HTMLDivElement>(null);
  const envioImg = useFetcher<typeof action>();
  const remocao = useFetcher<typeof action>();

  const p = PACOTES[pacote];
  const palavras = contarPalavras(texto);
  const palavrasOk = palavras >= p.minPalavras && palavras <= p.maxPalavras;
  const total = precoCentavos(pacote, duracao, d.precos);
  // Imagens já enviadas, com a capa escolhida em primeiro: a mesma ordem do servidor.
  const capaAtual = d.imagens.some((i) => i.file === capa) ? capa : (d.imagens[0]?.file ?? null);
  const imagens = [...d.imagens].sort((a, b) => Number(b.file === capaAtual) - Number(a.file === capaAtual));
  const enviandoImg = fila.length + (envioImg.state !== "idle" ? 1 : 0);
  const erroImg = envioImg.data?.erroImagem ?? remocao.data?.erroImagem;
  const htmlPrevia = previa
    ? blocosParaHtml(
        textoParaBlocos(texto, imagens.map((i) => idDaImagem(i.file)), (id) => {
          const i = imagens.find((x) => idDaImagem(x.file) === id);
          return i ? { type: "img", src: i.src, alt: "" } : null;
        }),
      )
    : "";

  // Envia as imagens escolhidas uma por vez.
  useEffect(() => {
    if (envioImg.state !== "idle" || !fila.length) return;
    const fd = new FormData();
    fd.set("intent", "imagem");
    fd.set("imagem", fila[0]);
    envioImg.submit(fd, { method: "post", encType: "multipart/form-data" });
    setFila((f) => f.slice(1));
  }, [envioImg.state, fila]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLimites({ min: paraCampo(Date.now() + 86400_000), max: paraCampo(Date.now() + 60 * 86400_000) });
  }, []);

  useEffect(() => {
    if (erros.length) caixaErros.current?.focus();
  }, [erros]);

  /** Envolve a seleção com as marcas, ou começa um bloco novo na posição do cursor. */
  function aplicar(f: { envolve?: string; prefixo?: string; bloco?: string; exemplo?: string }) {
    const el = areaTexto.current;
    if (!el) return;
    setPrevia(false);
    const ini = el.selectionStart ?? texto.length;
    const fim = el.selectionEnd ?? ini;
    const sel = texto.slice(ini, fim) || f.exemplo || "texto";
    let novo: string;
    let cursor: number;
    if (f.envolve) {
      novo = texto.slice(0, ini) + f.envolve + sel + f.envolve + texto.slice(fim);
      cursor = ini + sel.length + f.envolve.length * 2;
    } else {
      const miolo = f.bloco ?? sel.split("\n").map((l) => f.prefixo + l.replace(/^(#{1,3}|>|-)\s+/, "")).join("\n");
      const antes = texto.slice(0, ini).replace(/\s*$/, "");
      const depois = texto.slice(fim).replace(/^\s*/, "");
      novo = (antes ? `${antes}\n\n` : "") + miolo + (depois ? `\n\n${depois}` : "");
      cursor = (antes ? antes.length + 2 : 0) + miolo.length;
    }
    setTexto(novo);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursor, cursor);
    });
  }

  function remover(file: string) {
    remocao.submit({ intent: "remover", file }, { method: "post" });
    setTexto((t) => tirarMarca(t, file));
  }

  return (
    <Form method="post" encType="multipart/form-data" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        {d.status === "ajuste" && (
          <Faixa tom="aviso" titulo="Precisamos de um ajuste">
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {d.motivos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            {d.nota && <p>{d.nota}</p>}
            <p className="text-sm text-ink-soft">Corrija abaixo e envie de novo.</p>
          </Faixa>
        )}
        {erros.length > 0 && (
          <div ref={caixaErros} tabIndex={-1} role="alert" className="rounded-2xl border border-warn/40 bg-warn-soft p-4 focus:outline-none">
            <p className="text-xs font-bold tracking-wider text-warn uppercase">Confira os campos</p>
            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
              {erros.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        <Grupo n={1} titulo="Quem anuncia">
          <label className="flex flex-col gap-1.5">
            <span className={rotulo}>Nome da marca, produto ou pessoa (aparece no selo)</span>
            <input name="advertiser" required minLength={2} maxLength={80} defaultValue={d.advertiser} className={inputCls} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={rotulo}>E-mail para avisos</span>
            {d.origin === "site" ? (
              <>
                <input name="email" type="email" value={d.email} readOnly className={`${inputCls} text-ink-soft`} />
                <span className="text-xs text-ink-soft">Confirmado ao abrir este link.</span>
              </>
            ) : (
              <input name="email" type="email" required defaultValue={d.email} className={inputCls} />
            )}
          </label>
        </Grupo>

        <Grupo n={2} titulo="O pacote">
          <div role="radiogroup" aria-label="Pacote" className="grid gap-3 sm:grid-cols-2">
            {PACOTES_A_VENDA.map((k) => (
              <Opcao key={k} name="pacote" value={k} checked={pacote === k} onChange={() => setPacote(k)}>
                <span className="text-sm font-semibold">{PACOTES[k].nome}</span>
                <span className="font-display text-3xl font-bold tabular-nums">{formatarReais(d.precos.pacotes[k])}</span>
                <ul className="text-xs text-ink-soft">
                  <li>
                    {PACOTES[k].minPalavras} a {PACOTES[k].maxPalavras.toLocaleString("pt-BR")} palavras
                  </li>
                  <li>{PACOTES[k].maxImagens === 1 ? "1 imagem" : `até ${PACOTES[k].maxImagens} imagens`}</li>
                  <li>{PACOTES[k].maxLinks === 1 ? "1 link" : `até ${PACOTES[k].maxLinks} links`}</li>
                </ul>
              </Opcao>
            ))}
          </div>
          <span className={rotulo}>Tempo no ar</span>
          <div role="radiogroup" aria-label="Tempo no ar" className="grid grid-cols-3 gap-2">
            {(Object.keys(DURACOES) as Duracao[]).map((k) => (
              <Opcao key={k} name="duracao" value={k} checked={duracao === k} onChange={() => setDuracao(k)}>
                <span className="text-xs font-semibold">{DURACOES[k].nome}</span>
                <span className="text-sm font-bold tabular-nums">{d.precos.duracoes[k] ? `+ ${formatarReais(d.precos.duracoes[k])}` : "Incluído"}</span>
              </Opcao>
            ))}
          </div>
          <span className={rotulo}>Editoria (onde a matéria aparece)</span>
          <div role="radiogroup" aria-label="Editoria" className="grid gap-2 sm:grid-cols-2">
            {EDITORIAS.map((e) => (
              <Opcao key={e.slug} name="secao" value={e.slug} checked={secao === e.slug} onChange={() => setSecao(e.slug)}>
                <span className="text-sm font-semibold">{e.nome}</span>
                <span className="text-xs text-ink-soft">{e.dica}</span>
              </Opcao>
            ))}
          </div>
        </Grupo>

        <Grupo n={3} titulo="Imagens">
          <p className="text-sm text-ink-soft">
            As imagens sobem na hora. Escolha a capa e, se quiser, coloque as outras no meio do texto. Dá para remover e trocar antes de enviar.
          </p>
          <input type="hidden" name="capa" value={capaAtual ?? ""} />
          {imagens.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {imagens.map((img, i) => (
                <li key={img.file} className={`flex min-w-0 flex-col gap-2 rounded-2xl border-2 p-2 ${img.file === capaAtual ? "border-brand" : "border-line"}`}>
                  <div className="relative">
                    <img src={img.src} alt="" className="aspect-video w-full rounded-xl object-cover" />
                    {img.file === capaAtual && <Pilula className="absolute top-2 left-2">Capa</Pilula>}
                  </div>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
                    <input type="radio" name="capa_escolha" checked={img.file === capaAtual} onChange={() => setCapa(img.file)} className="size-4 accent-[var(--brand)]" />
                    Usar como capa
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {i > 0 && (
                      <button type="button" onClick={() => aplicar({ bloco: marcaImagem(img.file) })} className={botaoPequeno}>
                        Colocar no texto
                      </button>
                    )}
                    <button type="button" onClick={() => remover(img.file)} disabled={remocao.state !== "idle"} className={`${botaoPequeno} text-warn`}>
                      Remover
                    </button>
                  </div>
                  <input name={`credito_${img.file}`} defaultValue={img.credit} maxLength={120} placeholder="Crédito (ex.: Divulgação)" aria-label={`Crédito da imagem ${i + 1}`} className={inputCls} />
                </li>
              ))}
            </ul>
          )}
          <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-paper p-6 text-center transition-colors hover:border-brand/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-link/60">
            <ImagePlus className="size-6 text-ink-soft" aria-hidden />
            <span className="font-semibold">{enviandoImg ? `Enviando ${enviandoImg}…` : "Escolher imagens"}</span>
            <span className="text-xs text-ink-soft">JPG, PNG ou WebP · até 5 MB cada · a 1ª vira a capa</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                // Copiar antes de limpar o campo: a lista de e.target.files esvazia junto e o setFila roda depois.
                const escolhidas = Array.from(e.target.files ?? []);
                e.target.value = "";
                setFila((f) => [...f, ...escolhidas]);
              }}
            />
          </label>
          {erroImg && (
            <p role="alert" className="text-sm font-semibold text-warn">
              {erroImg}
            </p>
          )}
          <p className={`text-xs ${imagens.length >= p.minImagens && imagens.length <= p.maxImagens ? "text-ink-soft" : "font-semibold text-warn"}`}>
            {imagens.length} de {p.maxImagens} neste pacote (a capa conta)
            {imagens.length > p.maxImagens ? ". Remova alguma ou escolha a matéria maior." : imagens.length < p.minImagens ? ". Envie pelo menos a capa." : "."}
          </p>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="direitos" value="1" required className="mt-1 size-4 accent-[var(--brand)]" />
            Tenho direito de usar estas imagens.
          </label>
        </Grupo>

        <Grupo n={4} titulo="A matéria">
          <label className="flex flex-col gap-1.5">
            <span className="flex justify-between gap-3">
              <span className={rotulo}>Título</span>
              <span className="text-xs text-ink-soft tabular-nums">{titulo.length} / 90</span>
            </span>
            <input name="titulo" required minLength={10} maxLength={90} value={titulo} onChange={(e) => setTitulo(e.target.value)} className={inputCls} />
          </label>
          <div className="flex flex-col gap-2">
            <span className="flex flex-wrap justify-between gap-2">
              <label htmlFor="texto-materia" className={rotulo}>
                Texto
              </label>
              <span className={`text-xs font-bold tabular-nums ${palavrasOk ? "text-ok" : "text-warn"}`} aria-live="polite">
                {palavras} de {p.maxPalavras} palavras
                {palavras < p.minPalavras ? ` · abaixo do mínimo (${p.minPalavras})` : palavras > p.maxPalavras ? " · acima do limite" : ""}
              </span>
            </span>
            <div role="toolbar" aria-label="Formatação" className="flex flex-wrap gap-1.5">
              {FERRAMENTAS.map((f) => (
                <button key={f.rotulo} type="button" title={f.titulo} onClick={() => aplicar(f)} className={botaoPequeno}>
                  {f.rotulo}
                </button>
              ))}
              <button type="button" aria-pressed={previa} onClick={() => setPrevia((v) => !v)} className={`${botaoPequeno} ml-auto !border-brand text-brand dark:text-glow`}>
                {previa ? "Voltar a editar" : "Ver como fica"}
              </button>
            </div>
            <textarea
              id="texto-materia"
              ref={areaTexto}
              name="texto"
              rows={16}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              className={`${inputCls} leading-relaxed ${previa ? "hidden" : ""}`}
            />
            {previa && (
              <div className="rounded-xl border border-line bg-paper p-4 sm:p-6">
                {imagens[0] && <img src={imagens[0].src} alt="" className="mb-4 aspect-video w-full rounded-xl object-cover" />}
                <h2 className="mb-4 font-display text-2xl font-bold">{titulo || "Título da matéria"}</h2>
                {/* blocosParaHtml escapa tudo o que o cliente escreveu. */}
                <div className="prose-ap max-w-none" dangerouslySetInnerHTML={{ __html: htmlPrevia }} />
              </div>
            )}
            <span className="text-xs text-ink-soft">
              Separe os parágrafos com uma linha em branco. Os links entram pelo campo “Links”. Não cole HTML.
            </span>
          </div>
        </Grupo>

        <Grupo n={5} titulo="Links e vídeo">
          {links.map((l, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_220px]">
              <input
                name="link_url"
                type="url"
                placeholder="https://..."
                value={l.url}
                onChange={(e) => setLinks((ls) => ls.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                className={inputCls}
                aria-label={`Endereço do link ${i + 1}`}
              />
              <input
                name="link_label"
                maxLength={60}
                placeholder="Texto do link"
                value={l.label}
                onChange={(e) => setLinks((ls) => ls.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                className={inputCls}
                aria-label={`Texto do link ${i + 1}`}
              />
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            {links.length < p.maxLinks && (
              <button type="button" onClick={() => setLinks((ls) => [...ls, { url: "", label: "" }])} className={botaoPequeno}>
                Adicionar link
              </button>
            )}
            <span className={`text-xs ${links.filter((l) => l.url).length > p.maxLinks ? "font-semibold text-warn" : "text-ink-soft"}`}>
              {links.filter((l) => l.url).length} de {p.maxLinks}
            </span>
          </div>
          <p className="text-xs text-ink-soft">
            O link entra no texto onde aparecer o “texto do link”; se não aparecer, vai para o fim, em “Saiba mais”. Todos são marcados como patrocinados para o Google.
          </p>
          <label className="flex flex-col gap-1.5 border-t border-line pt-4">
            <span className={rotulo}>Vídeo do YouTube (opcional)</span>
            <input name="video" type="url" maxLength={300} placeholder="https://www.youtube.com/watch?v=..." defaultValue={d.videoUrl} className={inputCls} />
            <span className="text-xs text-ink-soft">Entra depois do 1º parágrafo, sem custo.</span>
          </label>
        </Grupo>

        <Grupo n={6} titulo="Quando publicar">
          <label className="flex min-h-10 items-center gap-3">
            <input type="radio" name="quando" value="pagar" checked={quando === "pagar"} onChange={() => setQuando("pagar")} className="size-4 accent-[var(--brand)]" />
            Assim que o pagamento for confirmado
          </label>
          <label className="flex min-h-10 items-center gap-3">
            <input type="radio" name="quando" value="data" checked={quando === "data"} onChange={() => setQuando("data")} className="size-4 accent-[var(--brand)]" />
            Em uma data
          </label>
          {quando === "data" && (
            <label className="flex flex-col gap-1.5">
              <span className="sr-only">Data e hora da publicação</span>
              <input type="datetime-local" name="data" {...limites} defaultValue={d.publishAt ? paraCampo(Date.parse(d.publishAt)) : ""} required className={`${inputCls} max-w-xs`} />
              <span className="text-xs text-ink-soft">Horário de Brasília. Se o pagamento chegar depois da data, publica na hora.</span>
            </label>
          )}
          <label className="flex items-start gap-3 border-t border-line pt-4">
            <input type="checkbox" name="termos" value="1" required className="mt-1 size-4 accent-[var(--brand)]" />
            <span>
              Li e aceito as{" "}
              <a href={ROTA_TERMOS} target="_blank" rel="noopener" className={link}>
                regras do conteúdo patrocinado
              </a>
              .
            </span>
          </label>
        </Grupo>
      </div>

      <aside className="self-start lg:sticky lg:top-24">
        <Cartao className="flex flex-col gap-4">
          <Eyebrow>Resumo</Eyebrow>
          <Dados pacote={pacote} duracao={duracao} secao={secao} quando={quando === "data" ? "Na data escolhida" : "Assim que pagar"} />
          <div className="border-t border-dashed border-line" />
          <p className="text-sm text-ink-soft">Total</p>
          <p className="font-display text-5xl font-bold tabular-nums">{formatarReais(total)}</p>
          <p className="text-sm text-ink-soft">Você só paga depois da aprovação. Pix ou cartão, pelo Mercado Pago. Se não aprovarmos, nada é cobrado.</p>
          <BotaoMarca type="submit" quadrado carregando={enviando} disabled={enviandoImg > 0} className="min-h-14 w-full text-base">
            {enviando ? "Enviando…" : "Enviar para análise"}
          </BotaoMarca>
        </Cartao>
      </aside>
    </Form>
  );
}

const FAQ: [string, string][] = [
  ["Quando eu pago?", "Só depois da aprovação. Se não aprovarmos, nada é cobrado."],
  [
    "Como a matéria aparece?",
    "Em Notícias ou em Artigos, a que você escolher, com o selo “Publicidade” no topo e nos cards e o nome que você informou. Os links são marcados como patrocinados para o Google.",
  ],
  ["Vocês mudam o meu texto?", "Só correções de português e formatação. Mudança de sentido, só pedindo ajuste a você."],
  ["O que vocês não aceitam?", "Apostas e cassino, cripto com promessa de ganho, remédios, conteúdo adulto, golpes e pirataria. Patrocínio não compra quiz, notas e rankings."],
  ["Quanto tempo fica no ar?", "6 meses incluídos, 12 meses ou permanente. Ao vencer, sai do site e do Google."],
  ["Posso pedir reembolso?", "Depois de publicada, não. Antes da publicação agendada, responda o e-mail."],
  ["Vou receber número de visitas?", "Não enviamos relatório de visitas."],
  ["Como aparece na fatura?", FRASE_FATURA],
];

function Perguntas() {
  return (
    <section aria-labelledby="duvidas" className="flex max-w-[720px] flex-col gap-4">
      <h2 id="duvidas" className="font-display text-2xl font-bold">
        Perguntas frequentes
      </h2>
      <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold">
              {q}
              <ChevronDown className="size-4 shrink-0 text-ink-soft transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
            </summary>
            <p className="px-5 pb-4 leading-relaxed text-ink-soft">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
