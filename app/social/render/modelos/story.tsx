// Modelos de Story (1080×1920): ST-N (notícia, capa grande) e ST-M (moldura com o slide 1 do feed).
// Zonas seguras: nada importante em y < 250 nem em y > 1580 (o app desenha por cima). Um único botão: "LINK NA BIO".
import { COR, SOCIAL } from "../../config";
import { cortar } from "../../core/texto";
import type { EntradaSocial, Modelo } from "../../tipos";
import { ajustarTitulo, ANTON, CenaVertical, MarcaVertical, MONO, quebrarTitulo, Faixas, SeloEditoria, Seta, Tela, caixa } from "../ui";
import { alturaFaixas } from "./noticia";

export const ALTURA_STORY = 1920;

export interface InsumosStory {
  logo: string;
  grade: string;
  /** ST-N: capa 1080×1920. ST-M: slide 1 do feed 860×1076. */
  arte: string | null;
  /** ST-M: o slide 1 desfocado, 1080×1920. */
  fundo?: string | null;
  noFeed: boolean;
  /** ST-N: retícula de mangá 1080×1100 (pé da arte). */
  reticula?: string | null;
}

/** Título em faixas (até 4 linhas) que termina em y 1440, acima do rodapé do story. */
function planejarStory(e: EntradaSocial) {
  const t = ajustarTitulo(cortar(e.titulo, 110), 900, 4, [84, 76, 68, 60]);
  return { linhas: quebrarTitulo(t.texto, t.tam, 900), tam: t.tam };
}

/**
 * ST-N: foto em tela cheia, a editoria num selo inclinado com um filete, título em faixas branco/vermelho (como no feed) e,
 * no pé, o @ e o "LINK NA BIO". Nada importante acima de y 250 nem abaixo de 1580.
 */
export function ModeloStoryNoticia({ e, ins }: { e: EntradaSocial; ins: InsumosStory }) {
  const { linhas, tam } = planejarStory(e);
  const rumor = /rumor|vazamento/i.test(`${e.titulo} ${e.tags.join(" ")}`);
  const ty = 1440 - alturaFaixas(linhas.length, tam);
  return (
    <Tela grade={ins.grade} altura={ALTURA_STORY}>
      <CenaVertical foto={ins.arte} reticula={ins.reticula ?? null} />
      <MarcaVertical logo={ins.logo} />
      {e.capa?.credito && <div style={{ position: "absolute", right: 64, top: 330, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 18, color: COR.texto, opacity: 0.6 }}>{caixa(cortar(e.capa.credito, 44))}</div>}
      <SeloEditoria texto={(e.tag ?? SOCIAL.rotuloSecao[e.section] ?? "Notícia").toLocaleUpperCase("pt-BR")} y={ty - 110} alerta={rumor ? "RUMOR" : null} />
      <div style={{ position: "absolute", left: 64, top: ty, width: 952, display: "flex" }}>
        <Faixas linhas={linhas} tam={tam} />
      </div>
      <PeStory />
    </Tela>
  );
}

/** Pé do story: o @ à esquerda e "LINK NA BIO" (ou outro convite) à direita, em y 1500 (acima da zona do app). */
function PeStory({ direita = "LINK NA BIO" }: { direita?: string }) {
  return (
    <div style={{ position: "absolute", left: 64, top: 1500, width: 952, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: 32, color: COR.texto }}>{`@${SOCIAL.handle}`}</div>
      <div style={{ display: "flex", alignItems: "center", fontWeight: 800, fontSize: 26, letterSpacing: 3, color: COR.destaque }}>
        {direita}
        <Seta cor={COR.destaque} tam={26} />
      </div>
    </div>
  );
}

/**
 * ST-M: o slide 1 do feed num quadro de mangá (borda branca, levemente inclinado, sombra sólida vermelha) sobre ele mesmo desfocado,
 * com o selo "NOVO NO FEED" na quina e o mesmo topo e pé do ST-N.
 */
export function ModeloStoryMoldura({ e, modelo, ins }: { e: EntradaSocial; modelo: Modelo; ins: InsumosStory }) {
  const selo = ins.noFeed ? SOCIAL.story.noFeed : (SOCIAL.rotuloSecao[e.section] ?? "").toLocaleUpperCase("pt-BR");
  const convite = SOCIAL.story.cta[modelo] ?? "LINK NA BIO";
  return (
    <Tela grade={ins.grade} altura={ALTURA_STORY} fundo={ins.fundo ?? undefined} escuro={0.72}>
      <MarcaVertical logo={ins.logo} />
      <div style={{ position: "absolute", left: 122, top: 372, width: 836, height: 1046, display: "flex", backgroundColor: COR.destaque, transform: "rotate(-2deg)" }} />
      <div style={{ position: "absolute", left: 100, top: 350, width: 836, height: 1046, display: "flex", border: "10px solid #ffffff", backgroundColor: COR.painel, transform: "rotate(-2deg)" }}>
        {ins.arte && <img src={ins.arte} width={816} height={1026} />}
      </div>
      {selo && (
        <div style={{ position: "absolute", left: 640, top: 318, display: "flex", backgroundColor: COR.destaque, color: "#ffffff", fontWeight: 800, fontSize: 28, letterSpacing: 4, padding: "10px 22px", borderRadius: 8, transform: "rotate(4deg)", boxShadow: "6px 6px 0 #111111" }}>{selo}</div>
      )}
      <PeStory direita={convite} />
    </Tela>
  );
}
