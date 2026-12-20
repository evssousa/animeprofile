// Peças comuns das artes (satori: todo div com mais de um filho precisa de display:flex; sem grid; sem z-index).
import type { CSSProperties, ReactNode } from "react";
import { COR, FONTES, SOCIAL, TITULO } from "../config";

export const MONO = FONTES.mono;
export const ANTON = FONTES.titulo;
/** Título em caixa alta ou como veio, conforme a identidade do site. */
export const caixa = (t: string) => (TITULO.maiusculo ? t.toLocaleUpperCase("pt-BR") : t);

/** Ícones em SVG (a JetBrains Mono latina não tem ▶ nem →). */
export function Seta({ cor = COR.sobreDestaque, tam = 28 }: { cor?: string; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" style={{ marginLeft: 10 }}>
      <path d="M3 11h14l-5-5 1.6-1.6L21 12l-7.4 7.6L12 18l5-5H3z" fill={cor} />
    </svg>
  );
}
/** Seta diagonal (↖) em SVG: a JetBrains Mono latina não tem setas. */
export function SetaDiagonal({ cor = COR.corpo, tam = 28 }: { cor?: string; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" style={{ marginRight: 12 }}>
      <path d="M5 5h11v2.5H9.3l9.9 9.9-1.8 1.8-9.9-9.9V16H5z" fill={cor} />
    </svg>
  );
}
export function Play({ cor = COR.texto, tam = 22 }: { cor?: string; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" style={{ marginRight: 12 }}>
      <path d="M6 3l15 9-15 9z" fill={cor} />
    </svg>
  );
}

/** Tela base 1080×1350 com a grade fina e o conteúdo posicionado de forma absoluta. */
export function Tela({ grade, children, fundo, escuro = 0.78, altura = 1350 }: { grade: string; children: ReactNode; fundo?: string; escuro?: number; altura?: number }) {
  return (
    <div style={{ display: "flex", position: "relative", width: 1080, height: altura, backgroundColor: COR.fundo, ...(fundo ? { backgroundImage: `url(${fundo})` } : {}), fontFamily: FONTES.corpo, color: COR.texto }}>
      {fundo && <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: altura, backgroundColor: COR.fundo, opacity: escuro }} />}
      <img src={grade} width={1080} height={altura} style={{ position: "absolute", left: 0, top: 0 }} />
      {children}
    </div>
  );
}

/** Logo + marca no topo; à direita um rótulo ou contador. */
export function Topo({ logo, direita, tam = 64, y = 48 }: { logo: string; direita?: string; tam?: number; y?: number }) {
  return (
    <div style={{ position: "absolute", left: 64, top: y, width: 952, height: tam, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <img src={logo} width={tam} height={tam} style={{ marginRight: 16, borderRadius: tam * 0.28 }} />
        <NomeMarca tam={tam === 64 ? 40 : 32} />
      </div>
      {direita && <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 22, color: COR.destaque }}>{direita}</div>}
    </div>
  );
}

/** Nome da marca em caixa alta: a 1ª palavra na cor do texto e o resto na cor de destaque ("ANIME" + "PROFILE"). */
export function NomeMarca({ tam, cor = COR.texto, sombra = true }: { tam: number; cor?: string; sombra?: boolean }) {
  const [primeira, ...resto] = SOCIAL.marca.toLocaleUpperCase("pt-BR").split(" ");
  return (
    <div style={{ display: "flex", fontFamily: ANTON, fontSize: tam, fontWeight: 800, letterSpacing: -1, color: cor, ...(sombra ? { textShadow: "0 2px 14px rgba(0,0,0,0.75)" } : {}) }}>
      <span>{primeira}</span>
      {resto.length > 0 && <span style={{ color: COR.destaque }}>{resto.join(" ")}</span>}
    </div>
  );
}

/** Data de hoje no estilo de capa de revista: "20 DEZ 2026" (fuso de Brasília). */
export function dataCapa(d = new Date()): string {
  const p = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short", year: "numeric" }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${v("day")} ${v("month").replace(".", "").toLocaleUpperCase("pt-BR")} ${v("year")}`;
}

/** Cabeçalho de revista (feed): logo + nome à esquerda, data à direita e um filete vermelho embaixo. */
export function Cabecalho({ logo, y = 50, direita = dataCapa() }: { logo: string; y?: number; direita?: string }) {
  return (
    <div style={{ position: "absolute", left: 56, top: y, width: 968, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <img src={logo} width={50} height={50} style={{ borderRadius: 14, marginRight: 14 }} />
          <NomeMarca tam={44} />
        </div>
        <div style={{ display: "flex", fontWeight: 800, fontSize: 19, letterSpacing: 3, color: COR.texto }}>{direita}</div>
      </div>
      <div style={{ display: "flex", marginTop: 12, height: 4, width: 968, backgroundColor: COR.destaque }} />
    </div>
  );
}

/** Quebra o título em linhas pela largura estimada (a mesma conta de `linhasDoTitulo`). */
export function quebrarTitulo(texto: string, tam: number, largura = 952): string[] {
  const gap = tam * 0.3;
  const out: string[] = [];
  let linha = "";
  let x = 0;
  for (const w of texto.split(" ")) {
    const lw = larguraPalavra(w, tam);
    if (x > 0 && x + lw > largura) {
      out.push(linha);
      linha = w;
      x = lw + gap;
      continue;
    }
    linha = linha ? `${linha} ${w}` : w;
    x += lw + gap;
  }
  if (linha) out.push(linha);
  return out;
}

/** Título em faixas de marca-texto, alternando branco (texto escuro) e a cor de destaque, levemente inclinadas. */
export function Faixas({ linhas, tam, centro = false }: { linhas: string[]; tam: number; centro?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: centro ? "center" : "flex-start" }}>
      {linhas.map((l, i) => {
        const destaque = i % 2 === 1;
        return (
          <div key={i} style={{ display: "flex", alignSelf: centro ? "center" : "flex-start", marginTop: i ? 10 : 0, padding: `${Math.round(tam * 0.06)}px 18px ${Math.round(tam * 0.12)}px`, backgroundColor: destaque ? COR.destaque : "#ffffff", color: destaque ? "#ffffff" : "#111111", fontFamily: ANTON, fontWeight: 800, fontSize: tam, lineHeight: 1.08, transform: `rotate(${destaque ? 0.7 : -0.7}deg)` }}>
            {caixa(l)}
          </div>
        );
      })}
    </div>
  );
}

/** Rodapé do feed: filete fino, @ à esquerda e o convite (ou outro texto) em vermelho à direita. */
export function RodapeRevista({ direita }: { direita: ReactNode }) {
  return (
    <div style={{ position: "absolute", left: 56, top: 1254, width: 968, height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "2px solid rgba(255,255,255,0.25)", paddingTop: 14 }}>
      <div style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: 28, color: COR.texto }}>{`@${SOCIAL.handle}`}</div>
      <div style={{ display: "flex", alignItems: "center", fontWeight: 800, fontSize: 22, letterSpacing: 2, color: COR.destaque }}>{direita}</div>
    </div>
  );
}

/** Foto de fundo inteiro com sombra no topo (para o cabeçalho) e embaixo (para o título), mais a retícula de mangá no pé. */
export function FundoFoto({ foto, reticula, w = 1080, h = 1350, alturaBase = 720 }: { foto: string | null; reticula: string; w?: number; h?: number; alturaBase?: number }) {
  return (
    <>
      {foto ? <img src={foto} width={w} height={h} style={{ position: "absolute", left: 0, top: 0 }} /> : <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, backgroundColor: COR.painel }} />}
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: 360, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0.92), rgba(13,13,13,0.55) 45%, rgba(13,13,13,0))" }} />
      <div style={{ position: "absolute", left: 0, top: h - alturaBase, width: w, height: alturaBase, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0), rgba(13,13,13,0.92) 65%, rgba(13,13,13,0.92))" }} />
      <img src={reticula} width={w} height={600} style={{ position: "absolute", left: 0, top: h - 600, opacity: 0.3 }} />
    </>
  );
}

/** Vertical (story): foto em tela cheia, sombra no topo, sombra longa e suave do meio até o pé e a retícula de mangá. */
export function CenaVertical({ foto, reticula }: { foto: string | null; reticula: string | null }) {
  return (
    <>
      {foto ? <img src={foto} width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }} /> : <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, backgroundColor: COR.painel }} />}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 520, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0.92), rgba(13,13,13,0.55) 45%, rgba(13,13,13,0))" }} />
      <div style={{ position: "absolute", left: 0, top: 770, width: 1080, height: 1150, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0), rgba(13,13,13,0.75) 40%, rgba(13,13,13,0.97) 75%)" }} />
      {reticula && <img src={reticula} width={1080} height={1100} style={{ position: "absolute", left: 0, top: 820, opacity: 0.35 }} />}
    </>
  );
}

/** Logo + nome no topo do vertical (abaixo da zona do app, y 240). */
export function MarcaVertical({ logo, y = 240 }: { logo: string; y?: number }) {
  return (
    <div style={{ position: "absolute", left: 64, top: y, display: "flex", alignItems: "center" }}>
      <img src={logo} width={58} height={58} style={{ borderRadius: 16, marginRight: 14 }} />
      <NomeMarca tam={44} />
    </div>
  );
}

/** Selo da editoria inclinado, com um filete que corre para a direita (e um selo de alerta opcional, como "RUMOR"). */
export function SeloEditoria({ texto, y, x = 64, alerta, filete = 520 }: { texto: string; y: number; x?: number; alerta?: string | null; filete?: number }) {
  const selo = (t: string, cor: string) => (
    <div style={{ display: "flex", backgroundColor: cor, color: "#ffffff", fontWeight: 800, fontSize: 30, letterSpacing: 4, padding: "10px 24px", borderRadius: 8, transform: "rotate(-3deg)", marginRight: 14 }}>{t}</div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center" }}>
      {selo(texto, COR.destaque)}
      {alerta && selo(alerta, COR.alerta)}
      <div style={{ display: "flex", marginLeft: 4, height: 4, width: filete, backgroundColor: "rgba(255,255,255,0.7)" }} />
    </div>
  );
}

/** Título de impacto: grande, branco, com sombra sólida na cor de destaque (e um halo escuro para ler sobre qualquer imagem). */
export function TituloImpacto({ linhas, tam, y, x = 64, largura = 952, centro = false }: { linhas: string[]; tam: number; y: number; x?: number; largura?: number; centro?: boolean }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: largura, display: "flex", flexDirection: "column", alignItems: centro ? "center" : "flex-start" }}>
      {linhas.map((l, i) => (
        <div key={i} style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: tam, lineHeight: 1.0, letterSpacing: -2, color: "#ffffff", textShadow: `0 0 28px rgba(13,13,13,0.85), 6px 6px 0 ${COR.destaque}` }}>
          {caixa(l)}
        </div>
      ))}
    </div>
  );
}

/** Barra verde de 8 px no pé. */
export function Faixa({ y = 1342 }: { y?: number }) {
  return <div style={{ position: "absolute", left: 0, top: y, width: 1080, height: 8, backgroundColor: COR.destaque }} />;
}

export function Chip({ texto, tipo = "cheio", estilo, icone }: { texto: string; tipo?: "cheio" | "contorno" | "alerta"; estilo?: CSSProperties; icone?: ReactNode }) {
  const cor = tipo === "cheio" ? { backgroundColor: COR.destaque, color: COR.sobreDestaque } : tipo === "alerta" ? { backgroundColor: COR.alerta, color: COR.sobreDestaque } : { border: `2px solid ${COR.texto}`, color: COR.texto };
  return (
    <div style={{ display: "flex", alignItems: "center", height: 48, padding: "0 22px", borderRadius: 24, fontFamily: MONO, fontWeight: 700, fontSize: 24, ...cor, ...estilo }}>
      {icone}
      {texto}
    </div>
  );
}

/** Rodapé com o convite: "> SIGA @..." + frase e o botão do endereço do site. */
export function Rodape({ frase, botao = SOCIAL.dominio }: { frase: string; botao?: string }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 1176, width: 1080, height: 166, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", width: 1080, height: 2, backgroundColor: COR.linhaSuave }} />
      <div style={{ display: "flex", flex: 1, padding: "0 64px", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 28, color: COR.destaque }}>{`Siga @${SOCIAL.handle}`}</div>
          <div style={{ display: "flex", fontWeight: 600, fontSize: 26, color: COR.corpo, marginTop: 6 }}>{frase}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", height: 68, padding: "0 30px", borderRadius: 34, backgroundColor: COR.destaque, color: COR.sobreDestaque, fontFamily: MONO, fontWeight: 700, fontSize: 28 }}>
          {botao}
          <Seta />
        </div>
      </div>
    </div>
  );
}

/** Largura estimada de uma palavra em Anton maiúsculo (conservadora: melhor sobrar espaço do que invadir o rodapé). */
const larguraPalavra = (w: string, tam: number) => w.length * tam * TITULO.largura;

/** Quantas linhas o título ocupa nesse tamanho (quebra de palavras simulada, com o espaço entre palavras). */
export function linhasDoTitulo(texto: string, tam: number, largura = 952): number {
  const gap = tam * 0.3;
  let linhas = 1;
  let x = 0;
  for (const w of texto.split(" ")) {
    const lw = larguraPalavra(w, tam);
    if (x > 0 && x + lw > largura) {
      linhas++;
      x = 0;
    }
    x += lw + gap;
  }
  return linhas;
}

/**
 * Escolhe o maior tamanho (de `opcoes`) em que o título cabe em `maxLinhas`. Se nem o menor serve, corta o título por palavras
 * (com reticências) até caber. Devolve o texto final, o tamanho e quantas linhas ocupa.
 */
export function ajustarTitulo(texto: string, largura = 952, maxLinhas = 3, opcoes: number[] = TITULO.tamanhos): { texto: string; tam: number; linhas: number } {
  for (const t of opcoes) {
    const l = linhasDoTitulo(texto, t, largura);
    if (l <= maxLinhas) return { texto, tam: t, linhas: l };
  }
  const tam = opcoes[opcoes.length - 1];
  const palavras = texto.split(" ");
  while (palavras.length > 1) {
    palavras.pop();
    const t = `${palavras.join(" ").replace(/[,;:.\s]+$/, "")}…`;
    if (linhasDoTitulo(t, tam, largura) <= maxLinhas) return { texto: t, tam, linhas: linhasDoTitulo(t, tam, largura) };
  }
  return { texto, tam, linhas: maxLinhas };
}

/** Compatível com o uso antigo: só o tamanho. */
export function tamanhoTitulo(texto: string, largura = 952, linhas = 3, opcoes: number[] = TITULO.tamanhos): number {
  return ajustarTitulo(texto, largura, linhas, opcoes).tam;
}
