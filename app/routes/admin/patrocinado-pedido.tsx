// Painel → Publicidade → um pedido (docs/plano-anuncie.md, Tela 5). Conteúdo à esquerda, situação e decisões à direita
// (no celular a decisão vem primeiro).
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { data, Form, Link, redirect, useNavigation, useSubmit } from "react-router";
import type { Route } from "./+types/patrocinado-pedido";
import { CAMPO } from "~/components/admin/campos";
import { Aviso, Botao, Cabecalho, Cartao, Confirmar, Selo } from "~/components/admin/ui";
import { SeloPedido } from "~/components/patrocinado/SeloPedido";
import { adminMeta } from "~/lib/admin-meta";
import { avisarCliente } from "~/patrocinado/avisos.server";
import { blocosParaHtml } from "~/patrocinado/blocos";
import { comentariosDoPedido, travarComentarios } from "~/patrocinado/comentarios.server";
import { DURACOES, EDITORIAS, EXTRAS, MAX_MOTIVO_OUTRO, MOTIVO_OUTRO, MOTIVOS_AJUSTE, MOTIVOS_RECUSA, PACOTES } from "~/patrocinado/config";
import { rotuloOpcao } from "~/patrocinado/extras";
import { adiarExtra, boostsDoPedido, cancelarExtra, estadoDoBoost } from "~/patrocinado/extras.server";
import { urlAdmin } from "~/patrocinado/enderecos";
import { cobrancasStripe, conferirStripe } from "~/patrocinado/stripe-pedido.server";
import { nomesDosMeios } from "~/patrocinado/meios";
import { meiosAtivos } from "~/patrocinado/meios.server";
import { stripeConfigurada } from "~/patrocinado/stripe.server";
import { cancelar, checarPedido, decidir, eventosDo, linkDoPedido, pedidoPorId, reabrir, type Acao } from "~/patrocinado/pedidos.server";
import { contarPalavras, diaBR, formatarReais, lerReais, precoCentavos, quandoBR } from "~/patrocinado/precos";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { anteciparFim, conciliar, despublicar, retirar, varrer } from "~/patrocinado/publicar.server";
import { montarCorpo } from "~/patrocinado/rascunho.server";
import { textoDaSituacao } from "~/patrocinado/textos";
import type { Pedido } from "~/patrocinado/tipos";
import { SITE } from "~/lib/site";
import { linksDoTexto } from "~/patrocinado/formato";
import { comAssinatura } from "~/patrocinado/modelos";
import { Copiar, CopiarFormatado } from "~/patrocinado/ui";
import { requireAdmin } from "~/server/auth/viewer.server";
import { query } from "~/server/db.server";
import { mailConfigured } from "~/server/mail.server";

export const meta = ({ params }: Route.MetaArgs) => adminMeta(`Pedido #${params.id}`);

async function carregar(id: string): Promise<Pedido> {
  const p = /^\d{1,9}$/.test(id) ? await pedidoPorId(Number(id)) : null;
  if (!p) throw data(null, { status: 404 });
  return p;
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const p = await carregar(params.id);
  const [eventos, posts, precos, comentarios, boosts, stripe] = await Promise.all([
    eventosDo(p.id),
    p.postId ? query<{ post_type: string; slug: string; status: string }>("SELECT post_type, slug, status FROM posts WHERE id = ?", [p.postId]) : Promise.resolve([]),
    carregarPrecos(),
    comentariosDoPedido(p.id),
    boostsDoPedido(p.id).catch(() => []),
    cobrancasStripe(p.id),
  ]);
  const post = posts[0];
  const urlMateria = post?.status === "published" ? `/${post.post_type === "article" ? "artigos" : "noticias"}/${post.slug}` : null;
  const link = linkDoPedido(p.token);
  const meios = await meiosAtivos();
  // Só o que a tela usa (o token fica no link, que o dono precisa copiar).
  const { token: _token, ...pedido } = p;
  return {
    p: { ...pedido, checkResult: checarPedido(p) },
    // blocosParaHtml escapa tudo o que o cliente escreveu.
    html: p.submissions ? blocosParaHtml(montarCorpo(p, (f) => urlAdmin(p.id, f))) : "",
    eventos,
    comentarios,
    stripe,
    precos,
    boosts: boosts.map((b) => ({ ...b, estado: estadoDoBoost(b) })),
    link,
    temRascunho: Boolean(post),
    urlMateria,
    despublicada: post?.status === "archived" && (p.status === "pago" || p.status === "no_ar"),
    texto: comAssinatura(textoDaSituacao(p, link, urlMateria, nomesDosMeios(meios)), SITE.url, SITE.email),
    tabela: p.package && p.duration ? precoCentavos(p.package, p.duration, precos, p.extras) : null,
    meios,
    mail: mailConfigured(),
    feito: new URL(request.url).searchParams.get("ok"),
  };
}

const semMail = " O e-mail automático só sai com o SMTP configurado (veja o histórico); senão, copie o texto pronto.";
const FEITO: Record<string, string> = {
  aprovar: `Aprovado: o pagamento já aparece no link do cliente.${semMail}`,
  ajuste: `Ajuste pedido.${semMail}`,
  recusar: `Pedido recusado.${semMail}`,
  cancelar: "Pedido cancelado.",
  reabrir: "Pedido reaberto com novo prazo.",
  retirar: "Matéria tirada do ar e pedido encerrado.",
  despublicar: "Matéria despublicada. O pedido continua valendo; é só republicar quando quiser.",
  republicar: "Matéria de volta ao ar.",
  extra_adiar: "Destaque adiado para a próxima vaga livre (a partir de 24 h).",
  extra_cancelar: "Destaque cancelado. O estorno, se houver, é pelo app do Mercado Pago ou pelo painel da Stripe.",
  comentarios_travar: "Comentários fechados e travados.",
  comentarios_destravar: "Comentários destravados: o anunciante pode abrir de novo.",
  antecipar: "Fim antecipado: a matéria já saiu do site. A varredura (a cada 30 min) encerra o pedido e avisa o cliente.",
  varrer: "Varredura feita: prazos, pagamentos, agendadas e vencidas conferidos.",
};

export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  const pedido = await carregar(params.id);
  const { id } = pedido;
  const f = await request.formData();
  const intent = String(f.get("intent"));
  let erro: string | null = null;

  if (intent === "aprovar" || intent === "ajuste" || intent === "recusar") {
    const valor = String(f.get("valor") ?? "").trim();
    const valorCentavos = valor ? lerReais(valor) : null;
    erro =
      valor && valorCentavos == null
        ? "Valor combinado inválido (use, por exemplo, 1,00)."
        : await decidir(id, intent as Acao, {
            motivos: f.getAll("motivo").map(String),
            outro: String(f.get("motivo_outro") ?? ""),
            nota: String(f.get("nota") ?? ""),
            valorCentavos,
            // Só no "aprovar": os destaques que continuam marcados.
            extrasMantidos: intent === "aprovar" ? f.getAll("extra_ok").map(String) : undefined,
          });
  } else if (intent === "cancelar") erro = await cancelar(id);
  else if (intent === "reabrir") erro = await reabrir(id);
  else if (intent === "retirar") await retirar(id, "manual");
  else if (intent === "antecipar") erro = await anteciparFim(id);
  else if (intent === "despublicar" || intent === "republicar") erro = await despublicar(id, intent === "despublicar");
  else if (intent === "varrer") await varrer();
  else if (intent === "conferir") {
    const res = !pedido.mpPreferenceId ? null : await conciliar(id).catch((e) => `erro: ${(e as Error).message}`);
    const st = stripeConfigurada() ? await conferirStripe(id) : [];
    return data({ erro: null, info: `Conferência: ${[res && `Mercado Pago: ${res}`, st.length && `Stripe: ${st.join(", ")}`].filter(Boolean).join(". ") || "o cliente ainda não abriu nenhum pagamento"}.` });
  } else if (intent === "extra_adiar" || intent === "extra_cancelar") {
    const boost = Number(f.get("boost"));
    erro = intent === "extra_adiar" ? await adiarExtra(boost, pedido) : await cancelarExtra(boost, pedido);
  } else if (intent === "comentarios_travar" || intent === "comentarios_destravar") await travarComentarios(id, intent === "comentarios_travar");
  else erro = "Ação desconhecida.";

  if (erro) return data({ erro, info: null }, { status: 400 });
  // E-mail automático ao cliente. Sem SMTP, fica o "Texto pronto".
  if (["aprovar", "ajuste", "recusar", "reabrir"].includes(intent)) await avisarCliente(id);
  return redirect(`/admin/patrocinado/${id}?ok=${intent}`);
}

type D = Route.ComponentProps["loaderData"];
const rotulo = "flex flex-col gap-1 text-[0.8rem] font-semibold";

export default function Pedido({ loaderData: d, actionData }: Route.ComponentProps) {
  return (
    <div className="flex flex-col gap-5">
      <Cabecalho titulo={`Pedido #${d.p.id}`} desc={d.p.advertiser || d.p.contactName || d.p.contactEmail} acoes={<Botao href="/admin/patrocinado">Todos os pedidos</Botao>} />
      {d.feito && FEITO[d.feito] && <Aviso tom="ok">{FEITO[d.feito]}</Aviso>}
      {actionData?.erro && <Aviso tom="erro">{actionData.erro}</Aviso>}
      {actionData?.info && <Aviso tom="info">{actionData.info}</Aviso>}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="order-last flex min-w-0 flex-col gap-4 lg:order-none">
          <Conteudo d={d} />
        </div>
        <div className="order-first flex min-w-0 flex-col gap-4 lg:order-none">
          <Situacao d={d} />
        </div>
      </div>
    </div>
  );
}

function Conteudo({ d }: { d: D }) {
  const { p } = d;
  return (
    <>
      {!p.submissions ? (
        <Cartao titulo="Conteúdo enviado">
          <p className="mb-3 text-[0.9rem] text-ink-soft">O cliente ainda não enviou nada. O link dele:</p>
          <Copiar valor={d.link} rotulo="Copiar link" />
        </Cartao>
      ) : (
        <>
          <Cartao titulo="Conteúdo enviado" dica={`Envio ${p.submissions} · ${quandoBR(p.submittedAt)} · ${contarPalavras(p.bodyText ?? "")} palavras`}>
            <h2 className="font-display text-2xl font-bold [overflow-wrap:anywhere]">{p.title}</h2>
            <div className="prose-ap mt-3 max-w-none [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: d.html }} />
            {p.videoUrl && (
              <p className="mt-3 text-[0.9rem]">
                Vídeo:{" "}
                <a href={p.videoUrl} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline">
                  {p.videoUrl}
                </a>
              </p>
            )}
            {d.temRascunho && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <Botao href={`/admin/posts/${p.postId}`}>Editar o rascunho</Botao>
                <Botao href={`/admin/posts/${p.postId}/previa`}>Pré-visualizar</Botao>
              </div>
            )}
          </Cartao>

          <Cartao titulo="Imagens" dica={`A primeira é a capa. Direito de uso declarado: ${p.rightsOk ? "sim" : "não"}.`}>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {p.images.map((img) => (
                <li key={img.file} className="min-w-0">
                  <a href={urlAdmin(p.id, img.file)} target="_blank" rel="noopener">
                    <img src={urlAdmin(p.id, img.file)} alt="" className="aspect-video w-full rounded-lg border border-line object-cover" />
                  </a>
                  <p className="mt-1 text-[0.75rem] [overflow-wrap:anywhere] text-ink-soft">{img.credit || "sem crédito"}</p>
                </li>
              ))}
            </ul>
          </Cartao>

          {p.links.length + linksDoTexto(p.bodyText ?? "").length > 0 && (
            <Cartao titulo="Links">
              <ul className="divide-y divide-line text-[0.9rem]">
                {[...p.links, ...linksDoTexto(p.bodyText ?? "").map((l) => ({ ...l, noTexto: true }))].map((l, i) => (
                  <li key={i} className="py-2">
                    <p className="font-semibold">
                      {l.label || "(sem texto)"}
                      {"noTexto" in l && <span className="ml-2 text-xs font-normal text-ink-soft">no texto</span>}
                    </p>
                    <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-ink-soft underline">
                      {l.url}
                    </a>
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </>
      )}

      <Cartao titulo="Histórico">
        <ol className="flex flex-col gap-2 text-[0.85rem]">
          {d.eventos.map((e) => (
            <li key={e.id} className="flex flex-wrap gap-x-3">
              <span className="text-ink-soft tabular-nums">{quandoBR(e.createdAt)}</span>
              <span className={`font-semibold ${e.kind === "erro" ? "text-warn" : ""}`}>{e.kind}</span>
              {e.detail && <span className="min-w-0 text-[0.75rem] [overflow-wrap:anywhere] text-ink-soft">{JSON.stringify(e.detail)}</span>}
            </li>
          ))}
        </ol>
      </Cartao>
    </>
  );
}

const SITUACAO_STRIPE = { aberta: "não pago", paga: "pago", estornada: "estornado", fechada: "não pago" } as const;

function Dado({ termo, children }: { termo: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-ink-soft">{termo}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere]">{children}</dd>
    </>
  );
}

function AcaoDestaque({ intent, boost, botao, titulo, texto, ocupado }: { intent: string; boost: number; botao: string; titulo: string; texto: string; ocupado: boolean }) {
  const [aberto, setAberto] = useState(false);
  const submit = useSubmit();
  return (
    <>
      <Botao disabled={ocupado} onClick={() => setAberto(true)} className="w-full">
        {botao}
      </Botao>
      <Confirmar
        aberto={aberto}
        titulo={titulo}
        texto={texto}
        botao={botao}
        onCancelar={() => setAberto(false)}
        onConfirmar={() => {
          setAberto(false);
          submit({ intent, boost }, { method: "post" });
        }}
      />
    </>
  );
}

/** Botão que abre o diálogo de confirmação e só então envia a ação. */
function ComConfirmacao({ intent, botao, titulo, texto, ocupado, variante = "secundario" }: { intent: string; botao: string; titulo: string; texto: string; ocupado: boolean; variante?: "secundario" | "perigo" }) {
  const [aberto, setAberto] = useState(false);
  const submit = useSubmit();
  return (
    <>
      <Botao variante={variante} disabled={ocupado} onClick={() => setAberto(true)} className="w-full">
        {botao}
      </Botao>
      <Confirmar
        aberto={aberto}
        titulo={titulo}
        texto={texto}
        botao={botao}
        onCancelar={() => setAberto(false)}
        onConfirmar={() => {
          setAberto(false);
          submit({ intent }, { method: "post" });
        }}
      />
    </>
  );
}

function Situacao({ d }: { d: D }) {
  const { p } = d;
  const ocupado = useNavigation().state !== "idle";
  const frase: Record<typeof p.status, string> = {
    aguardando_envio: `Esperando o cliente enviar (o link vale até ${quandoBR(p.linkExpiresAt)}).`,
    em_analise: "Esperando a sua decisão.",
    ajuste: `Esperando o ajuste do cliente (até ${quandoBR(p.linkExpiresAt)}).`,
    aguardando_pagamento: `Aguardando pagamento até ${quandoBR(p.mpPrefExpiresAt)}.`,
    pago: `Pago. Publica em ${quandoBR(p.publishAt)}.`,
    no_ar: p.liveUntil ? `No ar até ${diaBR(p.liveUntil)}.` : "No ar, permanente.",
    encerrado: `Encerrado em ${diaBR(p.closedAt)}.`,
    recusado: "Recusado.",
    expirado: "O cliente não enviou ou não pagou no prazo.",
    cancelado: "Cancelado.",
  };

  return (
    <>
      <Cartao titulo="Situação">
        <SeloPedido status={p.status} />
        <p className="mt-2 text-[0.9rem]">{frase[p.status]}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.85rem]">
          <Dado termo="Contato">
            {p.contactName ? `${p.contactName} · ` : ""}
            {p.contactEmail}
          </Dado>
          <Dado termo="Pacote">{p.package ? PACOTES[p.package].nome : "—"}</Dado>
          <Dado termo="Editoria">{EDITORIAS.find((e) => e.slug === p.section)?.nome ?? "—"}</Dado>
          <Dado termo="Tempo no ar">{p.duration ? DURACOES[p.duration].nome : "—"}</Dado>
          <Dado termo="Publicação">{p.publishAt ? quandoBR(p.publishAt) : "assim que pagar"}</Dado>
          <Dado termo="Valor">
            {p.priceCents ? `${formatarReais(p.priceCents)}${d.tabela && p.priceCents !== d.tabela ? " (combinado)" : ""}` : d.tabela ? `${formatarReais(d.tabela)} (tabela)` : "—"}
          </Dado>
          {p.paidCents != null && <Dado termo="Recebido">{formatarReais(p.paidCents)}</Dado>}
          {p.adminNote && <Dado termo="Nota">{p.adminNote}</Dado>}
        </dl>
      </Cartao>

      {p.checkResult.length > 0 && (
        <Cartao titulo="Checagem" dica="Só você vê.">
          <div className="flex flex-col gap-2">
            {p.checkResult.map((c, i) => (
              <Aviso key={i} tom={c.level === "bloqueio" ? "erro" : c.level === "alerta" ? "aviso" : "ok"}>
                {c.msg}
                {c.trechos && (
                  <ul className="mt-2 flex flex-col gap-1.5 text-[0.85rem] text-ink-soft">
                    {c.trechos.map((t, j) => (
                      <li key={j} className="border-l-2 border-line pl-2.5 break-words">
                        {t.antes}
                        <mark className="rounded bg-warn/25 px-0.5 font-bold text-ink">{t.alvo}</mark>
                        {t.depois}
                      </li>
                    ))}
                    {c.maisTrechos && <li className="pl-3">e mais {c.maisTrechos}</li>}
                  </ul>
                )}
              </Aviso>
            ))}
          </div>
        </Cartao>
      )}

      {p.status === "em_analise" && <Decisao d={d} ocupado={ocupado} />}

      {(p.status === "aguardando_pagamento" || (p.status === "expirado" && (p.mpInitPoint || d.stripe.length > 0))) && (
        <Cartao titulo="Pagamento">
          {p.mpInitPoint && d.meios.mp && (
            <div className="mb-3">
              <Copiar valor={p.mpInitPoint} rotulo="Copiar link do Pix e cartão" />
            </div>
          )}
          <Form method="post">
            <input type="hidden" name="intent" value="conferir" />
            <Botao type="submit" disabled={ocupado} className="w-full">
              Conferir pagamento agora
            </Botao>
          </Form>
        </Cartao>
      )}

      {d.stripe.length > 0 && (
        <Cartao titulo="Cartão internacional" dica="Cada vez que o cliente abriu o pagamento da Stripe.">
          <ul className="flex flex-col divide-y divide-line text-[0.85rem]">
            {d.stripe.map((c) => (
              <li key={c.id} className="flex flex-col gap-1 py-2">
                <span className="flex items-center justify-between gap-2">
                  <strong className="tabular-nums">{formatarReais(c.valor)}</strong>
                  <Selo tom={c.status === "paga" ? "ok" : "neutro"}>{SITUACAO_STRIPE[c.status]}</Selo>
                </span>
                <span className="text-ink-soft">
                  {quandoBR(c.criadaEm)}, {c.pagamento == null ? "matéria" : "prorrogação ou destaque"}
                  {c.liquido != null && `, líquido ${formatarReais(c.liquido)}`}
                </span>
                <span className="text-[0.75rem] break-all text-ink-soft">{c.intent ?? c.id}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      {(p.status === "pago" || p.status === "no_ar") && (
        <Cartao titulo="Publicação">
          <div className="flex flex-col gap-2 text-[0.9rem]">
            {d.despublicada && <Aviso tom="aviso">Matéria despublicada: ninguém consegue abrir. O pedido continua valendo e o prazo segue contando.</Aviso>}
            {d.urlMateria && <Botao href={d.urlMateria}>Ver a matéria</Botao>}
            <p className="text-ink-soft">{p.liveUntil ? `Sai do ar em ${diaBR(p.liveUntil)}.` : "Permanente."}</p>
            {d.despublicada ? (
              <ComConfirmacao intent="republicar" botao="Republicar" titulo="Colocar a matéria de volta no ar?" texto="Ela volta no mesmo endereço." ocupado={ocupado} />
            ) : (
              <ComConfirmacao intent="despublicar" botao="Despublicar" titulo="Despublicar a matéria?" texto="Ela sai do site até você republicar. O pedido continua valendo." ocupado={ocupado} />
            )}
            <ComConfirmacao intent="antecipar" botao="Antecipar o fim" titulo="Vencer agora?" texto="A matéria sai do ar como num vencimento normal e o cliente recebe o e-mail de encerramento." ocupado={ocupado} />
            <ComConfirmacao intent="retirar" botao="Encerrar de vez" titulo="Encerrar o pedido?" texto="A matéria sai do ar e não dá para republicar. Não há reembolso automático." variante="perigo" ocupado={ocupado} />
          </div>
        </Cartao>
      )}

      {d.boosts.length > 0 && (
        <Cartao titulo="Destaques">
          <ul className="flex flex-col gap-3 text-[0.85rem]">
            {d.boosts.map((b) => (
              <li key={b.id} className="flex flex-col gap-2 rounded-xl border border-line p-3">
                <p className="flex items-center justify-between gap-2">
                  <strong>
                    {EXTRAS[b.kind]?.nome ?? b.kind} {b.kind === "botao" ? "" : rotuloOpcao(b.kind, b.opcao)}
                  </strong>
                  <Selo tom={b.estado === "ativo" ? "ok" : b.estado === "agendado" ? "aviso" : "neutro"}>{b.estado}</Selo>
                </p>
                <p className="text-ink-soft tabular-nums">
                  {quandoBR(b.startsAt)} até {b.endsAt ? quandoBR(b.endsAt) : "enquanto estiver no ar"}
                </p>
                {(b.estado === "ativo" || b.estado === "agendado") && (
                  <div className="flex flex-col gap-2">
                    {b.endsAt && <AcaoDestaque intent="extra_adiar" boost={b.id} botao="Adiar" titulo="Adiar este destaque?" texto="Ele vai para a próxima vaga livre, a partir de 24 h, com a mesma duração." ocupado={ocupado} />}
                    <AcaoDestaque intent="extra_cancelar" boost={b.id} botao="Cancelar destaque" titulo="Cancelar este destaque?" texto="O estorno, se houver, é pelo app do Mercado Pago ou pelo painel da Stripe." ocupado={ocupado} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      {p.submissions > 0 && (
        <Cartao titulo="Comentários" dica="Escolha do anunciante. Travar fecha e impede que ele reabra.">
          <p className="mb-3 text-[0.9rem]">
            {d.comentarios.travado ? "Fechados e travados pela equipe." : d.comentarios.modo === "abertos" ? "Abertos pelo anunciante." : "Fechados pelo anunciante."}
          </p>
          {d.comentarios.total > 0 && (
            <p className="mb-3 text-[0.85rem]">
              <Link to="/admin/comentarios" className="font-semibold underline">
                {d.comentarios.total} comentário(s)
              </Link>
            </p>
          )}
          <Form method="post">
            <input type="hidden" name="intent" value={d.comentarios.travado ? "comentarios_destravar" : "comentarios_travar"} />
            <Botao type="submit" disabled={ocupado} className="w-full">
              {d.comentarios.travado ? "Destravar" : "Fechar e travar"}
            </Botao>
          </Form>
        </Cartao>
      )}

      <Cartao titulo="Texto pronto" dica={d.mail ? "O e-mail já sai sozinho; isto é para responder à mão." : "Copie e responda o cliente."}>
        <CopiarFormatado html={d.texto.html} textoSimples={d.texto.simples} rotulo="Copiar texto" />
      </Cartao>

      {p.status === "expirado" && (
        <Form method="post">
          <input type="hidden" name="intent" value="reabrir" />
          <Botao type="submit" disabled={ocupado} className="w-full">
            Reabrir com novo prazo
          </Botao>
        </Form>
      )}
      <Form method="post">
        <input type="hidden" name="intent" value="varrer" />
        <Botao type="submit" variante="fantasma" disabled={ocupado} className="w-full">
          Rodar a varredura agora
        </Botao>
      </Form>
      {["aguardando_envio", "em_analise", "ajuste", "aguardando_pagamento", "expirado"].includes(p.status) && (
        <ComConfirmacao intent="cancelar" botao="Cancelar pedido" titulo="Cancelar este pedido?" texto="O link do cliente deixa de aceitar envios e o rascunho é apagado." variante="perigo" ocupado={ocupado} />
      )}
    </>
  );
}

/** "Outro": abre um campo para escrever o motivo que não está na lista. */
function OutroMotivo({ dica }: { dica: string }) {
  const [marcado, setMarcado] = useState(false);
  return (
    <>
      <label className="flex min-h-9 items-start gap-2 text-[0.85rem]">
        <input type="checkbox" name="motivo" value={MOTIVO_OUTRO} checked={marcado} onChange={(e) => setMarcado(e.target.checked)} className="mt-1 accent-[var(--brand)]" />
        Outro (escreva abaixo)
      </label>
      {marcado && (
        <label className={rotulo}>
          O que é? O cliente lê este texto.
          <textarea name="motivo_outro" rows={3} required autoFocus maxLength={MAX_MOTIVO_OUTRO} placeholder={dica} className={`${CAMPO} h-auto py-2`} />
        </label>
      )}
    </>
  );
}

function Decisao({ d, ocupado }: { d: D; ocupado: boolean }) {
  const pagavel = d.meios.mp || d.meios.stripe;
  const [valor, setValor] = useState("");
  const [confirmar, setConfirmar] = useState<{ form: HTMLFormElement; titulo: string; texto: string; botao: string } | null>(null);
  const aprovado = useRef(false);
  const submit = useSubmit();
  const bloqueio = d.p.checkResult.some((c) => c.level === "bloqueio");
  // Destaques pedidos: desmarcar tira do pedido e do preço.
  const [mantidos, setMantidos] = useState<string[]>(() => d.p.extras.map((e) => e.codigo));
  const tabela = d.p.package && d.p.duration ? precoCentavos(d.p.package, d.p.duration, d.precos, d.p.extras.filter((e) => mantidos.includes(e.codigo))) : null;
  const combinado = valor.trim() ? lerReais(valor) : tabela;

  /** Segura o envio, abre o diálogo e reenvia se o dono confirmar. */
  const pedir = (titulo: string, texto: string, botao: string) => (e: FormEvent<HTMLFormElement>) => {
    if (aprovado.current) return;
    e.preventDefault();
    setConfirmar({ form: e.currentTarget, titulo, texto, botao });
  };

  return (
    <Cartao titulo="Decisão">
      <div className="flex flex-col gap-2">
        <details className="rounded-xl border border-line p-3">
          <summary className="min-h-8 cursor-pointer font-bold">Aprovar</summary>
          <Form method="post" className="mt-3 flex flex-col gap-3" onSubmit={bloqueio ? pedir("A checagem tem bloqueio", "Aprovar mesmo assim?", "Aprovar") : undefined}>
            <input type="hidden" name="intent" value="aprovar" />
            {d.p.extras.length > 0 && (
              <fieldset className="flex flex-col gap-1">
                <legend className="text-[0.8rem] font-semibold">Destaques pedidos</legend>
                {d.p.extras.map((e) => (
                  <label key={e.codigo} className="flex min-h-9 items-start gap-2 text-[0.85rem]">
                    <input
                      type="checkbox"
                      name="extra_ok"
                      value={e.codigo}
                      checked={mantidos.includes(e.codigo)}
                      onChange={(ev) => setMantidos((m) => (ev.target.checked ? [...m, e.codigo] : m.filter((c) => c !== e.codigo)))}
                      className="mt-1 accent-[var(--brand)]"
                    />
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {EXTRAS[e.codigo].nome}
                      {e.codigo === "botao" ? `: “${e.label}” → ${e.url}` : ` ${rotuloOpcao(e.codigo, e.opcao)}`} · {formatarReais(d.precos.extras[e.codigo]?.[e.opcao] ?? 0)}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            <label className={rotulo}>
              Valor combinado (R$, opcional)
              <input name="valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} className={CAMPO} />
              <span className="font-normal text-ink-soft">Vazio = tabela{tabela ? ` (${formatarReais(tabela)})` : ""}. Use 1,00 para o teste.</span>
            </label>
            <p className="text-[0.9rem]">
              Será cobrado: <strong>{combinado ? formatarReais(combinado) : "valor inválido"}</strong>
            </p>
            {!pagavel && <p className="text-[0.8rem] text-warn">Nenhuma forma de pagamento funcionando: ainda não dá para aprovar.</p>}
            <Botao type="submit" variante="primario" disabled={ocupado || !pagavel}>
              Aprovar e gerar pagamento
            </Botao>
          </Form>
        </details>
        {(["ajuste", "recusar"] as const).map((k) => (
          <details key={k} className="rounded-xl border border-line p-3">
            <summary className="min-h-8 cursor-pointer font-bold">{k === "ajuste" ? "Pedir ajuste" : "Recusar"}</summary>
            <Form method="post" className="mt-3 flex flex-col gap-3" onSubmit={k === "recusar" ? pedir("Recusar este pedido?", "O rascunho e as imagens são apagados. Nada é cobrado.", "Recusar") : undefined}>
              <input type="hidden" name="intent" value={k} />
              <div className="flex flex-col gap-1">
                {(k === "ajuste" ? MOTIVOS_AJUSTE : MOTIVOS_RECUSA).map((m) => (
                  <label key={m.code} className="flex min-h-9 items-start gap-2 text-[0.85rem]">
                    <input type="checkbox" name="motivo" value={m.code} className="mt-1 accent-[var(--brand)]" />
                    {m.text}
                  </label>
                ))}
                <OutroMotivo dica={k === "ajuste" ? "Ex.: troque o nome do jogo no 2º parágrafo" : "Ex.: a marca pediu para não aparecer"} />
              </div>
              <label className={rotulo}>
                Nota para o cliente (opcional)
                <textarea name="nota" rows={2} className={`${CAMPO} h-auto py-2`} />
              </label>
              <Botao type="submit" variante={k === "recusar" ? "perigo" : "secundario"} disabled={ocupado}>
                {k === "ajuste" ? "Pedir ajuste" : "Recusar"}
              </Botao>
            </Form>
          </details>
        ))}
      </div>
      <Confirmar
        aberto={Boolean(confirmar)}
        titulo={confirmar?.titulo ?? ""}
        texto={confirmar?.texto ?? ""}
        botao={confirmar?.botao ?? ""}
        onCancelar={() => setConfirmar(null)}
        onConfirmar={() => {
          if (confirmar) {
            aprovado.current = true;
            submit(confirmar.form);
            aprovado.current = false;
          }
          setConfirmar(null);
        }}
      />
    </Cartao>
  );
}
