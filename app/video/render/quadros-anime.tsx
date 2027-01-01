// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Telas de informação do vídeo longo (docs/plano-reivindicacoes.md, parte 2): ficha técnica em tela cheia, ficha no painel da tela
// dividida e a lista de todos os itens (fechamento, tela final e trechos corrigidos com vários itens). Satori → PNG 1920×1080.
// Área útil: y de 130 a 790 (no alto fica o contador; embaixo, a legenda queimada, a faixa do nome e a barra de progresso).
import { COR, FONTES } from "~/social/config";
import { cortar } from "~/social/core/texto";
import { ANTON, MONO, caixa } from "~/social/render/ui";
import type { FichaAnime } from "../longo/roteiro-longo";

const W = 1920;
const H = 1080;
const INTER = FONTES.corpo;

/** Rótulo mono pequeno, em cima do valor. */
const Rotulo = ({ t, tam = 20 }: { t: string; tam?: number }) => <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: tam, letterSpacing: 3, color: COR.destaque }}>{t}</div>;

const Chip = ({ t, tam = 26, forte = false }: { t: string; tam?: number; forte?: boolean }) => (
  <div style={{ display: "flex", alignItems: "center", height: Math.round(tam * 2), padding: `0 ${Math.round(tam * 0.75)}px`, marginRight: 12, marginBottom: 12, borderRadius: 10, backgroundColor: forte ? COR.destaque : "rgba(255,255,255,0.1)", border: forte ? "none" : `2px solid ${COR.linhaSuave}`, color: "#ffffff", fontFamily: INTER, fontWeight: 800, fontSize: tam, letterSpacing: 1 }}>{t}</div>
);

/** Selo inclinado vermelho com sombra (a mesma peça dos outros quadros). */
const Selo = ({ t, tam = 26 }: { t: string; tam?: number }) => (
  <div style={{ display: "flex", alignSelf: "flex-start", backgroundColor: COR.destaque, color: "#ffffff", fontFamily: INTER, fontWeight: 800, fontSize: tam, letterSpacing: Math.round(tam * 0.13), padding: `${Math.round(tam * 0.33)}px ${Math.round(tam * 0.8)}px`, borderRadius: 8, transform: "rotate(-2deg)", boxShadow: "6px 6px 0 #000000" }}>{t}</div>
);

/** "SÉRIE · 26 EPISÓDIOS · 24 MIN" */
export function linhaFormato(f: FichaAnime): string {
  const p: string[] = [];
  if (f.formato) p.push(f.formato);
  if (f.episodios) p.push(`${f.episodios} ${f.episodios === 1 ? "EPISÓDIO" : "EPISÓDIOS"}`);
  if (f.minutos) p.push(`${f.minutos} MIN`);
  return p.join(" · ");
}

/** Nota 0–100 → "8,2". */
export const notaDez = (n: number) => (n / 10).toFixed(1).replace(".", ",");

function Nota({ n, tam }: { n: number; tam: number }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end" }}>
      <div style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: tam, lineHeight: 1, color: "#ffffff" }}>{notaDez(n)}</div>
      <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: Math.round(tam * 0.32), color: COR.apagado, marginLeft: 8, marginBottom: Math.round(tam * 0.1) }}>/10</div>
    </div>
  );
}

/**
 * Ficha técnica em tela cheia (opaca): o fundo (a arte do anime desfocada e escurecida) vem pronto do servidor; a capa à
 * esquerda e os dados à direita. `numero` ("#3") aparece no selo quando o vídeo é uma lista.
 */
export function FichaTela({ f, fundo, capa, numero }: { f: FichaAnime; fundo?: string; capa?: string; numero?: string }) {
  const nome = caixa(cortar(f.nome, 60));
  const tamNome = nome.length > 40 ? 60 : nome.length > 24 ? 74 : 90;
  const formato = linhaFormato(f);
  const linhas: [string, string][] = [];
  if (f.estreia) linhas.push(["ESTREIA", caixa(f.estreia)]);
  if (f.estudio) linhas.push(["ESTÚDIO", caixa(cortar(f.estudio, 26))]);
  if (f.situacao) linhas.push(["SITUAÇÃO", f.situacao]);
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, backgroundColor: COR.fundo }}>
      {fundo && <img src={fundo} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />}
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, backgroundImage: "linear-gradient(90deg, rgba(13,13,13,0.55) 0%, rgba(13,13,13,0.82) 45%, rgba(13,13,13,0.92) 100%)" }} />
      {capa && (
        <div style={{ display: "flex", position: "absolute", left: 150, top: 146, width: 410, height: 584, borderRadius: 22, border: "6px solid #ffffff", boxShadow: "14px 14px 0 #000000", overflow: "hidden" }}>
          <img src={capa} width={398} height={572} style={{ objectFit: "cover" }} />
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: capa ? 650 : 150, top: 110, width: capa ? 1140 : 1620 }}>
        <Selo t={numero ? `FICHA TÉCNICA · ${numero}` : "FICHA TÉCNICA"} />
        <div style={{ display: "flex", marginTop: 20, fontFamily: ANTON, fontWeight: 800, fontSize: tamNome, lineHeight: 1.02, color: "#ffffff" }}>{nome}</div>
        {formato && <div style={{ display: "flex", marginTop: 16, fontFamily: MONO, fontWeight: 700, fontSize: 28, letterSpacing: 2, color: COR.corpo }}>{formato}</div>}
        <div style={{ display: "flex", marginTop: 22, alignItems: "flex-start" }}>
          {f.nota ? (
            <div style={{ display: "flex", flexDirection: "column", marginRight: 56 }}>
              <Rotulo t="NOTA" />
              <Nota n={f.nota} tam={92} />
            </div>
          ) : null}
          <div style={{ display: "flex", flexDirection: "column" }}>
            {linhas.map(([r, v]) => (
              <div key={r} style={{ display: "flex", flexDirection: "column", marginBottom: 8 }}>
                <Rotulo t={r} tam={18} />
                <div style={{ display: "flex", fontFamily: INTER, fontWeight: 800, fontSize: 30, color: "#ffffff" }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
        {f.generos.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 10 }}>
            {f.generos.map((g) => (
              <Chip key={g} t={caixa(g)} tam={22} />
            ))}
          </div>
        )}
        {f.onde.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", marginTop: 4 }}>
            <div style={{ display: "flex", marginRight: 16, marginBottom: 12 }}>
              <Rotulo t="ONDE ASSISTIR" tam={20} />
            </div>
            {f.onde.map((o) => (
              <Chip key={o} t={o} tam={22} forte />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Ficha no painel direito da tela dividida (720 px, transparente à esquerda): capa pequena, nome e os dados principais. */
export function FichaPainel({ f, capa }: { f: FichaAnime; capa?: string }) {
  const nome = caixa(cortar(f.nome, 48));
  const tamNome = nome.length > 30 ? 42 : 54;
  const formato = linhaFormato(f);
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 1200, top: 0, width: 720, height: H, backgroundColor: COR.painel, padding: "100px 56px 80px 64px", justifyContent: "center" }}>
        <Selo t="FICHA TÉCNICA" tam={22} />
        <div style={{ display: "flex", marginTop: 28 }}>
          {capa && (
            <div style={{ display: "flex", width: 236, height: 336, borderRadius: 14, border: "4px solid #ffffff", boxShadow: "8px 8px 0 #000000", overflow: "hidden", marginRight: 28, flexShrink: 0 }}>
              <img src={capa} width={228} height={328} style={{ objectFit: "cover" }} />
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: tamNome, lineHeight: 1.04, color: "#ffffff" }}>{nome}</div>
            {f.nota ? (
              <div style={{ display: "flex", flexDirection: "column", marginTop: 18 }}>
                <Rotulo t="NOTA" tam={18} />
                <Nota n={f.nota} tam={64} />
              </div>
            ) : null}
          </div>
        </div>
        {formato && <div style={{ display: "flex", marginTop: 30, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 1, color: COR.corpo }}>{formato}</div>}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 20 }}>
          {f.estreia && (
            <div style={{ display: "flex", marginBottom: 10 }}>
              <Rotulo t="ESTREIA" tam={18} />
              <div style={{ display: "flex", marginLeft: 14, marginTop: -4, fontFamily: INTER, fontWeight: 800, fontSize: 26, color: "#ffffff" }}>{caixa(f.estreia)}</div>
            </div>
          )}
          {f.estudio && (
            <div style={{ display: "flex", marginBottom: 10 }}>
              <Rotulo t="ESTÚDIO" tam={18} />
              <div style={{ display: "flex", marginLeft: 14, marginTop: -4, fontFamily: INTER, fontWeight: 800, fontSize: 26, color: "#ffffff" }}>{caixa(cortar(f.estudio, 22))}</div>
            </div>
          )}
        </div>
        {f.generos.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 10 }}>
            {f.generos.slice(0, 3).map((g) => (
              <Chip key={g} t={caixa(g)} tam={20} />
            ))}
          </div>
        )}
      </div>
      <div style={{ position: "absolute", left: 1200, top: 0, width: 6, height: H, backgroundColor: COR.destaque }} />
    </div>
  );
}

export interface ItemLista {
  nome: string;
  capa?: string;
  nota?: number;
  ano?: number;
}

/**
 * Lista de todos os itens (capas em grade, opaca): `destaque` acende um item (borda vermelha e nome embaixo); −1 = nenhum.
 * Até 6 numa linha; de 7 a 12, duas linhas.
 */
export function ListaTela({ itens, destaque, titulo, grade }: { itens: ItemLista[]; destaque: number; titulo: string; grade?: string }) {
  const n = Math.max(1, Math.min(12, itens.length));
  const porLinha = n <= 6 ? n : Math.ceil(n / 2);
  const linhas = Math.ceil(n / porLinha);
  const gap = 28;
  const larguraUtil = 1720;
  const alturaUtil = linhas === 1 ? 560 : 590;
  const w = Math.min(Math.floor((larguraUtil - gap * (porLinha - 1)) / porLinha), linhas === 1 ? 300 : 240);
  const hCapa = Math.min(Math.round(w * 1.42), linhas === 1 ? 430 : Math.floor((alturaUtil - gap) / 2) - 64);
  const wCapa = Math.round(hCapa / 1.42);
  const blocos = Array.from({ length: linhas }, (_, k) => itens.slice(k * porLinha, (k + 1) * porLinha));
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "relative", width: W, height: H, backgroundColor: COR.fundo, paddingTop: 120 }}>
      {grade && <img src={grade} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />}
      <div style={{ display: "flex", justifyContent: "center", width: W }}>
        <div style={{ display: "flex", backgroundColor: COR.destaque, color: "#ffffff", fontFamily: INTER, fontWeight: 800, fontSize: 30, letterSpacing: 3, padding: "10px 26px", borderRadius: 8, transform: "rotate(-2deg)", boxShadow: "6px 6px 0 #000000" }}>{caixa(cortar(titulo, 60))}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 34 }}>
        {blocos.map((linha, k) => (
          <div key={k} style={{ display: "flex", marginBottom: gap }}>
            {linha.map((it, j) => {
              const i = k * porLinha + j;
              const aceso = i === destaque;
              const apagado = destaque >= 0 && !aceso;
              return (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: wCapa + 16, marginLeft: j ? gap : 0, opacity: apagado ? 0.45 : 1 }}>
                  <div style={{ display: "flex", position: "relative", width: wCapa + 12, height: hCapa + 12, borderRadius: 16, border: `6px solid ${aceso ? COR.destaque : "#ffffff"}`, boxShadow: aceso ? "10px 10px 0 #000000" : "6px 6px 0 #000000", overflow: "hidden", backgroundColor: COR.painel2 }}>
                    {it.capa && <img src={it.capa} width={wCapa} height={hCapa} style={{ objectFit: "cover" }} />}
                    <div style={{ display: "flex", position: "absolute", left: 0, top: 0, padding: "4px 12px", backgroundColor: aceso ? COR.destaque : COR.fundo, color: "#ffffff", fontFamily: ANTON, fontWeight: 800, fontSize: linhas === 1 ? 34 : 26, borderRadius: "0 0 10px 0" }}>{`#${i + 1}`}</div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "center", textAlign: "center", width: wCapa + 30, marginTop: 10, fontFamily: INTER, fontWeight: 800, fontSize: linhas === 1 ? 24 : 19, lineHeight: 1.15, color: aceso ? "#ffffff" : COR.corpo, height: linhas === 1 ? 56 : 44, overflow: "hidden" }}>{caixa(cortar(it.nome, linhas === 1 ? 34 : 26))}</div>
                  {it.nota ? <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: linhas === 1 ? 20 : 16, color: aceso ? COR.destaque : COR.apagado }}>{`NOTA ${notaDez(it.nota)}${it.ano ? ` · ${it.ano}` : ""}`}</div> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 2º cartão do painel fixo (entra na 2ª metade do bloco, por cima do 1º): a posição na lista, onde assistir e a situação.
 * Mesmo fundo e divisa do painel da ficha, então a troca é um cruzamento suave.
 */
export function PainelInfo({ f, posicao, total, capa }: { f: FichaAnime; posicao?: number; total?: number; capa?: string }) {
  const nome = caixa(cortar(f.nome, 48));
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H }}>
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 1200, top: 0, width: 720, height: H, backgroundColor: COR.painel, padding: "100px 56px 80px 64px", justifyContent: "center" }}>
        {posicao ? (
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <div style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: 150, lineHeight: 0.9, color: COR.destaque }}>{`#${posicao}`}</div>
            {total ? <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 34, color: COR.apagado, marginLeft: 14, marginBottom: 14 }}>{`DE ${total}`}</div> : null}
          </div>
        ) : null}
        <div style={{ display: "flex", alignItems: "center", marginTop: 26 }}>
          {capa && (
            <div style={{ display: "flex", width: 96, height: 136, borderRadius: 10, border: "3px solid #ffffff", overflow: "hidden", marginRight: 20, flexShrink: 0 }}>
              <img src={capa} width={90} height={130} style={{ objectFit: "cover" }} />
            </div>
          )}
          <div style={{ display: "flex", fontFamily: ANTON, fontWeight: 800, fontSize: nome.length > 30 ? 40 : 50, lineHeight: 1.05, color: "#ffffff" }}>{nome}</div>
        </div>
        {f.onde.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 36 }}>
            <Rotulo t="ONDE ASSISTIR" tam={22} />
            <div style={{ display: "flex", flexWrap: "wrap", marginTop: 14 }}>
              {f.onde.map((o) => (
                <Chip key={o} t={o} tam={28} forte />
              ))}
            </div>
          </div>
        )}
        <div style={{ display: "flex", marginTop: 20 }}>
          {f.situacao && (
            <div style={{ display: "flex", flexDirection: "column", marginRight: 44 }}>
              <Rotulo t="SITUAÇÃO" tam={18} />
              <div style={{ display: "flex", fontFamily: INTER, fontWeight: 800, fontSize: 28, color: "#ffffff" }}>{f.situacao}</div>
            </div>
          )}
          {f.episodios ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <Rotulo t="EPISÓDIOS" tam={18} />
              <div style={{ display: "flex", fontFamily: INTER, fontWeight: 800, fontSize: 28, color: "#ffffff" }}>{String(f.episodios)}</div>
            </div>
          ) : null}
        </div>
      </div>
      <div style={{ position: "absolute", left: 1200, top: 0, width: 6, height: H, backgroundColor: COR.destaque }} />
    </div>
  );
}
