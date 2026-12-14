// Anuncie: venda da matéria patrocinada, preços, regras e termos do conteúdo pago (/conteudo-patrocinado redireciona
// para cá). Plano: docs/plano-anuncie.md (Tela 1). Sem <AdSlot> nesta página.
import { Link } from "react-router";
import type { Route } from "./+types/anuncie";
import { PageHeader } from "~/components/PageHeader";
import { PacotesPatrocinado } from "~/components/PacotesPatrocinado";
import { BOTAO_MARCA, Cartao, Eyebrow, Pilula } from "~/components/base";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { SITE } from "~/lib/site";
import { mailtoKit } from "~/midia-kit/regras";
import { autoatendimentoAberto } from "~/patrocinado/autoatendimento.server";
import { FRASE_FATURA, PRECO_LANCAMENTO, RESPOSTA_DIAS_UTEIS } from "~/patrocinado/config";
import { aPartirDe, formatarReais } from "~/patrocinado/precos";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { hasDatabase } from "~/server/db.server";

export const loader = async () => {
  const precos = await carregarPrecos();
  return { precos, aPartir: aPartirDe(precos), aberto: hasDatabase() && (await autoatendimentoAberto()) };
};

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

const LINK = "font-semibold text-link underline underline-offset-4";

const PASSOS = [
  "Você pede o link pessoal",
  "Monta a matéria: texto, imagens, pacote e data",
  `A redação revisa em até ${RESPOSTA_DIAS_UTEIS} dias úteis`,
  "Aprovada, você paga por Pix ou cartão e ela entra no ar",
];

const SEMPRE = [
  "Selo “Publicidade” no topo, nos cards e no fim do texto, com o nome de quem pagou",
  "Links pagos marcados como patrocinados para o Google",
  "Revisão da redação antes de publicar",
  "Sai do site e do Google quando o prazo vence",
];

const NUNCA = [
  "Nota, ranking, Top 10, quiz ou lugar em lista",
  "Entrar na home, nas “mais lidas”, no RSS ou nas redes do site",
  "Apostas, cripto ou NFT, remédios, conteúdo +18, bebida, vape ou tabaco",
  "Pirataria de anime ou mangá",
];

const Regras = ({ titulo, itens, marca, cor }: { titulo: string; itens: string[]; marca: string; cor: string }) => (
  <Cartao className="flex flex-col gap-3">
    <h3 className={`font-display text-lg font-bold ${cor}`}>{titulo}</h3>
    <ul className="flex flex-col gap-2 text-[0.95rem]">
      {itens.map((i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden className={`shrink-0 font-bold ${cor}`}>
            {marca}
          </span>
          {i}
        </li>
      ))}
    </ul>
  </Cartao>
);

export default function Anuncie({ loaderData }: Route.ComponentProps) {
  const { precos, aPartir, aberto } = loaderData;
  // Com o pedido pelo site aberto, os botões levam para o formulário; senão, para o e-mail.
  const pedir = aberto ? "/anuncie/pedir" : porEmail;
  return (
    <>
      <PageHeader
        label="Publicidade"
        title="Anuncie no"
        destaque={SITE.name}
        intro="Matéria patrocinada com preço fechado para falar com quem acompanha anime e mangá em português. Sempre marcada como publicidade e revisada pela redação antes de ir ao ar."
      />
      <div className={`${PAGINA_SEM_TOPO} grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12`}>
        <div className="flex min-w-0 flex-col gap-12">
          <section id="patrocinado" aria-labelledby="patrocinado-t" className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Eyebrow>Formato 01 · Preço fechado</Eyebrow>
              <h2 id="patrocinado-t" className="font-display text-2xl font-bold md:text-3xl">
                Matéria patrocinada
              </h2>
              <p className="max-w-[62ch] text-[1.05rem] leading-relaxed text-ink-soft">
                Você envia o texto, as imagens e os links; a redação revisa e, se aprovar, você paga e a matéria entra no ar marcada como publicidade,
                em Notícias ou Artigos.
              </p>
            </div>
            {PRECO_LANCAMENTO && (
              <Pilula tom="coin" className="self-start">
                Preço de lançamento
              </Pilula>
            )}
            <div id="pacotes">
              <PacotesPatrocinado precos={precos} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-wider text-ink-soft uppercase">Editorias</span>
              {["Notícias", "Artigos"].map((e) => (
                <span key={e} className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold">
                  {e}
                </span>
              ))}
              <span className="rounded-full border border-warn/40 bg-warn-soft px-3 py-1.5 text-xs font-bold text-warn">Quiz, notas e rankings: nunca</span>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
              <a href={pedir} className={`${BOTAO_MARCA} min-h-12 w-full text-base sm:w-auto`}>
                Pedir uma matéria
              </a>
              <a href="#como-funciona" className={`inline-flex min-h-11 items-center text-sm ${LINK}`}>
                Como funciona
              </a>
            </div>
          </section>

          <section aria-label="O que vale em toda matéria paga" className="grid gap-4 sm:grid-cols-2">
            <Regras titulo="Sempre" itens={SEMPRE} marca="✓" cor="text-ok" />
            <Regras titulo="Nunca" itens={NUNCA} marca="✕" cor="text-brand dark:text-glow" />
          </section>

          <aside id="banners" className="flex flex-col gap-2 rounded-2xl border border-dashed border-line p-5">
            <Eyebrow>Banners · Google AdSense</Eyebrow>
            <p className="text-[0.95rem] text-ink-soft">
              Os banners do site são do Google AdSense: o Google escolhe e vende esses anúncios. Não vendemos espaço de banner direto nem mudamos onde
              eles aparecem.
            </p>
          </aside>

          <article className="prose-ap max-w-[72ch]">
            <h2 id="como-funciona">Como funciona</h2>
            <ol>
              {aberto ? (
                <li>
                  <a href={pedir}>Peça o seu link pessoal</a> com nome e e-mail: ele chega na hora.
                </li>
              ) : (
                <li>
                  Escreva para <a href={porEmail}>{SITE.email}</a> com o assunto “Publicidade”, contando o que quer divulgar. Respondemos em até{" "}
                  {RESPOSTA_DIAS_UTEIS} dias úteis com um link pessoal.
                </li>
              )}
              <li>No link você monta a matéria: texto, imagens, links, pacote, editoria e data.</li>
              <li>A redação revisa em até {RESPOSTA_DIAS_UTEIS} dias úteis: aprova, pede um ajuste ou recusa.</li>
              <li>Só depois da aprovação aparece o pagamento, por Pix ou cartão, pelo Mercado Pago.</li>
              <li>Com o pagamento confirmado, a matéria entra no ar na hora ou na data que você escolheu.</li>
            </ol>

            <h2 id="regras">Como a matéria aparece</h2>
            <ul>
              <li>Em Notícias ou Artigos, na categoria “Publicidade”, com o selo “Publicidade” e o nome do anunciante. Nunca em quiz, nota ou ranking.</li>
              <li>Todos os links pagos são marcados como patrocinados para o Google (rel="sponsored").</li>
              <li>Fazemos pequenas correções de português e formatação sem aviso. Mudança de sentido, só pedindo ajuste a você.</li>
              <li>A matéria patrocinada não entra na home, nas “mais lidas”, no RSS nem nas redes sociais do site, e não tem comentários.</li>
            </ul>

            <h2 id="nao-aceitamos">O que não aceitamos</h2>
            <p>
              Apostas, cassino e jogos de azar; criptomoedas, NFT ou investimentos com promessa de ganho; remédios, suplementos e tratamentos de saúde;
              conteúdo +18, bebida alcoólica, tabaco ou vape; sites e apps não oficiais de anime e mangá, pirataria, produtos ilegais ou suspeita de
              golpe; divulgação de outro site de notícias de anime; texto já publicado em outro lugar. A recusa não custa nada.
            </p>

            <h2 id="independencia">Independência</h2>
            <p>
              O patrocínio nunca compra nota, ranking, Top 10, quiz nem lugar em lista, e não muda a cobertura editorial. Veja os{" "}
              <Link to="/legal/padroes-editoriais">padrões editoriais</Link>.
            </p>

            <h2 id="pagamento">Pagamento</h2>
            <p>Pix ou cartão à vista, pelo Mercado Pago, só depois da aprovação. O cartão não passa pelo nosso site. {FRASE_FATURA}</p>

            <h2 id="tempo-no-ar">Tempo no ar</h2>
            <p>
              Ao vencer o prazo escolhido, a matéria sai do site e do mapa do site; antes disso avisamos por e-mail, com a opção de prorrogar. O{" "}
              {SITE.name} pode tirar do ar antes do prazo, sem reembolso, se o conteúdo ou o site dos links passar a violar a lei ou estas regras; nesse
              caso avisamos por e-mail.
            </p>

            <h2 id="reembolso">Reembolso</h2>
            <p>Depois de publicada, não há reembolso. Se a publicação estiver agendada e ainda não tiver ido ao ar, responda o e-mail para cancelar.</p>

            <h2 id="relatorio">Relatório</h2>
            <p>Não enviamos relatório de visitas das matérias patrocinadas.</p>

            <h2 id="contato">Contato</h2>
            <p>
              Escreva para <a href={porEmail}>{SITE.email}</a> com o assunto “Publicidade”. Respondemos em até {RESPOSTA_DIAS_UTEIS} dias úteis.
            </p>
          </article>
        </div>

        <aside aria-label="Resumo" className="hidden lg:block">
          <Cartao className="sticky top-24 flex flex-col gap-4">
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
              <p className="font-display text-4xl font-bold tabular-nums">{formatarReais(aPartir)}</p>
            </div>
            <p className="text-sm text-ink-soft">Você só paga depois da aprovação. Se não aprovarmos, nada é cobrado.</p>
            <a href={pedir} className={`${BOTAO_MARCA} w-full`}>
              Pedir uma matéria
            </a>
          </Cartao>
        </aside>
      </div>
    </>
  );
}
