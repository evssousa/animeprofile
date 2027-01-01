// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts e app/video/longo/site.server.ts)
// Fila do vídeo horizontal longo (docs/video-horizontal.md, VH7): criar (seleção + roteiro do Gemini), salvar, aprovar e
// montar no servidor, uma parte por vez, retomando de onde parou se o app reiniciar no meio. Nunca monta junto com o vertical.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { mediaDir } from "../../../server-paths.mjs";
import { horaBR } from "~/social/core/agenda";
import { MARCA } from "~/marca";
import { lerEntrada } from "~/social/site.server";
import { ENERGIA_VOZ, VIDEO, vozDoYoutube } from "../config";
import { lerConfig } from "../config.server";
import { exec, hasDatabase, query } from "../db";
import { dicionarioCompleto } from "../pronuncia.server";
import { imagensDisponiveis } from "../roteiro.server";
import { pegarVez, soltarVez } from "../vez.server";
import { aplicarFormulario, indiceDaArte, indiceNumeroUm, itemDoBlocoNum, opcoesArte } from "./editor-longo";
import { falasComId, faladosPorGrupo } from "./cortes";
import { definirCancelamento } from "../gerador.server";
import { chaveVozLonga, gerarLongo, vozEmCache, type PacoteLongo } from "./gerador-longo.server";
import { gerarRoteiroLongo, materiaLongaDoPost } from "./roteiro-longo.server";
import type { MateriaLonga, PedidoLongo } from "./roteiro-longo";
import { roteiroSemRepeticao, validarRoteiroLongo, type BlocoLongo, type RoteiroLongo } from "./roteiro-longo";
import { periodoDaSemana } from "./selecao";
import { noticiasDaSemana } from "./site.server";
import { textoYoutube, type TextoYoutube } from "./youtube-texto";
import { lerMapa, mapaDosCapitulos, type MapaFontes } from "./fontes-video";
import { alternativas, bloqueioDoVideo, videosBloqueadosDoAnime, type Bloqueio } from "../fontes/bloqueios";
import { lerProblemas, paraCorrecoes, type ProblemaDireitos } from "./direitos";

export type StatusLongo = "aguardando" | "aprovado" | "gerando" | "pronto" | "falhou" | "descartado";

export interface ItemLongo {
  postId: number;
  titulo: string;
  appid: number | null;
  views: number;
  /** Na Lista: o jogo do item (intertítulo). */
  jogo?: string | null;
  /** Resumo: a matéria tem vídeo do YouTube incorporado (trailer quando a Steam não tem). */
  temVideo?: boolean;
}

export interface Longo {
  id: number;
  tipo: "resumo" | "lista";
  edicao: number;
  periodo_ini: string;
  periodo_fim: string;
  status: StatusLongo;
  progress: string | null;
  origin: "auto" | "manual";
  itens: ItemLongo[];
  script: RoteiroLongo | null;
  partes: { feitas: number[]; total: number } | null;
  chars: number | null;
  duration_s: number | null;
  video: string | null;
  covers: string[];
  captions: TextoYoutube | null;
  /** Mapa de fontes da última montagem (reivindicações do YouTube). Fica ao refazer: é o do vídeo que foi ao ar. */
  fontes: MapaFontes | null;
  /** Problemas com direitos autorais anotados pelo dono (coluna `reivindicacoes`; docs/plano-reivindicacoes.md, parte 3). */
  problemas: ProblemaDireitos[];
  error: string | null;
  attempts: number;
  created_at: string;
  approved_at: string | null;
  rendered_at: string | null;
  /** Publicado no YouTube (marcado pelo dono na página do YouTube): `youtube_status = 'publicado'` e o id do vídeo, se informado. */
  youtube_id: string | null;
  youtube_status: string | null;
}

const json = <T,>(v: unknown, fb: T): T => {
  if (v == null) return fb;
  if (typeof v === "string") {
    try {
      return JSON.parse(v) as T;
    } catch {
      return fb;
    }
  }
  return v as T;
};
const dia = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").slice(0, 10));
const quando = (v: unknown) => (v == null ? null : v instanceof Date ? v.toISOString() : String(v));

/** Roteiros salvos antes de 2026-12-05 podem repetir a frase de abertura do item no 1º trecho: limpa ao ler. */
const limpo = (r: RoteiroLongo | null) => (r?.blocos ? roteiroSemRepeticao(r) : r);

function linha(r: Record<string, unknown>): Longo {
  return {
    id: Number(r.id),
    tipo: r.tipo as Longo["tipo"],
    edicao: Number(r.edicao),
    periodo_ini: dia(r.periodo_ini),
    periodo_fim: dia(r.periodo_fim),
    status: r.status as StatusLongo,
    progress: (r.progress as string | null) ?? null,
    origin: r.origin as Longo["origin"],
    itens: json<ItemLongo[]>(r.itens, []),
    script: limpo(json<RoteiroLongo | null>(r.script, null)),
    partes: json<Longo["partes"]>(r.partes, null),
    chars: r.chars == null ? null : Number(r.chars),
    duration_s: r.duration_s == null ? null : Number(r.duration_s),
    video: (r.video as string | null) ?? null,
    covers: json<string[]>(r.covers, []),
    captions: json<Longo["captions"]>(r.captions, null),
    fontes: lerMapa(json<unknown>(r.fontes, null)),
    problemas: lerProblemas(json<unknown>(r.reivindicacoes, [])),
    error: (r.error as string | null) ?? null,
    attempts: Number(r.attempts ?? 0),
    created_at: quando(r.created_at) ?? "",
    approved_at: quando(r.approved_at),
    rendered_at: quando(r.rendered_at),
    youtube_id: (r.youtube_id as string | null) ?? null,
    youtube_status: (r.youtube_status as string | null) ?? null,
  };
}

export const dirLongos = () => join(mediaDir(), "video", "longos");
/** Pasta de trabalho de um longo (fica entre tentativas: é dela que a montagem retoma). */
const dirTrabalho = (id: number) => join(dirLongos(), "trabalho", `l${id}`);
/** Cache das falas da ElevenLabs (14 dias: os cortes verticais do VH10 saem até 6 dias depois e reaproveitam). */
export const dirVozLonga = () => join(dirLongos(), "voz");

export async function obterLongo(id: number): Promise<Longo | null> {
  const [r] = await query<Record<string, unknown>>("SELECT * FROM video_longos WHERE id = ?", [id]);
  return r ? linha(r) : null;
}

export async function listarLongos(limite = 10): Promise<Longo[]> {
  const rows = await query<Record<string, unknown>>("SELECT * FROM video_longos WHERE status <> 'descartado' ORDER BY created_at DESC, id DESC LIMIT ?", [limite]);
  return rows.map(linha);
}

/** Vídeos excluídos ficam no banco (o calendário e o histórico precisam), com o número movido para fora da sequência. */
const FORA_DA_SEQUENCIA = 1_000_000;
const liberarNumeros = () =>
  exec("UPDATE video_longos SET edicao = ? + id WHERE status = 'descartado' AND edicao < ? AND (youtube_status IS NULL OR youtube_status <> 'publicado')", [FORA_DA_SEQUENCIA, FORA_DA_SEQUENCIA]);

/** Próximo número da série: conta só os vídeos que existem (e os excluídos que chegaram a ser publicados). */
async function proximaEdicao(tipo: Longo["tipo"]): Promise<number> {
  await liberarNumeros();
  const [u] = await query<{ n: number | null }>("SELECT MAX(edicao) AS n FROM video_longos WHERE tipo = ? AND edicao < ?", [tipo, FORA_DA_SEQUENCIA]);
  return Number(u?.n ?? 0) + 1;
}

/** O dono corrige o número de um rascunho: grava na coluna e devolve o roteiro com o número novo (inclusive nos títulos). */
export async function mudarEdicao(l: Longo, r: RoteiroLongo, nova: number): Promise<{ roteiro: RoteiroLongo } | { erro: string }> {
  if (!Number.isInteger(nova) || nova < 1 || nova >= FORA_DA_SEQUENCIA) return { erro: "Número do vídeo inválido." };
  if (nova === l.edicao) return { roteiro: r };
  await liberarNumeros();
  const [ja] = await query<{ id: number }>("SELECT id FROM video_longos WHERE tipo = ? AND edicao = ? AND id <> ?", [l.tipo, nova, l.id]);
  if (ja) return { erro: `Já existe outro vídeo com o número ${nova}.` };
  const u = await exec("UPDATE video_longos SET edicao = ? WHERE id = ? AND status IN ('aguardando','falhou')", [nova, l.id]);
  if (!u.affected) return { erro: "Só dá para mudar o número de um rascunho." };
  const titulos = r.youtube.titulos.map((t) => t.replace(new RegExp(`#${l.edicao}(?![0-9])`, "g"), `#${nova}`));
  return { roteiro: { ...r, edicao: nova, youtube: { ...r.youtube, titulos } } };
}

/**
 * Cria um Resumo da semana: escolhe as `n` notícias mais lidas dos últimos 7 dias e pede o roteiro ao Gemini em segundo plano
 * (a tela se atualiza sozinha). Uma edição nova por chamada (edição = a última + 1).
 */
export async function criarLongo(o: { origem: "auto" | "manual"; n?: number; periodo?: { ini: string; fim: string }; postIds?: number[]; /** Rascunho que este substitui: é excluído antes, e o número é reaproveitado. */ substitui?: number }): Promise<{ id: number } | { erro: string }> {
  if (!hasDatabase()) return { erro: "sem banco" };
  const periodo = o.periodo ?? periodoDaSemana(horaBR(new Date()).dia);
  let escolhidas = await noticiasDaSemana(periodo.ini, periodo.fim, o.postIds ? 12 : Math.min(7, Math.max(3, o.n ?? 7)));
  if (o.postIds) {
    // Escolha do dono (página do YouTube): só 3 a 7, todas entre as 12 que valem agora, na ordem do ranking.
    const quer = new Set(o.postIds);
    if (quer.size < 3 || quer.size > 7) return { erro: "Escolha de 3 a 7 notícias." };
    if ([...quer].some((id) => !escolhidas.some((c) => c.postId === id))) return { erro: "Uma das notícias não vale mais para esta semana. Recarregue a página." };
    escolhidas = escolhidas.filter((c) => quer.has(c.postId));
  }
  if (escolhidas.length < 3) return { erro: `só ${escolhidas.length} notícias elegíveis entre ${periodo.ini} e ${periodo.fim} (precisa de 3)` };
  const itens: ItemLongo[] = escolhidas.map((c) => ({ postId: c.postId, titulo: c.titulo, appid: c.appid, views: c.views, ...(c.temVideo ? { temVideo: true } : {}) }));
  if (o.substitui) await excluirLongo(o.substitui);
  const edicao = await proximaEdicao("resumo");
  const r = await exec("INSERT INTO video_longos (tipo, edicao, periodo_ini, periodo_fim, origin, itens, progress, locked_at) VALUES ('resumo', ?, ?, ?, ?, ?, 'roteiro', UTC_TIMESTAMP())", [
    edicao,
    periodo.ini,
    periodo.fim,
    o.origem,
    JSON.stringify(itens),
  ]);
  void gerarRoteiroDoLongo(r.insertId).catch((e) => console.error("[longo] roteiro:", String((e as Error)?.message ?? e).slice(0, 200)));
  return { id: r.insertId };
}

/**
 * Cria um Artigo-lista a partir de uma matéria com intertítulos (3 a 12 itens). O trailer de cada item vem do
 * catálogo de animes, pelo nome exato (sem achar, o item sai só com as imagens).
 */
export async function criarLista(postId: number, origem: "auto" | "manual" = "manual", substitui?: number): Promise<{ id: number } | { erro: string }> {
  if (!hasDatabase()) return { erro: "sem banco" };
  const { itensDaLista } = await import("./site.server");
  const todos = await itensDaLista(postId);
  // Contagem regressiva (10..1): entram os últimos 12, para o nº 1 nunca ficar de fora.
  const { formatoDaLista, itensParaOVideo } = await import("./selecao");
  const lista = itensParaOVideo(todos, formatoDaLista(todos.map((i) => i.titulo)).ordem);
  if (lista.length < 3) return { erro: "essa matéria não tem pelo menos 3 itens (intertítulos com texto)" };
  const { steamGame } = await import("../fontes/steam.server");
  const itens: ItemLongo[] = [];
  for (const it of lista) itens.push({ postId, titulo: it.titulo, jogo: it.jogo, views: 0, appid: (await steamGame(it.jogo).catch(() => null))?.appId ?? null });
  const hoje = horaBR(new Date()).dia;
  if (substitui) await excluirLongo(substitui);
  const edicao = await proximaEdicao("lista");
  const r = await exec("INSERT INTO video_longos (tipo, edicao, periodo_ini, periodo_fim, origin, itens, progress, locked_at) VALUES ('lista', ?, ?, ?, ?, ?, 'roteiro', UTC_TIMESTAMP())", [
    edicao,
    hoje,
    hoje,
    origem,
    JSON.stringify(itens),
  ]);
  void gerarRoteiroDoLongo(r.insertId).catch((e) => console.error("[longo] roteiro:", String((e as Error)?.message ?? e).slice(0, 200)));
  return { id: r.insertId };
}

/** Matérias de entrada do Gemini: no Resumo, uma por notícia; na Lista, um item por intertítulo da mesma matéria. */
/** Formato da Lista (título do artigo, ranking, sentido da contagem), lido de novo do artigo a cada roteiro. */
async function formatoDoLongo(l: Longo): Promise<PedidoLongo["lista"]> {
  if (l.tipo !== "lista" || !l.itens[0]) return undefined;
  const base = await materiaLongaDoPost(l.itens[0].postId);
  const { itensDaLista } = await import("./site.server");
  const { formatoDaLista } = await import("./selecao");
  return { titulo: base?.titulo ?? "", ...formatoDaLista((await itensDaLista(l.itens[0].postId)).map((i) => i.titulo)) };
}

async function materiasDoLongo(l: Longo): Promise<MateriaLonga[]> {
  if (l.tipo === "resumo") {
    const ms = await Promise.all(l.itens.map((i) => materiaLongaDoPost(i.postId).catch(() => null)));
    if (ms.some((m) => !m)) throw new Error("uma das matérias escolhidas não está mais publicada; crie o vídeo de novo");
    return ms as MateriaLonga[];
  }
  const base = await materiaLongaDoPost(l.itens[0].postId);
  if (!base) throw new Error("a matéria da lista não está mais publicada");
  const { itensDaLista } = await import("./site.server");
  const lista = await itensDaLista(l.itens[0].postId);
  return l.itens.map((it, k) => {
    const item = lista.find((x) => x.titulo === it.titulo) ?? lista[k];
    return { ...base, titulo: item?.titulo ?? it.titulo, texto: item?.texto ?? "", jogo: it.jogo ?? item?.jogo ?? null, appid: it.appid, fatos: { jogo: it.jogo ?? null }, rumor: false };
  });
}

/** Cancelamentos pedidos pelo dono: a montagem para no fim da parte em andamento (as prontas ficam guardadas). */
const cancelados = new Set<number>();
export async function cancelarLongo(id: number): Promise<boolean> {
  const l = await obterLongo(id);
  if (!l) return false;
  if (l.status === "aprovado") {
    await exec("UPDATE video_longos SET status = 'aguardando', progress = NULL WHERE id = ? AND status = 'aprovado'", [id]);
    return true;
  }
  if (l.status !== "gerando") return false;
  cancelados.add(id); // o ffmpeg em andamento é encerrado em ~1 s (definirCancelamento) e a montagem para
  // O painel já volta para rascunho (como no vertical); a montagem termina de parar em instantes.
  await exec("UPDATE video_longos SET status = 'aguardando', progress = NULL, locked_at = NULL, error = 'Montagem cancelada por você. O roteiro e as partes já prontas estão guardados: aprove de novo quando quiser.' WHERE id = ? AND status = 'gerando'", [id]);
  return true;
}

/** Caracteres de voz gastos pelos longos prontos neste mês (somam com os do vertical no limite mensal). */
export async function creditosLongosMes(): Promise<number> {
  const [m] = await query<{ c: number | null }>("SELECT SUM(chars) AS c FROM video_longos WHERE status = 'pronto' AND rendered_at >= DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-01')").catch(() => [{ c: 0 }]);
  return Number(m?.c ?? 0);
}

/** Vídeo pronto (e não publicado) volta ao rascunho para ajustar e montar de novo; o MP4 e as miniaturas antigas são apagados. */
export async function reabrirLongo(id: number): Promise<string> {
  const l = await obterLongo(id);
  if (!l) return "Vídeo não encontrado.";
  // Vídeo montado antes do mapa de fontes: guarda o mapa aproximado dos capítulos antes de apagá-los (reivindicações do YouTube).
  const aprox = !l.fontes && l.script && l.captions?.capitulos?.length ? mapaDosCapitulos(l.captions.capitulos, l.duration_s ?? 0, l.script) : null;
  const r = await exec(
    "UPDATE video_longos SET status = 'aguardando', video = NULL, covers = NULL, captions = NULL, partes = NULL, progress = NULL, error = NULL, fontes = COALESCE(?, fontes) WHERE id = ? AND status = 'pronto' AND (youtube_status IS NULL OR youtube_status <> 'publicado')",
    [aprox ? JSON.stringify(aprox) : null, id],
  );
  if (!r.affected) return "Só dá para refazer um vídeo pronto que ainda não foi marcado como publicado.";
  for (const x of [l.video, ...l.covers]) if (x) await rm(absMedia(x), { force: true }).catch(() => undefined);
  return "ok";
}

/** (Re)escreve o roteiro pelo Gemini (1 correção automática). Só em rascunho. */
export async function gerarRoteiroDoLongo(id: number): Promise<string> {
  const l = await obterLongo(id);
  if (!l) return "Vídeo não encontrado.";
  if (l.status !== "aguardando" && l.status !== "falhou") return "Este vídeo já foi aprovado ou gerado.";
  await exec("UPDATE video_longos SET progress = 'roteiro', locked_at = UTC_TIMESTAMP() WHERE id = ?", [id]);
  try {
    const materias = await materiasDoLongo(l);
    const estilo = (await lerConfig()).estiloYoutube;
    const g = await gerarRoteiroLongo({ tipo: l.tipo, edicao: l.edicao, periodo: { ini: l.periodo_ini, fim: l.periodo_fim }, materias, lista: await formatoDoLongo(l), estilo });
    // Matéria de origem de cada bloco: não muda quando o dono reordena (os materiais seguem o bloco).
    const roteiro = { ...g.roteiro, blocos: g.roteiro.blocos.map((b) => ({ ...b, postId: l.itens[b.materia ?? b.posicao - 1]?.postId })) };
    await exec("UPDATE video_longos SET script = ?, status = 'aguardando', progress = NULL, error = NULL, locked_at = NULL WHERE id = ?", [JSON.stringify(roteiro), id]);
    console.log(`[longo] #${id}: roteiro pronto (${g.modelo}${g.correcao ? ", com 1 correção" : ""})`);
    return "ok";
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).slice(0, 900);
    await exec("UPDATE video_longos SET status = 'falhou', progress = NULL, error = ?, locked_at = NULL WHERE id = ?", [`Roteiro: ${msg}`, id]);
    return msg;
  }
}

/** Grava o roteiro editado pelo dono (só em rascunho). Devolve "ok" ou o motivo da recusa. */
export async function salvarLongo(id: number, roteiro: RoteiroLongo, o: { exigirValido?: boolean } = {}): Promise<string> {
  const erros = validarRoteiroLongo(roteiro);
  // `exigirValido: false` (página do YouTube): o rascunho grava mesmo com problemas, para nunca perder o que o dono digitou.
  if (erros.length && o.exigirValido !== false) return `Roteiro com problema: ${erros.join("; ")}.`;
  const r = await exec("UPDATE video_longos SET script = ?, status = IF(status = 'falhou', 'aguardando', status), error = NULL WHERE id = ? AND status IN ('aguardando','falhou')", [JSON.stringify(roteiro), id]);
  return r.affected ? "ok" : "Só dá para mudar o roteiro enquanto o vídeo está em rascunho.";
}

/** Resumo (não descartado) criado nos últimos 3 dias: o passo 1 avisa antes de criar outro para a mesma semana. */
export async function resumoRecente(): Promise<Longo | null> {
  const [r] = await query<Record<string, unknown>>("SELECT * FROM video_longos WHERE tipo = 'resumo' AND status <> 'descartado' AND created_at > UTC_TIMESTAMP() - INTERVAL 3 DAY ORDER BY id DESC LIMIT 1").catch(() => [] as Record<string, unknown>[]);
  return r ? linha(r) : null;
}

/** Marca o vídeo pronto como publicado no YouTube (o id do vídeo é opcional). */
export async function marcarPublicado(id: number, youtubeId: string | null): Promise<boolean> {
  const r = await exec("UPDATE video_longos SET youtube_status = 'publicado', youtube_id = ? WHERE id = ? AND status = 'pronto'", [youtubeId, id]);
  return r.affected > 0;
}

export async function desmarcarPublicado(id: number): Promise<boolean> {
  const r = await exec("UPDATE video_longos SET youtube_status = NULL, youtube_id = NULL WHERE id = ? AND status = 'pronto'", [id]);
  return r.affected > 0;
}

export async function aprovarLongo(id: number): Promise<string> {
  const r = await exec("UPDATE video_longos SET status = 'aprovado', approved_at = UTC_TIMESTAMP(), error = NULL, attempts = 0, locked_at = NULL WHERE id = ? AND status IN ('aguardando','falhou') AND script IS NOT NULL", [id]);
  if (!r.affected) return "Este vídeo não pode ser aprovado agora (sem roteiro ou já em geração).";
  void processarLongos();
  return "ok";
}

/**
 * Exclui o vídeo longo de verdade: some da lista, apaga a pasta de trabalho, o MP4 e as miniaturas e exclui os vídeos curtos
 * (cortes) que saíram dele, tirando da fila do TikTok o que ainda não foi. Não mexe em vídeo sendo montado (cancele antes).
 * `aviso` diz o que já tinha saído em outras redes e só o dono apaga nos aplicativos.
 */
export async function excluirLongo(id: number): Promise<{ ok: boolean; aviso?: string }> {
  const l = await obterLongo(id);
  if (!l) return { ok: false };
  const r = await exec("UPDATE video_longos SET status = 'descartado', progress = NULL WHERE id = ? AND status <> 'gerando'", [id]);
  if (!r.affected) return { ok: false };
  await rm(dirTrabalho(id), { recursive: true, force: true }).catch(() => undefined);
  await rm(dirEnvios(id), { recursive: true, force: true }).catch(() => undefined);
  await rm(dirCapas(id), { recursive: true, force: true }).catch(() => undefined);
  for (const f of [l.video, ...l.covers]) if (f) await rm(absMedia(f), { force: true }).catch(() => undefined);
  // Vídeos curtos do longo: fora da fila do TikTok (o que não saiu) e excluídos (arquivos apagados).
  const { descartar } = await import("../fila.server");
  const cortes = await query<{ id: number; ig_status: string | null }>("SELECT id, ig_status FROM video_jobs WHERE longo_id = ? AND status <> 'descartado'", [id]).catch(() => [] as { id: number; ig_status: string | null }[]);
  let noTikTok = 0;
  let noInstagram = 0;
  let presos = 0;
  for (const c of cortes) {
    const [pub] = await query<{ n: number }>(
      "SELECT COUNT(*) AS n FROM social_posts WHERE network = 'tiktok' AND status IN ('published','inbox','sending') AND CAST(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.videoJobId')) AS UNSIGNED) = ?",
      [c.id],
    ).catch(() => [{ n: 0 }]);
    noTikTok += Number(pub?.n ?? 0) ? 1 : 0;
    noInstagram += c.ig_status === "publicado" ? 1 : 0;
    await exec("DELETE FROM social_posts WHERE network = 'tiktok' AND status IN ('pending','preview','failed','skipped') AND CAST(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.videoJobId')) AS UNSIGNED) = ?", [c.id]).catch(() => undefined);
    if (!(await descartar(c.id).catch(() => false))) presos++;
  }
  const partes: string[] = [];
  if (l.youtube_status === "publicado") partes.push("o vídeo estava marcado como publicado no YouTube: apague lá também");
  if (noTikTok) partes.push(`${noTikTok} vídeo(s) curto(s) já foram para o TikTok: apague no app`);
  if (noInstagram) partes.push(`${noInstagram} já saíram no Instagram: apague no app`);
  if (presos) partes.push(`${presos} vídeo(s) curto(s) estavam sendo montados: exclua em /admin/videos quando terminarem`);
  return { ok: true, ...(partes.length ? { aviso: `Excluído. Atenção: ${partes.join("; ")}.` } : {}) };
}

/** `gerando` sem sinal de vida há 15 min (o app reiniciou no meio): volta para `aprovado` e retoma; depois de 3 tentativas, `falhou`. */
export async function recuperarPresosLongos(): Promise<void> {
  await exec("UPDATE video_longos SET status = 'falhou', progress = NULL, error = 'a montagem parou 3 vezes no meio; veja o log do servidor', locked_at = NULL WHERE status = 'gerando' AND locked_at < UTC_TIMESTAMP() - INTERVAL 15 MINUTE AND attempts >= 3");
  await exec("UPDATE video_longos SET status = 'aprovado', locked_at = NULL WHERE status = 'gerando' AND locked_at < UTC_TIMESTAMP() - INTERVAL 15 MINUTE");
  // Roteiro que ficou "escrevendo" (o app reiniciou durante o Gemini).
  await exec("UPDATE video_longos SET progress = NULL, status = 'falhou', error = 'O roteiro não terminou (o servidor reiniciou). Peça outro roteiro.' WHERE progress = 'roteiro' AND locked_at < UTC_TIMESTAMP() - INTERVAL 15 MINUTE");
}

/** Caminho absoluto de uma imagem da matéria (só as guardadas no servidor, em /media). */
const absMedia = (src: string) => (src.startsWith("/media/") ? join(mediaDir(), src.slice("/media/".length)) : "");

/** Item (matéria) e appid de um bloco: no Resumo pela matéria de origem; na Lista pela posição. */
function itemDoBloco(l: Longo, b: BlocoLongo): { item: ItemLongo | undefined; appid: number | null } {
  // Resumo: pela matéria de origem; Lista: pelo item do artigo (`materia`), que não muda com a ordem nem com a contagem.
  const item = (l.tipo === "resumo" ? l.itens.find((i) => i.postId === b.postId) : undefined) ?? l.itens[b.materia ?? b.posicao - 1];
  return { item, appid: b.appid ?? item?.appid ?? null };
}

// ---- Vídeos enviados pelo dono (um por item): valem no lugar do trailer da Steam e do vídeo da matéria.
const dirEnvios = (id: number) => join(dirLongos(), "envios", `l${id}`);
/** Número do item do bloco (o mesmo que o bloco usa para achar a matéria; não muda ao reordenar). */
export const itemDoEnvio = (b: BlocoLongo) => b.materia ?? b.posicao - 1;
const EXT_VIDEO: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };

export async function enviosDoLongo(id: number): Promise<Record<number, string>> {
  const out: Record<number, string> = {};
  for (const n of await readdir(dirEnvios(id)).catch(() => [] as string[])) {
    const m = /^v(\d+)\.json$/.exec(n);
    if (!m) continue;
    const j = JSON.parse(await readFile(join(dirEnvios(id), n), "utf8").catch(() => "{}")) as { arquivo?: string; credito?: string };
    if (j.arquivo && existsSync(join(dirEnvios(id), j.arquivo))) out[Number(m[1])] = j.credito ?? "";
  }
  return out;
}

export async function salvarVideoDoItem(id: number, item: number, file: File, credito: string): Promise<string> {
  const l = await obterLongo(id);
  if (!l || l.status === "descartado") return "Vídeo não encontrado.";
  if (l.status === "gerando") return "O vídeo está sendo montado: envie depois que terminar ou cancele a montagem.";
  if (!Number.isInteger(item) || item < 0) return "Item inválido.";
  if (!file.size) return "Escolha um arquivo de vídeo primeiro.";
  const ext = EXT_VIDEO[file.type] ?? (/\.(mp4|webm|mov)$/i.exec(file.name)?.[1]?.toLowerCase() ?? "");
  if (!ext) return "Formato não aceito: envie um vídeo MP4, WebM ou MOV.";
  if (file.size > 300 * 1024 * 1024) return "Vídeo maior que 300 MB: corte um trecho de até 1 minuto e envie de novo.";
  const dir = dirEnvios(id);
  await mkdir(dir, { recursive: true });
  for (const n of await readdir(dir).catch(() => [] as string[])) if (n.startsWith(`v${item}.`)) await rm(join(dir, n), { force: true });
  await writeFile(join(dir, `v${item}.${ext}`), Buffer.from(await file.arrayBuffer()));
  await writeFile(join(dir, `v${item}.json`), JSON.stringify({ arquivo: `v${item}.${ext}`, credito: credito.trim().slice(0, 60) }));
  return "ok";
}

export async function removerVideoDoItem(id: number, item: number): Promise<void> {
  for (const n of await readdir(dirEnvios(id)).catch(() => [] as string[])) if (n.startsWith(`v${item}.`)) await rm(join(dirEnvios(id), n), { force: true });
}

// ---- Material para os trechos com problema de direitos autorais (docs/plano-reivindicacoes.md): por item, até 5 imagens e um
// vídeo substituto. Entram só nos trechos anotados, no lugar do trailer daquele item.
const EXT_IMG: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_FOTOS_CORRECAO = 5;

export interface MaterialDoItem {
  fotos: string[];
  video?: string;
}

/** Material de correção de cada item (caminhos no disco). */
export async function materiaisDeCorrecao(id: number): Promise<Record<number, MaterialDoItem>> {
  const out: Record<number, MaterialDoItem> = {};
  const dir = dirEnvios(id);
  for (const n of (await readdir(dir).catch(() => [] as string[])).sort()) {
    const m = /^c(\d+)-(f\d|v)\.(\w+)$/.exec(n);
    if (!m) continue;
    const it = (out[Number(m[1])] ??= { fotos: [] });
    if (m[2] === "v") it.video = join(dir, n);
    else it.fotos.push(join(dir, n));
  }
  return out;
}

/** Endereço público (/media/...) de um arquivo de material, para a miniatura no painel. */
export const urlDoMaterial = (arq: string) => `/media/${arq.slice(mediaDir().length + 1).split(/[\\/]/).join("/")}`;

/** Grava imagens (trocam as anteriores do item; até 5) e/ou o vídeo substituto (troca o anterior). */
export async function salvarMaterialCorrecao(id: number, item: number, fotos: File[], video: File | null): Promise<string> {
  const l = await obterLongo(id);
  if (!l || l.status === "descartado") return "Vídeo não encontrado.";
  if (l.status === "gerando") return "O vídeo está sendo montado: envie depois que terminar ou cancele a montagem.";
  if (!Number.isInteger(item) || item < 0) return "Item inválido.";
  const imgs = fotos.filter((f) => f && f.size > 0);
  if (!imgs.length && !(video && video.size)) return "Escolha imagens ou um vídeo primeiro.";
  if (imgs.length > MAX_FOTOS_CORRECAO) return `No máximo ${MAX_FOTOS_CORRECAO} imagens por anime.`;
  for (const f of imgs) {
    if (!EXT_IMG[f.type] && !/\.(jpe?g|png|webp)$/i.test(f.name)) return `“${f.name}” não é JPG, PNG ou WebP.`;
    if (f.size > 15 * 1024 * 1024) return `“${f.name}” passa de 15 MB.`;
  }
  let extV = "";
  if (video && video.size) {
    extV = EXT_VIDEO[video.type] ?? (/\.(mp4|webm|mov)$/i.exec(video.name)?.[1]?.toLowerCase() ?? "");
    if (!extV) return "Vídeo em formato não aceito: envie MP4, WebM ou MOV.";
    if (video.size > 300 * 1024 * 1024) return "Vídeo maior que 300 MB: corte um trecho de até 1 minuto e envie de novo.";
  }
  const dir = dirEnvios(id);
  await mkdir(dir, { recursive: true });
  const atuais = await readdir(dir).catch(() => [] as string[]);
  if (imgs.length) {
    for (const n of atuais) if (new RegExp(`^c${item}-f\\d\\.`).test(n)) await rm(join(dir, n), { force: true });
    for (const [k, f] of imgs.entries()) {
      const ext = EXT_IMG[f.type] ?? (/\.(jpe?g|png|webp)$/i.exec(f.name)?.[1]?.toLowerCase().replace("jpeg", "jpg") ?? "jpg");
      await writeFile(join(dir, `c${item}-f${k}.${ext}`), Buffer.from(await f.arrayBuffer()));
    }
  }
  if (extV && video) {
    for (const n of atuais) if (n.startsWith(`c${item}-v.`)) await rm(join(dir, n), { force: true });
    await writeFile(join(dir, `c${item}-v.${extV}`), Buffer.from(await video.arrayBuffer()));
  }
  return "ok";
}

export async function removerMaterialCorrecao(id: number, item: number, o: "fotos" | "video"): Promise<void> {
  const dir = dirEnvios(id);
  for (const n of await readdir(dir).catch(() => [] as string[])) if (o === "video" ? n.startsWith(`c${item}-v.`) : new RegExp(`^c${item}-f\\d\\.`).test(n)) await rm(join(dir, n), { force: true });
}

async function envioDoItem(id: number, item: number): Promise<{ arquivo: string; credito: string } | null> {
  const j = JSON.parse(await readFile(join(dirEnvios(id), `v${item}.json`), "utf8").catch(() => "null")) as { arquivo?: string; credito?: string } | null;
  const arquivo = j?.arquivo ? join(dirEnvios(id), j.arquivo) : "";
  return arquivo && existsSync(arquivo) ? { arquivo, credito: j?.credito ?? "" } : null;
}

/** Imagens e arte de um item, na mesma ordem na montagem e no painel: no Resumo a matéria vem primeiro; na Lista, só a do anime. */
export function juntarArtes(tipo: string, anime: { arte?: string | null; imagens: string[] }, daMateria: string[]): { imagens: string[]; arte: string | undefined } {
  if (tipo === "resumo") return { imagens: [...daMateria, ...anime.imagens].slice(0, 6), arte: daMateria[0] ?? anime.arte ?? undefined };
  return { imagens: anime.imagens, arte: anime.arte ?? daMateria[0] };
}

/**
 * Vídeo, imagens e arte de um bloco. Regra do dono (2026-12-31): todo item tem vídeo, nunca só imagens. Ordem dos candidatos:
 * o link escolhido no item → o vídeo enviado pelo dono → o vídeo da matéria (só Resumo) → o trailer oficial do catálogo → a busca
 * no YouTube pelo nome do anime. Vídeo ou canal que a memória diz que bloqueia a imagem é pulado; o que bloqueia o som entra mudo.
 * Sem nenhum vídeo liberado, a montagem para com um erro que diz o que fazer (em vez de sair um item só com imagens).
 */
/** Materiais do bloco + a ficha técnica do anime (telas de informação) e os selos de estreia e onde assistir. */
async function materiaisDoBloco(l: Longo, b: BlocoLongo, bloqueios: Bloqueio[], soArtes = false, fixo?: string): Promise<BlocoLongo> {
  const out = await materiaisDoBlocoSemFicha(l, b, bloqueios, soArtes, fixo);
  if (soArtes) return out;
  const { materiaisSteam, appidDoPost, animePorNome } = await import("../fontes/steam.server");
  const { item, appid: gravado } = itemDoBloco(l, b);
  // Item sem anime ligado (ex.: "ONE PIECE" na Lista #3): procura pelo nome exato no catálogo, só para a ficha.
  const appid = gravado ?? (l.tipo === "resumo" && item ? await appidDoPost(item.postId).catch(() => null) : null) ?? (b.jogo ? await animePorNome(b.jogo).catch(() => null) : null);
  const m = appid ? await materiaisSteam(appid, false) : null;
  if (!m) return out;
  const f = out.fatos ?? {};
  return {
    ...out,
    ficha: m.ficha,
    fatos: {
      ...f,
      ...(!f.lancamento?.data && m.ficha.estreia ? { lancamento: { data: m.ficha.estreia } } : {}),
      ...(!(f.plataformas ?? []).length && m.ficha.onde.length ? { plataformas: m.ficha.onde } : {}),
    },
  };
}

async function materiaisDoBlocoSemFicha(l: Longo, b: BlocoLongo, bloqueios: Bloqueio[], soArtes = false, fixo?: string): Promise<BlocoLongo> {
  const { materiaisSteam, appidDoPost } = await import("../fontes/steam.server");
  const { buscarNoYoutube, canalDoYoutube, videoDoYoutube, youtubeIdDaMateria } = await import("../fontes/video-materia.server");
  const { item, appid: appidGravado } = itemDoBloco(l, b);
  // Resumo criado antes de o jogo estar ligado (ou antes da busca pelo nome): procura de novo na hora de montar.
  const appid = appidGravado ?? (l.tipo === "resumo" && item ? await appidDoPost(item.postId).catch(() => null) : null);
  const envio = await envioDoItem(l.id, itemDoEnvio(b));
  const m = appid ? await materiaisSteam(appid, false) : null;
  let imagens = m?.imagens ?? [];
  let arte = m?.arte ?? undefined;
  // Regra das imagens (2026-12-10): só as deste anime (a arte do catálogo ou as da matéria que fala só dele, no Resumo). Na Lista,
  // a matéria mistura os animes de todos os itens: ela só segue como arte candidata da miniatura.
  if (item) {
    const e = await lerEntrada(item.postId).catch(() => null);
    const daMateria = e ? imagensDisponiveis(e).map((x) => absMedia(x.src)).filter((x) => x && existsSync(x)) : [];
    ({ imagens, arte } = juntarArtes(l.tipo, { arte, imagens }, daMateria));
  }
  if (soArtes) return { ...b, materiais: { imagens, arte } };
  const nome = b.jogo || b.titulo_curto;
  const log = (t: string) => console.log(`[longo] #${l.id}: item "${b.titulo_curto}": ${t}`);
  const pulados: string[] = [];
  const evitar: string[] = [];
  const doYoutube = (v: { arquivo: string; canal: string | null; credito: string; youtubeId: string }, somBloqueado: boolean, de: string): BlocoLongo => {
    log(`${de} (${v.youtubeId}, canal ${v.canal ?? "?"})${somBloqueado ? ", sem som: o som dele já foi bloqueado" : ""}${pulados.length ? `; pulados: ${pulados.join("; ")}` : ""}`);
    return {
      ...b,
      ...(somBloqueado ? { somTrailer: "mudo" as const } : {}),
      materiais: { trailer: v.arquivo, imagens, arte, credito: v.credito, publishers: v.canal ? [v.canal] : undefined, origem: de.startsWith("trailer oficial") ? ("steam" as const) : ("materia" as const), youtubeId: v.youtubeId, canal: v.canal ?? undefined },
    };
  };
  const tentar = async (id: string, de: string): Promise<BlocoLongo | null> => {
    if (evitar.includes(id)) return null;
    evitar.push(id);
    const antes = await canalDoYoutube(id);
    let bq = bloqueioDoVideo(bloqueios, { youtubeId: id, canal: antes.canal });
    if (bq.imagem) return (pulados.push(`${id} (${de}): ${bq.motivo}`), null);
    const v = await videoDoYoutube(id);
    if (!v) return (pulados.push(`${id} (${de}): não deu para baixar`), null);
    if (!antes.canal && v.canal) bq = bloqueioDoVideo(bloqueios, { youtubeId: id, canal: v.canal });
    if (bq.imagem) return (pulados.push(`${id} (${de}): ${bq.motivo}`), null);
    return doYoutube(v, bq.som, de);
  };

  // Vídeo corrigido (problemas de direitos autorais): o mesmo vídeo da montagem anterior, para a linha do tempo não mudar.
  if (fixo) {
    const v = await videoDoYoutube(fixo);
    if (v) return doYoutube(v, false, "o mesmo vídeo da versão anterior (vídeo corrigido)");
    pulados.push(`${fixo} (versão anterior): não deu para baixar de novo`);
  }
  if (b.trailerYoutube) {
    const r = await tentar(b.trailerYoutube, "outro vídeo do YouTube escolhido por você");
    if (r) return r;
  }
  if (envio) {
    log(`vídeo enviado por você (${envio.credito || "sem crédito"})`);
    return { ...b, materiais: { trailer: envio.arquivo, imagens, arte, credito: envio.credito || undefined, publishers: envio.credito ? [envio.credito] : undefined, origem: "steam" as const } };
  }
  const nAnime = videosBloqueadosDoAnime(bloqueios, appid);
  if (nAnime >= 2) {
    throw new Error(
      `“${nome}”: ${nAnime} vídeos deste anime já foram bloqueados no YouTube, então outro trailer dele deve ser bloqueado também. Troque o anime, envie um vídeo seu para o item ou cole no cartão dele o link de um vídeo que você sabe que passa.`,
    );
  }
  if (l.tipo === "resumo" && item) {
    const id = await youtubeIdDaMateria(item.postId);
    if (id) {
      const r = await tentar(id, "trailer do vídeo da matéria");
      if (r) return r;
    }
  }
  if (m?.trailerYoutube) {
    const r = await tentar(m.trailerYoutube, `trailer oficial do anime (AniList ${appid})`);
    if (r) return r;
  }
  // Busca no YouTube pelo nome (principal e em inglês do catálogo, ou o nome do item), sem vídeos nem canais bloqueados.
  const nomes = [...new Set([...(m?.nomes ?? []), ...(b.jogo ? [b.jogo] : [])])].slice(0, 3);
  if (nomes.length) {
    const vistos = new Set<string>();
    const entradas = [];
    for (const n of nomes.slice(0, 2)) for (const e of await buscarNoYoutube(`${n} trailer`, 10)) if (!vistos.has(e.id)) (vistos.add(e.id), entradas.push(e));
    for (const e of alternativas(entradas, { nomes, bloqueios, evitar }).slice(0, 3)) {
      const r = await tentar(e.id, `vídeo achado na busca do YouTube (“${e.titulo.slice(0, 60)}”)`);
      if (r) return r;
    }
    throw new Error(
      `Sem vídeo liberado para “${nome}”${pulados.length ? ` (${pulados.join("; ")})` : ""}. Envie um vídeo seu para o item ou cole no cartão dele o link de outro vídeo do YouTube.`,
    );
  }
  // Item sem anime ligado e sem nome para procurar (raro: notícia que não é de um anime): segue com as imagens da matéria.
  log(`SEM vídeo: não há anime ligado nem nome para procurar${pulados.length ? ` (${pulados.join("; ")})` : ""}; só imagens`);
  return { ...b, materiais: { imagens, arte } };
}

export async function materiaisDosBlocos(l: Longo, r: RoteiroLongo, fixos: (string | undefined)[] = []): Promise<RoteiroLongo> {
  const { listarBloqueios } = await import("../fontes/bloqueios.server");
  const bloqueios = await listarBloqueios();
  const blocos: BlocoLongo[] = [];
  for (const [i, b] of r.blocos.entries()) blocos.push(await materiaisDoBloco(l, b, bloqueios, false, fixos[i]));
  return { ...r, blocos };
}

/** Botão "Criar os cortes" de um longo pronto (ex.: feito antes do VH10, ou se a criação automática falhou). */
export async function criarCortesDoLongo(id: number): Promise<string> {
  const l = await obterLongo(id);
  if (!l?.script || l.status !== "pronto") return "Só dá para criar os cortes de um vídeo pronto.";
  const { criarCortes } = await import("./cortes.server");
  const n = await criarCortes(l, await materiaisDosBlocos(l, l.script));
  return n.length ? "ok" : "Nenhum corte novo (já existem ou faltaram imagens).";
}

export interface OpcaoArte {
  /** "item:k": vai no campo `mini_arte`. */
  valor: string;
  src: string;
  rotulo: string;
}

/** Candidatas à arte de um bloco, na mesma ordem que a montagem usa (`opcoesArte`). */
async function artesDoBloco(l: Longo, b: BlocoLongo): Promise<string[]> {
  const { item, appid } = itemDoBloco(l, b);
  const { imagensSteamParaPainel } = await import("../fontes/steam.server");
  const s = (appid ? await imagensSteamParaPainel(appid).catch(() => null) : null) ?? { arte: null, imagens: [] };
  if (!item) return opcoesArte(s.arte ?? undefined, s.imagens);
  const e = await lerEntrada(item.postId).catch(() => null);
  const daMateria = e ? imagensDisponiveis(e).map((x) => x.src).filter((x) => x.startsWith("/media/") && existsSync(absMedia(x))) : [];
  const j = juntarArtes(l.tipo, s, daMateria);
  return opcoesArte(j.arte, j.imagens);
}

/** Candidatas à arte das miniaturas: as do item prometido primeiro e depois as dos outros itens. */
export async function opcoesArteDoLongo(l: Longo): Promise<OpcaoArte[]> {
  if (!l.script?.blocos.length) return [];
  const um = indiceNumeroUm(l.script);
  const ordem = [um, ...l.script.blocos.map((_, i) => i).filter((i) => i !== um)];
  // As enviadas pelo dono vêm primeiro, a mais nova na frente.
  const out: OpcaoArte[] = (await capasEnviadas(l.id)).map((src) => ({ valor: src, src, rotulo: "Sua imagem" }));
  for (const i of ordem) {
    const b = l.script.blocos[i];
    const srcs = await artesDoBloco(l, b).catch(() => [] as string[]);
    srcs.forEach((src, k) => out.push({ valor: `${itemDoBlocoNum(b)}:${k}`, src, rotulo: b.jogo ?? b.titulo_curto }));
  }
  return out;
}

// ---- Imagem de capa enviada pelo dono (fundo das miniaturas, com as palavras por cima).
const MAX_CAPA_BYTES = 15 * 1024 * 1024;
const dirCapas = (id: number) => join(dirLongos(), "capas", `l${id}`);

export async function capasEnviadas(id: number): Promise<string[]> {
  const nomes = (await readdir(dirCapas(id)).catch(() => [] as string[])).filter((n) => n.endsWith(".jpg"));
  const datas = await Promise.all(nomes.map(async (n) => ({ n, t: (await stat(join(dirCapas(id), n)).catch(() => null))?.mtimeMs ?? 0 })));
  return datas.sort((a, b) => b.t - a.t).map((x) => `/media/video/longos/capas/l${id}/${x.n}`);
}

export async function enviarCapa(id: number, file: File): Promise<{ src: string } | { erro: string }> {
  if (!(await obterLongo(id))) return { erro: "Vídeo não encontrado." };
  if (file.size > MAX_CAPA_BYTES) return { erro: "Imagem maior que 15 MB." };
  try {
    const sharp = (await import("sharp")).default;
    const original = Buffer.from(await file.arrayBuffer());
    const { width = 0, height = 0 } = await sharp(original).metadata();
    if (Math.max(width, height) < 640) return { erro: "Imagem muito pequena: use pelo menos 1280 × 720." };
    // Corta no formato da miniatura (16:9), pelo centro.
    const jpg = await sharp(original).rotate().resize(1920, 1080, { fit: "cover" }).jpeg({ quality: 90 }).toBuffer();
    const nome = `${createHash("sha1").update(jpg).digest("hex").slice(0, 12)}.jpg`;
    await mkdir(dirCapas(id), { recursive: true });
    await writeFile(join(dirCapas(id), nome), jpg);
    return { src: `/media/video/longos/capas/l${id}/${nome}` };
  } catch {
    return { erro: "Não consegui ler essa imagem. Use JPG, PNG ou WebP." };
  }
}

// ---- Prévia da voz: grava as falas no mesmo cache da montagem (o que for ouvido aqui não gasta de novo).
export interface FalaPrevia {
  id: string;
  grupo: string;
  texto: string;
  /** null = ainda não gravada (ou o texto/pronúncia mudou). */
  url: string | null;
}

const previas = new Map<number, { grupo: string; ativo: boolean; erro?: string }>();
const grupoDaFala = (id: string) => /^(b\d+)-/.exec(id)?.[1] ?? (id === "gancho" || id === "desfile" ? "gancho" : "fim");
const contaPrevia = (id: number) => join(dirLongos(), "previa", `l${id}.txt`);
const lerContaPrevia = async (id: number) => Number(await readFile(contaPrevia(id), "utf8").catch(() => "0")) || 0;

/** Configuração da voz do longo (a mesma na prévia e na montagem). */
async function vozDoLongo(): Promise<{ eleven: NonNullable<PacoteLongo["eleven"]>; modelo: string }> {
  const cfg = await lerConfig();
  const voz = vozDoYoutube(cfg);
  const chave = process.env.ELEVENLABS_API_KEY;
  if (!chave) throw new Error("ELEVENLABS_API_KEY ausente");
  if (!voz) throw new Error("nenhuma voz configurada (painel de vídeos → Configuração)");
  const energia = ENERGIA_VOZ[cfg.energia];
  return { modelo: cfg.model, eleven: { chave, voz, modelo: cfg.model, velocidade: Math.min(1.2, Math.max(0.7, cfg.speed * energia.velocidade)), estabilidade: energia.estabilidade, estilo: energia.estilo, dic: await dicionarioCompleto(), pausa: VIDEO.voz.pausaAntesNumero, cacheDir: dirVozLonga() } };
}

function falasFaladas(r: RoteiroLongo, e: NonNullable<PacoteLongo["eleven"]>) {
  const falas = falasComId(r, MARCA.video.longo.tv.despedida); // a despedida só entra no estilo TV; o texto precisa ser o mesmo da montagem (cache de voz)
  const falados = faladosPorGrupo(falas, e.dic, e.pausa).map((t, i) => t || falas[i].texto);
  return { falas, falados };
}

export async function lerPreviaLongo(l: Longo): Promise<{ falas: FalaPrevia[]; gravando: string | null; erro: string | null } | null> {
  if (!l.script) return null;
  const estado = previas.get(l.id);
  const v = await vozDoLongo().catch((e) => String((e as Error).message));
  if (typeof v === "string") return { falas: [], gravando: null, erro: v };
  const { falas, falados } = falasFaladas(l.script, v.eleven);
  return {
    falas: await Promise.all(
      falas.map(async (f, i) => {
        const chave = chaveVozLonga(falados[i], v.eleven);
        const st = await stat(join(dirVozLonga(), `${chave}.mp3`)).catch(() => null);
        return { id: f.id, grupo: grupoDaFala(f.id), texto: f.texto, url: st ? `/media/video/longos/voz/${chave}.mp3?v=${Math.round(st.mtimeMs)}` : null };
      }),
    ),
    gravando: estado?.ativo ? estado.grupo : null,
    erro: estado?.erro ?? null,
  };
}

/** Apaga a gravação de uma fala (saiu engasgada ou estranha) e grava outra tomada; gasta os créditos dessa fala. */
export async function regravarFala(id: number, falaId: string): Promise<string> {
  if (previas.get(id)?.ativo) return "Já estou gravando a voz deste vídeo; aguarde um instante.";
  const l = await obterLongo(id);
  if (!l?.script || (l.status !== "aguardando" && l.status !== "falhou")) return "Só dá para regravar enquanto o vídeo está em rascunho.";
  const v = await vozDoLongo().catch((e) => String((e as Error).message));
  if (typeof v === "string") return v;
  const { falas, falados } = falasFaladas(l.script, v.eleven);
  const i = falas.findIndex((f) => f.id === falaId);
  if (i < 0) return "Fala não encontrada.";
  const chave = chaveVozLonga(falados[i], v.eleven);
  for (const ext of ["mp3", "json"]) await rm(join(dirVozLonga(), `${chave}.${ext}`), { force: true });
  // As partes já montadas usavam a gravação antiga.
  await rm(dirTrabalho(id), { recursive: true, force: true }).catch(() => undefined);
  return pedirPreviaLongo(id, grupoDaFala(falaId));
}

/** Grava em segundo plano a voz de um trecho ("gancho", "b0"…, "fim") ou de "tudo". Só o que ainda não está no cache gasta crédito. */
export async function pedirPreviaLongo(id: number, grupo: string): Promise<string> {
  if (previas.get(id)?.ativo) return "Já estou gravando a voz deste vídeo; aguarde um instante.";
  const l = await obterLongo(id);
  if (!l?.script) return "Ainda não há roteiro.";
  const v = await vozDoLongo().catch((e) => String((e as Error).message));
  if (typeof v === "string") return v;
  const { falas, falados } = falasFaladas(l.script, v.eleven);
  previas.set(id, { grupo, ativo: true });
  void (async () => {
    try {
      for (const [i, f] of falas.entries()) {
        if (grupo !== "tudo" && grupoDaFala(f.id) !== grupo) continue;
        const { novos } = await vozEmCache(v.eleven, falados, i);
        if (novos) {
          await mkdir(join(dirLongos(), "previa"), { recursive: true });
          await writeFile(contaPrevia(id), String((await lerContaPrevia(id)) + novos));
        }
      }
      previas.delete(id);
    } catch (e) {
      previas.set(id, { grupo, ativo: false, erro: `Não gravou a voz: ${String((e as Error)?.message ?? e).slice(0, 200)}` });
    }
  })();
  return "ok";
}

/** Monta as 2 miniaturas (A e B) de um roteiro, baixando só os materiais do item de onde sai a arte. */
async function renderizarMiniaturas(l: Longo, r: RoteiroLongo): Promise<{ a: Buffer; b: Buffer }> {
  const k = indiceDaArte(r);
  const blocos = [...r.blocos];
  blocos[k] = await materiaisDoBloco(l, blocos[k], [], true);
  const { miniaturasDoLongo } = await import("./gerador-longo.server");
  const { pngFundoGrade } = await import("../render/quadros-h.server");
  const tmp = join(dirLongos(), "trabalho", `mini-l${l.id}-${Date.now()}`);
  await mkdir(tmp, { recursive: true });
  try {
    const fundo = join(tmp, "fundo-grade.png");
    await writeFile(fundo, await pngFundoGrade());
    return await miniaturasDoLongo({ ...r, blocos }, (x) => x ?? "", fundo);
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** Botão "Ver como fica": as miniaturas de verdade com o que está no formulário, sem salvar. */
export async function previaMiniaturas(l: Longo, get: (k: string) => string | null): Promise<string[]> {
  if (!l.script) throw new Error("Ainda não há roteiro.");
  const m = await renderizarMiniaturas(l, aplicarFormulario(l.script, (k) => (k.startsWith("mini_") ? get(k) : null)));
  return [m.a, m.b].map((x) => `data:image/jpeg;base64,${x.toString("base64")}`);
}

/**
 * Vídeo pronto: troca a arte e/ou as palavras das miniaturas e refaz só as 2 imagens (sem montar o vídeo de novo, 0 crédito).
 * Os arquivos ganham nome novo (o navegador e o YouTube não ficam com a versão velha em cache).
 */
export async function refazerMiniaturas(id: number, get: (k: string) => string | null): Promise<string> {
  const l = await obterLongo(id);
  if (!l?.script || l.status !== "pronto") return "Só dá para refazer as miniaturas de um vídeo pronto.";
  const novo = aplicarFormulario(l.script, (k) => (k.startsWith("mini_") ? get(k) : null));
  const mini = await renderizarMiniaturas(l, novo);
  {
    const rel = (l.covers[0] ?? "").replace(/^\/media\//, "").replace(/\/[^/]+$/, "") || `video/${new Date().toISOString().slice(0, 7).replace("-", "/")}`;
    const base = `l${id}-${createHash("sha1").update(`${id}-${Date.now()}`).digest("hex").slice(0, 8)}`;
    await mkdir(join(mediaDir(), rel), { recursive: true });
    const covers = [`/media/${rel}/${base}-a.jpg`, `/media/${rel}/${base}-b.jpg`];
    await writeFile(absMedia(covers[0]), mini.a);
    await writeFile(absMedia(covers[1]), mini.b);
    await exec("UPDATE video_longos SET script = ?, covers = ? WHERE id = ? AND status = 'pronto'", [JSON.stringify(novo), JSON.stringify(covers), id]);
    for (const c of l.covers) await rm(absMedia(c), { force: true }).catch(() => undefined);
    return "ok";
  }
}

let montando = false;

/** Monta, aqui no servidor, o próximo longo aprovado (um por vez, nunca junto com o vertical). */
export async function processarLongos(): Promise<void> {
  if (montando || !hasDatabase()) return;
  if (!pegarVez("longo")) return; // o vertical está montando: o próximo ciclo do robô tenta de novo
  montando = true;
  let fez = false;
  try {
    await recuperarPresosLongos();
    const [j] = await query<Record<string, unknown>>("SELECT * FROM video_longos WHERE status = 'aprovado' ORDER BY approved_at LIMIT 1");
    if (!j) return;
    const ok = await exec("UPDATE video_longos SET status = 'gerando', locked_at = UTC_TIMESTAMP(), attempts = attempts + 1 WHERE id = ? AND status = 'aprovado'", [j.id]);
    if (!ok.affected) return;
    fez = true;
    await montarLongo(linha(j));
  } finally {
    montando = false;
    soltarVez("longo");
    // Terminou um longo: o vertical que esperou a vez pode montar agora.
    if (fez) void import("../fila.server").then((m) => m.processarFilaNoServidor()).catch(() => undefined);
  }
}

async function montarLongo(l: Longo): Promise<void> {
  const t0 = Date.now();
  const dir = dirTrabalho(l.id);
  cancelados.delete(l.id); // um pedido antigo (que chegou tarde demais) não vale para esta montagem
  try {
    if (!l.script) throw new Error("sem roteiro");
    const v = await vozDoLongo();
    // Vídeo corrigido (há problemas de direitos autorais anotados): os mesmos vídeos da versão anterior, para os tempos valerem.
    const fixos = l.problemas.length && l.fontes ? l.fontes.itens.map((it) => it.youtubeId) : [];
    const roteiro = await materiaisDosBlocos(l, l.script, fixos);
    const matCorrecao = await materiaisDeCorrecao(l.id);
    // Roteiro mudou desde a última tentativa: as partes montadas não servem mais.
    const cfg = await lerConfig();
    const tv = roteiro.estilo === "tv";
    // No estilo TV (tv2 = elementos do clássico, 2026-12-10: trocar o número invalida partes antigas) o nível do trailer sob a voz também invalida as partes (muda o áudio e o plano de cortes); o clássico mantém o hash de sempre.
    const hash = createHash("sha1").update("montagem-3").update(JSON.stringify(roteiro)).update(JSON.stringify({ ...v.eleven, chave: "", cacheDir: "" })).update(JSON.stringify(Object.entries(matCorrecao).map(([k, m]) => [k, m.video ? basename(m.video) : "", m.fotos.map((x) => basename(x))]))).update(tv ? `tv4-painel-${cfg.trailerSobVoz}${cfg.somTrailerPadrao === "sem" ? "-semsom" : ""}-${JSON.stringify(paraCorrecoes(l.problemas))}` : "").digest("hex");
    if ((await readFile(join(dir, "roteiro.hash"), "utf8").catch(() => "")) !== hash) await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "roteiro.hash"), hash);

    let gravadoEm = 0;
    const progresso = (pct: number, rotulo: string, feitas?: number[], total?: number) => {
      if (cancelados.has(l.id)) throw new Error("CANCELADO");
      const agora = Date.now();
      if (agora - gravadoEm < 5000 && pct < 99 && !feitas) return;
      gravadoEm = agora;
      void exec("UPDATE video_longos SET progress = ?, partes = COALESCE(?, partes), locked_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'gerando'", [
        `g:${Math.round(Math.min(99, pct))}:${rotulo}`.slice(0, 60),
        feitas ? JSON.stringify({ feitas, total }) : null,
        l.id,
      ]).catch(() => undefined);
    };
    progresso(1, "Começando");
    // Voz usada: os cortes verticais (VH10) usam a mesma, para achar as falas no cache.
    await exec("UPDATE video_longos SET voice_id = ?, voice_model = ? WHERE id = ?", [v.eleven.voz, v.modelo, l.id]);
    definirCancelamento(() => cancelados.has(l.id));
    const out = await gerarLongo(
      {
        roteiro,
        baseMateriais: "",
        voz: "eleven",
        eleven: v.eleven,
        respiro: false, // decisão 7: sem o áudio original do trailer em produção (no estilo TV o som do trailer é o do próprio gerador)
        trailerSobVoz: cfg.trailerSobVoz,
        trailerSemSomPadrao: cfg.somTrailerPadrao === "sem",
        semente: l.id,
        materiaisCorrecao: roteiro.blocos.map((b) => matCorrecao[itemDoEnvio(b)]),
        ...(l.problemas.length ? { correcoes: paraCorrecoes(l.problemas) } : {}),
        leve: true,
        threads: 1,
        retomar: true,
        conferencia: false,
      },
      dir,
      { progresso, log: (m) => console.log(`[longo] #${l.id}: ${m}`) },
    );
    await concluirLongo(l, roteiro, dir, out);
    console.log(`[longo] #${l.id}: pronto em ${((Date.now() - t0) / 60000).toFixed(1)} min (${out.duracao.toFixed(0)} s de vídeo, ${out.caracteres} caracteres novos de voz)`);
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).slice(0, 900);
    if (cancelados.delete(l.id) || msg === "CANCELADO") {
      // O status já voltou para rascunho em cancelarLongo (não mexer: o dono pode já ter aprovado de novo).
      console.log(`[longo] #${l.id}: montagem cancelada pelo dono (as partes prontas ficam guardadas)`);
      return;
    }
    console.error(`[longo] #${l.id} falhou: ${msg.slice(0, 200)}`);
    // As partes prontas ficam na pasta: "Aprovar" de novo retoma de onde parou.
    await exec("UPDATE video_longos SET status = 'falhou', progress = NULL, error = ?, locked_at = NULL WHERE id = ?", [msg, l.id]);
  } finally {
    definirCancelamento(null);
  }
}

/**
 * Mapa da montagem nova; no vídeo corrigido, com a diferença de duração para a versão anterior (se passar de 0,3 s, os tempos
 * anotados podem ter andado: a tela avisa).
 */
function fontesComDesvio(l: Longo, out: { fontes?: MapaFontes; duracao: number }): MapaFontes | null {
  if (!out.fontes) return null;
  const d = l.problemas.length && l.fontes ? Math.round((out.duracao - l.fontes.total) * 10) / 10 : 0;
  return Math.abs(d) > 0.3 ? { ...out.fontes, desvioS: d } : out.fontes;
}

/** Copia o vídeo e as miniaturas para /media, grava título/descrição/capítulos e marca `pronto`. A pasta de trabalho é apagada. */
async function concluirLongo(l: Longo, roteiro: RoteiroLongo, dir: string, out: Awaited<ReturnType<typeof gerarLongo>>): Promise<void> {
  const d = new Date();
  const rel = `video/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  const hash = createHash("sha1").update(`${l.id}-${Date.now()}`).digest("hex").slice(0, 8);
  const base = `l${l.id}-${hash}`;
  await mkdir(join(mediaDir(), rel), { recursive: true });
  await copyFile(out.mp4, join(mediaDir(), rel, `${base}.mp4`));
  const covers: string[] = [];
  for (const [i, m] of out.miniaturas.entries()) {
    const nome = `${base}-${i === 0 ? "a" : "b"}.jpg`;
    await copyFile(m, join(mediaDir(), rel, nome));
    covers.push(`/media/${rel}/${nome}`);
  }
  const yt: TextoYoutube = textoYoutube(roteiro, out.capitulos, { total: out.duracao, avisoVoz: MARCA.video.avisoVoz, hashtags: MARCA.video.longo.hashtags, tags: MARCA.video.longo.tags });
  // Estilo TV: sem legenda queimada, o .srt vai junto para o dono subir no YouTube (opcional).
  if (out.legendas) {
    await copyFile(out.legendas, join(mediaDir(), rel, `${base}.srt`));
    yt.srt = `/media/${rel}/${base}.srt`;
  }
  await exec(
    "UPDATE video_longos SET status = 'pronto', progress = NULL, video = ?, covers = ?, captions = ?, fontes = ?, chars = ?, duration_s = ?, error = NULL, locked_at = NULL, rendered_at = UTC_TIMESTAMP() WHERE id = ?",
    [`/media/${rel}/${base}.mp4`, JSON.stringify(covers), JSON.stringify(yt), fontesComDesvio(l, out) ? JSON.stringify(fontesComDesvio(l, out)) : null, Math.round(out.caracteres + (await lerContaPrevia(l.id))), Math.round(out.duracao * 10) / 10, l.id],
  );
  await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  // Sem vídeos verticais automáticos: quem faz o horizontal não quer o vertical junto. Dá para criar à mão na tela do vídeo pronto.
}

/** Limpeza diária: falas com mais de 14 dias e pastas de trabalho de longos que não estão mais na fila. */
export async function limparLongos(): Promise<void> {
  const velho = async (caminho: string, dias: number) => Date.now() - (await stat(caminho)).mtimeMs > dias * 86400_000;
  try {
    for (const f of await readdir(dirVozLonga())) if (await velho(join(dirVozLonga(), f), 14)) await rm(join(dirVozLonga(), f), { force: true });
  } catch {
    /* sem cache de voz */
  }
  try {
    const ativos = new Set((await query<{ id: number }>("SELECT id FROM video_longos WHERE status IN ('aprovado','gerando','falhou')")).map((x) => `l${x.id}`));
    for (const f of await readdir(join(dirLongos(), "trabalho"))) if (!ativos.has(f) && (await velho(join(dirLongos(), "trabalho", f), 1))) await rm(join(dirLongos(), "trabalho", f), { recursive: true, force: true });
  } catch {
    /* sem pasta de trabalho */
  }
}
