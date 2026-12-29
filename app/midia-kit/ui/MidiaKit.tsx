// Tela do mídia kit [COMUM na estrutura; visual do site]. Uma "folha" com capa e 7 blocos; na impressão vira PDF A4
// (midia-kit.css). Plano: docs/plano-anuncie.md (Tela 6). Classes "mk-*" são os ganchos da impressão.
import { Download } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { PacotesPatrocinado } from "~/components/PacotesPatrocinado";
import { BOTAO_MARCA_QUADRADO, BOTAO_SECUNDARIO } from "~/components/base";
import { PAGINA } from "~/lib/layout";
import { SITE } from "~/lib/site";
import { MARCA_FATURA, REDE, RESPOSTA_DIAS_UTEIS } from "~/patrocinado/config";
import { meiosCurto, meiosNaPagina, type Meios } from "~/patrocinado/meios";
import type { TabelaPrecos } from "~/patrocinado/precos";
import { ARQUIVO, ASSUNTO, KIT, NUNCA, PARCERIAS_ATIVAS, ROTA_KIT, SEMPRE } from "../config";
import { ESTE_SITE, REDE_KEST } from "../rede";
import { addDays, formatDateBR, mailtoKit, mesAnoBR, MIN_DIAS, numeroBR, type DadosKit } from "../regras";

const ACC = "mk-acc text-brand dark:text-glow";
const APOIO = "mk-apoio text-ink-soft";
const CARD = "mk-card rounded-xl border border-line bg-surface p-4";
const sec = "mk-sec flex flex-col gap-5 border-b border-line p-6 sm:p-10";

function useCopiar(texto: string, rotulo: string) {
  const [estado, setEstado] = useState<"" | "ok" | "erro">("");
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado("ok");
    } catch {
      setEstado("erro");
    }
    setTimeout(() => setEstado(""), 2000);
  };
  return { copiar, rotulo: estado === "ok" ? "Copiado ✓" : estado === "erro" ? "Não deu: copie à mão" : rotulo };
}

function Cabeca({ n, children }: { n: string; children: string }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-line pb-3">
      <span className={`font-display text-sm font-bold ${ACC}`}>{n}</span>
      <h2 className="font-display text-2xl font-bold sm:text-3xl">{children}</h2>
    </div>
  );
}

const Sub = ({ children }: { children: ReactNode }) => <h3 className={`text-xs font-bold tracking-wider uppercase ${ACC}`}>{children}</h3>;

export function MidiaKit({ dados, precos, pdf, meios, pedirPeloSite }: { dados: DadosKit; precos: TabelaPrecos; pdf: boolean; meios: Meios; pedirPeloSite: boolean }) {
  const url = `${SITE.url}${ROTA_KIT}`;
  const link = useCopiar(url, "Copiar link");
  const email = useCopiar(SITE.email, "Copiar e-mail");
  const escrever = mailtoKit(SITE.email, ASSUNTO, KIT.corpoEmail);
  const v = dados.visitas;
  const passos = [pedirPeloSite ? KIT.passoPedirPeloSite : KIT.passoPedirPorEmail, ...KIT.passos.map((t) => t.replace("{meios}", meiosCurto(meios)))];

  function baixarPdf() {
    const antes = document.title;
    document.title = `${ARQUIVO} - ${dados.hoje.slice(0, 7)}`; // nome sugerido do arquivo
    window.print();
    setTimeout(() => (document.title = antes), 1000);
  }
  useEffect(() => {
    if (pdf) setTimeout(baixarPdf, 400);
  }, [pdf]); // eslint-disable-line react-hooks/exhaustive-deps

  const nVisitas = dados.numeros.filter((x) => ["visitantes", "paginas", "media", "celular", "busca"].includes(x.id)).length;

  return (
    <div className={`mk-page ${PAGINA}`}>
      <div className="mx-auto flex max-w-[1000px] flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link to="/anuncie" className="inline-flex min-h-11 items-center text-sm font-semibold text-link underline underline-offset-4">
            ‹ Anuncie
          </Link>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={baixarPdf} className={BOTAO_MARCA_QUADRADO}>
              <Download className="size-4" aria-hidden />
              Baixar PDF
            </button>
            <button type="button" onClick={link.copiar} className={BOTAO_SECUNDARIO}>
              <span role="status" aria-live="polite">
                {link.rotulo}
              </span>
            </button>
          </div>
          <p className="w-full text-right text-xs text-ink-soft">No diálogo, escolha “Salvar como PDF”.</p>
        </div>

        <article className="mk-sheet overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <header className="mk-cover relative flex flex-col gap-6 bg-night p-6 text-night-ink sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="flex items-center gap-3">
                <img src="/logo-192.png" alt="" width={44} height={44} className="size-11 rounded-xl" />
                <span className="font-display text-xl font-bold">{SITE.name}</span>
              </span>
              <div className="text-right text-xs font-bold">
                <p className="mk-acc tracking-[0.2em] text-glow uppercase">Mídia kit · {mesAnoBR(dados.hoje)}</p>
                <p className="opacity-70">{url.replace("https://", "")}</p>
              </div>
            </div>
            <h1 className="font-display text-[40px] leading-[0.95] font-bold sm:text-[72px]">
              {KIT.titulo.antes} <span className="mk-acc text-gradient-brand">{KIT.titulo.destaque}</span> {KIT.titulo.depois}
            </h1>
            <p className="max-w-[60ch] text-[1.05rem] leading-relaxed opacity-85">{KIT.lead}</p>
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-gradient-brand print:hidden" />
          </header>

          <section id="numeros" className={sec}>
            <Cabeca n="01">Números</Cabeca>
            {!v && (
              <p className="rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-[0.95rem]">
                {dados.coletaDesde
                  ? `A contagem de visitas começou em ${formatDateBR(dados.coletaDesde)}; os números aparecem a partir de ${formatDateBR(addDays(dados.coletaDesde, MIN_DIAS + 1))}.`
                  : "Números de visitas indisponíveis no momento. Peça os atuais por e-mail."}
              </p>
            )}
            <dl className="grid grid-cols-2 border-t border-l border-line sm:grid-cols-4">
              {dados.numeros.map((x) => (
                <div key={x.id} className="flex min-w-0 flex-col gap-1 border-r border-b border-line p-4 sm:p-5">
                  <dt className="text-[0.7rem] font-bold uppercase">{x.rotulo}</dt>
                  <dd className={`order-first font-display text-3xl font-bold tabular-nums sm:text-4xl ${x.destaque ? ACC : ""}`}>
                    {numeroBR(x.valor)}
                    {x.sufixo}
                  </dd>
                  <p className={`text-[0.7rem] leading-snug ${APOIO}`}>{x.apoio}</p>
                </div>
              ))}
            </dl>
            <p className={`text-xs leading-relaxed ${APOIO}`}>
              {KIT.notaNumeros}
              {v && nVisitas > 0 && ` Período: ${formatDateBR(v.de).slice(0, 5)} a ${formatDateBR(v.ate)}.`}
            </p>
          </section>

          <section id="publico" className={sec}>
            <Cabeca n="02">Quem lê</Cabeca>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <div className="flex flex-col gap-3">
                <p className="text-[1.05rem]">{KIT.publico.intro}</p>
                <Sub>O que procura</Sub>
                <ul className="flex flex-col gap-1.5">
                  {KIT.publico.procura.map((t) => (
                    <li key={t} className="flex gap-2 text-[0.95rem]">
                      <span aria-hidden className={ACC}>
                        ■
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              {dados.aparelhos && v && (
                <div className="flex flex-col gap-3">
                  <Sub>Aparelhos (últimos {v.dias} dias)</Sub>
                  <div
                    className="mk-bar flex h-3 w-full overflow-hidden rounded-full border border-line"
                    role="img"
                    aria-label={`Celular ${dados.aparelhos.celular}%, computador ${dados.aparelhos.computador}%, tablet ${dados.aparelhos.tablet}%`}
                  >
                    <div className="bg-brand" style={{ width: `${dados.aparelhos.celular}%` }} />
                    <div className="bg-ink-soft" style={{ width: `${dados.aparelhos.computador}%` }} />
                    <div className="bg-line" style={{ width: `${dados.aparelhos.tablet}%` }} />
                  </div>
                  <ul className="flex flex-col gap-1 text-sm">
                    {(
                      [
                        ["Celular", dados.aparelhos.celular, "bg-brand"],
                        ["Computador", dados.aparelhos.computador, "bg-ink-soft"],
                        ["Tablet", dados.aparelhos.tablet, "bg-line"],
                      ] as const
                    ).map(([nome, n, cor], i) => (
                      <li key={nome} className="flex items-center gap-2">
                        <span aria-hidden className={`mk-legenda-${i + 1} size-2.5 rounded-full ${cor}`} />
                        {nome} {n}%
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <p className={`text-xs ${APOIO}`}>{KIT.publico.nota}</p>
          </section>

          <section id="editorias" className={sec}>
            <Cabeca n="03">Editorias</Cabeca>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {KIT.editorias.map((e) => (
                <li key={e.nome} className={`${CARD} flex flex-col gap-2`}>
                  <span className="font-display text-xl font-bold">{e.nome}</span>
                  <p className={`text-sm leading-relaxed ${APOIO}`}>{e.texto}</p>
                  <div className="mt-auto flex flex-wrap items-center gap-2 text-[0.7rem] font-bold uppercase">
                    {dados.porEditoria[e.conta] != null && (
                      <span className={APOIO}>
                        {numeroBR(dados.porEditoria[e.conta])} {e.conta === "animes" ? "animes" : "matérias"}
                      </span>
                    )}
                    {e.aceita && <span className={`rounded-full border border-brand px-2 py-0.5 ${ACC}`}>Aceita patrocinado</span>}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section id="formatos" className={sec}>
            <Cabeca n="04">Formatos e preços</Cabeca>
            <PacotesPatrocinado precos={precos} variante="kit" />
            <p className="text-[0.95rem]">Você só paga depois da aprovação, por {meiosNaPagina(meios)}. Se não aprovarmos, nada é cobrado.</p>
            {PARCERIAS_ATIVAS && (
              <ul className="flex flex-col gap-1.5 text-[0.95rem]">
                {KIT.parcerias.map((p) => (
                  <li key={p.titulo}>
                    <strong>{p.titulo}</strong>: {p.texto}
                  </li>
                ))}
              </ul>
            )}
            <p className={`text-xs ${APOIO}`}>{KIT.bannerNota}</p>
          </section>

          <section id="regras" className={sec}>
            <Cabeca n="05">Regras</Cabeca>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(
                [
                  ["Sempre", SEMPRE, "✓", "mk-ok text-ok"],
                  ["Nunca", NUNCA, "✕", ACC],
                ] as const
              ).map(([titulo, itens, marca, cor]) => (
                <div key={titulo} className={CARD}>
                  <h3 className={`mb-2 font-display text-lg font-bold ${cor}`}>{titulo}</h3>
                  <ul className="flex flex-col gap-1.5">
                    {itens.map((t) => (
                      <li key={t} className="flex gap-2 text-[0.95rem]">
                        <span aria-hidden className={`font-bold ${cor}`}>
                          {marca}
                        </span>
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className={`text-xs ${APOIO}`}>
              Regras completas:{" "}
              <Link to="/anuncie#como-funciona" className="underline">
                {SITE.url.replace("https://", "")}/anuncie#como-funciona
              </Link>
            </p>
          </section>

          <section id="rede" className={sec}>
            <Cabeca n="06">Rede Kest</Cabeca>
            <p className="text-[0.95rem]">
              O {SITE.name} faz parte da Rede Kest, quatro sites independentes do mesmo responsável. Quer anunciar em mais de um? Peça por e-mail. Na
              fatura do cartão a cobrança pode aparecer como {MARCA_FATURA} ou {REDE}.
            </p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {REDE_KEST.map((s) => {
                const este = s.id === ESTE_SITE;
                return (
                  <li key={s.id} className={`mk-card flex min-w-0 flex-col gap-1 rounded-xl border p-4 ${este ? "border-brand bg-brand-soft" : "border-line"}`}>
                    {este && <span className={`text-[0.7rem] font-bold uppercase ${ACC}`}>Este site</span>}
                    <span className="font-display text-lg font-bold">{s.nome}</span>
                    {este ? (
                      <span className={`text-xs [overflow-wrap:anywhere] ${ACC}`}>{s.dominio}</span>
                    ) : (
                      <a href={`https://${s.dominio}`} rel="noopener" className={`py-1 text-xs [overflow-wrap:anywhere] hover:underline ${ACC}`}>
                        {s.dominio}
                      </a>
                    )}
                    <span className={`text-xs ${APOIO}`}>{s.assunto}</span>
                    <span className={`text-[0.7rem] font-bold uppercase ${s.patrocinado ? ACC : APOIO}`}>
                      {s.patrocinado ? "Patrocinado disponível" : "Em breve"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section id="contato" className="mk-sec flex flex-col gap-5 p-6 sm:p-10">
            <Cabeca n="07">Contato</Cabeca>
            <div className="mk-contact grid grid-cols-1 gap-6 rounded-2xl bg-gradient-brand p-6 text-white sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:p-8">
              <div className="flex min-w-0 flex-col gap-2">
                <p className="font-display text-3xl font-bold sm:text-4xl">Vamos conversar</p>
                <p className="text-base font-bold [overflow-wrap:anywhere] sm:text-lg">{SITE.email}</p>
                <p className="text-sm">Assunto “Publicidade” · resposta em até {RESPOSTA_DIAS_UTEIS} dias úteis</p>
                <ol className="mt-2 flex flex-col gap-1 text-sm">
                  {passos.map((t, i) => (
                    <li key={t}>
                      <span className="font-bold">{i + 1}.</span> {t}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex flex-col gap-2 print:hidden">
                <a href={escrever} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-5 text-sm font-bold text-[#a32b22]">
                  Escrever e-mail
                </a>
                <button type="button" onClick={email.copiar} className="min-h-12 rounded-xl border-2 border-white px-5 text-sm font-bold text-white">
                  {email.rotulo}
                </button>
              </div>
            </div>
          </section>

          <p className={`px-6 pb-6 text-[0.7rem] leading-relaxed sm:px-10 ${APOIO}`}>{KIT.rodape.replace("{data}", formatDateBR(dados.hoje))}</p>
        </article>
      </div>
    </div>
  );
}
