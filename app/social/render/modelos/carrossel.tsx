// Modelo C: carrossel (artigos, reviews e guias), 5 a 7 slides: capa, pontos/notas/requisitos e CTA final.
import { corNota, dec } from "~/social/core/nota";
import type { ReactElement } from "react";
import { COR, SOCIAL } from "../../config";
import { cortar, frasesInteiras } from "../../core/texto";
import type { EntradaSocial, Ponto } from "../../tipos";
import { ajustarTitulo, ANTON, Cabecalho, Chip, Faixa, Faixas, FundoFoto, linhasDoTitulo, MONO, quebrarTitulo, RodapeRevista, Seta, Tela, Topo, caixa } from "../ui";
import { alturaFaixas } from "./noticia";

export interface InsumosCarrossel {
  logo: string;
  logoGrande: string;
  grade: string;
  /** Capa 952×536 (guia de requisitos). */
  capa: string | null;
  /** Capa em 1080×1350 (fundo inteiro da capa do carrossel). */
  capaCheia: string | null;
  /** Retícula de mangá 1080×600. */
  reticula: string;
  /** Capa desfocada em 1080×1350 (fundo dos slides de dados de review e guia). */
  fundo?: string | null;
  /** Imagens dos pontos (952×600), na ordem dos pontos. */
  imagens: (string | null)[];
}

const nn = (i: number, t: number) => `${String(i).padStart(2, "0")}/${String(t).padStart(2, "0")}`;

function Titulo({ texto, tam, cor = COR.texto, largura = 952 }: { texto: string; tam: number; cor?: string; largura?: number }) {
  return <div style={{ display: "flex", fontWeight: 800, letterSpacing: -1, fontFamily: ANTON, fontSize: tam, lineHeight: 1.04, color: cor, width: largura }}>{caixa(texto)}</div>;
}

function Rod({ dir = "ARRASTA" }: { dir?: string }) {
  return (
    <div style={{ position: "absolute", left: 64, top: 1262, width: 952, display: "flex", justifyContent: "space-between", fontFamily: MONO, fontWeight: 700, fontSize: 22 }}>
      <div style={{ display: "flex", color: COR.apagado }}>{SOCIAL.dominio}</div>
      {dir ? (
        <div style={{ display: "flex", alignItems: "center", color: COR.destaque }}>
          {dir}
          <Seta cor={COR.destaque} tam={24} />
        </div>
      ) : (
        <div style={{ display: "flex" }} />
      )}
    </div>
  );
}

/** Capa do carrossel: o mesmo desenho do post de notícia (foto de fundo inteiro, título em faixas), com o convite para arrastar. */
function Capa({ e, ins, total, rotulo }: { e: EntradaSocial; ins: InsumosCarrossel; total: number; rotulo: string }) {
  const desc = frasesInteiras(e.excerpt || e.metaDescription || "", 120);
  const linhasDesc = desc ? Math.min(2, Math.max(1, Math.ceil(desc.length / 62))) : 0;
  const aj = ajustarTitulo(cortar(e.titulo, 110), 900, 3, [72, 66, 60, 54]);
  const linhas = quebrarTitulo(aj.texto, aj.tam, 900);
  const altDesc = linhasDesc ? 22 + linhasDesc * 38 : 0;
  const y = 1230 - altDesc - alturaFaixas(linhas.length, aj.tam) - 66;
  return (
    <Tela grade={ins.grade}>
      <FundoFoto foto={ins.capaCheia} reticula={ins.reticula} />
      <Cabecalho logo={ins.logo} direita={nn(1, total)} />
      {e.review && (
        <div style={{ position: "absolute", left: 800, top: 150, width: 224, height: 224, borderRadius: 28, backgroundColor: corNota(e.review.score), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: COR.sobreDestaque }}>
          <div style={{ display: "flex", fontWeight: 800, letterSpacing: -1, fontFamily: ANTON, fontSize: 124, lineHeight: 1 }}>{dec(e.review.score)}</div>
          <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 17 }}>{`MÉDIA DE ${e.review.critics.length} VEÍCULOS`}</div>
        </div>
      )}
      <div style={{ position: "absolute", left: 56, top: y, width: 968, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", marginBottom: 18 }}>
          <Chip texto={rotulo} />
        </div>
        <Faixas linhas={linhas} tam={aj.tam} />
        {desc && <div style={{ display: "flex", marginTop: 22, fontSize: 28, lineHeight: 1.35, color: "#e8e2e2", width: 920, maxHeight: linhasDesc * 38, overflow: "hidden" }}>{desc}</div>}
      </div>
      <RodapeRevista
        direita={
          <>
            ARRASTA PRO LADO
            <Seta cor={COR.destaque} tam={24} />
          </>
        }
      />
    </Tela>
  );
}

/** Número do item: selo grande na cor de destaque, inclinado como os selos de editoria. */
function NumeroItem({ n }: { n: number }) {
  return (
    <div style={{ display: "flex", alignSelf: "flex-start", alignItems: "center", backgroundColor: COR.destaque, color: "#ffffff", fontFamily: ANTON, fontWeight: 800, fontSize: 72, lineHeight: 1, letterSpacing: -2, padding: "10px 26px 14px", borderRadius: 14, transform: "rotate(-3deg)", boxShadow: "8px 8px 0 #111111" }}>
      {String(n).padStart(2, "0")}
    </div>
  );
}

/** Slide de item (artigo em lista): imagem de fundo inteiro, número em selo, título em faixas e o texto do item, ancorados no pé. */
function PontoSlide({ p, i, total, ins, imagem, rotulo }: { p: Ponto; i: number; total: number; ins: InsumosCarrossel; imagem: string | null; rotulo: string }) {
  const aj = ajustarTitulo(cortar(p.titulo, 70), 900, 3, [64, 58, 52]);
  const linhas = quebrarTitulo(aj.texto, aj.tam, 900);
  const linhasTexto = Math.min(5, Math.max(1, Math.ceil(p.texto.length / 52)));
  const y = 1230 - (22 + linhasTexto * 44) - alturaFaixas(linhas.length, aj.tam) - 112;
  return (
    <Tela grade={ins.grade}>
      <FundoFoto foto={imagem} reticula={ins.reticula} alturaBase={900} />
      <Cabecalho logo={ins.logo} direita={`${rotulo} · ${nn(i + 1, total)}`} />
      <div style={{ position: "absolute", left: 56, top: y, width: 968, display: "flex", flexDirection: "column" }}>
        <NumeroItem n={i} />
        <div style={{ display: "flex", marginTop: 26 }}>
          <Faixas linhas={linhas} tam={aj.tam} />
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: 32, lineHeight: 1.36, color: "#ece6e6", width: 940 }}>{p.texto}</div>
      </div>
      <RodapeRevista
        direita={
          <>
            ARRASTA
            <Seta cor={COR.destaque} tam={24} />
          </>
        }
      />
    </Tela>
  );
}

function VereditoSlide({ e, i, total, ins }: { e: EntradaSocial; i: number; total: number; ins: InsumosCarrossel }) {
  return (
    <Tela grade={ins.grade} fundo={ins.fundo ?? undefined} escuro={0.7}>
      <Cabecalho logo={ins.logo} direita={`REVIEW · ${nn(i, total)}`} />
      <div style={{ position: "absolute", left: 56, top: 130, display: "flex", fontWeight: 800, letterSpacing: -1, fontFamily: ANTON, fontSize: 300, lineHeight: 1, color: COR.destaque }}>“</div>
      <div style={{ position: "absolute", left: 56, top: 430, width: 968, display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: 52, lineHeight: 1.22 }}>{cortar(e.review!.verdict, 230)}</div>
      <div style={{ position: "absolute", left: 56, top: 1130, display: "flex" }}>
        <Chip texto={`NOTA MÉDIA ${dec(e.review!.score)} · ${e.review!.critics.length} VEÍCULOS`} />
      </div>
      <RodapeRevista direita="ARRASTA" />
    </Tela>
  );
}

/** Guia de requisitos: mínimo ao lado do recomendado, com todos os itens, em UM slide. */
function RequisitosTabela({ e, ins, i, total }: { e: EntradaSocial; ins: InsumosCarrossel; i: number; total: number }) {
  const linhas = (e.requisitos ?? []).slice(0, 5);
  const alturaLinha = Math.min(150, Math.floor(780 / Math.max(1, linhas.length)));
  return (
    <Tela grade={ins.grade} fundo={ins.fundo ?? undefined} escuro={0.58}>
      <Topo logo={ins.logo} tam={48} y={40} direita={`GUIA · ${nn(i, total)}`} />
      <div style={{ position: "absolute", left: 64, top: 130, display: "flex" }}>
        <Titulo texto="Mínimo x recomendado" tam={72} />
      </div>
      <div style={{ position: "absolute", left: 64, top: 250, width: 952, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", paddingBottom: 10, borderBottom: `2px solid ${COR.linhaSuave}`, fontFamily: MONO, fontWeight: 700, fontSize: 24 }}>
          <div style={{ display: "flex", width: 160, color: COR.apagado }} />
          <div style={{ display: "flex", flex: 1, color: COR.texto }}>MÍNIMO</div>
          <div style={{ display: "flex", flex: 1, color: COR.destaque }}>RECOMENDADO</div>
        </div>
        {linhas.map((l) => (
          <div key={l.rotulo} style={{ display: "flex", alignItems: "center", height: alturaLinha, borderBottom: `2px solid ${COR.linhaSuave}` }}>
            <div style={{ display: "flex", width: 160, fontFamily: MONO, fontWeight: 700, fontSize: 20, color: COR.apagado }}>{l.rotulo.replace("PLACA DE VÍDEO", "VÍDEO").replace("ARMAZENAMENTO", "ESPAÇO")}</div>
            <div style={{ display: "flex", flex: 1, paddingRight: 16, fontWeight: 600, fontSize: 32, lineHeight: 1.2 }}>{cortar(l.minimo, 46)}</div>
            <div style={{ display: "flex", flex: 1, fontWeight: 600, fontSize: 32, lineHeight: 1.2, color: COR.destaque }}>{cortar(l.recomendado, 46)}</div>
          </div>
        ))}
      </div>
      {(e.lancamento || e.precoBrl) && (
        <div style={{ position: "absolute", left: 64, top: 1170, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 26, color: COR.texto }}>
          {[e.lancamento ? `LANÇAMENTO ${e.lancamento}` : "", e.precoBrl ? `${e.precoBrl} NA STEAM` : ""].filter(Boolean).join(" · ")}
        </div>
      )}
      <Rod />
    </Tela>
  );
}

/** Guia de requisitos em UMA imagem: capa em faixa, título e a tabela mínimo x recomendado (pouca informação não merece vários slides). */
function GuiaUnico({ e, ins }: { e: EntradaSocial; ins: InsumosCarrossel }) {
  const linhas = (e.requisitos ?? []).slice(0, 5);
  const alturaLinha = Math.min(104, Math.floor(500 / Math.max(1, linhas.length)));
  const tituloBase = cortar(e.titulo, 90);
  let aj = ajustarTitulo(tituloBase, 952, 2, [64, 56, 50]);
  for (const tam of [64, 56, 50]) {
    if (linhasDoTitulo(tituloBase, tam) <= 2) {
      aj = { texto: tituloBase, tam, linhas: linhasDoTitulo(tituloBase, tam) };
      break;
    }
  }
  return (
    <Tela grade={ins.grade}>
      <Topo logo={ins.logo} direita="GUIA · REQUISITOS" />
      <div style={{ position: "absolute", left: 64, top: 132, width: 952, height: 280, display: "flex", overflow: "hidden", backgroundColor: COR.painel }}>
        {ins.capa && <img src={ins.capa} width={952} height={536} style={{ marginTop: -128 }} />}
      </div>
      <div style={{ position: "absolute", left: 64, top: 436, display: "flex", flexDirection: "column", width: 952 }}>
        <Titulo texto={aj.texto} tam={aj.tam} />
      </div>
      <div style={{ position: "absolute", left: 64, top: 436 + Math.ceil(aj.linhas * aj.tam * 1.04) + 26, width: 952, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", paddingBottom: 8, borderBottom: `2px solid ${COR.linhaSuave}`, fontFamily: MONO, fontWeight: 700, fontSize: 22 }}>
          <div style={{ display: "flex", width: 150 }} />
          <div style={{ display: "flex", flex: 1, paddingRight: 14, color: COR.texto }}>MÍNIMO</div>
          <div style={{ display: "flex", flex: 1, color: COR.destaque }}>RECOMENDADO</div>
        </div>
        {linhas.map((l) => (
          <div key={l.rotulo} style={{ display: "flex", alignItems: "center", height: alturaLinha, borderBottom: `2px solid ${COR.linhaSuave}` }}>
            <div style={{ display: "flex", width: 150, fontFamily: MONO, fontWeight: 700, fontSize: 19, color: COR.apagado }}>{l.rotulo.replace("PLACA DE VÍDEO", "VÍDEO").replace("ARMAZENAMENTO", "ESPAÇO")}</div>
            <div style={{ display: "flex", flex: 1, paddingRight: 14, fontWeight: 600, fontSize: 28, lineHeight: 1.18 }}>{cortar(l.minimo, 40)}</div>
            <div style={{ display: "flex", flex: 1, fontWeight: 600, fontSize: 28, lineHeight: 1.18, color: COR.destaque }}>{cortar(l.recomendado, 40)}</div>
          </div>
        ))}
      </div>
      {(e.lancamento || e.precoBrl) && (
        <div style={{ position: "absolute", left: 64, top: 1206, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 24, color: COR.texto }}>
          {[e.lancamento ? `LANÇAMENTO ${e.lancamento}` : "", e.precoBrl ? `${e.precoBrl} NA STEAM` : ""].filter(Boolean).join(" · ")}
        </div>
      )}
      <Rod dir="SALVE E SIGA" />
      <Faixa />
    </Tela>
  );
}

/** Slide de foto (imagem própria do dono, tela cheia) com legenda curta opcional, no mesmo estilo de revista. */
export function SlideFoto({ ins, foto, legenda, i, total }: { ins: { logo: string; grade: string; reticula?: string }; foto: string; legenda?: string; i: number; total: number }) {
  return (
    <Tela grade={ins.grade}>
      {ins.reticula ? (
        <FundoFoto foto={foto} reticula={ins.reticula} alturaBase={legenda ? 620 : 360} />
      ) : (
        <img src={foto} width={1080} height={1350} style={{ position: "absolute", left: 0, top: 0 }} />
      )}
      <Cabecalho logo={ins.logo} direita={nn(i, total)} />
      {legenda && (
        <div style={{ position: "absolute", left: 56, top: 960, width: 968, height: 270, display: "flex", alignItems: "flex-end" }}>
          <div style={{ display: "flex", borderLeft: `8px solid ${COR.destaque}`, paddingLeft: 24, fontWeight: 600, fontSize: 38, lineHeight: 1.35, color: COR.texto, width: 940 }}>{legenda}</div>
        </div>
      )}
      <RodapeRevista
        direita={
          i >= total ? (
            SOCIAL.frases.linkBio
          ) : (
            <>
              ARRASTA
              <Seta cor={COR.destaque} tam={24} />
            </>
          )
        }
      />
    </Tela>
  );
}

/** Slide final: a capa ao fundo, bem escura, com o convite em faixas, o @ e o botão "link na bio". */
function CtaFinal({ ins, total }: { ins: InsumosCarrossel; total: number }) {
  return (
    <Tela grade={ins.grade}>
      {ins.capaCheia && <img src={ins.capaCheia} width={1080} height={1350} style={{ position: "absolute", left: 0, top: 0 }} />}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1350, backgroundColor: "rgba(13,13,13,0.82)" }} />
      <img src={ins.reticula} width={1080} height={600} style={{ position: "absolute", left: 0, top: 750, opacity: 0.3 }} />
      <Cabecalho logo={ins.logo} direita={nn(total, total)} />
      <div style={{ position: "absolute", left: 0, top: 250, width: 1080, display: "flex", justifyContent: "center" }}>
        <img src={ins.logoGrande} width={180} height={180} style={{ borderRadius: 44 }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 500, width: 1080, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Faixas linhas={["Curtiu?", `Siga @${SOCIAL.handle}`]} tam={84} centro />
        <div style={{ display: "flex", marginTop: 40, fontSize: 34, color: "#ece6e6" }}>{SOCIAL.frases.ctaFinal}</div>
      </div>
      <div style={{ position: "absolute", left: 160, top: 930, width: 760, height: 88, borderRadius: 44, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COR.destaque, color: COR.sobreDestaque, fontWeight: 800, fontSize: 30, letterSpacing: 1 }}>
        {SOCIAL.frases.botaoFinal}
        <Seta tam={30} />
      </div>
      <RodapeRevista direita={`SALVE PRA CONSULTAR DEPOIS`} />
    </Tela>
  );
}

export interface ExtraSlide {
  foto: string;
  legenda?: string;
}

/** Monta os slides do carrossel (elementos React) de acordo com o modelo. Poucos slides, cheios: nada de slide quase vazio. Os extras (fotos do dono) entram antes do slide final. */
export function slidesCarrossel(modelo: "C-artigo" | "C-review" | "C-guia", e: EntradaSocial, ins: InsumosCarrossel, pontos: Ponto[], extras: ExtraSlide[] = []): ReactElement[] {
  const out: ReactElement[] = [];
  const fotos = (inicio: number, total: number) => extras.map((x, k) => <SlideFoto key={`x${k}`} ins={ins} foto={x.foto} legenda={x.legenda} i={inicio + k} total={total} />);
  if (modelo === "C-review" && e.review) {
    const total = 3 + extras.length; // capa (nota + descrição), veredito, fotos do dono, CTA: sem slides intermediários quase vazios
    out.push(<Capa key="c" e={e} ins={ins} total={total} rotulo="REVIEW · CONSENSO DA CRÍTICA" />);
    out.push(<VereditoSlide key="v" e={e} i={2} total={total} ins={ins} />);
    out.push(...fotos(3, total));
    out.push(<CtaFinal key="f" ins={ins} total={total} />);
    return out;
  }
  if (modelo === "C-guia" && e.requisitos) return [<GuiaUnico key="g" e={e} ins={ins} />];
  const total = pontos.length + 2 + extras.length;
  out.push(<Capa key="c" e={e} ins={ins} total={total} rotulo={`${SOCIAL.rotuloSecao[e.section] ?? "ARTIGO"} · ${e.tag ? e.tag.toLocaleUpperCase("pt-BR") : "DESTAQUES"}`} />);
  pontos.forEach((p, i) => out.push(<PontoSlide key={`p${i}`} p={p} i={i + 1} total={total} ins={ins} imagem={ins.imagens[i] ?? null} rotulo={SOCIAL.rotuloSecao[e.section] ?? "ARTIGO"} />));
  out.push(...fotos(pontos.length + 2, total));
  out.push(<CtaFinal key="f" ins={ins} total={total} />);
  return out;
}
