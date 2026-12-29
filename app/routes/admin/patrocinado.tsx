// Painel → Publicidade (docs/plano-anuncie.md, Tela 5): números, novo pedido, fila por situação, preços e modelos de
// resposta, a chave dos pedidos pelo site e o mídia kit (interruptor e números informados à mão).
import { useState } from "react";
import { Form, Link, useNavigation, data } from "react-router";
import type { Route } from "./+types/patrocinado";
import { CAMPO } from "~/components/admin/campos";
import { Abas, Aviso, Botao, Cabecalho, Cartao, Numero, Selo, Tabela, Vazio } from "~/components/admin/ui";
import { SeloPedido } from "~/components/patrocinado/SeloPedido";
import { adminMeta } from "~/lib/admin-meta";
import { SITE } from "~/lib/site";
import { limparCacheKit } from "~/midia-kit/dados.server";
import { definirKitAtivo, kitAtivo, lerManual, salvarManual } from "~/midia-kit/manual.server";
import { estadoManual, todayInBrazil, type ManualKit } from "~/midia-kit/regras";
import { autoatendimentoAberto, contadoresSite, contagemSiteHoje, definirSelfservice, selfserviceLigado } from "~/patrocinado/autoatendimento.server";
import { avisarCliente } from "~/patrocinado/avisos.server";
import { DURACOES, EXTRAS, PACOTES, PACOTES_A_VENDA, ROTA_INICIO } from "~/patrocinado/config";
import { agendaDosExtras, proximasVagas } from "~/patrocinado/extras.server";
import { mpConfigurado } from "~/patrocinado/mercadopago.server";
import { nomesDosMeios, type Meios } from "~/patrocinado/meios";
import { definirMeios, meiosAtivos, meiosMarcados } from "~/patrocinado/meios.server";
import { stripeAvisoConfigurado, stripeConfigurada, stripeDeTeste } from "~/patrocinado/stripe.server";
import { assinaturaHtml, comAssinatura, modeloHtml, modelosDeResposta } from "~/patrocinado/modelos";
import { contagens, criarPedido, listarPedidos, recebidoNoMes } from "~/patrocinado/pedidos.server";
import { aPartirDe, CODIGOS_EXTRA, formatarReais, lerReais, precoCentavos, quandoBR, TABELA_PADRAO, type TabelaPrecos } from "~/patrocinado/precos";
import { carregarPrecos, salvarPrecos } from "~/patrocinado/precos.server";
import { textoInicial } from "~/patrocinado/textos";
import type { Duracao, ExtraCodigo, Status } from "~/patrocinado/tipos";
import { Copiar, CopiarFormatado } from "~/patrocinado/ui";
import { requireAdmin } from "~/server/auth/viewer.server";
import { mailConfigured } from "~/server/mail.server";

export const meta = () => adminMeta("Publicidade");

const TODOS: Status[] = ["aguardando_envio", "em_analise", "ajuste", "aguardando_pagamento", "pago", "no_ar", "encerrado", "recusado", "expirado", "cancelado"];
const ABAS: { id: string; rotulo: string; status: Status[] }[] = [
  { id: "analise", rotulo: "Para analisar", status: ["em_analise"] },
  { id: "andamento", rotulo: "Em andamento", status: ["aguardando_envio", "ajuste", "aguardando_pagamento"] },
  { id: "no-ar", rotulo: "No ar", status: ["pago", "no_ar"] },
  { id: "encerrados", rotulo: "Encerrados", status: ["encerrado", "recusado", "expirado", "cancelado"] },
  { id: "todos", rotulo: "Todos", status: TODOS },
];

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const aba = ABAS.find((a) => a.id === new URL(request.url).searchParams.get("aba")) ?? ABAS[0];
  const [pedidos, cont, mes, precos, ligado, aberto, hoje, kit, manual, agenda, vagas, marcados, ativos] = await Promise.all([
    listarPedidos(aba.status, 100),
    contagens(),
    recebidoNoMes(),
    carregarPrecos(),
    selfserviceLigado(),
    autoatendimentoAberto(),
    contagemSiteHoje().catch(() => ({ pedidos: 0, abertos: 0 })),
    kitAtivo(),
    lerManual(),
    agendaDosExtras().catch(() => []),
    proximasVagas().catch((): Partial<Record<ExtraCodigo, string | null>> => ({})),
    meiosMarcados(),
    meiosAtivos(),
  ]);
  return {
    aba: aba.id,
    cont,
    recebido: mes.bruto,
    mp: mpConfigurado(),
    marcados,
    ativos,
    mail: mailConfigured(),
    stripe: { pronta: stripeConfigurada(), aviso: stripeAvisoConfigurado(), teste: stripeDeTeste() },
    precos,
    agora: new Date().toISOString(),
    agenda: agenda.map((b) => ({ id: b.id, orderId: b.orderId, kind: b.kind, startsAt: b.startsAt, endsAt: b.endsAt, anunciante: b.anunciante ?? b.titulo ?? `#${b.orderId}` })),
    vagas,
    kit: { ativo: kit, manual, hoje: todayInBrazil() },
    site: { ligado, aberto, pedidos: hoje.pedidos, abertos: hoje.abertos, barrados: contadoresSite().barrados },
    modelos: modelosDeResposta(SITE.url, precos, aberto ? `${SITE.url}${ROTA_INICIO}` : undefined, kit ? `${SITE.url}/midia-kit` : undefined, nomesDosMeios(ativos)).map((m) => ({ ...m, html: modeloHtml(m.texto, SITE.url, SITE.email) })),
    assinatura: assinaturaHtml(SITE.url, SITE.email),
    pedidos: pedidos.map((p) => ({
      id: p.id,
      status: p.status,
      site: p.origin === "site",
      quem: p.advertiser || p.contactName || p.contactEmail,
      email: p.contactEmail,
      pacote: p.package,
      duracao: p.duration,
      valor: p.priceCents ?? (p.package && p.duration ? precoCentavos(p.package, p.duration, precos, p.extras) : null),
      atualizado: p.updatedAt,
    })),
  };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const str = (k: string) => String(f.get(k) ?? "").trim();
  const intent = str("intent");

  if (intent === "selfservice") {
    const ligar = f.get("ligado") === "1";
    await definirSelfservice(ligar);
    return { ok: ligar ? "Pedidos pelo site ligados." : "Pedidos pelo site desligados: a página mostra só o caminho por e-mail." };
  }

  if (intent === "meios") {
    const m = { mp: f.get("mp") === "1", stripe: f.get("stripe") === "1" };
    const erro = await definirMeios(m);
    if (erro) return data({ erro }, { status: 400 });
    return { ok: `Formas de pagamento salvas. O cliente vê agora: ${nomesDosMeios(await meiosAtivos())}.` };
  }

  if (intent === "kit-ativo") {
    const ligar = f.get("ligar") === "1";
    await definirKitAtivo(ligar);
    return { ok: ligar ? "Mídia kit ligado: a página e o /anuncie já mostram." : "Mídia kit desligado: só você vê a página." };
  }

  if (intent === "midia-kit") {
    const hoje = todayInBrazil();
    const item = (k: string) => {
      const v = str(`${k}_valor`);
      const d = str(`${k}_data`);
      const valor = v === "" ? null : Number(v.replace(/\D/g, ""));
      return { valor: valor != null && Number.isFinite(valor) && valor >= 0 ? valor : null, data: /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= hoje ? d : null };
    };
    await salvarManual({ instagram: item("instagram"), indexadas: item("indexadas") });
    limparCacheKit();
    return { ok: "Números do mídia kit salvos." };
  }

  if (intent === "precos" || intent === "precos_padrao") {
    const atual = await carregarPrecos();
    // Voltar ao padrão mexe nos preços, não no que está oferecido.
    if (intent === "precos_padrao") {
      await salvarPrecos({ ...TABELA_PADRAO, extrasAtivos: atual.extrasAtivos });
      return { ok: "Preços voltaram ao padrão." };
    }
    const t: TabelaPrecos = structuredClone(atual);
    let ruim = false;
    const ler = (campo: string, min: number) => {
      const v = str(campo);
      const c = v === "0" || v === "0,00" ? 0 : lerReais(v);
      if (c == null || c < min) ruim = true;
      return c ?? 0;
    };
    for (const k of PACOTES_A_VENDA) t.pacotes[k] = ler(`p_${k}`, 100);
    for (const k of Object.keys(DURACOES) as Duracao[]) {
      t.duracoes[k] = ler(`d_${k}`, 0);
      t.prorrogacao[k] = ler(`r_${k}`, 100);
    }
    for (const c of CODIGOS_EXTRA) {
      t.extrasAtivos[c] = f.get(`ea_${c}`) === "1";
      for (const o of Object.keys(EXTRAS[c].opcoes)) t.extras[c][o] = ler(`e_${c}_${o}`, 100);
    }
    if (ruim) return data({ erro: "Preço inválido: use o formato 49,90 (pacotes, prorrogação e destaques a partir de 1,00; tempo no ar pode ser 0)." }, { status: 400 });
    await salvarPrecos(t);
    return { ok: "Preços salvos. Valem para os próximos pedidos aprovados; os já aprovados mantêm o valor." };
  }

  if (intent !== "criar") return data({ erro: "Ação desconhecida." }, { status: 400 });
  const email = str("email").slice(0, 190);
  const nome = str("nome").slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return data({ erro: "Informe o e-mail de quem pediu." }, { status: 400 });
  const r = await criarPedido({ contactEmail: email, contactName: nome, adminNote: str("nota").slice(0, 1000) });
  // Marcada por padrão: o dono costuma responder o e-mail de quem pediu e colar o texto ele mesmo.
  const enviado = str("sem_email") !== "1" && mailConfigured();
  if (enviado) await avisarCliente(r.id);
  return { criado: { id: r.id, url: r.url, email: comAssinatura(textoInicial(nome || null, r.url, aPartirDe(await carregarPrecos()), nomesDosMeios(await meiosAtivos())), SITE.url, SITE.email), enviado } };
}

const reais = (c: number) => (c / 100).toFixed(2).replace(".", ",");
const rotulo = "flex min-w-0 flex-col gap-1 text-[0.8rem] font-semibold";

/** Os dois interruptores: o que está marcado aqui é o que o cliente vê. */
function FormasDePagamento({ d, ocupado }: { d: Route.ComponentProps["loaderData"]; ocupado: boolean }) {
  const [m, setM] = useState<Meios>(d.marcados);
  const itens: { id: keyof Meios; nome: string; texto: string; aviso: string | null }[] = [
    { id: "mp", nome: "Pix e cartão (Mercado Pago)", texto: "Para quem está no Brasil.", aviso: d.mp ? null : "Falta MERCADO_PAGO_ACCESS_TOKEN no Coolify: mesmo ligado, não aparece para o cliente." },
    {
      id: "stripe",
      nome: "Cartão internacional (Stripe)",
      texto: "Para cartão emitido fora do Brasil; também aceita cartão brasileiro. O preço é em real, o cliente pode pagar na moeda dele e você recebe em real.",
      aviso: !d.stripe.pronta
        ? "Falta STRIPE_SECRET_KEY no Coolify: mesmo ligado, não aparece para o cliente."
        : d.stripe.teste
          ? "Chave de teste: só aparece para você, com a conta de admin aberta. Nenhum pagamento é de verdade, mas a matéria é publicada."
          : d.stripe.aviso
            ? null
            : "Falta STRIPE_WEBHOOK_SECRET no Coolify. Sem ele, qualquer um pode mandar avisos ao site; a situação ainda é sempre conferida na Stripe.",
    },
  ];
  return (
    <Cartao titulo="Formas de pagamento" dica="O que o cliente pode usar para pagar a matéria, a prorrogação e os destaques. Pode ser uma ou as duas.">
      <Form method="post" className="flex flex-col gap-3">
        <input type="hidden" name="intent" value="meios" />
        {itens.map((i) => (
          <div key={i.id} className="flex flex-col gap-2 rounded-xl border border-line p-3">
            <label className="flex min-h-11 items-start gap-3">
              <input type="checkbox" name={i.id} value="1" checked={m[i.id]} onChange={(e) => setM({ ...m, [i.id]: e.target.checked })} className="mt-1 size-4 shrink-0 accent-[var(--brand)]" />
              <span className="flex min-w-0 flex-col">
                <span className="text-[0.9rem] font-semibold">{i.nome}</span>
                <span className="text-[0.8rem] text-ink-soft">{i.texto}</span>
              </span>
            </label>
            {i.aviso && <Aviso>{i.aviso}</Aviso>}
          </div>
        ))}
        <p className="text-[0.8rem] text-ink-soft">Desligar vale para pagamentos novos. Se alguém já estava com a página de pagamento aberta e pagar, o pagamento entra normalmente.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Botao type="submit" ocupado={ocupado} disabled={!m.mp && !m.stripe}>
            Salvar
          </Botao>
          {!m.mp && !m.stripe && <p className="text-[0.8rem] font-semibold text-warn">Deixe pelo menos uma ligada.</p>}
        </div>
      </Form>
    </Cartao>
  );
}

export default function Publicidade({ loaderData: d, actionData }: Route.ComponentProps) {
  const ocupado = useNavigation().state !== "idle";
  const n = (ss: Status[]) => ss.reduce((s, x) => s + (d.cont[x] ?? 0), 0);
  const criado = actionData && "criado" in actionData ? actionData.criado : null;
  const erro = actionData && "erro" in actionData ? actionData.erro : null;
  const ok = actionData && "ok" in actionData ? actionData.ok : null;

  const campos: [string, string, number][] = [
    ...PACOTES_A_VENDA.map((k): [string, string, number] => [`p_${k}`, `${PACOTES[k].nome} (6 meses)`, d.precos.pacotes[k]]),
    ...(Object.keys(DURACOES) as Duracao[]).map((k): [string, string, number] => [`d_${k}`, `Acréscimo: ${DURACOES[k].nome}`, d.precos.duracoes[k]]),
    ["r_6m", "Prorrogar +6 meses", d.precos.prorrogacao["6m"]],
    ["r_12m", "Prorrogar +12 meses", d.precos.prorrogacao["12m"]],
    ["r_perm", "Prorrogar: permanente", d.precos.prorrogacao.perm],
  ];

  return (
    <div className="flex flex-col gap-6">
      <Cabecalho
        titulo="Publicidade"
        desc="Pedidos de matéria patrocinada: o cliente envia pelo link, você aprova, ele paga e a matéria entra e sai do ar sozinha."
        acoes={
          <div className="flex flex-wrap gap-2">
            <Botao href="/anuncie">Ver a página</Botao>
            {d.kit.ativo && <Botao href="/midia-kit">Mídia kit</Botao>}
          </div>
        }
      />

      {!d.ativos.mp && !d.ativos.stripe && (
        <Aviso>Nenhuma forma de pagamento funcionando. Dá para criar links e analisar, mas ainda não aprovar. Veja o cartão Formas de pagamento.</Aviso>
      )}
      {!d.mail && <Aviso>E-mails automáticos desligados (variáveis SMTP_* no Coolify). Use o texto pronto de cada pedido.</Aviso>}
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      {ok && <Aviso tom="ok">{ok}</Aviso>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero escuro rotulo="Para analisar" valor={n(["em_analise"])} />
        <Numero rotulo="Esperando pagamento" valor={n(["aguardando_pagamento"])} />
        <Numero rotulo="No ar" valor={n(["pago", "no_ar"])} />
        <Numero rotulo="Recebido no mês" valor={formatarReais(d.recebido)} />
      </div>

      <Cartao titulo="Novo pedido" dica="Cria o link pessoal do cliente (vale 7 dias).">
        {criado && (
          <div className="mb-4 flex flex-col gap-3">
            <Aviso tom="ok">
              Link do pedido #{criado.id} criado.{" "}
              {criado.enviado ? "Já foi enviado por e-mail ao cliente." : "Copie o texto abaixo e responda o e-mail dele."}{" "}
              <Link to={`/admin/patrocinado/${criado.id}`} className="font-semibold underline">
                Abrir o pedido
              </Link>
            </Aviso>
            <Copiar valor={criado.url} rotulo="Copiar link" />
            <CopiarFormatado html={criado.email.html} textoSimples={criado.email.simples} rotulo="Copiar texto do e-mail" />
          </div>
        )}
        <Form key={criado?.id ?? "novo"} method="post" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input type="hidden" name="intent" value="criar" />
          <label className={rotulo}>
            E-mail de quem pediu
            <input name="email" type="email" required className={CAMPO} />
          </label>
          <label className={rotulo}>
            Nome (opcional)
            <input name="nome" className={CAMPO} />
          </label>
          <label className={`${rotulo} sm:col-span-2`}>
            Observação interna (opcional)
            <input name="nota" maxLength={1000} className={CAMPO} />
          </label>
          <label className="flex items-center gap-2 text-[0.85rem] sm:col-span-2">
            <input type="checkbox" name="sem_email" value="1" defaultChecked className="size-4 shrink-0 accent-[var(--brand)]" />
            Não mandar e-mail: vou colar o texto na minha resposta
          </label>
          <Botao type="submit" variante="primario" ocupado={ocupado} className="sm:justify-self-start">
            Criar o link
          </Botao>
        </Form>
      </Cartao>

      <Cartao titulo="Pedidos">
        <Abas ativo={d.aba} itens={ABAS.map((a) => ({ id: a.id, rotulo: a.rotulo, href: `?aba=${a.id}`, n: n(a.status) }))} />
        <div className="mt-3">
          <Tabela
            colunas={[{ rotulo: "Anunciante" }, { rotulo: "Valor" }, { rotulo: "Situação" }, { rotulo: "Atualizado", alinhar: "dir" }]}
            linhas={d.pedidos.map((p) => [
              <span key="q" className="flex flex-col">
                <span className="flex flex-wrap items-center gap-2">
                  {p.site && <Selo>Site</Selo>}
                  <Link to={`/admin/patrocinado/${p.id}`} className="font-semibold underline">
                    #{p.id} {p.quem}
                  </Link>
                </span>
                <span className="text-[0.75rem] font-normal text-ink-soft">
                  {[p.quem !== p.email ? p.email : "", p.pacote && PACOTES[p.pacote].nome, p.duracao && DURACOES[p.duracao].nome].filter(Boolean).join(" · ")}
                </span>
              </span>,
              p.valor ? formatarReais(p.valor) : "—",
              <SeloPedido key="s" status={p.status} />,
              quandoBR(p.atualizado),
            ])}
            vazio={<Vazio titulo="Nenhum pedido aqui" />}
          />
        </div>
      </Cartao>

      <Cartao titulo="Pedidos pelo site" dica={`A pessoa informa nome e e-mail em ${ROTA_INICIO} e recebe o link sozinha.`}>
        {d.site.ligado && !d.site.aberto && (
          <div className="mb-3">
            <Aviso>Ligado, mas ainda fechado: a página só abre com o e-mail (SMTP) configurado.</Aviso>
          </div>
        )}
        <Form key={String(d.site.ligado)} method="post" className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="intent" value="selfservice" />
          <label className="flex min-h-11 items-center gap-2 text-[0.9rem]">
            <input type="checkbox" name="ligado" value="1" defaultChecked={d.site.ligado} className="size-4 accent-[var(--brand)]" />
            Aceitar pedidos pelo site
          </label>
          <Botao type="submit" ocupado={ocupado}>
            Salvar
          </Botao>
          <Botao href={ROTA_INICIO} variante="fantasma">
            Ver a página
          </Botao>
        </Form>
        <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
          {(
            [
              ["Pedidos hoje", d.site.pedidos],
              ["Abertos hoje", d.site.abertos],
              ["Barrados (spam)", d.site.barrados],
            ] as const
          ).map(([t, v]) => (
            <div key={t} className="rounded-xl border border-line p-3">
              <dt className="text-[0.7rem] font-bold text-ink-soft uppercase">{t}</dt>
              <dd className="text-xl font-display font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </Cartao>

      <Cartao titulo="Preços" dica="Em reais. Valem para o link do cliente, a página Anuncie e as próximas aprovações.">
        <details>
          <summary className="min-h-10 cursor-pointer py-2 text-[0.9rem] font-semibold">
            {PACOTES_A_VENDA.map((k) => `${PACOTES[k].nome}: ${formatarReais(d.precos.pacotes[k])}`).join(" · ")} · Mudar
          </summary>
          <Form key={JSON.stringify(d.precos)} method="post" className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {campos.map(([nome, texto, valor]) => (
              <label key={nome} className={rotulo}>
                {texto}
                <input name={nome} defaultValue={reais(valor)} inputMode="decimal" required className={CAMPO} />
              </label>
            ))}
            <div className="flex flex-col gap-3 border-t border-line pt-4 sm:col-span-2 lg:col-span-4">
              <p className="text-[0.9rem] font-bold">Destaques (extras): só aparece para o cliente o que estiver marcado em “Oferecer”.</p>
              {CODIGOS_EXTRA.map((c) => (
                <fieldset key={c} className="flex flex-col gap-2 rounded-xl border border-line p-3">
                  <label className="flex min-h-9 items-center gap-2 text-[0.9rem] font-semibold">
                    <input type="checkbox" name={`ea_${c}`} value="1" defaultChecked={d.precos.extrasAtivos[c]} className="size-4 accent-[var(--brand)]" />
                    Oferecer: {EXTRAS[c].nome}
                  </label>
                  <p className="text-[0.75rem] text-ink-soft">{EXTRAS[c].descricao}</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {Object.entries(EXTRAS[c].opcoes).map(([o, cfg]) => (
                      <label key={o} className={rotulo}>
                        {cfg.rotulo} (padrão {formatarReais(cfg.centavos)})
                        <input name={`e_${c}_${o}`} defaultValue={reais(d.precos.extras[c][o])} inputMode="decimal" required className={CAMPO} />
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
              {/* o intent fica nos botões: um campo escondido com o mesmo nome venceria o do "Voltar ao padrão" */}
              <Botao type="submit" name="intent" value="precos" variante="primario" ocupado={ocupado}>
                Salvar preços
              </Botao>
              <Botao type="submit" name="intent" value="precos_padrao" formNoValidate disabled={ocupado}>
                Voltar ao padrão
              </Botao>
            </div>
          </Form>
        </details>
      </Cartao>

      <FormasDePagamento d={d} ocupado={ocupado} />

      <Cartao titulo="Agenda dos destaques" dica="Ativos e agendados nas próximas 2 semanas.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {CODIGOS_EXTRA.filter((c) => EXTRAS[c].capacidade != null).map((c) => {
            const itens = d.agenda.filter((b) => b.kind === c);
            const prox = d.vagas[c];
            return (
              <div key={c} className="flex min-w-0 flex-col gap-2 rounded-xl border border-line p-3">
                <p className="text-[0.85rem] font-bold">{EXTRAS[c].nome}</p>
                <ul className="flex flex-col divide-y divide-line text-[0.8rem]">
                  {itens.map((b) => (
                    <li key={b.id} className="flex flex-col gap-1 py-2">
                      <span className="tabular-nums">
                        {quandoBR(b.startsAt)} até {b.endsAt ? quandoBR(b.endsAt) : "sempre"}
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <Link to={`/admin/patrocinado/${b.orderId}`} className="truncate font-semibold underline">
                          #{b.orderId} {b.anunciante}
                        </Link>
                        <Selo tom={Date.parse(b.startsAt) <= Date.parse(d.agora) ? "ok" : "neutro"}>{Date.parse(b.startsAt) <= Date.parse(d.agora) ? "ativo" : "agendado"}</Selo>
                      </span>
                    </li>
                  ))}
                  {itens.length === 0 && <li className="py-2 text-ink-soft">Nenhum destaque agendado.</li>}
                </ul>
                {prox && <p className="text-[0.75rem] text-ink-soft">Próxima vaga livre: {Date.parse(prox) <= Date.parse(d.agora) + 60_000 ? "agora" : quandoBR(prox)}</p>}
              </div>
            );
          })}
        </div>
      </Cartao>

      <Cartao titulo="Modelos de resposta (e-mails que chegam)" dica="Copie, cole na resposta e troque o [nome].">
        <div className="divide-y divide-line border-y border-line">
          {d.modelos.map((m) => (
            <details key={m.id}>
              <summary className="min-h-11 cursor-pointer py-2">
                <span className="text-[0.9rem] font-semibold">{m.titulo}</span>
                <span className="block text-[0.75rem] text-ink-soft">{m.quando}</span>
              </summary>
              <div className="flex flex-col gap-3 pb-4">
                <Copiar valor={m.assunto} rotulo="Copiar assunto" />
                <CopiarFormatado html={m.html} textoSimples={m.texto} />
              </div>
            </details>
          ))}
        </div>
        <details className="mt-3">
          <summary className="min-h-10 cursor-pointer py-2 text-[0.9rem] font-semibold">Assinatura com a logo (cadastrar uma vez no e-mail)</summary>
          <div className="mt-2">
            <CopiarFormatado html={d.assinatura} textoSimples={`Equipe ${SITE.name}\nanimeprofile.com.br · ${SITE.email}`} rotulo="Copiar assinatura" />
          </div>
        </details>
      </Cartao>

      <Cartao titulo="Mídia kit" dica="Página com números, público e preços (/midia-kit). Nasce desligada.">
        <Form method="post" className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="intent" value="kit-ativo" />
          <input type="hidden" name="ligar" value={d.kit.ativo ? "0" : "1"} />
          <Selo tom={d.kit.ativo ? "ok" : "neutro"}>{d.kit.ativo ? "No ar" : "Desligado"}</Selo>
          <Botao type="submit" variante={d.kit.ativo ? "secundario" : "primario"} ocupado={ocupado}>
            {d.kit.ativo ? "Desligar" : "Ligar mídia kit"}
          </Botao>
          <Botao href="/midia-kit" variante="fantasma">
            {d.kit.ativo ? "Abrir" : "Ver antes de ligar"}
          </Botao>
        </Form>
        <Form key={JSON.stringify(d.kit.manual)} method="post" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input type="hidden" name="intent" value="midia-kit" />
          {(
            [
              ["instagram", "Seguidores no Instagram"],
              ["indexadas", "Páginas no Google (Search Console)"],
            ] as [keyof ManualKit, string][]
          ).map(([k, texto]) => (
            <div key={k} className="contents">
              <label className={rotulo}>
                {texto}
                <input name={`${k}_valor`} type="number" min={0} defaultValue={d.kit.manual[k].valor ?? ""} className={CAMPO} />
              </label>
              <label className={rotulo}>
                {estadoManual(d.kit.manual[k], d.kit.hoje) === "vencido" ? "Contado em (vencido: atualize)" : "Contado em (vale 90 dias)"}
                <input name={`${k}_data`} type="date" max={d.kit.hoje} defaultValue={d.kit.manual[k].data ?? d.kit.hoje} className={CAMPO} />
              </label>
            </div>
          ))}
          <Botao type="submit" ocupado={ocupado} className="sm:justify-self-start">
            Salvar números
          </Botao>
        </Form>
      </Cartao>
    </div>
  );
}
