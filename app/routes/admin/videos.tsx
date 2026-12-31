// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Painel de vídeos (/admin/videos): roteiro para aprovar, vídeo pronto para baixar e legendas por rede, configuração e uso da voz.
// Módulo: app/video (docs/instagram-stories-videos.md, frente B).
import { useEffect, useRef, useState } from "react";
import { Form, isRouteErrorResponse, Link, redirect, useNavigation, useRevalidator } from "react-router";
import type { Route } from "./+types/videos";
import { adminMeta, Button, Card, cx, Field, inputCls, Notice, PageTitle, Pill, Stat, when } from "~/components/redes/admin-ui";
import { requireAdmin } from "~/server/auth/viewer.server";
import { hasDatabase } from "~/server/db.server";
import { MARCA } from "~/marca";
import { cartoesDisponiveis, rotuloOpcaoCartao, type FatosVideo } from "~/video/cartoes";
import { corOpcao, Selo } from "~/components/admin/ui";
import { AlinharImagem } from "~/components/redes/AlinharImagem";
import { EscolherImagem } from "~/components/redes/EscolherImagem";
import { BlocoFechamento, BlocoGancho } from "~/components/video/Ganchos";
import { FormatoTela } from "~/components/video/FormatoTela";
import { ASPECTO_BAIXO, ehVideoSrc, enquadramentoTopoValido, layoutDoRoteiro } from "~/video/layout";
import { CartaoPronuncia } from "~/components/video/Pronuncia";
import { juntarDicionario, suspeitas, type ItemPronuncia } from "~/video/pronuncia";
import { lerPronuncia, salvarPronuncia } from "~/video/pronuncia.server";
import { ehFocoManual, foco as focoValido, FOCOS, ROTULO_FOCO } from "~/social/core/overrides";
import type { Foco } from "~/social/tipos";
import type { PreviaVoz } from "~/video/fila.server";
import { ENERGIA_VOZ, perfilDoJob, SECOES_VOZ, serieAtiva, VIDEO, type VideoConfig } from "~/video/config";
import type { Bloqueio } from "~/video/fontes/bloqueios";
import { lerConfig, salvarConfig } from "~/video/config.server";
import { listarVozes } from "~/video/vozes.server";
import { LocutorYoutube } from "~/components/video/LocutorYoutube";
import { ErroUpload } from "~/social/server/uploads.server";
import { adicionarImagem, adicionarVideo, criarJobDoFormato, analisarVideoEnviado, trailerAutomatico, aprovar, cancelarGeracao, descartar, lerPrevia, obterJob, listarJobs, listarPublicados, pedirPreviaVoz, pedirRoteiro, publicarReel, reabrir, resumoMes, salvarRoteiro } from "~/video/fila.server";
import { periodoDaSemana } from "~/video/longo/selecao";
import { numeroDoPost } from "~/social/site.server";
import { noticiasDaSemana } from "~/video/longo/site.server";
import { horaBR } from "~/social/core/agenda";
import { caracteresDoRoteiro, palavrasDoRoteiro, textoFalado } from "~/video/roteiro";

export const meta = () => adminMeta("Vídeos");

/** Erro do painel com a mensagem de verdade (o React Router esconde a de erros do servidor em produção). */
function falha(onde: string, e: unknown): Response {
  if (e instanceof Response) return e;
  const msg = String((e as Error)?.message ?? e).slice(0, 400);
  console.error(`[videos] ${onde}:`, e);
  return new Response(`Não consegui ${onde}: ${msg}`, { status: 500 });
}

export async function loader({ request }: Route.LoaderArgs) {
  try {
    return await carregar(request);
  } catch (e) {
    throw falha("carregar o painel de vídeos", e);
  }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const msg = isRouteErrorResponse(error) ? String(error.data ?? error.statusText) : error instanceof Error ? error.message : "Erro desconhecido";
  return (
    <div className="flex flex-col gap-5">
      <PageTitle>Vídeos</PageTitle>
      <Notice tone="warn">{msg}</Notice>
      <p className="mt-3 text-xs text-ink-soft">Copie esta mensagem e mande no chat para eu corrigir.</p>
    </div>
  );
}

async function carregar(request: Request) {
  await requireAdmin(request);
  if (!hasDatabase()) return { semBanco: true as const };
  const url = new URL(request.url);
  const busca = (url.searchParams.get("q") ?? "").slice(0, 80);
  const aba = abaDe(url.searchParams.get("aba") ?? (url.searchParams.get("nova") ? "pronuncia" : busca ? "publicados" : null));
  const [jobs, resumo, cfg, publicados] = await Promise.all([listarJobs(10), resumoMes(), lerConfig(), listarPublicados(busca)]);
  const pronunciaDono = await lerPronuncia();
  // Vídeo longo (VH6): prévia das notícias que entrariam no Resumo desta semana. Só na aba Configuração; falha não derruba a tela.
  let semana: { ini: string; fim: string; itens: Awaited<ReturnType<typeof noticiasDaSemana>>; erro?: string } | null = null;
  if (aba === "config") {
    const p = periodoDaSemana(horaBR(new Date()).dia);
    semana = await noticiasDaSemana(p.ini, p.fim, 7).then((itens) => ({ ...p, itens }), (e) => ({ ...p, itens: [], erro: String((e as Error)?.message ?? e).slice(0, 200) }));
  }
  const vozes = aba === "config" ? await listarVozes() : [];
  const bloqueios = aba === "config" ? await import("~/video/fontes/bloqueios.server").then((m) => m.listarBloqueios()) : [];
  const previas: Record<number, PreviaVoz | null> = {};
  for (const j of jobs) if ((j.status === "aguardando" || j.status === "falhou") && j.script) previas[j.id] = await lerPrevia(j);
  return {
    semBanco: false as const,
    aba,
    previas,
    semana,
    vozes,
    bloqueios,
    jobs,
    publicados,
    pronunciaDono,
    nova: (url.searchParams.get("nova") ?? "").slice(0, 40),
    busca,
    resumo,
    cfg,
    chaveVoz: Boolean(process.env.ELEVENLABS_API_KEY),
    msg: url.searchParams.get("ok"),
    aviso: url.searchParams.get("aviso"),
    erro: url.searchParams.get("erro"),
  };
}

/** Menus internos de Vídeos: cada um é uma aba (?aba=). */
const ABAS = [
  { id: "fila", rotulo: "Vídeos" },
  { id: "publicados", rotulo: "Já publicados" },
  { id: "pronuncia", rotulo: "Pronúncia de voz" },
  { id: "config", rotulo: "Configuração" },
] as const;
type Aba = (typeof ABAS)[number]["id"];
const abaDe = (v: string | null): Aba => ABAS.find((a) => a.id === v)?.id ?? "fila";

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent"));
  const id = Number(f.get("id"));
  // Volta para a aba de onde veio (salvar configuração e pronúncia voltam para a própria aba).
  const abaAtual: Aba = intent === "salvar_config" || intent.startsWith("bloq_") ? "config" : intent === "salvar_pronuncia" ? "pronuncia" : intent === "reabrir" ? "fila" : abaDe(new URL(request.url).searchParams.get("aba"));
  const back = (q: string) => redirect(`/admin/videos?${q}${abaAtual !== "fila" ? `&aba=${abaAtual}` : ""}`);
  try {
    if (intent === "salvar_config") {
      const num = (n: string, min: number, max: number, pad: number) => {
        const v = Number(String(f.get(n)).replace(",", "."));
        return Number.isFinite(v) && v >= min && v <= max ? v : pad;
      };
      const atual = await lerConfig();
      const cfg: VideoConfig = {
        enabled: f.get("enabled") === "on",
        perDay: Math.round(num("perDay", 0, 3, atual.perDay)),
        hour: Math.round(num("hour", 0, 23, atual.hour)),
        autoApprove: f.get("autoApprove") === "on",
        model: f.get("model") === "eleven_flash_v2_5" ? "eleven_flash_v2_5" : "eleven_multilingual_v2",
        speed: num("speed", 0.85, 1.1, atual.speed),
        efeitos: f.get("efeitos") === "on",
        musica: f.get("musica") === "baixa" || f.get("musica") === "alta" ? (String(f.get("musica")) as "baixa" | "alta") : "media",
        estiloYoutube: f.get("estiloYoutube") === "tv" ? "tv" : "classico",
        trailerSobVoz: Number(f.get("trailerSobVoz")) === -22 ? -22 : Number(f.get("trailerSobVoz")) === -14 ? -14 : -18,
        somTrailerPadrao: f.get("somTrailerPadrao") === "com" ? "com" : "sem",
        series: Object.fromEntries(
          Object.keys(atual.series).map((k) => [k, { ligado: f.get(`serie_${k}_on`) === "on", dia: Math.round(num(`serie_${k}_dia`, 0, 6, atual.series[k].dia)), hora: Math.round(num(`serie_${k}_hora`, 0, 23, atual.series[k].hora)) }]),
        ),
        formatos: Object.fromEntries(Object.keys(atual.formatos).map((k) => [k, f.get(`formato_${k}`) === "on"])),
        energia: f.get("energia") === "calma" || f.get("energia") === "normal" ? (String(f.get("energia")) as "calma" | "normal") : "animada",
        creditsMonth: Math.round(num("creditsMonth", 1000, 1_000_000, atual.creditsMonth)),
        voiceDefault: String(f.get("voiceDefault") ?? "").trim().slice(0, 40),
        voiceYoutube: String(f.get("voiceYoutube") ?? "").trim().slice(0, 40),
        voices: Object.fromEntries(SECOES_VOZ.map((s) => [s.id, String(f.get(`voz_${s.id}`) ?? "").trim().slice(0, 40)]).filter(([, v]) => v)),
      };
      await salvarConfig(cfg);
      return back("ok=config");
    }
    if (f.get("analisar") != null) {
      // "Mostrar trechos do vídeo": analisa um vídeo enviado antes desta versão (ou que a análise não terminou) em segundo plano.
      const job = await obterJob(id);
      const alvo = job?.images[Number(f.get("analisar"))];
      if (!alvo) return back(`erro=${encodeURIComponent("Vídeo não encontrado na lista.")}`);
      void analisarVideoEnviado(id, alvo.src).catch((e) => console.error("[video] análise:", String((e as Error)?.message ?? e).slice(0, 160)));
      return back("ok=analisando");
    }
    if (intent === "bloq_canal") {
      const canal = String(f.get("canal") ?? "").trim();
      if (canal.length < 3) return back(`erro=${encodeURIComponent("Escreva o nome do canal como aparece no YouTube (3 letras ou mais).")}`);
      const { registrarBloqueio } = await import("~/video/fontes/bloqueios.server");
      await registrarBloqueio({ canal, bloqueia: "imagem", motivo: "adicionado à mão na configuração" });
      return back("ok=bloq_add");
    }
    if (intent === "bloq_tirar") {
      const { removerBloqueio } = await import("~/video/fontes/bloqueios.server");
      await removerBloqueio(id);
      return back("ok=bloq_tirado");
    }
    if (intent === "cancelar") return (await cancelarGeracao(id)) ? back("ok=cancelado") : back(`erro=${encodeURIComponent("Esse vídeo não está sendo gerado agora.")}`);
    if (intent === "gerar_roteiro") {
      const r = await pedirRoteiro(id);
      return back(r === "ok" ? "ok=roteiro" : `erro=${encodeURIComponent(r)}`);
    }
    if (intent === "tirar_quente") {
      const { tirarQuenteDoAr } = await import("~/video/longo/quente.server");
      const r = await tirarQuenteDoAr(id);
      return back(r === "ok" ? "ok=tirado" : `erro=${encodeURIComponent(r)}`);
    }
    if (intent === "criar") {
      // Botão "Fazer vídeo desta matéria" do editor (manda o UUID da matéria).
      const num = await numeroDoPost(String(f.get("post") ?? ""));
      if (!num) return back(`erro=${encodeURIComponent("Matéria não encontrada.")}`);
      const r = await criarJobDoFormato(num, "auto");
      return back("erro" in r ? `erro=${encodeURIComponent(r.erro)}` : "ok=roteiro");
    }
    if (intent === "descartar") return (await descartar(id)) ? back("ok=descartado") : back(`erro=${encodeURIComponent("Não dá para excluir um vídeo que está sendo gerado agora.")}`);
    if (intent === "salvar_pronuncia") {
      const de = f.getAll("p_de").map(String);
      const para = f.getAll("p_para").map(String);
      await salvarPronuncia(de.map((d, i) => ({ de: d, para: para[i] ?? "" })));
      return back("ok=pronuncia");
    }
    if (intent === "publicar_reel") {
      const r = await publicarReel(id);
      return r === "ok" ? back("ok=reel") : back(`erro=${encodeURIComponent(r)}`);
    }
    if (intent === "reabrir") return (await reabrir(id)) ? back("ok=reaberto") : back(`erro=${encodeURIComponent("Este vídeo não pode ser reaberto agora.")}`);
    if (intent === "salvar" || intent === "ouvir" || intent === "aprovar" || intent === "refazer" || intent === "img_add" || intent === "vid_add" || intent === "trailer_steam") {
      if (intent !== "refazer") {
        const cenas: { fala: string; imagem: number; cartao?: string; item?: number | null; ss?: number; baixo?: number }[] = [];
        const json = <T,>(v: FormDataEntryValue | null, fb: T): T => {
          try {
            return v ? (JSON.parse(String(v)) as T) : fb;
          } catch {
            return fb;
          }
        };
        const focus: Record<string, Foco> = {};
        // Tela dividida: os enquadramentos de baixo ("b:<i>") e do vídeo de cima ("t:<i>") que o formulário não mandar continuam os salvos.
        const atual = await obterJob(id);
        for (const [k, v] of Object.entries(atual?.focus ?? {})) if (k.startsWith("b:") || k.startsWith("t:")) focus[k] = v;
        const focoDe = (fo: string) => (fo === "inteira" ? ("inteira" as Foco) : focoValido(fo));
        // Só existe na tela dividida (Number(null) seria 0: daí o NaN quando o campo não vem).
        const bpTxt = String(f.get("baixo_padrao") ?? "");
        const baixoPadrao = bpTxt !== "" ? Number(bpTxt) : Number.NaN;
        for (let i = 0; f.has(`fala_${i}`); i++) {
          const imagem = Number(f.get(`img_${i}`));
          const cartao = String(f.get(`cartao_${i}`) ?? "");
          const itemTxt = String(f.get(`item_${i}`) ?? "");
          const baixoTxt = String(f.get(`baixo_${i}`) ?? "");
          const baixo = baixoTxt !== "" && Number.isInteger(Number(baixoTxt)) ? Number(baixoTxt) : undefined;
          cenas.push({ fala: String(f.get(`fala_${i}`) ?? "").trim(), imagem, ...(cartao ? { cartao } : {}), ...(itemTxt !== "" ? { item: Number(itemTxt) } : {}), ...(String(f.get(`ss_${i}`) ?? "") !== "" && Number.isFinite(Number(f.get(`ss_${i}`))) ? { ss: Number(f.get(`ss_${i}`)) } : {}), ...(baixo != null ? { baixo } : {}) });
          const fo = String(f.get(`foco_${i}`) ?? "auto");
          focus[String(imagem)] = focoDe(fo);
          // Enquadramento da metade de baixo (por imagem: vale em todas as cenas com ela).
          const fob = String(f.get(`focob_${i}`) ?? "");
          const efetivo = baixo ?? (Number.isInteger(baixoPadrao) ? baixoPadrao : undefined);
          if (fob && efetivo != null) focus[`b:${efetivo}`] = focoDe(fob);
        }
        const capaFocob = String(f.get("capa_focob") ?? "");
        if (capaFocob && Number.isInteger(baixoPadrao)) focus[`b:${baixoPadrao}`] = focoDe(capaFocob);
        const topoTxt = String(f.get("topo") ?? "");
        const topo = topoTxt !== "" && Number.isInteger(Number(topoTxt)) ? Number(topoTxt) : undefined;
        const focot = String(f.get("focot") ?? "");
        if (topo != null && enquadramentoTopoValido(focot)) focus[`t:${topo}`] = focot as Foco;
        const layout = f.get("layout") === "dividido" ? "dividido" : f.get("layout") === "cheio" ? "cheio" : undefined;
        const capa = Number(f.get("capa"));
        if (f.get("capa") !== "" && Number.isInteger(capa) && capa >= 0) focus["_capa"] = String(capa) as Foco;
        // Enquadramento da imagem da capa (feito na própria caixa da capa); vale para essa imagem em todo o vídeo.
        const capaFoco = String(f.get("capa_foco") ?? "");
        // Capa automática: na tela cheia é a imagem da 1ª cena; na tela dividida, a imagem padrão de baixo (baixo_padrao).
        const idxCapa = f.get("capa") !== "" && Number.isInteger(capa) && capa >= 0 ? capa : Number.isInteger(baixoPadrao) ? baixoPadrao : cenas[0]?.imagem;
        if (capaFoco && Number.isInteger(idxCapa)) focus[String(idxCapa)] = capaFoco === "inteira" ? ("inteira" as Foco) : focoValido(capaFoco);
        // Roteiro novo (v2): ganchos, pergunta, destaques e cartões precisam voltar do formulário, senão somem ao salvar.
        const v2 = f.has("ganchos_json");
        const erro = await salvarRoteiro(
          id,
          {
            gancho: String(f.get("gancho") ?? ""),
            titulo_curto: String(f.get("titulo_curto") ?? ""),
            cenas,
            ...(layout ? { layout } : {}),
            ...(topo != null ? { topo } : {}),
            ...(v2 ? { ganchos: json<string[]>(f.get("ganchos_json"), []), pergunta: String(f.get("pergunta") ?? ""), cta: String(f.get("cta") ?? ""), usarPergunta: f.get("usar_pergunta") === "on", destaques: json<string[]>(f.get("destaques_json"), []) } : {}),
          },
          focus,
        );
        if (erro !== "ok") return back(`erro=${encodeURIComponent(erro)}`);
      }
      if (intent === "img_add") {
        const file = f.get("file");
        if (!(file instanceof File) || !file.size) return back(`erro=${encodeURIComponent("Escolha uma imagem primeiro.")}`);
        const r = await adicionarImagem(id, file);
        return r === "ok" ? back("ok=imagem") : back(`erro=${encodeURIComponent(r)}`);
      }
      if (intent === "vid_add") {
        const file = f.get("video");
        if (!(file instanceof File) || !file.size) return back(`erro=${encodeURIComponent("Escolha um arquivo de vídeo primeiro.")}`);
        const r = await adicionarVideo(id, file, String(f.get("credito") ?? ""));
        return r === "ok" ? back("ok=video") : r === "ok_dividido" ? back("ok=video_dividido") : back(`erro=${encodeURIComponent(r)}`);
      }
      if (intent === "trailer_steam") {
        // Baixar o trailer leva até ~1 min: roda em segundo plano e a tela se atualiza sozinha.
        void trailerAutomatico(id, true);
        return back("ok=trailer");
      }
      if (intent === "salvar") return back("ok=salvo");
      if (intent === "ouvir") {
        // Salva o texto da tela (com as suas edições) e gera a voz em segundo plano: o áudio fica guardado e a geração do vídeo o reaproveita.
        const r = await pedirPreviaVoz(id);
        return r === "ok" ? back("ok=ouvindo") : back(`erro=${encodeURIComponent(r)}`);
      }
      const r = await aprovar(id);
      if (!r.ok) return back(`erro=${encodeURIComponent(r.aviso ?? "não aprovou")}`);
      return back(`ok=aprovado${r.aviso ? `&aviso=${encodeURIComponent(r.aviso)}` : ""}`);
    }
  } catch (e) {
    if (e instanceof ErroUpload) return back(`erro=${encodeURIComponent(e.message)}`);
    return back(`erro=${encodeURIComponent(String((e as Error)?.message ?? e).slice(0, 240))}`);
  }
  return back(`erro=${encodeURIComponent(`Ação desconhecida: ${intent}.`)}`);
}

const MSG: Record<string, string> = {
  config: "Configuração salva.",
  bloq_add: "Canal adicionado: os vídeos dele são trocados na montagem.",
  bloq_tirado: "Tirado da lista de bloqueios.",
  roteiro: "Pedi o roteiro ao Gemini. Ele aparece aqui sozinho em até 2 minutos (a tela atualiza sozinha).",
  salvo: "Roteiro salvo.",
  descartado: "Vídeo excluído (arquivos apagados).",
  quente: "Notícia quente criada: o roteiro sai em instantes, é conferido e aprovado sozinho (sem a sua revisão).",
  tirado: "Notícia quente tirada do ar: excluída.",
  ouvindo: "Gerando a voz da narração… em alguns segundos o player aparece aqui (a tela atualiza sozinha).",
  cancelado: "Geração cancelada. O vídeo voltou para rascunho, com o roteiro e as escolhas salvos.",
  analisando: "Analisando o vídeo: os quadros dos trechos aparecem em instantes (a tela atualiza sozinha).",
  imagem: "Imagem acrescentada (e o roteiro salvo). Escolha-a numa cena, ou como capa.",
  video: "Vídeo acrescentado (e o roteiro salvo). Escolha-o numa cena: o sistema recorta os melhores trechos sozinho.",
  video_dividido: "Vídeo acrescentado (e o roteiro salvo). O vídeo vertical passou para tela dividida: o vídeo em cima, a imagem da matéria embaixo. Dá para voltar à tela cheia em Formato da tela.",
  trailer: "Baixando o trailer (até 2 min). A tela atualiza sozinha; no 1º trailer o vídeo passa para tela dividida.",
  pronuncia: "Pronúncias salvas. Valem para os próximos vídeos (não mudam a legenda).",
  reel: "Enviando ao Instagram… o vídeo leva alguns minutos para processar. Esta tela atualiza sozinha.",
  reaberto: "Vídeo reaberto: mexa no roteiro, nas imagens e no enquadramento e clique em Aprovar e gerar quando quiser.",
  aprovado: "Aprovado. O vídeo fica pronto em alguns minutos: recarregue a página.",
};
const ROTULO_STATUS: Record<string, string> = { aguardando: "aguardando você", aprovado: "aprovado, na fila do gerador", gerando: "gerando", pronto: "pronto", falhou: "falhou" };

function Copiavel({ titulo, texto }: { titulo: string; texto: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[0.8rem] font-bold text-ink-soft">{titulo}</span>
        <button type="button" className="min-h-9 border rounded-xl border-line px-3 text-xs font-bold text-ink hover:border-brand" onClick={() => { void navigator.clipboard?.writeText(texto); setOk(true); setTimeout(() => setOk(false), 2000); }}>
          {ok ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre className="whitespace-pre-wrap border rounded-xl border-line bg-surface p-3 text-xs text-ink-soft">{texto}</pre>
    </div>
  );
}

type Job = Extract<Route.ComponentProps["loaderData"], { semBanco: false }>["jobs"][number];

type Previa = { url: string | null; erro: string | null; carregando: boolean };

/**
 * Busca uma prévia montada pelo servidor (sem cache) e devolve o estado: a imagem sempre acompanha a escolha e qualquer erro aparece
 * escrito. O carimbo de tempo vai no caminho (a CDN pode ignorar a query).
 */
function usePrevia(jobId: number, indice: string, query: string, v: number, ativo = true): Previa {
  const [prev, setPrev] = useState<Previa>({ url: null, erro: null, carregando: true });
  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    let objeto: string | null = null;
    setPrev((p) => ({ ...p, carregando: true, erro: null }));
    fetch(`/admin/videos/capa/${jobId}/${indice}/${Date.now()}-${v}?${query}`, { cache: "no-store", credentials: "same-origin" })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.text()).slice(0, 160) || `HTTP ${r.status}`);
        const b = await r.blob();
        if (!/^image\//.test(b.type)) throw new Error("A resposta não era uma imagem (sessão expirada? recarregue a página).");
        objeto = URL.createObjectURL(b);
        if (vivo) setPrev({ url: objeto, erro: null, carregando: false });
      })
      .catch((e) => vivo && setPrev({ url: null, erro: String(e?.message ?? e), carregando: false }));
    return () => {
      vivo = false;
      if (objeto) setTimeout(() => URL.revokeObjectURL(objeto!), 5000);
    };
  }, [jobId, indice, query, v, ativo]);
  return prev;
}

function CaixaPrevia({ prev, alt, rotulo }: { prev: Previa; alt: string; rotulo: string }) {
  return (
    <div className="flex flex-col gap-1">
      {prev.url && !prev.erro ? (
        <img src={prev.url} alt={alt} width={160} height={284} className={`aspect-[9/16] w-[160px] border rounded-xl border-line bg-surface object-cover ${prev.carregando ? "opacity-50" : ""}`} />
      ) : (
        <div className="flex aspect-[9/16] w-[160px] items-center justify-center border rounded-xl border-line p-2 text-center text-xs text-ink-soft">{prev.erro ?? "Carregando prévia…"}</div>
      )}
      <span className="font-semibold text-[11px] text-ink-soft">{prev.carregando ? "Atualizando…" : rotulo}</span>
    </div>
  );
}

const btnCls = "min-h-9 border rounded-xl border-line px-3 text-xs font-bold text-ink hover:border-brand";

function SelectFoco({ valor, onChange, rotulo, comAuto = true }: { valor: string; onChange: (v: string) => void; rotulo: string; comAuto?: boolean }) {
  return (
    <select value={valor} onChange={(e) => onChange(e.target.value)} aria-label={rotulo} className="min-h-9 border rounded-xl border-line bg-surface px-2 text-xs text-ink">
      {ehFocoManual(valor) && <option value={valor}>{`Manual (${valor.replace(",", "% / ")}%)`}</option>}
      <option value="inteira">Imagem inteira (fundo desfocado)</option>
      {comAuto && <option value="auto">Automático</option>}
      {FOCOS.map((x) => <option key={x} value={x}>{`Recorte: ${ROTULO_FOCO[x]}`}</option>)}
    </select>
  );
}

/**
 * Escolha da imagem da capa. Tela cheia: a capa é também a 1ª imagem do vídeo (prévia da 1ª tela com o título). Tela dividida: a
 * mesma imagem é a capa do Reel (tela cheia, 9:16, NÃO dividida) e a imagem padrão da metade de baixo (9:8): duas prévias e dois
 * alinhamentos.
 */
function CapaEscolha({ j, dividido, topo, enqTopo, ssCena1 }: { j: Job; dividido: boolean; topo: number; enqTopo: string; ssCena1: number | null }) {
  const [sel, setSel] = useState<string>(j.focus["_capa"] ?? "");
  const [v, setV] = useState(0);
  // Automático: tela cheia = a imagem da 1ª cena; tela dividida = a 1ª imagem utilizável (a capa da matéria), como no gerador.
  const usavel = (s?: string) => !!s && !s.startsWith("arte:") && !s.startsWith("yt:") && !ehVideoSrc(s);
  const primeira = Math.max(0, j.images.findIndex((x) => usavel(x.src)));
  const automatica = dividido ? String(primeira) : String(j.script?.cenas[0]?.imagem ?? 0);
  const indice = sel !== "" ? sel : automatica;
  const [foco, setFoco] = useState<string>(j.focus[indice] ?? "auto");
  const [focoB, setFocoB] = useState<string>(j.focus[`b:${indice}`] ?? "auto");
  const [alinhando, setAlinhando] = useState<"capa" | "baixo" | null>(null);
  const real = j.images[Number(indice)]?.src;
  const imagemReal = usavel(real);
  // Prévia da capa (tela cheia, com o título) e, na tela dividida, prévia da 1ª tela do vídeo.
  const prevCapa = usePrevia(j.id, indice, `foco=${encodeURIComponent(foco)}`, v);
  const queryTela = dividido ? `foco=${encodeURIComponent(foco)}&layout=dividido&focob=${encodeURIComponent(focoB)}&topo=${topo}&focot=${encodeURIComponent(enqTopo)}${ssCena1 != null ? `&ss=${ssCena1}` : ""}` : "";
  const prevTela = usePrevia(j.id, indice, queryTela, v, dividido);
  return (
    <>
    <Field label={dividido ? "Imagem da capa e de baixo (padrão)" : "Imagem da capa e da abertura (a 1ª imagem do vídeo)"}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex min-w-[220px] flex-1 flex-col gap-2">
          <input type="hidden" name="capa" value={sel} />
          <EscolherImagem opcoes={j.images} valor={sel} onChange={(x) => { setSel(x); const n = x !== "" ? x : automatica; setFoco(j.focus[n] ?? "auto"); setFocoB(j.focus[`b:${n}`] ?? "auto"); }} rotulo={dividido ? "Escolha a imagem da capa e de baixo" : "Escolha a imagem da capa e da abertura"} permitirAutomatica={dividido ? "a capa da matéria" : "a imagem da 1ª cena"} semVideo />
          <input type="hidden" name="capa_foco" value={foco} />
          {dividido && <input type="hidden" name="capa_focob" value={focoB} />}
          {dividido && <input type="hidden" name="baixo_padrao" value={indice} />}
          {dividido ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-24 text-[11px] font-bold uppercase text-ink-soft">Capa</span>
                <SelectFoco valor={foco} onChange={setFoco} rotulo="Enquadramento da capa" />
                {imagemReal && <button type="button" className={btnCls} onClick={() => setAlinhando("capa")}>Alinhar capa</button>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-24 text-[11px] font-bold uppercase text-ink-soft">Embaixo</span>
                <SelectFoco valor={focoB} onChange={setFocoB} rotulo="Enquadramento da imagem de baixo" />
                {imagemReal && <button type="button" className={btnCls} onClick={() => setAlinhando("baixo")}>Alinhar embaixo</button>}
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              <SelectFoco valor={foco} onChange={setFoco} rotulo="Enquadramento da capa" />
              {imagemReal && <button type="button" className={btnCls} onClick={() => setAlinhando("capa")}>Mover e alinhar</button>}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnCls} onClick={() => setV(v + 1)}>Atualizar prévia</button>
          </div>
          <p className="text-[11px] text-ink-soft">
            {dividido
              ? "A capa do Reel é esta imagem em tela cheia, com o título (não é dividida). A mesma imagem fica embaixo nas cenas que não têm imagem própria; o que importa dela deve ficar no alto (o pé da tela é coberto pelo app). Clique em Salvar roteiro para guardar."
              : 'Use "Mover e alinhar" para arrastar a imagem até o encaixe certo; a prévia já usa o que você escolheu. Clique em Salvar roteiro para guardar. O enquadramento vale para essa imagem em todo o vídeo.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <CaixaPrevia prev={prevCapa} alt="Prévia da capa do vídeo" rotulo={dividido ? "Capa do Reel" : `Prévia da imagem ${Number(indice) + 1}`} />
          {dividido && <CaixaPrevia prev={prevTela} alt="Prévia da primeira tela do vídeo" rotulo="1ª tela do vídeo" />}
        </div>
      </div>
    </Field>
    {alinhando === "baixo" && imagemReal && <AlinharImagem src={real!} aspecto={ASPECTO_BAIXO} inicial={focoB} titulo="PARTE DE BAIXO · enquadramento (1080×960)" onSalvar={(f) => { setFocoB(f); setAlinhando(null); }} onFechar={() => setAlinhando(null)} />}
    {alinhando === "capa" && imagemReal && <AlinharImagem src={real!} aspecto={9 / 16} inicial={foco} titulo={dividido ? "CAPA DO REEL · enquadramento (9:16)" : "CAPA E ABERTURA · enquadramento (9:16)"} onSalvar={(f) => { setFoco(f); setAlinhando(null); }} onFechar={() => setAlinhando(null)} />}
    </>
  );
}

/** Prévia da seleção do "Resumo da semana" (VH6): as mais lidas dos últimos 7 dias, na ordem do ranking. Só leitura. */
function PreviaSemana({ s }: { s: { ini: string; fim: string; itens: { postId: number; titulo: string; views: number; appid: number | null; jogo: string | null; imagens: number }[]; erro?: string } }) {
  const br = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
  return (
    <details className="mt-2 border rounded-xl border-line p-3">
      <summary className="cursor-pointer text-xs font-bold text-brand dark:text-glow">Resumo da semana · prévia da seleção ({br(s.ini)} a {br(s.fim)})</summary>
      <p className="mt-2 text-xs text-ink-soft">As notícias mais lidas do período, no máximo 1 por anime; sem trailer, a matéria vale 70% das visitas e precisa de 2 imagens. O nº 1 aparece por último no vídeo. Ainda não gera nada: é só para conferir a escolha.</p>
      {s.erro && <Notice tone="warn">{s.erro}</Notice>}
      {!s.erro && !s.itens.length && <p className="mt-2 text-sm text-ink-soft">Nenhuma notícia elegível no período.</p>}
      <ol className="mt-2 flex flex-col gap-1 text-sm">
        {s.itens.map((x, i) => (
          <li key={x.postId} className="flex flex-wrap items-baseline gap-2">
            <span className="text-xs font-bold text-brand dark:text-glow">#{i + 1}</span>
            <span className="text-ink">{x.titulo}</span>
            <span className="font-semibold text-[11px] text-ink-soft">{x.views} visitas · {x.appid ? `com trailer (${x.jogo ?? x.appid})` : `sem trailer · ${x.imagens} imagens`}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}

/** Trailer automático: selo, "Outro trailer" e, sem vídeo no job, "Buscar trailer". */
function TrailerSteam({ j, busy }: { j: Job; busy: boolean }) {
  const item = j.images.find((x) => x.steam);
  const temVideo = j.images.some((x) => ehVideoSrc(x.src));
  if (!item && temVideo) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 border rounded-xl border-line p-2 text-xs text-ink-soft">
      {item?.steam ? (
        <>
          <span className="border rounded-xl border-brand px-2 py-0.5 text-[11px] font-bold text-brand dark:text-glow">Trailer automático</span>
          <span>{item.alt.replace(/^Vídeo:\s*/, "")} · trailer {item.steam.filme + 1} de {item.steam.total}</span>
          {item.steam.total > 1 && <Button name="intent" value="trailer_steam" disabled={busy || j.progress === "trailer"}>Outro trailer (salva o roteiro)</Button>}
          <span className="w-full">Para tirar o trailer, escolha “Tela cheia” em Formato da tela.</span>
        </>
      ) : (
        <>
          <span>{j.error?.startsWith("Trailer: ") ? j.error : "Sem trailer neste vídeo."}</span>
          <Button name="intent" value="trailer_steam" disabled={busy || j.progress === "trailer"}>Buscar trailer (salva o roteiro)</Button>
        </>
      )}
    </div>
  );
}

/** Barra de andamento da geração do vídeo: porcentagem e etapa (vêm de `progress`, no formato "g:42:Montando as cenas"). */
function ProgressoGeracao({ progress }: { progress?: string | null }) {
  const m = /^g:(\d{1,3}):(.*)$/.exec(progress ?? "");
  const pct = m ? Math.min(100, Number(m[1])) : null;
  const rotulo = m?.[2] || "Preparando";
  return (
    <div className="absolute inset-x-0 top-0 bg-surface/90 p-2" role="progressbar" aria-label="Andamento da geração do vídeo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? undefined}>
      <div className="flex items-center justify-between gap-2 text-xs font-bold text-brand dark:text-glow">
        <span className="truncate">{rotulo}</span>
        <span>{pct != null ? `${pct}%` : "…"}</span>
      </div>
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-sunken">
        <div className="h-2 bg-gradient-brand transition-all duration-700" style={{ width: `${pct ?? 3}%` }} />
      </div>
    </div>
  );
}

/** Lista de cenas. Guarda aqui o cartão escolhido em cada uma, para o "já na cena N" das outras valer na hora (e não só depois de salvar). */
function CenasEditor({ j, r, max, previa, busy, dividido, topo }: { j: Job; r: NonNullable<Job["script"]>; max: number; previa: PreviaVoz | null; busy: boolean; dividido: boolean; topo: number }) {
  // Imagem padrão da metade de baixo (a da capa salva ou a 1ª utilizável), para a miniatura das cenas sem imagem própria.
  const usavel = (s?: string) => !!s && !s.startsWith("arte:") && !s.startsWith("yt:") && !ehVideoSrc(s);
  const capaSalva = Number(j.focus["_capa"]);
  const padrao = Number.isInteger(capaSalva) && usavel(j.images[capaSalva]?.src) ? capaSalva : Math.max(0, j.images.findIndex((x) => usavel(x.src)));
  const [cart, setCart] = useState<string[]>(() => r.cenas.map((c) => c.cartao ?? ""));
  const [falas, setFalas] = useState<string[]>(() => r.cenas.map((c) => c.fala));
  const usados: Record<string, number> = {};
  cart.forEach((t, k) => {
    if (t) usados[t] = k;
  });
  // Cada parte (gancho, cenas, fechamento) tem o próprio áudio. Um <audio> só toca uma fila de arquivos, na ordem.
  const audio = useRef<HTMLAudioElement>(null);
  const fila = useRef<string[]>([]);
  const [tocando, setTocando] = useState<string | null>(null);
  const proxima = () => {
    const a = audio.current;
    const u = fila.current.shift();
    if (!a || !u) {
      setTocando(null);
      return;
    }
    a.src = u;
    void a.play().catch(() => setTocando(null));
  };
  const parar = () => {
    fila.current = [];
    audio.current?.pause();
    setTocando(null);
  };
  const tocar = (rotulo: string, urls: string[]) => {
    fila.current = [...urls];
    setTocando(rotulo);
    proxima();
  };
  // Parte i da prévia: 0 = gancho, 1..n = cenas, n+1 = fechamento. Vale se o texto salvo e o que está na tela ainda são os do áudio.
  const n = r.cenas.length;
  const textoAtual = (i: number) => (i === 0 ? r.gancho : i === n + 1 ? previa?.partes[i]?.texto ?? "" : falas[i - 1]);
  const parteOk = (i: number) => !!previa && !!previa.partes[i] && previa.validas[i] === true && textoAtual(i).trim() === previa.partes[i].texto.trim();
  const todasOk = !!previa && previa.partes.every((_, i) => parteOk(i));
  const creditosPara = (i: number) => (i === 0 ? r.gancho.length : i === n + 1 ? 110 : falas[i - 1].length);
  const faltam = Array.from({ length: n + 2 }, (_, i) => i).filter((i) => !parteOk(i));
  const creditosFaltam = previa ? faltam.reduce((t, i) => t + creditosPara(i), 0) : r.gancho.length + falas.reduce((t, f) => t + f.length, 0) + 110;
  const gerandoVoz = j.progress === "voz";
  return (
    <>
      <div className="flex flex-col gap-2 border rounded-xl border-line p-3">
        <audio ref={audio} preload="auto" onEnded={proxima} onError={() => setTocando(null)} className="hidden" />
        <div className="flex flex-wrap items-center gap-2">
          {!previa || !todasOk ? (
            <Button name="intent" value="ouvir" disabled={busy || gerandoVoz}>{previa ? "Atualizar o áudio (só o que mudou)" : "Gerar o áudio das cenas"}</Button>
          ) : null}
          {previa && (
            <button type="button" onClick={() => (tocando === "tudo" ? parar() : tocar("tudo", previa.partes.map((x) => x.url)))} disabled={!todasOk} className={`min-h-9 border rounded-xl px-3 text-xs font-bold disabled:opacity-40 ${tocando === "tudo" ? "border-brand text-brand dark:text-glow" : "border-line text-ink hover:border-brand"}`}>{tocando === "tudo" ? "■ Parar" : "▶ Ouvir tudo"}</button>
          )}
          {previa && parteOk(n + 1) && (
            <button type="button" onClick={() => (tocando === "fecho" ? parar() : tocar("fecho", [previa.partes[n + 1].url]))} className={`min-h-9 border rounded-xl px-3 text-xs font-bold ${tocando === "fecho" ? "border-brand text-brand dark:text-glow" : "border-line text-ink hover:border-brand"}`}>{tocando === "fecho" ? "■ Parar" : "▶ Ouvir o fechamento"}</button>
          )}
        </div>
        <p className="text-[11px] text-ink-soft">
          {gerandoVoz
            ? "Gerando a voz… alguns segundos."
            : !previa
              ? `Gera a voz de cada cena (cerca de ${creditosFaltam.toLocaleString("pt-BR")} créditos da ElevenLabs) para você ouvir cena por cena antes de gerar o vídeo. O vídeo usa estes mesmos áudios, sem gastar de novo.`
              : todasOk
                ? "Todas as cenas estão com o áudio em dia. Mudou uma fala? Ela fica marcada e você gera só a voz dela (poucos créditos)."
                : `${faltam.length} parte${faltam.length === 1 ? "" : "s"} com texto novo ou sem áudio: "Atualizar o áudio" gera só ${faltam.length === 1 ? "essa" : "essas"} (cerca de ${creditosFaltam.toLocaleString("pt-BR")} créditos); o resto vem guardado, sem custo.`}
        </p>
        {gerandoVoz && <p className="animate-pulse text-xs font-bold text-brand dark:text-glow">Gerando a voz…</p>}
      </div>
      {r.cenas.map((c, i) => (
        <CenaLinha
          key={`${j.id}-${i}`}
          i={i}
          c={c}
          fala={falas[i]}
          onFala={(t) => setFalas((a) => a.map((x, k) => (k === i ? t : x)))}
          images={j.images}
          focus={j.focus}
          max={max}
          jobId={j.id}
          fatos={(j.facts as unknown as FatosVideo | null) ?? null}
          usados={usados}
          onCartao={(v) => setCart((a) => a.map((x, k) => (k === i ? v : x)))}
          audio={previa ? { pronto: parteOk(i + 1) && (i > 0 || parteOk(0)), creditos: falas[i].length + (i === 0 && !parteOk(0) ? r.gancho.length : 0), ouvir: () => (tocando === `c${i}` ? parar() : tocar(`c${i}`, i === 0 ? [previa.partes[0].url, previa.partes[1].url] : [previa.partes[i + 1].url])) } : undefined}
          tocando={tocando === `c${i}`}
          busy={busy}
          dividido={dividido}
          topo={topo}
          padrao={padrao}
        />
      ))}
    </>
  );
}

/** Uma cena do roteiro: fala, imagem, enquadramento (presets, imagem inteira ou alinhamento manual arrastando) e ver maior. */
function CenaLinha({ i, c, fala, onFala, images, focus, max, jobId, fatos, usados, onCartao, audio, tocando, busy, dividido = false, topo = -1, padrao = 0 }: { fala: string; onFala: (t: string) => void; audio?: { pronto: boolean; creditos: number; ouvir: () => void }; tocando?: boolean; busy?: boolean; onCartao: (v: string) => void; max: number; i: number; jobId: number; fatos: FatosVideo | null; usados: Record<string, number>; c: { fala: string; imagem: number; cartao?: string | null; item?: number | null; ss?: number | null; baixo?: number | null }; images: { src: string; alt: string; trechos?: { ss: number; thumb: string }[]; duracao?: number }[]; focus: Record<string, string>; dividido?: boolean; topo?: number; padrao?: number }) {
  const [img, setImg] = useState(c.imagem);
  const [foco, setFoco] = useState<string>(focus[String(c.imagem)] ?? "auto");
  const [alinhando, setAlinhando] = useState(false);
  const [cartao, setCartao] = useState<string>(c.cartao ?? "");
  const [semPrevia, setSemPrevia] = useState(false);
  const [ss, setSs] = useState<string>(c.ss != null ? String(c.ss) : "");
  // Tela dividida: imagem da metade de baixo desta cena (vazio = a padrão) e o enquadramento dela (9:8, por imagem).
  const [baixo, setBaixo] = useState<string>(c.baixo != null ? String(c.baixo) : "");
  const [focoB, setFocoB] = useState<string>(c.baixo != null ? (focus[`b:${c.baixo}`] ?? "auto") : "auto");
  const [alinhandoB, setAlinhandoB] = useState(false);
  const disponiveis = fatos ? cartoesDisponiveis(fatos) : [];
  const src = images[img]?.src;
  const ehVid = !!src && /\.(mp4|webm)$/i.test(src);
  const real = src && !src.startsWith("arte:") && !ehVid ? src : null;
  // De qual vídeo saem os quadros de "onde o trecho começa": na tela dividida, sempre o vídeo de cima.
  const idxVideo = dividido ? topo : img;
  const blocoVideo = dividido ? topo >= 0 : ehVid;
  const trechos = blocoVideo ? (images[idxVideo]?.trechos ?? []) : [];
  const trechoAtual = ss !== "" ? trechos.reduce<{ ss: number; thumb: string } | null>((a, t) => (a == null || Math.abs(t.ss - Number(ss)) < Math.abs(a.ss - Number(ss)) ? t : a), null) : (trechos[0] ?? null);
  const mmss = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
  const baixoIdx = baixo !== "" ? Number(baixo) : padrao;
  const srcBaixo = images[baixoIdx]?.src;
  const realBaixo = srcBaixo && !srcBaixo.startsWith("arte:") && !srcBaixo.startsWith("yt:") && !ehVideoSrc(srcBaixo) ? srcBaixo : null;
  const focoBaixoMostrado = baixo !== "" ? focoB : (focus[`b:${padrao}`] ?? "auto");
  return (
    <div className="grid grid-cols-1 gap-2 border rounded-xl border-line p-2 sm:grid-cols-[64px_1fr]">
      {dividido ? (
        <button type="button" className="flex h-[114px] w-16 flex-col border rounded-xl border-line hover:opacity-90" aria-label="Miniatura da tela dividida desta cena" onClick={() => baixo !== "" && realBaixo && setAlinhandoB(true)}>
          {trechoAtual ? <img src={trechoAtual.thumb} alt="" width={64} height={57} className="h-[57px] w-full object-cover" /> : <span className="flex h-[57px] w-full items-center justify-center bg-surface text-[11px] text-ink-soft">VÍDEO</span>}
          <span className="h-[2px] w-full bg-brand" />
          {realBaixo ? <img src={realBaixo} alt="" width={64} height={55} loading="lazy" className="h-[55px] w-full object-cover" style={ehFocoManual(focoBaixoMostrado) ? { objectPosition: focoBaixoMostrado.replace(",", "% ") + "%" } : undefined} /> : <span className="h-[55px] w-full bg-surface" />}
        </button>
      ) : real ? (
        <button type="button" className="block hover:opacity-90" aria-label="Ver a imagem grande e alinhar" onClick={() => setAlinhando(true)}>
          <img src={real} alt="" width={64} height={114} className="h-[114px] w-16 border rounded-xl border-line object-cover" style={ehFocoManual(foco) ? { objectPosition: foco.replace(",", "% ") + "%" } : undefined} loading="lazy" />
        </button>
      ) : ehVid ? (
        trechoAtual ? <img src={trechoAtual.thumb} alt="Quadro do trecho escolhido" width={64} height={114} className="h-[114px] w-16 border rounded-xl border-line object-cover" /> : <video src={`${src}#t=1`} muted playsInline preload="metadata" className="h-[114px] w-16 border rounded-xl border-line object-cover" />
      ) : (
        <div className="flex h-[114px] w-16 items-center justify-center border rounded-xl border-line text-[11px] text-ink-soft">ARTE</div>
      )}
      <div className="flex flex-col gap-2">
        <textarea name={`fala_${i}`} value={fala} onChange={(e) => onFala(e.target.value)} rows={2} maxLength={max} aria-label={`Fala da cena ${i + 1}`} className={inputCls} />
        {audio && (audio.pronto ? (
          <button type="button" onClick={audio.ouvir} className={`min-h-9 self-start border rounded-xl px-3 text-xs font-bold ${tocando ? "border-brand text-brand dark:text-glow" : "border-line text-ink hover:border-brand"}`}>{tocando ? "■ Parar" : "▶ Ouvir esta cena"}</button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Button name="intent" value="ouvir" disabled={busy}>{`Gerar o áudio desta cena (~${audio.creditos.toLocaleString("pt-BR")} créditos)`}</Button>
            <span className="text-[11px] text-warn">texto novo: o áudio ainda é o antigo</span>
          </div>
        ))}
        <input type="hidden" name={`img_${i}`} value={img} />
        <input type="hidden" name={`foco_${i}`} value={foco} />
        <input type="hidden" name={`cartao_${i}`} value={cartao} />
        <input type="hidden" name={`item_${i}`} value={c.item ?? ""} />
        <input type="hidden" name={`ss_${i}`} value={blocoVideo ? ss : ""} />
        <input type="hidden" name={`baixo_${i}`} value={baixo} />
        {dividido && baixo !== "" && <input type="hidden" name={`focob_${i}`} value={focoB} />}
        {blocoVideo && (
          <div className="flex flex-col gap-1 border rounded-xl border-dashed border-line p-2">
            <span className="text-[11px] text-ink-soft">{`${dividido ? "Em cima: vídeo. " : "Vídeo: "}de onde o trecho desta cena começa${ss === "" ? " (automático, o servidor escolhe)" : ` (a partir de ${mmss(Number(ss))})`}. Clique num quadro para escolher.`}</span>
            {trechos.length ? (
              <div className="flex gap-1 overflow-x-auto pb-1">
                <button type="button" onClick={() => setSs("")} className={`min-h-[54px] shrink-0 border rounded-xl px-2 text-[11px] font-bold ${ss === "" ? "border-brand text-brand dark:text-glow" : "border-line text-ink hover:border-brand"}`}>AUTO</button>
                {trechos.map((t) => (
                  <button key={t.ss} type="button" onClick={() => setSs(String(t.ss))} aria-label={`Começar em ${mmss(t.ss)}`} className={`shrink-0 border rounded-xl p-0.5 ${ss !== "" && Number(ss) === t.ss ? "border-brand" : "border-line hover:border-brand"}`}>
                    <img src={t.thumb} alt="" width={96} height={54} loading="lazy" className="h-[54px] w-24 object-cover" />
                    <span className="block text-center font-semibold text-[11px] text-ink-soft">{mmss(t.ss)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button type="submit" name="analisar" value={String(idxVideo)} formNoValidate className="min-h-9 border rounded-xl border-line px-3 text-xs font-bold text-ink hover:border-brand">Mostrar os trechos do vídeo</button>
                <span className="text-[11px] text-ink-soft">Os quadros aparecem em até 1 minuto depois do envio (a tela atualiza sozinha; se não aparecerem, clique aqui).</span>
              </div>
            )}
          </div>
        )}
        {dividido && (
          <div className="flex flex-col gap-1 border rounded-xl border-dashed border-line p-2">
            <span className="text-[11px] text-ink-soft">Embaixo: {baixo === "" ? "a imagem padrão (a da capa; alinhe na caixa da capa)" : `imagem ${Number(baixo) + 1}`}.</span>
            <div className="flex flex-wrap items-center gap-2">
              <EscolherImagem opcoes={images} valor={baixo} onChange={(v) => { setBaixo(v); setFocoB(v !== "" ? (focus[`b:${v}`] ?? "auto") : "auto"); }} rotulo={`Imagem de baixo da cena ${i + 1}`} permitirAutomatica="a imagem padrão (capa)" semVideo />
              {baixo !== "" && (
                <>
                  <select value={focoB} onChange={(e) => setFocoB(e.target.value)} aria-label={`Enquadramento de baixo da cena ${i + 1}`} className="min-h-9 border rounded-xl border-line bg-surface px-2 text-xs text-ink">
                    {ehFocoManual(focoB) && <option value={focoB}>{`Manual (${focoB.replace(",", "% / ")}%)`}</option>}
                    <option value="inteira">Imagem inteira (fundo desfocado)</option>
                    <option value="auto">Automático</option>
                    {FOCOS.map((x) => <option key={x} value={x}>{`Recorte: ${ROTULO_FOCO[x]}`}</option>)}
                  </select>
                  {realBaixo && <button type="button" className="min-h-9 border rounded-xl border-line px-3 text-xs font-bold text-ink hover:border-brand" onClick={() => setAlinhandoB(true)}>Alinhar embaixo</button>}
                </>
              )}
            </div>
            {baixo !== "" && <span className="text-[11px] text-ink-soft">O alinhamento vale para esta imagem em todo o vídeo.</span>}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {!dividido && (
            <>
              <EscolherImagem opcoes={images} valor={String(img)} onChange={(v) => { const n = Number(v); setImg(n); setSs(""); setFoco(focus[String(n)] ?? "auto"); }} rotulo={`Imagem da cena ${i + 1}`} />
              <select value={foco} onChange={(e) => setFoco(e.target.value)} aria-label="Enquadramento" className="min-h-9 border rounded-xl border-line bg-surface px-2 text-xs text-ink">
                {ehFocoManual(foco) && <option value={foco}>{`Manual (${foco.replace(",", "% / ")}%)`}</option>}
                <option value="inteira">Imagem inteira (fundo desfocado)</option>
                {FOCOS.map((x) => <option key={x} value={x}>{`Recorte: ${ROTULO_FOCO[x]}`}</option>)}
              </select>
              {real && <button type="button" className="min-h-9 border rounded-xl border-line px-3 text-xs font-bold text-ink hover:border-brand" onClick={() => setAlinhando(true)}>Ver maior e alinhar</button>}
            </>
          )}
          {fatos && (
            <span className="flex items-center gap-2">
              <select value={cartao} onChange={(e) => { setCartao(e.target.value); onCartao(e.target.value); setSemPrevia(false); }} aria-label="Cartão de dados desta cena" className="min-h-9 border rounded-xl border-line bg-surface px-2 text-xs text-ink">
                <option value="">Cartão: nenhum</option>
                {disponiveis.map((t) => {
                  const outra = usados[t] != null && usados[t] !== i;
                  return <option key={t} value={t} disabled={outra}>{`${rotuloOpcaoCartao(t, fatos)}${outra ? ` (já na cena ${usados[t] + 1})` : ""}`}</option>;
                })}
              </select>
              {cartao && !semPrevia && <img key={cartao} src={`/admin/videos/cartao/${jobId}?tipo=${cartao}`} alt="" height={60} className="h-[60px] border rounded-xl border-line" onError={() => setSemPrevia(true)} />}
              {cartao && semPrevia && <span className="text-[11px] text-ink-soft">sem prévia</span>}
            </span>
          )}
        </div>
      </div>
      {alinhando && real && <AlinharImagem src={real} aspecto={9 / 16} inicial={foco} titulo={`CENA ${i + 1} · enquadramento no vídeo (9:16)`} onSalvar={(f) => { setFoco(f); setAlinhando(false); }} onFechar={() => setAlinhando(false)} />}
      {alinhandoB && realBaixo && baixo !== "" && <AlinharImagem src={realBaixo} aspecto={ASPECTO_BAIXO} inicial={focoB} titulo={`CENA ${i + 1} · PARTE DE BAIXO (1080×960)`} onSalvar={(f) => { setFocoB(f); setAlinhandoB(false); }} onFechar={() => setAlinhandoB(false)} />}
    </div>
  );
}

function CartaoJob({ j, cfg, busy, dicionario, previa }: { j: Job; cfg: VideoConfig; busy: boolean; dicionario: ItemPronuncia[]; previa: PreviaVoz | null }) {
  const perfil = perfilDoJob(j.section ?? "", j.serie ?? "");
  const r = j.script;
  const palavras = r ? palavrasDoRoteiro(r) : 0;
  const chars = r ? caracteresDoRoteiro(r, dicionario) : 0;
  const palavrasFaladas = r ? textoFalado(r, dicionario).split(/\s+/).filter(Boolean).length : 0;
  const duvidas = r ? suspeitas([r.gancho, ...r.cenas.map((c) => c.fala)], dicionario) : [];
  const custo = ((chars * (cfg.model === "eleven_flash_v2_5" ? 0.5 : 1)) / 1000) * VIDEO.usdPorMilCreditos;
  const editavel = (j.status === "aguardando" || j.status === "falhou") && !!r;
  const capa = j.post_image ?? undefined;
  // Formato da tela: a escolha vale na hora para a capa e as cenas (a tela muda antes de salvar).
  const videos = j.images.map((x, i) => ({ indice: i, alt: x.alt, src: x.src })).filter((x) => ehVideoSrc(x.src));
  const lay = layoutDoRoteiro(r, j.images);
  const [formato, setFormato] = useState<"dividido" | "cheio">(lay.modo);
  const [topo, setTopo] = useState(lay.topo >= 0 ? lay.topo : (videos[0]?.indice ?? -1));
  const [enqTopo, setEnqTopo] = useState<string>(j.focus[`t:${topo}`] ?? "centre");
  const dividido = formato === "dividido" && videos.length > 0;
  return (
    <Card title={`${j.serie ? `${MARCA.video.series[j.serie]?.rotulo ?? (j.serie.startsWith("corte-") ? "Corte do longo" : "")} · ` : ""}${(j.section ?? "").toUpperCase()} · ${j.title ?? ""}`}>
      {j.serie === "quente" && j.status !== "descartado" && (
        <div className="mb-3 flex flex-wrap items-center gap-2 border rounded-xl border-warn/40 bg-warn/10 px-3 py-2">
          <span className="text-[11px] font-bold text-warn">{j.status === "falhou" ? "Notícia quente: não saiu sozinha (veja o motivo)" : "Saiu sem revisão (notícia quente)"}</span>
          <Form method="post" className="ml-auto" onSubmit={(e) => { if (!confirm("Tirar do ar: excluir este vídeo?")) e.preventDefault(); }}>
            <input type="hidden" name="id" value={j.id} />
            <Button name="intent" value="tirar_quente" disabled={busy}>Tirar do ar</Button>
          </Form>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[270px_1fr]">
        <div className="w-[270px] max-w-full">
          {j.status === "pronto" && j.video ? (
            <video controls playsInline preload="metadata" poster={j.cover ?? undefined} className="aspect-[9/16] w-[270px] bg-surface">
              <source src={j.video} type="video/mp4" />
            </video>
          ) : j.status === "falhou" && !r ? (
            <div className="flex aspect-[9/16] w-[270px] items-center justify-center border rounded-xl border-warn p-3 text-sm text-warn">{j.error}</div>
          ) : (
            <div className="relative aspect-[9/16] w-[270px] overflow-hidden border rounded-xl border-line bg-surface">
              {capa && <img src={capa} alt="" className="h-full w-full object-cover" loading="lazy" />}
              <div className="absolute inset-x-0 bottom-0 bg-surface/80 p-2 text-xs font-bold text-ink">{j.title}</div>
              {j.status === "gerando" && <ProgressoGeracao progress={j.progress} />}
              {j.progress === "trailer" && <div className="absolute inset-x-0 top-0 animate-pulse bg-brand px-2 py-1 text-xs font-bold text-brand-ink">Baixando o trailer…</div>}
              {j.progress === "roteiro" && <div className="absolute inset-x-0 top-0 animate-pulse bg-brand px-2 py-1 text-xs font-bold text-brand-ink">Gerando o roteiro… até 2 min</div>}
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-xs text-ink-soft">
            <Pill status={j.status === "pronto" ? "ok" : j.status === "falhou" ? "failed" : j.status === "aguardando" ? "draft" : "new"} />
            <span>{ROTULO_STATUS[j.status] ?? j.status}</span>
            <span>· {j.origin === "auto" ? "escolhido sozinho" : "pedido por você"}</span>
            <span>· {when(j.created_at)}</span>
            {j.duration_s != null && <span>· {j.duration_s}s</span>}
          </p>
          {j.error && j.status === "falhou" && r && <Notice tone="warn">{j.error}</Notice>}

          {editavel && r && (
            <Form method="post" encType="multipart/form-data" className="flex flex-col gap-3">
              <input type="hidden" name="id" value={j.id} />
              <BlocoGancho r={r} />
              {r.v === 2 && <input type="hidden" name="destaques_json" value={JSON.stringify(r.destaques ?? [])} />}
              <Field label={`Título do vídeo (até ${VIDEO.limites.tituloCurto})`}>
                <input name="titulo_curto" defaultValue={r.titulo_curto} maxLength={VIDEO.limites.tituloCurto} className={inputCls} />
              </Field>
              {videos.length > 0 ? (
                <FormatoTela valor={formato} onChange={setFormato} videos={videos} topo={topo} onTopo={(i) => { setTopo(i); setEnqTopo(j.focus[`t:${i}`] ?? "centre"); }} enquadramento={enqTopo} onEnquadramento={setEnqTopo} />
              ) : (
                <input type="hidden" name="layout" value={r.layout ?? ""} />
              )}
              <TrailerSteam j={j} busy={busy} />
              <CapaEscolha j={j} dividido={dividido} topo={topo} enqTopo={enqTopo} ssCena1={r.cenas[0]?.ss ?? null} />
              <CenasEditor j={j} r={r} max={perfil.cena} previa={previa} busy={busy} dividido={dividido} topo={topo} />
              <div className="flex flex-wrap items-center gap-2 border rounded-xl border-dashed border-line p-2">
                <span className="text-xs text-ink-soft">A imagem não combina com o texto? Envie outra ({j.images.length} no vídeo):</span>
                <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif" className="max-w-full text-xs text-ink-soft" />
                <Button name="intent" value="img_add" disabled={busy}>Enviar imagem (salva o roteiro)</Button>
              </div>
              <div className="flex flex-col gap-2 border rounded-xl border-dashed border-line p-2">
                <span className="text-xs text-ink-soft">Envie aqui o arquivo do trailer/vídeo (material que você pode usar). O sistema recorta cortes curtos de até 4,5 s, só com a sua narração (o áudio do vídeo não entra), com o crédito na tela. Ao enviar, o vídeo vertical passa para tela dividida (o vídeo em cima o tempo todo, a imagem da matéria embaixo); na tela cheia, o vídeo entra só nas cenas que você escolher.</span>
                <div className="flex flex-wrap items-center gap-2">
                  <input type="file" name="video" accept="video/mp4,video/webm" className="max-w-full text-xs text-ink-soft" />
                  <input name="credito" placeholder="Crédito (ex.: Crunchyroll)" maxLength={60} className={`${inputCls} max-w-[240px]`} />
                  <Button name="intent" value="vid_add" disabled={busy}>Enviar vídeo (salva o roteiro)</Button>
                </div>
              </div>
              {duvidas.length > 0 && (
                <p className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                  Confira a pronúncia:
                  {duvidas.map((w) => (
                    <a key={w} href={`/admin/videos?aba=pronuncia&nova=${encodeURIComponent(w)}`} className="inline-flex min-h-8 items-center border rounded-full border-line px-2 font-semibold text-[11px] text-ink hover:border-brand">{w}</a>
                  ))}
                </p>
              )}
              {r.v === 2 ? <BlocoFechamento r={r} /> : <p className="text-xs text-ink-soft">Fechamento fixo: “{VIDEO.fechamento}”</p>}
              <p className="font-semibold text-xs text-ink-soft">≈ {Math.round(palavrasFaladas / 2.5 + 1)} s (alvo {perfil.rotulo}: {perfil.palavras[0]} a {perfil.palavras[1]} palavras; tem {palavras}) · {chars} caracteres · ~US$ {custo.toFixed(2).replace(".", ",")}</p>
              <div className="flex flex-wrap gap-2">
                <Button tone="primary" name="intent" value="aprovar" disabled={busy}>Aprovar e gerar</Button>
                <Button name="intent" value="salvar" disabled={busy}>Salvar roteiro</Button>
              </div>
            </Form>
          )}
          {(j.status === "gerando" || j.status === "aprovado") && (
            <Form method="post" onSubmit={(e) => { if (!confirm("Cancelar a geração deste vídeo? Ele volta para rascunho (o roteiro e as escolhas ficam salvos).")) e.preventDefault(); }}><input type="hidden" name="id" value={j.id} /><Button name="intent" value="cancelar">Cancelar geração</Button></Form>
          )}
          {(j.status === "aguardando" || j.status === "falhou") && (
            <div className="flex flex-wrap gap-2">
              <Form method="post"><input type="hidden" name="id" value={j.id} /><Button name="intent" value="gerar_roteiro" disabled={busy || j.progress === "roteiro"}>Gerar outro roteiro (usa 1 pedido do Gemini)</Button></Form>
              <Form method="post" onSubmit={(e) => { if (!confirm("Excluir este vídeo?")) e.preventDefault(); }}><input type="hidden" name="id" value={j.id} /><Button name="intent" value="descartar" disabled={busy}>Excluir</Button></Form>
            </div>
          )}

          {j.status === "pronto" && (
            <>
              <div className="flex flex-wrap gap-2">
                {j.video && <a href={j.video} download className="inline-flex min-h-10 items-center rounded-full bg-gradient-brand px-4 text-xs font-bold">Baixar MP4</a>}
                {j.ig_status === "publicado" ? (
                  <span className="inline-flex min-h-10 items-center gap-2 border rounded-full border-brand px-4 text-xs font-bold text-brand dark:text-glow">
                    Publicado no Instagram{j.ig_published_at ? ` · ${when(j.ig_published_at)}` : ""}
                    {j.ig_permalink && <a href={j.ig_permalink} target="_blank" rel="noreferrer" className="underline">ver</a>}
                  </span>
                ) : j.ig_status === "enviando" ? (
                  <span className="inline-flex min-h-10 animate-pulse items-center border rounded-full border-line px-4 text-xs font-bold text-ink">Enviando ao Instagram… (até 6 min)</span>
                ) : (
                  <Form method="post" onSubmit={(e) => { if (!confirm(`Publicar este vídeo AGORA como Reels no Instagram do ${MARCA.site} (valendo, fora do modo de teste)?`)) e.preventDefault(); }}>
                    <input type="hidden" name="id" value={j.id} /><Button tone="primary" name="intent" value="publicar_reel" disabled={busy}>Publicar no Instagram (Reels)</Button>
                  </Form>
                )}
                {j.cover && <a href={j.cover} download className="inline-flex min-h-10 items-center border rounded-full border-line px-4 text-xs font-bold text-ink hover:border-brand">Baixar capa</a>}
                <Form method="post">
                  <input type="hidden" name="id" value={j.id} /><Button name="intent" value="reabrir" disabled={busy}>Editar e refazer (não gera ainda)</Button>
                </Form>
                <Form method="post" onSubmit={(e) => { if (!confirm("Excluir este vídeo? O MP4 e a capa são apagados e não dá para desfazer.")) e.preventDefault(); }}>
                  <input type="hidden" name="id" value={j.id} /><Button name="intent" value="descartar" disabled={busy}>Excluir vídeo</Button>
                </Form>
              </div>
              {j.ig_status === "falhou" && j.ig_error && <Notice tone="warn">Instagram: {j.ig_error}</Notice>}
              {j.captions && (
                <div className="flex flex-col gap-3">
                  <Copiavel titulo="Legenda do Instagram (Reels)" texto={j.captions.instagram} />
                  <Copiavel titulo="YouTube: título" texto={j.captions.youtube.title} />
                  <Copiavel titulo="YouTube: descrição" texto={j.captions.youtube.description} />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

/** Memória das reivindicações do YouTube (docs/plano-reivindicacoes.md, passo 4): vídeos e canais que bloqueiam. */
function Bloqueios({ lista, busy }: { lista: Bloqueio[]; busy: boolean }) {
  const tipo = { imagem: "imagem", som: "som", tudo: "imagem e som" } as const;
  return (
    <details className="mt-2 border rounded-xl border-line p-3" open={lista.length > 0}>
      <summary className="cursor-pointer text-xs font-bold text-brand dark:text-glow">Vídeos e canais bloqueados no YouTube ({lista.length})</summary>
      <p className="mt-2 text-xs text-ink-soft">
        Vêm das reivindicações dos vídeos longos. Na montagem, um vídeo ou canal que bloqueia a imagem é trocado por outro achado na busca do YouTube; o que bloqueia
        só o som entra sem som. Com 2 vídeos do mesmo anime bloqueados, a montagem para e pede para trocar o anime.
      </p>
      {lista.length > 0 && (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {lista.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm text-ink">
              <span className="min-w-0 flex-1 break-words">
                {b.youtubeId ? (
                  <a href={`https://youtu.be/${b.youtubeId}`} target="_blank" rel="noreferrer" className="font-semibold text-brand underline dark:text-glow">Vídeo {b.youtubeId} ↗</a>
                ) : (
                  <strong>Canal {b.canal}</strong>
                )}
                {b.youtubeId && b.canal ? <span className="text-ink-soft"> · canal {b.canal}</span> : null}
                <span className="text-ink-soft"> · bloqueia {tipo[b.bloqueia]}</span>
                {b.motivo && <span className="block text-xs text-ink-soft">{b.motivo}</span>}
              </span>
              <Form method="post">
                <input type="hidden" name="id" value={b.id} />
                <button name="intent" value="bloq_tirar" disabled={busy} className="min-h-11 px-2 text-xs font-semibold text-ink-soft underline hover:text-brand">tirar</button>
              </Form>
            </li>
          ))}
        </ul>
      )}
      <Form method="post" className="mt-3 flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-bold text-ink-soft">
          Evitar todos os vídeos de um canal
          <input name="canal" maxLength={120} placeholder="Ex.: Aniplex" className={cx(inputCls, "min-h-11 font-normal")} />
        </label>
        <Button name="intent" value="bloq_canal" disabled={busy} className="min-h-11">Adicionar canal</Button>
      </Form>
    </details>
  );
}

export default function AdminVideos({ loaderData: d }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  // Enquanto algo está sendo gerado ou enviado ao Instagram, a tela se atualiza sozinha a cada 8 s.
  const revalidador = useRevalidator();
  const ativo = !d.semBanco && (d.jobs.some((j) => j.ig_status === "enviando" || j.status === "gerando" || j.status === "aprovado" || (j.status === "falhou" && /tentando de novo/.test(j.error ?? "")) || j.progress === "roteiro" || j.progress === "voz" || j.progress === "trailer" || j.images.some((x) => /\.(mp4|webm)$/i.test(x.src) && x.duracao != null && !x.trechos)));
  useEffect(() => {
    if (!ativo) return;
    const t = setInterval(() => revalidador.revalidate(), 4000);
    return () => clearInterval(t);
  }, [ativo]); // eslint-disable-line react-hooks/exhaustive-deps
  if (d.semBanco) return <><PageTitle>Vídeos</PageTitle><Notice tone="warn">Precisa do banco de dados.</Notice></>;
  const { cfg } = d;
  const estado = !cfg.enabled ? "DESLIGADO" : d.resumo.aguardando ? "AGUARDANDO VOCÊ" : "LIGADO";
  const pct = Math.round((d.resumo.creditos / cfg.creditsMonth) * 100);
  const msg = d.msg ? MSG[d.msg] : null;
  return (
    <div className="flex flex-col gap-5">
      <PageTitle aside={<Selo tom={estado === "AGUARDANDO VOCÊ" ? "aviso" : estado === "LIGADO" ? "ok" : "neutro"}>{estado}</Selo>}>Vídeos</PageTitle>
      {msg && <Notice>{msg}</Notice>}
      {d.aviso && <Notice tone="warn">{decodeURIComponent(d.aviso)}</Notice>}
      {d.erro && <Notice tone="warn">{decodeURIComponent(d.erro)}</Notice>}
      {!d.chaveVoz && <Notice tone="warn">Falta cadastrar ELEVENLABS_API_KEY nas variáveis de ambiente do Coolify: sem ela o servidor não consegue gerar a voz.</Notice>}

      <nav aria-label="Menus de Vídeos" className="mb-4 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 text-[0.9rem] font-semibold [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ABAS.map((a) => (
          <Link key={a.id} to={a.id === "fila" ? "/admin/videos" : `/admin/videos?aba=${a.id}`} aria-current={d.aba === a.id ? "page" : undefined} className={`inline-flex h-10 shrink-0 items-center rounded-full px-4 whitespace-nowrap ${corOpcao(d.aba === a.id)}`}>
            {a.rotulo}
            {a.id === "publicados" ? ` (${d.publicados.total})` : ""}
          </Link>
        ))}
        <Link to="/admin/videos/youtube" className={`inline-flex h-10 shrink-0 items-center rounded-full px-4 ${corOpcao(false)}`}>YouTube</Link>
      </nav>

      {d.aba === "fila" && (
        <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
        <Stat label="Prontos este mês" value={d.resumo.prontos} />
        <Stat label="Créditos usados" value={`${d.resumo.creditos.toLocaleString("pt-BR")}/${cfg.creditsMonth.toLocaleString("pt-BR")}`} tone={pct >= 80 ? "warn" : undefined} />
        <Stat label="Aguardando aprovação" value={d.resumo.aguardando} />
      </div>

      <div className="mt-4 flex flex-col gap-4">
        {d.jobs.length === 0 ? (
          <Card title="Vídeos"><p className="text-sm text-ink-soft">Nenhum vídeo ainda. O próximo é escolhido sozinho depois das {cfg.hour}h (se estiver ligado), ou abra uma matéria publicada em Posts e clique em “Fazer vídeo desta matéria”.</p></Card>
        ) : (
          d.jobs.map((j) => <CartaoJob key={j.id} j={j} cfg={cfg} busy={busy} dicionario={juntarDicionario(d.pronunciaDono)} previa={d.previas[j.id] ?? null} />)
        )}
      </div>

        </>
      )}

      {d.aba === "publicados" && (
      <details className="mt-2 border rounded-xl border-line p-3" open>
        <summary className="cursor-pointer text-xs font-bold text-ink-soft">Já publicados ({d.publicados.total}) — para baixar ou postar em outro lugar</summary>
        <Form method="get" className="mt-3 flex flex-wrap items-center gap-2">
          <input type="hidden" name="aba" value="publicados" />
          <input name="q" defaultValue={d.busca} placeholder="Buscar pelo título da matéria" className={`${inputCls} max-w-[320px]`} />
          <Button>Buscar</Button>
          {d.busca && <a href="/admin/videos?aba=publicados" className="font-semibold text-xs text-ink-soft underline">limpar</a>}
        </Form>
        <ul className="mt-3 flex flex-col gap-1">
          {d.publicados.itens.length === 0 && <li className="text-xs text-ink-soft">{d.busca ? "Nenhum vídeo publicado com esse título." : "Nenhum vídeo publicado ainda."}</li>}
          {d.publicados.itens.map((j) => (
            <li key={j.id}>
              <details className="border rounded-xl border-line">
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-2 py-1.5 text-xs text-ink-soft">
                  <span className="font-semibold">{(j.section ?? "").toUpperCase()}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-soft">{j.title}</span>
                  <span className="font-semibold">{j.ig_published_at ? when(j.ig_published_at) : ""}</span>
                </summary>
                <div className="flex flex-col gap-3 border-t border-line p-2">
                  <div className="flex flex-wrap gap-2">
                    {j.video && <a href={j.video} download className="inline-flex min-h-9 items-center rounded-full bg-gradient-brand px-3 text-xs font-bold">Baixar MP4</a>}
                    {j.cover && <a href={j.cover} download className="inline-flex min-h-9 items-center border rounded-full border-line px-3 text-xs font-bold text-ink hover:border-brand">Baixar capa</a>}
                    {j.ig_permalink && <a href={j.ig_permalink} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center border rounded-full border-line px-3 text-xs font-bold text-ink hover:border-brand">Ver no Instagram</a>}
                    <Form method="post" onSubmit={(e) => { if (!confirm("Editar e refazer? O registro de publicação deste vídeo é limpo e ele volta para a lista principal.")) e.preventDefault(); }}>
                      <input type="hidden" name="id" value={j.id} /><Button name="intent" value="reabrir" disabled={busy}>Editar e refazer</Button>
                    </Form>
                  </div>
                  {j.captions && (
                    <div className="flex flex-col gap-3">
                      <Copiavel titulo="YouTube: título" texto={j.captions.youtube.title} />
                      <Copiavel titulo="YouTube: descrição" texto={j.captions.youtube.description} />
                    </div>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
        {d.publicados.total > d.publicados.itens.length && <p className="mt-2 text-xs text-ink-soft">Mostrando os {d.publicados.itens.length} mais recentes de {d.publicados.total}. Use a busca para achar os outros.</p>}
      </details>
      )}

      {d.aba === "pronuncia" && <CartaoPronuncia dono={d.pronunciaDono} base={MARCA.video.pronunciaBase} nova={d.nova} busy={busy} aberto />}

      {d.aba === "config" && (
      <details className="mt-2 border rounded-xl border-line p-3" open>
        <summary className="cursor-pointer text-xs font-bold text-brand dark:text-glow">Configuração</summary>
        <Form method="post" className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="intent" value="salvar_config" />
          <label className="flex items-center gap-3 text-ink"><input type="checkbox" name="enabled" defaultChecked={cfg.enabled} className="h-5 w-5 accent-[var(--color-brand)]" />Ligado (escolhe 1 matéria por dia e prepara o roteiro)</label>
          <label className="flex items-center gap-3 text-ink"><input type="checkbox" name="efeitos" defaultChecked={cfg.efeitos} className="h-5 w-5 accent-[var(--color-brand)]" />Efeitos sonoros nos cartões (ding e impacto)</label>
          <label className="flex flex-wrap items-center gap-3 text-ink">Volume da música de fundo
            <select name="musica" defaultValue={cfg.musica} className="min-h-9 border rounded-xl border-line bg-surface px-2 text-xs text-ink">
              {(Object.entries(VIDEO.musica) as [string, { rotulo: string }][]).map(([k, m]) => <option key={k} value={k}>{m.rotulo}</option>)}
            </select>
            <span className="text-xs text-ink-soft">vale para os próximos vídeos; a música abaixa sozinha quando a voz fala</span>
          </label>
          <fieldset className="flex flex-col gap-2 border rounded-xl border-line p-3">
            <legend className="px-1 font-semibold text-xs text-ink-soft">Séries</legend>
            <label className="flex items-center gap-3 text-ink"><input type="checkbox" name="formato_top5" defaultChecked={cfg.formatos.top5} className="h-5 w-5 accent-[var(--color-brand)]" />Listas com 5 itens viram “Top 5”</label>
          </fieldset>
          <label className="flex items-center gap-3 text-ink"><input type="checkbox" name="autoApprove" defaultChecked={cfg.autoApprove} className="h-5 w-5 accent-[var(--color-brand)]" />Aprovar sozinho (sem você ler o roteiro — não recomendado)</label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Vídeos por dia (0–3)"><input name="perDay" type="number" min={0} max={3} defaultValue={cfg.perDay} className={inputCls} /></Field>
            <Field label="Escolhe depois das (h)"><input name="hour" type="number" min={0} max={23} defaultValue={cfg.hour} className={inputCls} /></Field>
            <Field label="Velocidade da voz"><input name="speed" type="number" step="0.01" min={0.85} max={1.1} defaultValue={cfg.speed} className={inputCls} /></Field>
            <Field label="Energia da voz">
              <select name="energia" defaultValue={cfg.energia} className={inputCls}>
                {(Object.keys(ENERGIA_VOZ) as (keyof typeof ENERGIA_VOZ)[]).map((k) => <option key={k} value={k}>{ENERGIA_VOZ[k].rotulo}</option>)}
              </select>
            </Field>
            <Field label="Cota mensal (créditos)"><input name="creditsMonth" type="number" min={1000} defaultValue={cfg.creditsMonth} className={inputCls} /></Field>
          </div>
          <Field label="Modelo da voz">
            <select name="model" defaultValue={cfg.model} className={inputCls}>
              <option value="eleven_multilingual_v2">eleven_multilingual_v2 (melhor em português, 1 crédito por caractere)</option>
              <option value="eleven_flash_v2_5">eleven_flash_v2_5 (mais barato, 0,5 crédito por caractere)</option>
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Estilo do vídeo do YouTube">
              <select name="estiloYoutube" defaultValue={cfg.estiloYoutube} className={inputCls}>
                <option value="classico">Clássico (música de fundo, animado)</option>
                <option value="tv">Programa de TV (som do trailer sob a voz, sem música)</option>
              </select>
            </Field>
            <Field label="Som do trailer sob a voz">
              <select name="trailerSobVoz" defaultValue={String(cfg.trailerSobVoz)} className={inputCls}>
                <option value="-22">Mais baixo</option>
                <option value="-18">Normal (recomendado)</option>
                <option value="-14">Mais alto</option>
              </select>
            </Field>
            <Field label="Som dos trailers por padrão">
              <select name="somTrailerPadrao" defaultValue={cfg.somTrailerPadrao} className={inputCls}>
                <option value="sem">Sem som, com a nossa música (recomendado)</option>
                <option value="com">Com o som do trailer</option>
              </select>
            </Field>
          </div>
          <p className="-mt-2 text-[11px] text-ink-soft">Vale só para o vídeo longo do YouTube. O estilo vale para os roteiros novos (um rascunho já escrito mantém o estilo dele). “Som do trailer” só no estilo TV: o volume da música acima vale para os vídeos curtos. A música dos trailers costuma gerar reivindicação de direitos autorais no YouTube; sem som, entra a nossa trilha, e dá para ligar o som item a item.</p>
          <LocutorYoutube atual={cfg.voiceYoutube} vozes={d.vozes} />
          <p className="text-xs font-bold text-ink-soft">Voz por editoria (o código da voz, “voice_id”, copiado da ElevenLabs)</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Voz padrão (usada onde não houver uma da editoria)"><input name="voiceDefault" defaultValue={cfg.voiceDefault} maxLength={40} className={inputCls} /></Field>
            {SECOES_VOZ.map((s) => (
              <Field key={s.id} label={`Voz de ${s.rotulo}`}><input name={`voz_${s.id}`} defaultValue={cfg.voices[s.id] ?? ""} maxLength={40} className={inputCls} /></Field>
            ))}
          </div>
          <div><Button tone="primary" disabled={busy}>Salvar</Button></div>
          <p className="text-xs text-ink-soft">O vídeo é montado aqui no próprio servidor (leva alguns minutos; a chave da ElevenLabs fica em ELEVENLABS_API_KEY no Coolify).</p>
        </Form>
      </details>
      )}
      {d.aba === "config" && <Bloqueios lista={d.bloqueios} busy={busy} />}
      {d.aba === "config" && d.semana && <PreviaSemana s={d.semana} />}
      {d.aba === "config" && <p className="mt-2 text-xs text-ink-soft">Os vídeos longos do YouTube (Resumo da semana e Lista) ficam na aba <Link to="/admin/videos/youtube" className="text-brand dark:text-glow underline">YouTube</Link>.</p>}
    </div>
  );
}
