// Anuncie: venda da matéria patrocinada, preços, regras e termos do conteúdo pago (/conteudo-patrocinado redireciona
// para cá). Plano: docs/plano-anuncie.md (Tela 1). Sem <AdSlot> nesta página.
import { Check, Download, ImageIcon, X } from "lucide-react";
import { Link } from "react-router";
import type { Route } from "./+types/anuncie";
import { PacotesPatrocinado } from "~/components/PacotesPatrocinado";
import { BOTAO_MARCA, BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO, CARTAO, Pilula } from "~/components/base";
import { Abertura, Sanfona, Titulo } from "~/components/institucional/Pecas";
import { SeloPublicidade } from "~/components/posts";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { SITE } from "~/lib/site";
import { NUNCA, SEMPRE } from "~/midia-kit/config";
import { kitAtivo } from "~/midia-kit/manual.server";
import { mailtoKit, mesAnoBR, todayInBrazil } from "~/midia-kit/regras";
import { autoatendimentoAberto } from "~/patrocinado/autoatendimento.server";
import { EXTRAS, PRECO_LANCAMENTO, RESPOSTA_DIAS_UTEIS } from "~/patrocinado/config";
import { aPartirDe, CODIGOS_EXTRA, formatarReais } from "~/patrocinado/precos";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { fraseFatura, meiosCurto, meiosNaPagina } from "~/patrocinado/meios";
import { meiosAtivos } from "~/patrocinado/meios.server";
import { hasDatabase } from "~/server/db.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "anuncie");
  const precos = await carregarPrecos();
  return { meios: await meiosAtivos(), precos, aPartir: aPartirDe(precos), aberto: hasDatabase() && (await autoatendimentoAberto()), kit: (await kitAtivo()) ? mesAnoBR(todayInBrazil()) : null };
}

export const meta = ({ loaderData }: Route.MetaArgs) =>
  seo({
    title: "Anuncie: matéria patrocinada, preços e regras",
    description: `Anuncie no ${SITE.name}: matéria patrocinada a partir de ${formatarReais(loaderData?.aPartir ?? 1990)}${PRECO_LANCAMENTO ? " (preço de lançamento)" : ""}, sempre marcada como publicidade. Preços, regras e como pedir.`,
    path: "/anuncie",
  });

const porEmail = mailtoKit(SITE.email, "Publicidade", [
  `Olá, equipe ${SITE.name}.`,
  "",
  "Marca, produto ou projeto:",
  "Site ou rede social:",
  "Pacote (matéria pequena ou maior):",
  "Sobre o que é a matéria:",
  "Quando gostaria de publicar:",
]);

const LINK = "inline-flex min-h-11 items-center font-semibold text-link hover:underline";

/** Como a matéria paga aparece na lista de notícias: o selo e o nome de quem pagou vêm antes do título. */
function Exemplo() {
  return (
    <figure className="relative">
      <div className={`${CARTAO} overflow-clip rounded-3xl! lg:ml-auto lg:max-w-120`}>
        <div aria-hidden className="grid aspect-video place-items-center bg-[linear-gradient(135deg,#7d1f1b,#c2352b_55%,#e0786c)] text-white/85">
          <span className="flex flex-col items-center gap-2 text-sm font-semibold">
            <ImageIcon className="size-10" /> A sua imagem de capa
          </span>
        </div>
        <div className="p-5 sm:p-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <SeloPublicidade tamanho="md" /> por Sua Marca
          </p>
          <p className="mt-3 font-display text-xl leading-snug font-bold text-balance sm:text-2xl">O título da sua matéria aparece aqui, como o de qualquer outra</p>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">E um resumo curto, para a pessoa saber do que se trata antes de abrir.</p>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-ink-soft lg:ml-auto lg:max-w-120">Exemplo de como a sua matéria aparece na lista.</figcaption>
    </figure>
  );
}

const Regras = ({ titulo, itens, sim }: { titulo: string; itens: string[]; sim: boolean }) => (
  <div>
    <h3 className="font-display text-xl font-bold">{titulo}</h3>
    <ul className="mt-3 space-y-3">
      {itens.map((i) => (
        <li key={i} className="flex gap-3 leading-relaxed text-pretty">
          <span aria-hidden className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${sim ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand dark:text-glow"}`}>
            {sim ? <Check className="size-4" /> : <X className="size-4" />}
          </span>
          {i}
        </li>
      ))}
    </ul>
  </div>
);

export default function Anuncie({ loaderData }: Route.ComponentProps) {
  const { meios, precos, aPartir, aberto, kit } = loaderData;
  const destaques = CODIGOS_EXTRA.filter((c) => precos.extrasAtivos[c]);
  // Com o pedido pelo site aberto, os botões levam para o formulário; senão, para o e-mail.
  const pedir = aberto ? "/anuncie/pedir" : porEmail;
  // Com destaques à venda, "nunca na home" deixa de ser verdade: a home entra, mas só com destaque pago.
  const nunca = destaques.length ? NUNCA.map((n) => (n.startsWith("Entrar na home") ? "Entrar nas “mais lidas”, no RSS ou nas redes do site. Na home, só com um destaque pago" : n)) : NUNCA;
  const passos = [
    aberto
      ? { t: "Peça o seu link", d: <>Com nome e e-mail, ele chega na hora.</> }
      : { t: "Escreva para nós", d: <>Conte o que quer divulgar em <a href={porEmail} className="font-semibold break-words text-link underline underline-offset-3">{SITE.email}</a>, com o assunto “Publicidade”. Mandamos o seu link pessoal em até {RESPOSTA_DIAS_UTEIS} dias úteis.</> },
    { t: "Monte a matéria", d: <>Pelo link: texto, imagens, links, pacote, editoria (Notícias ou Artigos) e data.</> },
    { t: "A redação revisa", d: <>Em até {RESPOSTA_DIAS_UTEIS} dias úteis ela aprova, pede um ajuste ou recusa.</> },
    { t: "Pague e publique", d: <>Só com a matéria aprovada aparece o pagamento, por {meiosCurto(meios)}{meios.stripe ? ", inclusive de fora do Brasil" : ""}. Confirmado, ela entra no ar na hora ou na data que você escolheu.</> },
  ];
  return (
    <>
      <Abertura
        label="Publicidade"
        title="Anuncie no"
        destaque={SITE.name}
        intro="Uma matéria sobre a sua marca, com preço fechado, para quem acompanha anime e mangá em português. Sempre marcada como publicidade e revisada pela redação antes de ir ao ar."
        acoes={
          <>
            <a href={pedir} className={`${BOTAO_MARCA} min-h-12 px-7 text-base max-sm:w-full`}>
              Pedir uma matéria
            </a>
            <a href="#pacotes" className={LINK}>
              A partir de {formatarReais(aPartir)}
            </a>
          </>
        }
      >
        <Exemplo />
      </Abertura>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-14 sm:gap-20`}>
        <section id="patrocinado" aria-labelledby="patrocinado-t" className="scroll-mt-24">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Titulo id="patrocinado-t" texto="O preço inclui a revisão da redação. Se não aprovarmos, nada é cobrado.">
              Quanto custa uma matéria
            </Titulo>
            {PRECO_LANCAMENTO && <Pilula tom="coin">Preço de lançamento</Pilula>}
          </div>
          <div id="pacotes" className="mt-5 scroll-mt-24">
            <PacotesPatrocinado precos={precos} />
          </div>
        </section>

        <section id="como-funciona" aria-labelledby="como-funciona-t" className="scroll-mt-24">
          <Titulo id="como-funciona-t">Como funciona</Titulo>
          <ol className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 sm:mt-7 sm:grid-cols-2 xl:grid-cols-4">
            {passos.map((p, i) => (
              <li key={p.t} className="flex gap-4 border-t-2 border-brand pt-4 xl:flex-col xl:gap-1.5">
                <span aria-hidden className="font-display text-4xl leading-none font-bold text-brand tabular-nums dark:text-glow">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold">{p.t}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-pretty text-ink-soft">{p.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {destaques.length > 0 && (
          <section id="destaques" aria-labelledby="destaques-t" className="scroll-mt-24">
            <Titulo id="destaques-t" texto="Opcionais e por pouco tempo, sempre com o selo Publicidade. Começam quando a matéria entra no ar ou, se o lugar estiver ocupado, na próxima vaga.">
              Quer aparecer mais?
            </Titulo>
            <ul className="mt-5 divide-y divide-line border-y border-line">
              {destaques.map((c) => {
                const vagas = EXTRAS[c].capacidade;
                return (
                  <li key={c} className="grid grid-cols-1 gap-x-10 gap-y-3 py-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                    <div>
                      <h3 className="font-display text-lg font-bold sm:text-xl">{EXTRAS[c].nome}</h3>
                      <p className="mt-0.5 text-[15px] text-ink-soft">
                        {EXTRAS[c].descricao}
                        {vagas != null && ` ${vagas === 1 ? "Um anunciante por vez." : `Até ${vagas} ao mesmo tempo.`}`}
                      </p>
                    </div>
                    <dl className="flex gap-2">
                      {Object.entries(EXTRAS[c].opcoes).map(([o, cfg]) => (
                        <div key={o} className="min-w-24 flex-1 rounded-2xl bg-sunken px-3 py-2.5 text-center">
                          <dt className="text-sm text-ink-soft">{cfg.rotulo}</dt>
                          <dd className="font-bold whitespace-nowrap tabular-nums">{formatarReais(precos.extras[c][o])}</dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section aria-labelledby="regras-t" className="rounded-3xl bg-surface p-5 shadow-card sm:p-8 lg:p-10">
          <Titulo id="regras-t">O que vale para toda matéria paga</Titulo>
          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
            <Regras titulo="Sempre" itens={SEMPRE} sim />
            <Regras titulo="Nunca" itens={nunca} sim={false} />
          </div>
        </section>

        {kit && (
          <section id="midia-kit" aria-labelledby="midia-kit-t" className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-10">
            <Titulo id="midia-kit-t" texto={`Visitas com fonte e data, editorias, pacotes e regras. Atualizado em ${kit}.`}>
              Mídia kit
            </Titulo>
            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
              <Link to="/midia-kit" className={BOTAO_MARCA_QUADRADO}>
                Ver mídia kit
              </Link>
              <a href="/midia-kit?pdf=1" className={BOTAO_SECUNDARIO}>
                <Download className="size-4" aria-hidden /> Baixar PDF
              </a>
            </div>
          </section>
        )}

        <section aria-labelledby="detalhes-t" className="grid grid-cols-1 gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Titulo id="detalhes-t" texto="As regras completas, para não haver surpresa.">
              Antes de pedir
            </Titulo>
            <a href={pedir} className={`${BOTAO_MARCA} mt-5 max-lg:hidden`}>
              Pedir uma matéria
            </a>
          </div>
          <Sanfona
            itens={[
              {
                id: "nao-aceitamos", titulo: "O que não aceitamos", aberta: true,
                conteudo: (
                  <p>
                    Apostas, cassino e jogos de azar; criptomoedas, NFT ou investimentos com promessa de ganho; remédios, suplementos e tratamentos de saúde; conteúdo +18, bebida alcoólica, tabaco ou vape;
                    sites e apps não oficiais de anime e mangá, pirataria, produtos ilegais ou suspeita de golpe; divulgação de outro site de notícias de anime; texto já publicado em outro lugar. A recusa não custa nada.
                  </p>
                ),
              },
              {
                id: "regras", titulo: "Como a matéria aparece",
                conteudo: (
                  <ul>
                    <li>Em Notícias ou Artigos, na categoria “Publicidade”, com o selo “Publicidade” e o nome do anunciante. Nunca em quiz, nota ou ranking.</li>
                    <li>Todos os links pagos são marcados como patrocinados para o Google (rel="sponsored").</li>
                    <li>Fazemos pequenas correções de português e formatação sem aviso. Mudança de sentido, só pedindo ajuste a você.</li>
                    <li>A matéria patrocinada não entra no RSS, nas “mais lidas” nem nas redes sociais do site. Na home e nas listas de destaque, só com um destaque pago. Comentários: você escolhe (fechados por padrão).</li>
                  </ul>
                ),
              },
              { id: "pagamento", titulo: "Pagamento", conteudo: <p>À vista, por {meios.mp && meios.stripe ? "Pix ou cartão, pelo Mercado Pago, ou cartão emitido fora do Brasil, pela Stripe" : meiosNaPagina(meios)}, só depois da aprovação. O cartão não passa pelo nosso site. {fraseFatura(meios)}</p> },
              {
                id: "tempo-no-ar", titulo: "Tempo no ar",
                conteudo: (
                  <p>
                    Ao vencer o prazo escolhido, a matéria sai do site e do mapa do site; antes disso avisamos por e-mail, com a opção de prorrogar. O {SITE.name} pode tirar do ar antes do prazo, sem reembolso, se o
                    conteúdo ou o site dos links passar a violar a lei ou estas regras; nesse caso avisamos por e-mail.
                  </p>
                ),
              },
              { id: "reembolso", titulo: "Reembolso", conteudo: <p>Depois de publicada, não há reembolso. Se a publicação estiver agendada e ainda não tiver ido ao ar, responda o e-mail para cancelar.</p> },
              {
                id: "independencia", titulo: "Independência",
                conteudo: (
                  <p>
                    O patrocínio nunca compra nota, ranking, Top 10, quiz nem lugar em lista, e não muda a cobertura editorial. Veja os <Link to="/legal/padroes-editoriais">padrões editoriais</Link>.
                  </p>
                ),
              },
              { id: "relatorio", titulo: "Relatório de visitas", conteudo: <p>Não enviamos relatório de visitas das matérias patrocinadas.</p> },
              { id: "banners", titulo: "Banners", conteudo: <p>Os banners do site são do Google AdSense: o Google escolhe e vende esses anúncios. Não vendemos espaço de banner direto nem mudamos onde eles aparecem.</p> },
              {
                id: "contato", titulo: "Ainda com dúvida?",
                conteudo: (
                  <p>
                    Escreva para <a href={porEmail}>{SITE.email}</a> com o assunto “Publicidade”. Respondemos em até {RESPOSTA_DIAS_UTEIS} dias úteis.
                  </p>
                ),
              },
            ]}
          />
          <a href={pedir} className={`${BOTAO_MARCA} min-h-12 text-base lg:hidden`}>
            Pedir uma matéria
          </a>
        </section>
      </div>
    </>
  );
}
