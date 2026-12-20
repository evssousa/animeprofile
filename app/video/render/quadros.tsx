// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Quadros do vídeo (satori → PNG 1080×1920): moldura (gradientes + marca, transparente), cartão de abertura (transparente) e fechamento.
// Zonas seguras (Reels/Shorts/TikTok): topo 0–220, base 1500–1920, lateral direita x 950–1080. Texto importante em x 64–916, y 220–1500.
import { COR, SOCIAL } from "~/social/config";
import { cortar } from "~/social/core/texto";
import { ajustarTitulo, ANTON, MarcaVertical, MONO, quebrarTitulo, SeloEditoria, Seta, Tela, TituloImpacto, caixa } from "~/social/render/ui";

const W = 1080;
const H = 1920;

/** Gradiente do topo (70% → 0) e da base (0 → 85%) + logo e nome da marca. Fica por cima de toda cena. */
export function Moldura({ logo }: { logo: string; secao?: string }) {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 420, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0.75), rgba(13,13,13,0.4) 50%, rgba(13,13,13,0))" }} />
      <div style={{ position: "absolute", left: 0, top: 1100, width: W, height: 820, backgroundImage: "linear-gradient(to bottom, rgba(13,13,13,0), rgba(13,13,13,0.85))" }} />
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
  const t = ajustarTitulo(cortar(titulo, 120), 852, 4, [96, 88, 80, 72, 64]);
  const linhas = quebrarTitulo(t.texto, t.tam, 852);
  const ty = 1490 - linhas.length * t.tam;
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      {/* Halo pronto (PNG do sharp; o satori não desenha gradiente radial suave): escuro atrás do texto, zero nas bordas da faixa. */}
      {halo && <img src={halo} width={W} height={580} style={{ position: "absolute", left: 0, top: 940 }} />}
      <SeloEditoria texto={secao.toLocaleUpperCase("pt-BR")} y={ty - 100} filete={380} />
      <TituloImpacto linhas={linhas} tam={t.tam} y={ty} largura={852} />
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

/** Fechamento (opaco): logo, "SIGA", o @ e o botão com o CTA. Com pergunta: chip "RESPONDA NOS COMENTÁRIOS" e a pergunta em destaque. */
export function Fechamento({ logoGrande, grade, cta, pergunta }: { logoGrande: string; grade: string; cta: string; pergunta?: string | null }) {
  if (pergunta) {
    const semInterrogacao = pergunta.replace(/\?+$/, "").trim();
    const t = ajustarTitulo(cortar(semInterrogacao, 90), 852, 3, [80, 70, 60]);
    const palavrasPergunta = caixa(t.texto).split(/\s+/).filter(Boolean);
    return (
      <Tela grade={grade} altura={H}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, backgroundImage: "radial-gradient(circle at 540px 900px, rgba(224,86,75,0.18), rgba(224,86,75,0) 560px)" }} />
        <div style={{ position: "absolute", left: 0, top: 260, width: W, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", height: 56, padding: "0 26px", borderRadius: 28, border: `3px solid ${COR.destaque}`, color: COR.destaque, fontFamily: MONO, fontWeight: 700, fontSize: 26 }}>RESPONDA NOS COMENTÁRIOS</div>
        </div>
        <div style={{ position: "absolute", left: 114, top: 350, width: 852, display: "flex", flexWrap: "wrap", justifyContent: "center", fontWeight: 800, fontFamily: ANTON, fontSize: t.tam, lineHeight: 1.04, color: COR.texto }}>
          {palavrasPergunta.map((w, i) => (
            <div key={i} style={{ display: "flex", marginRight: i === palavrasPergunta.length - 1 ? 0 : Math.round(t.tam * 0.28) }}>
              <span>{w}</span>
              {i === palavrasPergunta.length - 1 && <span style={{ color: COR.destaque }}>?</span>}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, top: 740, width: W, display: "flex", justifyContent: "center" }}>
          <img src={logoGrande} width={160} height={160} />
        </div>
        <div style={{ position: "absolute", left: 0, top: 920, width: W, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: 104, color: COR.texto }}>Siga</div>
          <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: 64, color: COR.destaque, marginTop: 10 }}>{`@${caixa(SOCIAL.handle)}`}</div>
        </div>
        <div style={{ position: "absolute", left: 114, top: 1250, width: 852, height: 84, borderRadius: 42, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COR.destaque, color: COR.sobreDestaque, fontFamily: MONO, fontWeight: 700, fontSize: 30 }}>
          {cta}
          <Seta tam={30} />
        </div>
      </Tela>
    );
  }
  return (
    <Tela grade={grade} altura={H}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, backgroundImage: "radial-gradient(circle at 540px 700px, rgba(224,86,75,0.18), rgba(224,86,75,0) 560px)" }} />
      <div style={{ position: "absolute", left: 0, top: 420, width: W, display: "flex", justifyContent: "center" }}>
        <img src={logoGrande} width={200} height={200} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 700, width: W, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: 120, color: COR.texto }}>Siga</div>
        <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: 72, color: COR.destaque, marginTop: 14 }}>{`@${caixa(SOCIAL.handle)}`}</div>
      </div>
      <div style={{ position: "absolute", left: 114, top: 1000, width: 852, height: 84, borderRadius: 42, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COR.destaque, color: COR.sobreDestaque, fontFamily: MONO, fontWeight: 700, fontSize: 30 }}>
        {cta}
        <Seta tam={30} />
      </div>
    </Tela>
  );
}
