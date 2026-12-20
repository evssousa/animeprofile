// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Quadros do vídeo (satori → PNG 1080×1920): moldura (gradientes + marca, transparente), cartão de abertura (transparente) e fechamento.
// Zonas seguras (Reels/Shorts/TikTok): topo 0–220, base 1500–1920, lateral direita x 950–1080. Texto importante em x 64–916, y 220–1500.
import { COR, SOCIAL } from "~/social/config";
import { cortar } from "~/social/core/texto";
import { alturaFaixas } from "~/social/render/modelos/noticia";
import { ajustarTitulo, Faixas, MarcaVertical, quebrarTitulo, SeloEditoria, Seta, Tela, TituloImpacto } from "~/social/render/ui";

const W = 1080;
const H = 1920;

/** Gradiente do topo (70% → 0) e da base (0 → 85%) + logo e nome da marca. Fica por cima de toda cena. */
export function Moldura({ logo }: { logo: string; secao?: string }) {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 420, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0.75), rgba(13,13,13,0.4) 50%, rgba(13,13,13,0))" }} />
      <div style={{ position: "absolute", left: 0, top: 1100, width: W, height: 820, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0), rgba(13,13,13,0.7) 35%, rgba(13,13,13,0.92))" }} />
      <MarcaVertical logo={logo} y={250} />
    </div>
  );
}

/**
 * Cartão de abertura (transparente): selo da editoria inclinado com filete e o título de impacto (até 4 linhas), em x 64–916 e
 * y 960–1500. O vídeo recorta só a faixa y 940–1520 e a faz deslizar; por isso o escurecimento atrás do texto é um halo que some
 * antes das bordas da faixa (nada de degradê de largura inteira com corte reto).
 */
export function Abertura({ titulo, secao, halo }: { titulo: string; secao: string; /** PNG 1080×580 do escurecimento (gerado em quadros.server). */ halo?: string }) {
  // Título em faixas (como nos posts): o maior tamanho em que selo + faixas cabem na faixa 950–1500 que o vídeo recorta.
  let t = ajustarTitulo(cortar(titulo, 120), 816, 4, [80, 72, 64, 56]);
  for (const tam of [80, 72, 64, 56]) {
    const aj = ajustarTitulo(cortar(titulo, 120), 816, 4, [tam]);
    t = aj;
    if (1490 - alturaFaixas(quebrarTitulo(aj.texto, tam, 816).length, tam) - 100 >= 960) break;
  }
  const linhas = quebrarTitulo(t.texto, t.tam, 816);
  const ty = 1490 - alturaFaixas(linhas.length, t.tam);
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      {/* Halo pronto (PNG do sharp; o satori não desenha gradiente radial suave): escuro atrás do texto, zero nas bordas da faixa. */}
      {halo && <img src={halo} width={W} height={580} style={{ position: "absolute", left: 0, top: 940 }} />}
      <SeloEditoria texto={secao.toLocaleUpperCase("pt-BR")} y={ty - 100} filete={380} />
      <div style={{ position: "absolute", left: 64, top: ty, width: 852, display: "flex" }}>
        <Faixas linhas={linhas} tam={t.tam} />
      </div>
    </div>
  );
}

/**
 * Tela dividida: faixa de 8 px na cor de destaque entre as duas metades, com sombra escura para cima e para baixo (dá contraste à
 * legenda sobre qualquer imagem). PNG 1080×160, sobreposto em y 880 (a faixa cai em 956–964).
 */
export function Divisoria() {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: 160 }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 76, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0), rgba(13,13,13,0.6))" }} />
      <div style={{ position: "absolute", left: 0, top: 76, width: W, height: 8, backgroundColor: COR.destaque }} />
      <div style={{ position: "absolute", left: 0, top: 84, width: W, height: 76, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0.6), rgba(13,13,13,0))" }} />
    </div>
  );
}

/** Selo centralizado e inclinado (fechamento). */
function SeloCentro({ texto, y }: { texto: string; y: number }) {
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: W, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", backgroundColor: COR.destaque, color: "#ffffff", fontWeight: 800, fontSize: 30, letterSpacing: 4, padding: "12px 28px", borderRadius: 8, transform: "rotate(-3deg)", boxShadow: "6px 6px 0 #000000" }}>{texto}</div>
    </div>
  );
}

/** Botão do CTA (largura 852, centralizado). */
function BotaoCta({ cta, y }: { cta: string; y: number }) {
  return (
    <div style={{ position: "absolute", left: 114, top: y, width: 852, height: 88, borderRadius: 44, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COR.destaque, color: COR.sobreDestaque, fontWeight: 800, fontSize: 30, letterSpacing: 1 }}>
      {cta}
      <Seta tam={30} />
    </div>
  );
}

/**
 * Fechamento (opaco): fundo escuro com o brilho da marca e a retícula vermelha de mangá, logo, "Siga / @" em faixas e o botão do
 * CTA. Com pergunta: selo "RESPONDA NOS COMENTÁRIOS" e a pergunta em título de impacto, centralizada.
 */
export function Fechamento({ logoGrande, grade, cta, pergunta, reticula }: { logoGrande: string; grade: string; cta: string; pergunta?: string | null; /** Retícula vermelha 1080×900 (pé). */ reticula?: string }) {
  const fundo = (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, backgroundImage: "radial-gradient(circle at 540px 760px, rgba(224,86,75,0.22), rgba(224,86,75,0) 620px)" }} />
      {reticula && <img src={reticula} width={W} height={900} style={{ position: "absolute", left: 0, top: H - 900, opacity: 0.35 }} />}
    </>
  );
  if (pergunta) {
    const semInterrogacao = pergunta.replace(/\?+$/, "").trim();
    const t = ajustarTitulo(`${cortar(semInterrogacao, 90)}?`, 852, 3, [84, 74, 64]);
    const linhas = quebrarTitulo(t.texto, t.tam, 852);
    return (
      <Tela grade={grade} altura={H}>
        {fundo}
        <SeloCentro texto="RESPONDA NOS COMENTÁRIOS" y={270} />
        <TituloImpacto linhas={linhas} tam={t.tam} y={390} x={114} largura={852} centro />
        <div style={{ position: "absolute", left: 0, top: 800, width: W, display: "flex", justifyContent: "center" }}>
          <img src={logoGrande} width={150} height={150} style={{ borderRadius: 38 }} />
        </div>
        <div style={{ position: "absolute", left: 0, top: 1000, width: W, display: "flex", justifyContent: "center" }}>
          <Faixas linhas={["Siga", `@${SOCIAL.handle}`]} tam={80} centro />
        </div>
        <BotaoCta cta={cta} y={1260} />
      </Tela>
    );
  }
  return (
    <Tela grade={grade} altura={H}>
      {fundo}
      <div style={{ position: "absolute", left: 0, top: 380, width: W, display: "flex", justifyContent: "center" }}>
        <img src={logoGrande} width={200} height={200} style={{ borderRadius: 50 }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 650, width: W, display: "flex", justifyContent: "center" }}>
        <Faixas linhas={["Siga", `@${SOCIAL.handle}`]} tam={100} centro />
      </div>
      <div style={{ position: "absolute", left: 0, top: 940, width: W, display: "flex", justifyContent: "center", fontSize: 34, fontWeight: 600, color: "#ece6e6" }}>{SOCIAL.frases.rodape}</div>
      <BotaoCta cta={cta} y={1040} />
    </Tela>
  );
}
