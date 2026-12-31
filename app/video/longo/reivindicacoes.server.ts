// NÚCLEO (copiar igual para outro site)
// Reivindicações do YouTube no banco (docs/plano-reivindicacoes.md, passo 3): registrar, excluir e "Corrigir e montar de novo".
import { randomUUID } from "node:crypto";
import { exec } from "../db";
import { aprovarLongo, obterLongo, reabrirLongo, salvarLongo, type Longo } from "./fila-longo.server";
import { lerMapa, mapaDosCapitulos, type MapaFontes } from "./fontes-video";
import { aplicarCorrecoes, blocoDoItem, diagnosticar, type AcaoReiv, type EfeitoReiv, type Intervalo, type Reivindicacao, type TipoReiv } from "./reivindicacoes";

const ACOES: AcaoReiv[] = ["nada", "mudo", "outro"];
const BLOQUEIA = { imagem: "imagem", som: "som", tudo: "tudo" } as const;

/**
 * Memória (passo 4): cada reivindicação com bloqueio e uma correção escolhida grava o vídeo do item (com o anime), para a
 * montagem nunca mais usá-lo daquele jeito; marcado "evitar o canal", grava também o canal inteiro.
 */
async function lembrar(l: Longo, lista: Reivindicacao[], get: (k: string) => string | null): Promise<void> {
  const { registrarBloqueio } = await import("../fontes/bloqueios.server");
  for (const rv of lista) {
    if (rv.efeito === "nenhum" || rv.acao === "nada" || rv.bloco === undefined) continue;
    const c = rv.diag.candidatos.find((x) => x.bloco === rv.bloco);
    if (!c?.youtubeId && !c?.canal) continue;
    const i = l.script ? blocoDoItem(l.script, rv.item) : -1;
    const animeId = i >= 0 ? (l.script!.blocos[i].appid ?? null) : null;
    const motivo = `${rv.nome.slice(0, 80)} (vídeo longo #${l.id}, ${rv.efeito === "mundo" ? "bloqueado no mundo" : "bloqueado em alguns países"})`;
    if (c.youtubeId) await registrarBloqueio({ youtubeId: c.youtubeId, canal: c.canal ?? null, animeId, bloqueia: BLOQUEIA[rv.tipo], motivo, longoId: l.id });
    if (c.canal && get(`canal_${rv.id}`) === "on") await registrarBloqueio({ canal: c.canal, bloqueia: BLOQUEIA[rv.tipo], motivo, longoId: l.id });
  }
}

/** Mapa do vídeo: o gravado na montagem ou, num vídeo antigo, o aproximado pelos capítulos. */
export function mapaDoLongo(l: Longo): MapaFontes | null {
  return lerMapa(l.fontes) ?? (l.script && l.captions?.capitulos?.length ? mapaDosCapitulos(l.captions.capitulos, l.duration_s ?? 0, l.script) : null);
}

async function gravar(id: number, lista: Reivindicacao[]): Promise<void> {
  await exec("UPDATE video_longos SET reivindicacoes = ? WHERE id = ?", [lista.length ? JSON.stringify(lista) : null, id]);
}

export async function adicionarReivindicacao(l: Longo, d: { nome: string; tipo: TipoReiv; efeito: EfeitoReiv; trechos: Intervalo[] }): Promise<string> {
  const m = mapaDoLongo(l);
  if (!m) return "Este vídeo ainda não tem mapa de fontes nem capítulos. Monte de novo para a ferramenta saber de onde veio cada trecho.";
  const trechos = d.trechos.filter((t) => Number.isFinite(t.ini) && Number.isFinite(t.fim) && t.fim > t.ini).map((t) => ({ ini: Math.max(0, t.ini), fim: Math.min(m.total + 1, t.fim) }));
  if (!trechos.length) return "Informe pelo menos um trecho, como “1:23” até “2:10”.";
  const diag = diagnosticar(m, { tipo: d.tipo, efeito: d.efeito, trechos });
  const itens = m.itens.map((it) => ({ nome: it.nome, ...(it.materia !== undefined ? { materia: it.materia } : {}), ...(it.postId !== undefined ? { postId: it.postId } : {}) }));
  const topo = diag.candidatos[0];
  const rv: Reivindicacao = {
    id: randomUUID().slice(0, 8),
    nome: d.nome.trim().slice(0, 140) || "Sem nome",
    tipo: d.tipo,
    efeito: d.efeito,
    trechos,
    diag,
    itens,
    ...(topo ? { bloco: topo.bloco, item: itens[topo.bloco] } : {}),
    acao: diag.sugestao,
    criadaEm: new Date().toISOString(),
  };
  await gravar(l.id, [...l.reivindicacoes, rv]);
  return "ok";
}

export async function excluirReivindicacao(l: Longo, id: string): Promise<void> {
  await gravar(l.id, l.reivindicacoes.filter((x) => x.id !== id));
}

/**
 * Grava as escolhas de cada reivindicação (item, ação, link) e, com `montar`, aplica no roteiro e monta de novo: vídeo pronto
 * volta ao rascunho (o mapa fica), roteiro corrigido é salvo e aprovado. Vídeo marcado como publicado: só grava (a tela mostra
 * a receita para o editor do Studio; para montar de novo, desmarque "publicado").
 */
export async function corrigirReivindicacoes(l: Longo, get: (k: string) => string | null, idYoutube: (t: string) => string | null, montar: boolean): Promise<string> {
  const lista = l.reivindicacoes.map((rv) => {
    if (rv.aplicadaEm) return rv;
    const acao = ACOES.find((a) => a === get(`acao_${rv.id}`)) ?? rv.acao;
    const campo = get(`bloco_${rv.id}`);
    const b = campo === null || campo === "" ? Number.NaN : Number(campo);
    const escolhido = Number.isInteger(b) && rv.itens[b] ? { item: rv.itens[b], bloco: b } : rv.item ? { item: rv.item, bloco: rv.bloco } : {};
    const link = get(`link_${rv.id}`);
    const youtube = link === null ? rv.youtube : (idYoutube(link) ?? undefined);
    const { youtube: _y, ...resto } = rv;
    return { ...resto, acao, ...escolhido, ...(youtube ? { youtube } : {}) };
  });
  const pendentes = lista.filter((rv) => !rv.aplicadaEm);
  const semItem = pendentes.find((rv) => rv.acao !== "nada" && !rv.item);
  if (semItem) {
    await gravar(l.id, lista);
    return `Escolha de qual item veio “${semItem.nome}”.`;
  }
  await lembrar(l, pendentes, get);
  if (!montar || !pendentes.some((rv) => rv.acao !== "nada")) {
    await gravar(l.id, lista);
    return montar ? "Nada para corrigir: todas estão em “Deixar como está”. As escolhas foram salvas." : "ok";
  }
  if (l.status === "pronto" && l.youtube_status === "publicado") {
    await gravar(l.id, lista);
    return "O vídeo está marcado como publicado. As escolhas foram salvas: use os cortes indicados no editor do YouTube Studio, ou desmarque “publicado” para montar de novo.";
  }
  if (!l.script) return "Este vídeo não tem roteiro.";
  if (l.status === "pronto") {
    const s = await reabrirLongo(l.id);
    if (s !== "ok") return s;
  } else if (l.status !== "aguardando" && l.status !== "falhou") return "O vídeo está montando agora. Espere terminar (ou cancele) para corrigir.";
  const atual = (await obterLongo(l.id)) ?? l;
  const { roteiro, aplicadas } = aplicarCorrecoes(atual.script ?? l.script, pendentes);
  const s = await salvarLongo(l.id, roteiro, { exigirValido: false });
  if (s !== "ok") return s;
  const agora = new Date().toISOString();
  await gravar(l.id, lista.map((rv) => (aplicadas.includes(rv.id) || (!rv.aplicadaEm && rv.acao === "nada") ? { ...rv, aplicadaEm: agora } : rv)));
  return aprovarLongo(l.id);
}
