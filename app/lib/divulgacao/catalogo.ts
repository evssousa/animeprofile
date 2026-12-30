// As peças de divulgação paga. O código vai no utm_campaign do link e é o que o cadastro aceita guardar.
import { SITE } from "~/lib/site";

export type Formato = "Reel" | "Feed" | "Story";
export type Peca = { codigo: string; formato: Formato; nome: string; destino: string };

const p = (codigo: string, formato: Formato, nome: string, destino: string): Peca => ({ codigo, formato, nome, destino });

export const PECAS: Peca[] = [
  p("quarto-r1", "Reel", "Esse quarto está vazio", "/quarto"),
  p("quarto-f1", "Feed", "O quarto que você sempre quis", "/quarto"),
  p("quarto-s1", "Story", "Tem um quarto te esperando", "/quarto"),
  p("pacote-r1", "Reel", "Rasga", "/figurinhas"),
  p("pacote-f1", "Feed", "Seu primeiro pacote", "/figurinhas"),
  p("pacote-s1", "Story", "Rasga aqui", "/figurinhas"),
  p("bau-r1", "Reel", "Um baú por dia", "/check-in"),
  p("bau-f1", "Feed", "Um baú por dia, todo dia", "/check-in"),
  p("bau-s1", "Story", "O que tem no baú de hoje?", "/check-in"),
  p("site-r1", "Reel", "Otaku com 12 abas abertas", "/"),
  p("site-r2", "Reel", "Criei a conta, e agora?", "/cadastro"),
  p("site-r3", "Reel", "Seu perfil hoje: normal", "/cadastro"),
  p("site-f1", "Feed", "Tudo de anime num só lugar", "/"),
  p("site-f2", "Feed", "Seu primeiro dia aqui", "/cadastro"),
  p("site-f3", "Feed", "Bingo do otaku", "/"),
  p("site-s1", "Story", "Crie a conta, abra o pacote, monte o quarto", "/"),
];

/** A bio e os posts sem verba. */
export const BIO: Peca = p("bio", "Feed", "Link da bio e posts sem verba", "/");

export const pecaDe = (codigo: string | null | undefined): Peca | undefined => [...PECAS, BIO].find((x) => x.codigo === codigo);

export const linkDaPeca = (x: Peca) => `${SITE.url}${x.destino === "/" ? "/" : x.destino}?utm_source=instagram&utm_medium=${x === BIO ? "social" : "pago"}&utm_campaign=${x.codigo}`;

/** Como a contagem de visitas grava a entrada em visit_dims (dim 'campanha'). */
export const valorDaVisita = (x: Peca) => `instagram / ${x === BIO ? "social" : "pago"} / ${x.codigo}`;
