// Modelos de Story (1080×1920): ST-N (notícia, capa grande) e ST-M (moldura com o slide 1 do feed).
// Zonas seguras: nada importante em y < 250 nem em y > 1580 (o app desenha por cima). Um único botão: "LINK NA BIO".
import { COR, SOCIAL } from "../../config";
import { cortar } from "../../core/texto";
import type { EntradaSocial, Modelo } from "../../tipos";
import { ajustarTitulo, ANTON, CenaVertical, Faixa, MarcaVertical, MONO, quebrarTitulo, SeloEditoria, Seta, SetaDiagonal, Tela, TituloImpacto, Topo, caixa } from "../ui";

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

/** "Toque no @ lá em cima" + botão verde 952×84, sempre em y 1448–1580. */
function CtaStory({ texto }: { texto: string }) {
  return (
    <>
      <div style={{ position: "absolute", left: 64, top: 1448, display: "flex", alignItems: "center", fontFamily: MONO, fontWeight: 700, fontSize: 26, color: COR.corpo }}>
        <SetaDiagonal />
        {SOCIAL.story.apontar}
      </div>
      <div style={{ position: "absolute", left: 64, top: 1496, width: 952, height: 84, borderRadius: 42, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: COR.destaque, color: COR.sobreDestaque, fontFamily: MONO, fontWeight: 700, fontSize: 32 }}>
        {texto}
        <Seta tam={32} />
      </div>
    </>
  );
}

/** Título grande (até 4 linhas) que termina em y 1440, acima do rodapé do story. */
function planejarStory(e: EntradaSocial) {
  const t = ajustarTitulo(cortar(e.titulo, 110), 952, 4, [96, 88, 80, 72]);
  return { linhas: quebrarTitulo(t.texto, t.tam, 952), tam: t.tam };
}

/**
 * ST-N: foto em tela cheia, a editoria num selo inclinado com um filete, título grande branco com sombra na cor de destaque e,
 * no pé, o @ e o "LINK NA BIO". Nada importante acima de y 250 nem abaixo de 1580.
 */
export function ModeloStoryNoticia({ e, ins }: { e: EntradaSocial; ins: InsumosStory }) {
  const { linhas, tam } = planejarStory(e);
  const rumor = /rumor|vazamento/i.test(`${e.titulo} ${e.tags.join(" ")}`);
  const ty = 1440 - linhas.length * tam;
  return (
    <Tela grade={ins.grade} altura={ALTURA_STORY}>
      <CenaVertical foto={ins.arte} reticula={ins.reticula ?? null} />
      <MarcaVertical logo={ins.logo} />
      {e.capa?.credito && <div style={{ position: "absolute", right: 64, top: 330, display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 18, color: COR.texto, opacity: 0.6 }}>{caixa(cortar(e.capa.credito, 44))}</div>}
      <SeloEditoria texto={(e.tag ?? SOCIAL.rotuloSecao[e.section] ?? "Notícia").toLocaleUpperCase("pt-BR")} y={ty - 110} alerta={rumor ? "RUMOR" : null} />
      <TituloImpacto linhas={linhas} tam={tam} y={ty} />
      <div style={{ position: "absolute", left: 64, top: 1500, width: 952, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: 32, color: COR.texto }}>{`@${SOCIAL.handle}`}</div>
        <div style={{ display: "flex", alignItems: "center", fontWeight: 800, fontSize: 26, letterSpacing: 3, color: COR.destaque }}>
          LINK NA BIO
          <Seta cor={COR.destaque} tam={26} />
        </div>
      </div>
    </Tela>
  );
}

export function ModeloStoryMoldura({ e, modelo, ins }: { e: EntradaSocial; modelo: Modelo; ins: InsumosStory }) {
  return (
    <Tela grade={ins.grade} altura={ALTURA_STORY} fundo={ins.fundo ?? undefined} escuro={0.82}>
      <Topo logo={ins.logo} tam={56} y={272} direita={ins.noFeed ? SOCIAL.story.noFeed : `${SOCIAL.rotuloSecao[e.section] ?? ""}`} />
      <div style={{ position: "absolute", left: 120, top: 356, width: 864, height: 1080, backgroundColor: COR.destaqueFundo }} />
      <div style={{ position: "absolute", left: 108, top: 344, width: 864, height: 1080, display: "flex", border: `2px solid ${COR.linhaSuave}`, backgroundColor: COR.painel }}>
        {ins.arte && <img src={ins.arte} width={860} height={1076} />}
      </div>
      <CtaStory texto={SOCIAL.story.cta[modelo]} />
      <Faixa y={1912} />
    </Tela>
  );
}
