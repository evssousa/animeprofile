// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Quadros do vídeo horizontal (satori → PNG 1920×1080, docs/video-horizontal.md "Direção visual"): vinheta, cartão do número,
// contador + marca, prévia, painel do dividido, tela final, cartões novos (status, citação) e miniaturas 1280×720.
// Cantos arredondados, cores e fontes da marca. Margens seguras: 64 px nas laterais, 40 px no topo.
import { COR, SOCIAL } from "~/social/config";
import { cortar } from "~/social/core/texto";
import { ajustarTitulo } from "./miniatura-linhas";
import { ANTON, Faixas, MONO, NomeMarca, caixa, quebrarTitulo } from "~/social/render/ui";
import { FONTES } from "~/social/config";

const W = 1920;
const H = 1080;
const INTER = FONTES.corpo;

const Marca = ({ tam }: { tam: number; cor?: string }) => <NomeMarca tam={tam} />;

/** Selo inclinado na cor de destaque (ou alerta), com sombra sólida preta: a mesma peça das artes do Instagram e do vertical. */
const Selo = ({ texto, tam = 30, cor = COR.destaque, giro = -3 }: { texto: string; tam?: number; cor?: string; giro?: number }) => (
  <div style={{ display: "flex", alignSelf: "flex-start", backgroundColor: cor, color: "#ffffff", fontFamily: INTER, fontWeight: 800, fontSize: tam, letterSpacing: Math.round(tam * 0.13), padding: `${Math.round(tam * 0.33)}px ${Math.round(tam * 0.8)}px`, borderRadius: 8, transform: `rotate(${giro}deg)`, boxShadow: "6px 6px 0 #000000" }}>{texto}</div>
);

/** Retícula de mangá (PNG transparente) no pé das telas de fundo escuro. */
const Reticula = ({ src, altura = 700 }: { src?: string; altura?: number }) => (src ? <img src={src} width={W} height={altura} style={{ position: "absolute", left: 0, top: H - altura, opacity: 0.3 }} /> : null);

/** Fundo da vinheta e da tela final: quase preto com a grade fina. */
export function FundoGrade({ grade, reticula }: { grade: string; reticula?: string }) {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, backgroundColor: COR.fundo }}>
      <img src={grade} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
      <Reticula src={reticula} />
    </div>
  );
}

/** Texto da vinheta (transparente; entra por cima do fundo com fade e subida). */
export function VinhetaTexto({ titulo, linha }: { titulo: string; linha: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: W, height: H, paddingBottom: 120 }}>
      <Marca tam={180} />
      <div style={{ display: "flex", marginTop: 40 }}>
        <Selo texto={titulo.toLocaleUpperCase("pt-BR")} tam={40} />
      </div>
      <div style={{ display: "flex", marginTop: 30, fontFamily: INTER, fontWeight: 600, fontSize: 34, color: "#ece6e6" }}>{caixa(linha)}</div>
    </div>
  );
}

/** Cartão do número: gradiente da esquerda, selo de status, número gigante num selo inclinado e o título curto em faixas (até 2 linhas). */
export function CartaoNumero({ posicao, titulo, status }: { posicao: number; titulo: string; status?: "confirmado" | "rumor" | null }) {
  const t = caixa(cortar(titulo, 40));
  const tam = t.length > 22 ? 76 : 88;
  const linhas = quebrarTitulo(t, tam, 1080).slice(0, 2);
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1300, height: H, backgroundImage: "linear-gradient(to right, rgba(13,13,13,0.94), rgba(13,13,13,0.8) 55%, rgba(13,13,13,0))" }} />
      {status && (
        <div style={{ position: "absolute", left: 104, top: 130, display: "flex" }}>
          <Selo texto={status === "rumor" ? "RUMOR" : "CONFIRMADO"} tam={28} cor={status === "rumor" ? COR.alerta : COR.destaque} />
        </div>
      )}
      <div style={{ position: "absolute", left: 104, top: 220, display: "flex", backgroundColor: COR.destaque, color: "#ffffff", fontWeight: 800, fontFamily: ANTON, fontSize: 340, lineHeight: 1, letterSpacing: -8, padding: "10px 48px 34px", borderRadius: 24, transform: "rotate(-3deg)", boxShadow: "14px 14px 0 #000000" }}>{`#${posicao}`}</div>
      <div style={{ position: "absolute", left: 104, top: 700, width: 1160, display: "flex" }}>
        <Faixas linhas={linhas} tam={tam} />
      </div>
    </div>
  );
}

/** Contador "#3 DE 7" no alto à esquerda e a marca d'água no alto à direita (aparecem juntos depois do número). */
export function Hud({ posicao, total, mostrarContador = true, icone }: { posicao: number; total: number; mostrarContador?: boolean; icone?: string }) {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      {mostrarContador && (
        <div style={{ position: "absolute", left: 64, top: 40, height: 76, display: "flex", alignItems: "center", padding: "0 26px", borderRadius: 10, backgroundColor: COR.destaque, transform: "rotate(-2deg)", boxShadow: "6px 6px 0 #000000" }}>
          <span style={{ fontWeight: 800, fontFamily: ANTON, fontSize: 52, color: "#ffffff", lineHeight: 1 }}>{`#${posicao}`}</span>
          <span style={{ marginLeft: 14, fontFamily: INTER, fontWeight: 800, fontSize: 24, letterSpacing: 2, color: "#ffffff" }}>{`DE ${total}`}</span>
        </div>
      )}
      <div style={{ position: "absolute", right: 64, top: 32, height: 64, display: "flex", alignItems: "center", padding: icone ? "0 24px 0 10px" : "0 24px", borderRadius: 32, backgroundColor: "rgba(13,13,13,0.82)" }}>
        {icone && <img src={icone} width={44} height={44} style={{ marginRight: 12, borderRadius: 13 }} />}
        <Marca tam={38} />
      </div>
    </div>
  );
}

/** Texto da prévia ("AINDA VEM / O #1 DA SEMANA"), centralizado. */
export function PreviaTexto({ rotulo, titulo }: { rotulo: string; titulo: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: W, height: H, paddingBottom: 140 }}>
      <div style={{ display: "flex" }}>
        <Selo texto={rotulo.toLocaleUpperCase("pt-BR")} tam={34} />
      </div>
      <div style={{ display: "flex", marginTop: 36 }}>
        <Faixas linhas={quebrarTitulo(caixa(titulo), 110, 1600).slice(0, 2)} tam={110} centro />
      </div>
    </div>
  );
}

/** Palavra gigante (1–2 por bloco): entra no meio da tela por ~0,7 s quando a fala diz a palavra. */
export function PalavraGigante({ texto }: { texto: string }) {
  const t = caixa(cortar(texto, 14));
  const tam = t.length > 9 ? 200 : t.length > 6 ? 250 : 300;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: W, height: H, paddingBottom: 80 }}>
      <div style={{ display: "flex", transform: "rotate(-4deg)", padding: "8px 48px", borderRadius: 20, backgroundColor: COR.destaque, boxShadow: "16px 16px 0 #000000" }}>
        <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: tam, lineHeight: 1.08, color: COR.sobreDestaque }}>{t}</div>
      </div>
    </div>
  );
}

/** Painel direito do dividido (transparente à esquerda), com o cartão centralizado. */
export function PainelDividido({ cartao, largura, altura }: { cartao: string | null; largura: number; altura: number }) {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      <div style={{ position: "absolute", left: 1200, top: 0, width: 720, height: H, backgroundColor: COR.painel, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {cartao && <img src={cartao} width={largura} height={altura} />}
      </div>
      <div style={{ position: "absolute", left: 1200, top: 0, width: 6, height: H, backgroundColor: COR.destaque }} />
    </div>
  );
}

/** Tela final (12 s): pergunta à esquerda, zonas do vídeo sugerido e do "inscrever-se" à direita. As zonas seguem onde o editor de tela final do YouTube
 *  de fato aceita os elementos (print do dono, 2026-12-10): vídeo 616×346 em (1086, 251) e círculo do "inscrever-se" de 290 px em (906, 627), sem sobreposição. */
export function TelaFinal({ grade, pergunta, dominio, transparente, reticula }: { grade: string; pergunta: string; dominio: string; /** Estilo TV: fundo translúcido sobre o trailer, em vez do fundo opaco. */ transparente?: boolean; reticula?: string }) {
  const tam = pergunta.length > 60 ? 60 : 72;
  const linhas = quebrarTitulo(caixa(cortar(pergunta, 90)), tam, 760).slice(0, 4);
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, backgroundColor: transparente ? "rgba(13,13,13,0.84)" : COR.fundo }}>
      <img src={grade} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
      <Reticula src={reticula} />
      <div style={{ position: "absolute", left: 120, top: 200, width: 820, display: "flex", flexDirection: "column" }}>
        <Selo texto="E VOCÊ?" tam={32} />
        <div style={{ display: "flex", marginTop: 34 }}>
          <Faixas linhas={linhas} tam={tam} />
        </div>
        <div style={{ display: "flex", marginTop: 30, fontFamily: INTER, fontWeight: 600, fontSize: 32, color: "#ece6e6" }}>Comenta aqui embaixo</div>
      </div>
      <div style={{ position: "absolute", left: 120, top: 960, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 28, color: COR.apagado }}>{dominio}</div>
      <div style={{ position: "absolute", left: 1086, top: 251, width: 616, height: 346, borderRadius: 24, border: `2px solid ${COR.linhaSuave}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontWeight: 700, fontSize: 24, color: COR.apagado }}>PRÓXIMO VÍDEO</div>
      <div style={{ position: "absolute", left: 906, top: 627, width: 290, height: 290, borderRadius: 145, border: `2px solid ${COR.linhaSuave}`, display: "flex" }} />
      <div style={{ position: "absolute", left: 1230, top: 760, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 24, color: COR.apagado }}>INSCREVA-SE</div>
    </div>
  );
}


// ─── Estilo TV (docs/video-formato-tv.md): sting, faixa do nome e selos de data e plataforma ───────────────────────────

/** Sting de abertura (1 s): a marca grande no fundo de grade (a faixa vermelha cresce na passada da parte). */
export function Sting({ grade, reticula }: { grade: string; reticula?: string }) {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, backgroundColor: COR.fundo, alignItems: "center", justifyContent: "center" }}>
      <img src={grade} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
      <Reticula src={reticula} />
      <Marca tam={200} />
    </div>
  );
}

/**
 * Faixa do nome do jogo (nos primeiros 4 s de cada bloco): ícone da marca num quadrado com borda vermelha, barra vermelha com o nome
 * na fonte de título e, embaixo, o crédito do trailer. Cantos retos; nada abaixo de y 1000.
 */
export function FaixaNome({ nome, credito, icone }: { nome: string; credito?: string; icone?: string }) {
  const n = caixa(cortar(nome, 40));
  const tam = n.length > 28 ? 46 : 56;
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      <div style={{ position: "absolute", left: 64, top: 872, width: 112, height: 112, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COR.fundo, border: "4px solid #ffffff", boxShadow: "8px 8px 0 #000000" }}>
        {icone ? <img src={icone} width={72} height={72} /> : <Marca tam={40} />}
      </div>
      <div style={{ position: "absolute", left: 176, top: 884, height: 88, maxWidth: 1100, display: "flex", alignItems: "center", padding: "0 36px 0 28px", borderRadius: "0 12px 12px 0", backgroundColor: COR.destaque, color: COR.sobreDestaque, boxShadow: "8px 8px 0 #000000" }}>
        <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: tam, lineHeight: 1, color: COR.sobreDestaque }}>{n}</div>
      </div>
      {credito && <div style={{ position: "absolute", left: 176, top: 974, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 20, color: COR.texto, textShadow: `0 2px 0 ${COR.fundo}` }}>{caixa(cortar(credito, 60))}</div>}
    </div>
  );
}

/** Selos do lançamento (à direita, no alto abaixo da marca: o canto inferior direito é ocupado pela logo do YouTube): caixa com a data ("12 DEZ") e chips das plataformas, até 5 (o resto vira "+N"). */
export function SelosLancamento({ data, plataformas }: { data?: string | null; plataformas: string[] }) {
  const max = 5;
  const chips = plataformas.length > max ? [...plataformas.slice(0, max - 1), `+${plataformas.length - (max - 1)}`] : plataformas;
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      {data && (
        <div style={{ position: "absolute", right: 64, top: 96, height: 88, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 28px", borderRadius: 10, backgroundColor: "#ffffff", transform: "rotate(2deg)", boxShadow: "6px 6px 0 #000000" }}>
          <div style={{ display: "flex", fontFamily: INTER, fontWeight: 800, fontSize: 18, letterSpacing: 3, color: COR.destaque }}>ESTREIA</div>
          <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: 52, lineHeight: 1, color: "#111111" }}>{caixa(data)}</div>
        </div>
      )}
      {chips.length > 0 && (
        <div style={{ position: "absolute", right: 64, top: 196, height: 56, display: "flex", flexDirection: "row" }}>
          {chips.map((c, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", marginLeft: i ? 10 : 0, padding: "0 22px", borderRadius: 8, backgroundColor: COR.destaque, color: COR.sobreDestaque, fontFamily: INTER, fontWeight: 800, fontSize: 26, letterSpacing: 2, boxShadow: "4px 4px 0 #000000" }}>{caixa(c)}</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Cartões novos (mesmo visual dos cartões do vertical: painel escuro, barra vermelha, rótulo mono) ─────────────────────

const LARGURA = 932;
function BaseH({ altura, rotulo, children }: { altura: number; rotulo: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", width: LARGURA, height: altura + 80, padding: 40 }}>
      <div style={{ display: "flex", width: 852, height: altura, backgroundColor: "rgba(13,13,13,0.88)", border: `2px solid ${COR.linhaSuave}`, borderRadius: 32, boxShadow: "0 20px 48px rgba(0,0,0,0.55)" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "30px 40px 34px 44px" }}>
          <div style={{ display: "flex", marginBottom: 20 }}>
            <Selo texto={rotulo} tam={24} giro={-2} />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
export const ALTURA_STATUS = 260;
export const ALTURA_CITACAO = 360;

export function CartaoStatus({ valor, fonte }: { valor: "confirmado" | "rumor"; fonte: string }) {
  return (
    <BaseH altura={ALTURA_STATUS} rotulo="SITUAÇÃO">
      <div style={{ display: "flex" }}>
        <div style={{ display: "flex", padding: "6px 30px 12px", borderRadius: 10, backgroundColor: valor === "rumor" ? COR.alerta : "#ffffff", color: valor === "rumor" ? "#ffffff" : "#111111", fontWeight: 800, fontFamily: ANTON, fontSize: 80, lineHeight: 1.05 }}>{valor === "rumor" ? "RUMOR" : "CONFIRMADO"}</div>
      </div>
      <div style={{ display: "flex", marginTop: 16, fontFamily: INTER, fontWeight: 600, fontSize: 30, color: COR.corpo }}>{`Fonte: ${cortar(fonte, 40)}`}</div>
    </BaseH>
  );
}

export function CartaoCitacao({ texto, fonte }: { texto: string; fonte: string }) {
  return (
    <BaseH altura={ALTURA_CITACAO} rotulo="O QUE DISSERAM">
      <div style={{ display: "flex" }}>
        <div style={{ display: "flex", fontWeight: 800, fontFamily: ANTON, fontSize: 120, lineHeight: 0.8, color: COR.destaque, marginRight: 16 }}>“</div>
        <div style={{ display: "flex", flex: 1, fontFamily: INTER, fontWeight: 600, fontSize: 34, lineHeight: 1.3, color: COR.texto }}>{cortar(texto, 120)}</div>
      </div>
      <div style={{ display: "flex", marginTop: 14, fontFamily: MONO, fontWeight: 700, fontSize: 24, color: COR.apagado }}>{caixa(cortar(fonte, 44))}</div>
    </BaseH>
  );
}

// ─── Miniaturas 1280×720 ───────────────────────────────────────────────────────────────────────────────────────────

const MW = 1280;
const MH = 720;

/** Tipo do vídeo no alto à direita (RESUMO #3, TOP 7, LISTA). */
const Chip = ({ texto }: { texto: string }) => (
  <div style={{ position: "absolute", right: 56, top: 44, display: "flex" }}>
    <Selo texto={texto} tam={34} giro={3} />
  </div>
);

/** Logo do site no alto à esquerda: ícone + nome, num selo escuro para ler sobre qualquer arte. */
const LogoSelo = ({ icone }: { icone?: string }) => (
  <div style={{ position: "absolute", left: 56, top: 40, display: "flex", alignItems: "center", padding: icone ? "10px 28px 10px 12px" : "10px 28px", borderRadius: 14, backgroundColor: "rgba(13,13,13,0.85)" }}>
    {icone && <img src={icone} width={60} height={60} style={{ marginRight: 14, borderRadius: 17 }} />}
    <Marca tam={56} />
  </div>
);

/** A, "palavra forte": arte em tela cheia, logo, tipo do vídeo e o título em faixas (até 3), como nas artes do Instagram. */
export function MiniaturaA({ arte, palavras, chip, icone, escala }: { arte: string; palavras: string[]; destaque: number; chip: string; icone?: string; escala?: number }) {
  const { linhas, tam } = ajustarTitulo(palavras, escala);
  const t = Math.round(tam * 0.82);
  const textos = linhas.map((l) => l.map((w) => w.texto).join(" "));
  return (
    <div style={{ display: "flex", position: "relative", width: MW, height: MH, backgroundColor: COR.fundo }}>
      <img src={arte} width={MW} height={MH} style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: MW * 0.92, height: MH, backgroundImage: "linear-gradient(to right, rgba(13,13,13,0.85), rgba(13,13,13,0.45) 58%, rgba(13,13,13,0))" }} />
      <LogoSelo icone={icone} />
      <Chip texto={chip} />
      <div style={{ position: "absolute", left: 56, top: 150, width: MW - 112, height: 540, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Faixas linhas={textos} tam={t} />
      </div>
      <div style={{ position: "absolute", left: 0, top: MH - 16, width: MW, height: 16, backgroundColor: COR.destaque }} />
    </div>
  );
}

/** B, "número": arte escurecida, "#1" gigante num selo à direita e as palavras em faixas à esquerda, com a logo do site. */
export function MiniaturaB({ arte, palavras, chip, numero = "#1", icone, escala }: { arte: string; palavras: string[]; chip: string; numero?: string; icone?: string; escala?: number }) {
  const { linhas, tam } = ajustarTitulo(palavras.slice(0, 4), escala, { linhas: 3, larguraMax: 780, max: 200 });
  return (
    <div style={{ display: "flex", position: "relative", width: MW, height: MH, backgroundColor: COR.fundo }}>
      <img src={arte} width={MW} height={MH} style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: MW, height: MH, backgroundColor: "rgba(13,13,13,0.25)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: MW * 0.66, height: MH, backgroundImage: "linear-gradient(to right, rgba(13,13,13,0.92), rgba(13,13,13,0.55) 60%, rgba(13,13,13,0))" }} />
      <div style={{ position: "absolute", left: 0, top: MH - 280, width: MW, height: 280, backgroundImage: "linear-gradient(to top, rgba(13,13,13,0.7), rgba(13,13,13,0))" }} />
      <LogoSelo icone={icone} />
      <Chip texto={chip} />
      <div style={{ position: "absolute", left: 64, top: 140, width: 830, height: 550, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Faixas linhas={linhas.map((l) => l.map((w) => w.texto).join(" "))} tam={Math.round(tam * Math.min(0.82, 2.9 / Math.max(1, linhas.length)))} />
      </div>
      <div style={{ position: "absolute", right: 70, top: 170, display: "flex", backgroundColor: COR.destaque, color: "#ffffff", fontWeight: 800, fontFamily: ANTON, fontSize: 300, lineHeight: 1, letterSpacing: -6, padding: "6px 36px 26px", borderRadius: 22, transform: "rotate(4deg)", boxShadow: "14px 14px 0 #000000" }}>{numero}</div>
      <div style={{ position: "absolute", left: 0, top: MH - 16, width: MW, height: 16, backgroundColor: COR.destaque }} />
    </div>
  );
}
