// /anuncie/pedir: a pessoa informa nome e e-mail e recebe o link pessoal (docs/plano-anuncie.md, Tela 2).
// Noindex, fora do sitemap, sem anúncios. Sem cache: o carimbo é por visita. Só abre com o e-mail (SMTP) pronto; o Mercado Pago só é preciso na hora de aprovar.
import { useEffect, useRef, useState } from "react";
import { data, Form, Link, useNavigation } from "react-router";
import type { Route } from "./+types/patrocinado-inicio";
import { BOTAO_MARCA, BotaoMarca, Cartao, Eyebrow } from "~/components/base";
import { PageHeader } from "~/components/PageHeader";
import { Faixa, inputCls, Opcao, rotulo } from "~/components/patrocinado/form-ui";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { SITE } from "~/lib/site";
import { mailtoKit } from "~/midia-kit/regras";
import { autoatendimentoAberto, carimbo, pedirPeloSite } from "~/patrocinado/autoatendimento.server";
import { RESPOSTA_DIAS_UTEIS, SITE_NOME } from "~/patrocinado/config";
import { aPartirDe, formatarReais } from "~/patrocinado/precos";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { hasDatabase } from "~/server/db.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

const SEM_CACHE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, follow" };

export const meta = () => [{ title: `Pedir uma matéria patrocinada | ${SITE_NOME}` }, { name: "robots", content: "noindex, follow" }];

export function headers({ loaderHeaders, actionHeaders }: Route.HeadersArgs) {
  // Junta os dois: no GET o actionHeaders vem vazio e não pode apagar o Cache-Control/X-Robots-Tag do loader.
  const h = new Headers(loaderHeaders);
  actionHeaders?.forEach((v, k) => h.set(k, v));
  return h;
}

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "anuncie");
  const aberto = hasDatabase() && (await autoatendimentoAberto());
  return data({ aberto, carimbo: aberto ? carimbo() : "", aPartir: aPartirDe(await carregarPrecos()) }, { headers: SEM_CACHE });
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "anuncie");
  if (!hasDatabase()) return data({ erros: ["No momento, os pedidos são feitos por e-mail."] }, { status: 400, headers: SEM_CACHE });
  const f = await request.formData();
  const r = await pedirPeloSite(request, f);
  const email = String(f.get("email") ?? "").trim().toLowerCase().slice(0, 190);
  if ("ok" in r) return data({ ok: true as const, email }, { headers: SEM_CACHE });
  if ("erro" in r) return data({ limite: true as const }, { status: 429, headers: SEM_CACHE });
  return data({ erros: r.erros }, { status: 400, headers: SEM_CACHE });
}

// Os valores são os do núcleo (iguais nos 4 sites); os textos são deste site.
const TIPOS = [
  { id: "jogo", nome: "Jogo ou app", dica: "Jogo com pegada anime, app ou ferramenta." },
  { id: "loja", nome: "Loja, produto ou serviço", dica: "Produtos geek, mangás, figures, cursos, serviços." },
  { id: "evento", nome: "Evento ou convenção", dica: "Convenções, encontros, campeonatos, lives especiais." },
  { id: "outro", nome: "Obra, canal ou outro", dica: "Mangá ou webtoon autoral, canal, VTuber, arte. Conte no link." },
] as const;

const PASSOS = [
  "Você recebe o link no e-mail",
  "Monta a matéria: texto, imagens, pacote e data",
  `A redação revisa em até ${RESPOSTA_DIAS_UTEIS} dias úteis`,
  "Aprovada, você paga por Pix ou cartão e ela entra no ar",
];

const link = "font-semibold text-link underline underline-offset-4";

export default function PedirMateria({ loaderData: d, actionData }: Route.ComponentProps) {
  const enviando = useNavigation().state !== "idle";
  const [tipo, setTipo] = useState("");
  const caixaErros = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const erros = actionData && "erros" in actionData ? actionData.erros : [];
  const limite = Boolean(actionData && "limite" in actionData);
  const enviado = actionData && "ok" in actionData ? actionData : null;
  const mailto = mailtoKit(SITE.email, "Publicidade", [`Olá, equipe ${SITE_NOME}.`, "", "O que quero divulgar:", "Site ou rede social:"]);

  useEffect(() => {
    if (erros.length) caixaErros.current?.focus();
  }, [erros]);
  useEffect(() => {
    if (enviado) titulo.current?.focus();
  }, [enviado]);

  return (
    <>
      <PageHeader
        label="Publicidade · Pedir uma matéria"
        title="Divulgue no"
        destaque={SITE_NOME}
        intro="Informe seu nome e e-mail. Mandamos na hora um link pessoal para você montar a matéria, escolher o pacote e ver o preço. Você só paga depois da aprovação."
      />
      <div className={`${PAGINA_SEM_TOPO} grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10`}>
        <div className="flex min-w-0 flex-col gap-5">
          {!d.aberto ? (
            <Faixa tom="aviso" titulo="Pedidos por e-mail">
              <p>No momento, os pedidos são feitos por e-mail.</p>
              <a href={mailto} className={`${BOTAO_MARCA} mt-1 w-fit`}>
                Escrever para contato@
              </a>
            </Faixa>
          ) : enviado ? (
            <Faixa tom="ok" titulo="Confira seu e-mail">
              <h2 ref={titulo} tabIndex={-1} className="font-display text-2xl font-bold focus:outline-none">
                O link está a caminho
              </h2>
              <p>
                Se o endereço <strong className="[overflow-wrap:anywhere]">{enviado.email}</strong> estiver certo, o link chega em até 5 minutos. Procure
                também em Spam e Promoções. O link vale 7 dias; se não abrir em 48 horas, ele é cancelado.
              </p>
              <p className="text-sm text-ink-soft">Não chegou? Escreva para {SITE.email}.</p>
            </Faixa>
          ) : (
            <>
              {limite && (
                <Faixa tom="aviso" titulo="Muitos pedidos">
                  <p>Recebemos muitos pedidos deste endereço hoje. Tente amanhã ou escreva para {SITE.email}.</p>
                </Faixa>
              )}
              <Cartao>
                <Form method="post" className="relative flex flex-col gap-5" aria-busy={enviando}>
                  {erros.length > 0 && (
                    <div ref={caixaErros} tabIndex={-1} role="alert" className="rounded-xl border border-warn/40 bg-warn-soft p-4 focus:outline-none">
                      <p className="text-xs font-bold tracking-wider text-warn uppercase">Confira os campos</p>
                      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
                        {erros.map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <fieldset disabled={limite} className="flex min-w-0 flex-col gap-5">
                    <label className="flex flex-col gap-1.5">
                      <span className={rotulo}>Seu nome</span>
                      <input name="nome" autoComplete="name" required minLength={2} maxLength={60} className={inputCls} />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className={rotulo}>Seu e-mail</span>
                      <input name="email" type="email" autoComplete="email" required maxLength={190} className={inputCls} />
                      <span className="text-xs text-ink-soft">O link pessoal chega neste e-mail. Abrir o link confirma que o e-mail é seu.</span>
                    </label>

                    <div className="flex flex-col gap-2">
                      <span className={rotulo} id="rotulo-tipo">
                        O que você quer divulgar?
                      </span>
                      <div role="radiogroup" aria-labelledby="rotulo-tipo" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {TIPOS.map((t) => (
                          <Opcao key={t.id} name="tipo" value={t.id} checked={tipo === t.id} onChange={() => setTipo(t.id)}>
                            <span className="text-sm font-semibold">{t.nome}</span>
                            <span className="text-xs text-ink-soft">{t.dica}</span>
                          </Opcao>
                        ))}
                      </div>
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className={rotulo}>Link (opcional)</span>
                      <input name="link" type="url" maxLength={300} placeholder="https://..." className={inputCls} />
                      <span className="text-xs text-ink-soft">Página do projeto, loja ou rede social.</span>
                    </label>

                    {/* Isca: invisível e fora da ordem de Tab; quem preenche é robô. */}
                    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                      <label>
                        Não preencha
                        <input name="empresa" tabIndex={-1} autoComplete="off" />
                      </label>
                    </div>
                    <input type="hidden" name="t" value={d.carimbo} />

                    <label className="flex items-start gap-3">
                      <input type="checkbox" name="termos" value="1" required className="mt-1 size-4 accent-[var(--brand)]" />
                      <span>
                        Li o que{" "}
                        <Link to="/anuncie#nao-aceitamos" className={link}>
                          não aceitamos
                        </Link>{" "}
                        (apostas, cripto, +18, pirataria...).
                      </span>
                    </label>

                    <BotaoMarca type="submit" quadrado carregando={enviando} className="min-h-14 w-full text-base">
                      {enviando ? "Enviando…" : "Receber meu link"}
                    </BotaoMarca>
                  </fieldset>
                </Form>
              </Cartao>
            </>
          )}
          <p className="text-sm text-ink-soft">Prefere por e-mail? Escreva para {SITE.email} com o assunto “Publicidade”.</p>
        </div>

        <aside className="self-start lg:sticky lg:top-24">
          <Cartao className="flex flex-col gap-4">
            <Eyebrow>Como funciona</Eyebrow>
            <ol className="flex flex-col gap-3">
              {PASSOS.map((p, i) => (
                <li key={p} className="flex items-start gap-3 text-sm">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand dark:text-glow">{i + 1}</span>
                  <span className="pt-1.5">{p}</span>
                </li>
              ))}
            </ol>
            <div className="border-t border-dashed border-line pt-4">
              <p className="text-xs font-bold tracking-wider text-ink-soft uppercase">A partir de</p>
              <p className="font-display text-4xl font-bold tabular-nums">{formatarReais(d.aPartir)}</p>
            </div>
            <p className="text-sm text-ink-soft">Se não aprovarmos, nada é cobrado.</p>
            <Link to="/anuncie#patrocinado" className={link}>
              Ver pacotes e regras
            </Link>
          </Cartao>
        </aside>
      </div>
    </>
  );
}
