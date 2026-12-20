// Modelo N: notícia, 1 imagem (capa grande, título em Anton, linha fina, convite para seguir).
import { COR, SOCIAL } from "../../config";
import { cortar, frasesInteiras, igual } from "../../core/texto";
import type { EntradaSocial } from "../../tipos";
import { ajustarTitulo, ANTON, Cabecalho, Chip, Faixas, FundoFoto, MONO, Play, quebrarTitulo, RodapeRevista, Tela, caixa } from "../ui";

export interface Insumos {
  logo: string;
  grade: string;
  /** Capa em 1080×1350 (fundo inteiro). */
  capa: string | null;
  /** Retícula de mangá 1080×600 (pé da arte). */
  reticula: string;
}

/** Palavras do título que coincidem com a palavra-chave saem em verde. */
export function Titulo({ titulo, chave, tam }: { titulo: string; chave: string | null; tam: number }) {
  const palavras = caixa(titulo).split(" ");
  const k = chave ? caixa(chave).split(" ").filter((w) => w.length > 2) : [];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", fontWeight: 800, letterSpacing: -1, fontFamily: ANTON, fontSize: tam, lineHeight: 1.02, width: 952 }}>
      {palavras.map((p, i) => (
        <span key={i} style={{ marginRight: tam * 0.24, color: k.some((w) => igual(w, p.replace(/[^\p{L}\p{N}]/gu, ""))) ? COR.destaque : COR.texto }}>
          {p}
        </span>
      ))}
    </div>
  );
}

/** Altura de um título em faixas (cada linha: texto + respiro da faixa + 10 px entre faixas). */
export const alturaFaixas = (linhas: number, tam: number) => Math.ceil(linhas * (tam * 1.08 + tam * 0.18) + (linhas - 1) * 10);

/**
 * Título em faixas (até 3 linhas) e a linha fina inteira (até 2 linhas) ancorados no pé, acima do rodapé (y 1230). Escolhe o maior
 * título que cabe; se nem o menor serve em 3 linhas, corta o título por palavras.
 */
function planejar(e: EntradaSocial) {
  const base = e.excerpt || e.metaDescription || "";
  const fina = frasesInteiras(base, 120);
  const linhasFina = fina ? Math.min(2, Math.max(1, Math.ceil(fina.length / 62))) : 0;
  const t = ajustarTitulo(cortar(e.titulo, 110), 900, 3, [72, 66, 60, 54]);
  return { linhas: quebrarTitulo(t.texto, t.tam, 900), tam: t.tam, fina, linhasFina };
}

/** Modelo N (feed): foto de fundo inteiro, cabeçalho de revista, título em faixas, linha fina e rodapé com o convite. */
export function ModeloNoticia({ e, ins }: { e: EntradaSocial; ins: Insumos }) {
  const { linhas, tam, fina, linhasFina } = planejar(e);
  const rumor = /rumor|vazamento/i.test(`${e.titulo} ${e.tags.join(" ")}`);
  const trailer = e.corpo.some((b) => b.type === "video");
  const chips = rumor || trailer;
  const altFina = linhasFina ? 22 + linhasFina * 38 : 0;
  const y = 1230 - altFina - alturaFaixas(linhas.length, tam) - (chips ? 66 : 0);
  return (
    <Tela grade={ins.grade}>
      <FundoFoto foto={ins.capa} reticula={ins.reticula} />
      <Cabecalho logo={ins.logo} />
      {e.capa?.credito && (
        <div style={{ position: "absolute", right: 56, top: 132, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 17, color: COR.texto, opacity: 0.6 }}>{caixa(cortar(e.capa.credito, 44))}</div>
      )}
      <div style={{ position: "absolute", left: 56, top: y, width: 968, display: "flex", flexDirection: "column" }}>
        {chips && (
          <div style={{ display: "flex", marginBottom: 18 }}>
            {rumor && <Chip texto="RUMOR" tipo="alerta" estilo={{ marginRight: 12 }} />}
            {trailer && <Chip texto="TRAILER NA MATÉRIA" tipo="contorno" icone={<Play />} />}
          </div>
        )}
        <Faixas linhas={linhas} tam={tam} />
        {fina && <div style={{ display: "flex", marginTop: 22, fontSize: 28, lineHeight: 1.35, color: "#e8e2e2", width: 920, maxHeight: linhasFina * 38, overflow: "hidden" }}>{fina}</div>}
      </div>
      <RodapeRevista direita={SOCIAL.frases.linkBio} />
    </Tela>
  );
}
