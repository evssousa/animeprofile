// Página /conquistas: as trilhas (medalhas do mesmo assunto, em degraus), o texto de como ganhar e as datas dos emblemas.
// Sem banco. docs/plano-conquistas.md.
import type { Rarity } from "~/lib/stickers";
import type { Janela } from "./eventos";

export type Acao = { rotulo: string; to: string };
type Trilha = { id: string; titulo: string; tipos: string[]; um: string; muitos: string; acao: Acao };

const n = (v: number) => v.toLocaleString("pt-BR");

/** Na ordem da página. Tipo que não está em nenhuma vai para "Avulsas". */
export const TRILHAS: Trilha[] = [
  { id: "noticias", titulo: "Notícias", tipos: ["posts_read"], um: "notícia lida", muitos: "notícias lidas", acao: { rotulo: "Ler notícias", to: "/noticias" } },
  { id: "figurinhas", titulo: "Figurinhas", tipos: ["stickers_collected"], um: "figurinha diferente", muitos: "figurinhas diferentes", acao: { rotulo: "Abrir um pacote", to: "/figurinhas" } },
  { id: "estrelas", titulo: "Estrelas", tipos: ["sticker_evolution", "stickers_3_stars", "stickers_5_stars"], um: "figurinha evoluída", muitos: "figurinhas evoluídas", acao: { rotulo: "Evoluir figurinhas", to: "/figurinhas" } },
  { id: "nivel", titulo: "Nível", tipos: ["level_reached"], um: "", muitos: "", acao: { rotulo: "Ver as missões", to: "/missoes" } },
  { id: "comentarios", titulo: "Comentários", tipos: ["comments_made"], um: "comentário", muitos: "comentários", acao: { rotulo: "Comentar numa notícia", to: "/noticias" } },
  { id: "checkin", titulo: "Check-in", tipos: ["streak_days"], um: "dia na maior sequência", muitos: "dias na maior sequência", acao: { rotulo: "Fazer o check-in", to: "/check-in" } },
  { id: "seguidores", titulo: "Seguidores", tipos: ["followers_count"], um: "seguidor", muitos: "seguidores", acao: { rotulo: "Conhecer pessoas", to: "/#pessoas" } },
  { id: "blog", titulo: "Blog", tipos: ["blog_posts_published"], um: "post publicado", muitos: "posts publicados", acao: { rotulo: "Escrever no blog", to: "/blog/editor" } },
  { id: "curtidas", titulo: "Curtidas", tipos: ["likes_given"], um: "curtida dada", muitos: "curtidas dadas", acao: { rotulo: "Curtir comentários", to: "/noticias" } },
  { id: "favoritos", titulo: "Favoritos", tipos: ["animes_favorited"], um: "anime", muitos: "animes", acao: { rotulo: "Escolher animes", to: "/animes" } },
  { id: "decoracao", titulo: "Decoração", tipos: ["room_items_placed"], um: "item no quarto", muitos: "itens no quarto", acao: { rotulo: "Decorar o quarto", to: "/quarto/decorar" } },
  { id: "fama", titulo: "Fama do quarto", tipos: ["room_likes_received"], um: "curtida", muitos: "curtidas", acao: { rotulo: "Visitar quartos", to: "/quartos" } },
];

/** O caminho das avulsas; sem linha aqui, a conquista não tem botão. */
export const ACAO_AVULSA: Record<string, Acao> = {
  profile_updated: { rotulo: "Editar o perfil", to: "/configuracoes" },
  community_presence: { rotulo: "Comentar numa notícia", to: "/noticias" },
  collection_power: { rotulo: "Ver as figurinhas", to: "/figurinhas" },
};

/** A medalha é "a": Rara, Épica, Lendária. */
export const RARIDADE_MEDALHA: Record<Rarity, string> = { comum: "Comum", raro: "Rara", epico: "Épica", lendario: "Lendária" };

/** Boas para quem está começando, na ordem. */
export const PRIMEIRAS = ["posts_read", "stickers_collected", "profile_updated"];

const COMO: Record<string, [um: string, muitos: (v: number) => string]> = {
  account_created: ["Crie a sua conta.", () => ""],
  profile_updated: ["Coloque foto e bio no seu perfil.", () => ""],
  posts_read: ["Leia a sua primeira notícia.", (v) => `Leia ${n(v)} notícias.`],
  stickers_collected: ["Colete a sua primeira figurinha.", (v) => `Colete ${n(v)} figurinhas diferentes.`],
  sticker_evolution: ["Evolua a sua primeira figurinha.", (v) => `Evolua ${n(v)} figurinhas.`],
  stickers_3_stars: ["Tenha uma figurinha com 3 estrelas.", (v) => `Tenha ${n(v)} figurinhas com 3 estrelas.`],
  stickers_5_stars: ["Tenha uma figurinha com 5 estrelas.", (v) => `Tenha ${n(v)} figurinhas com 5 estrelas.`],
  collection_power: ["", (v) => `Chegue a ${n(v)} de Poder da Coleção.`],
  level_reached: ["", (v) => `Alcance o nível ${n(v)}.`],
  comments_made: ["Faça o seu primeiro comentário.", (v) => `Faça ${n(v)} comentários.`],
  community_presence: ["Comente ou curta alguma coisa.", (v) => `Comente ou curta em ${n(v)} dias diferentes.`],
  streak_days: ["Faça o seu primeiro check-in.", (v) => `Faça check-in por ${n(v)} dias seguidos.`],
  followers_count: ["Tenha o seu primeiro seguidor.", (v) => `Tenha ${n(v)} seguidores.`],
  likes_given: ["Dê a sua primeira curtida.", (v) => `Dê ${n(v)} curtidas.`],
  animes_favorited: ["Favorite o seu primeiro anime.", (v) => `Favorite ${n(v)} animes.`],
  room_items_placed: ["Coloque um item no seu quarto.", (v) => `Coloque ${n(v)} itens no seu quarto.`],
  room_likes_received: ["Receba uma curtida no seu quarto.", (v) => `Receba ${n(v)} curtidas no seu quarto.`],
  blog_posts_published: ["Publique o seu primeiro post no Blog.", (v) => `Publique ${n(v)} posts no Blog.`],
};
/** O que fazer para ganhar; tipo sem texto aqui usa a descrição do catálogo. */
export const comoGanhar = (tipo: string, meta: number, descricao: string) => (meta === 1 ? COMO[tipo]?.[0] : COMO[tipo]?.[1](meta)) || descricao;

/** `pronta`: já cumpriu, e a rotina entrega na próxima passagem. */
export type EstadoMedalha = "tem" | "pronta" | "proxima" | "longe";
export type MedalhaVista = { id: string; nome: string; como: string; raridade: Rarity; icone: string | null; meta: number; valor: number; estado: EstadoMedalha; ganhaEm: string | null; /** Não dá mais para ganhar. */ reliquia: boolean; acao: Acao | null; tipo: string };
export type TrilhaVista = { id: string; titulo: string; resumo: string; medalhas: MedalhaVista[] };

/** Parte cumprida, de 0 a 1. */
export const parte = (m: Pick<MedalhaVista, "meta" | "valor" | "estado">) => (m.estado === "tem" || m.estado === "pronta" ? 1 : Math.max(0, Math.min(1, m.valor / m.meta)));
export const falta = (m: Pick<MedalhaVista, "meta" | "valor">) => (m.meta - m.valor === 1 ? "falta 1" : `faltam ${n(m.meta - m.valor)}`);

/** Quanto do traço entre a medalha anterior e esta está cheio, em %. */
export function traco(anterior: MedalhaVista, m: MedalhaVista): number {
  if (m.estado === "tem" || m.estado === "pronta") return 100;
  if (m.estado !== "proxima") return 0;
  // Mesma conta: do degrau anterior até este. Contas diferentes (estrelas): do zero.
  const base = anterior.tipo === m.tipo ? anterior.meta : 0;
  return Math.round(Math.max(0, Math.min(1, (m.valor - base) / (m.meta - base))) * 100);
}

/** Na trilha, só o primeiro degrau que falta é o próximo; os outros ficam apagados. Nas avulsas, todos os que faltam estão abertos. */
export function estados(ms: { tem: boolean; valor: number; meta: number }[], avulsas: boolean): EstadoMedalha[] {
  let achou = false;
  return ms.map((m) => {
    if (m.tem) return "tem";
    if (m.valor >= m.meta) return "pronta";
    if (avulsas || !achou) {
      achou = true;
      return "proxima";
    }
    return "longe";
  });
}

/** As três da faixa de cima: as mais adiantadas ou, para quem está começando, as mais fáceis. */
export function escolherPerto(todas: MedalhaVista[], comConta: boolean): { comeco: boolean; medalhas: MedalhaVista[] } {
  const abertas = todas.filter((m) => m.estado === "proxima" && m.acao);
  const adiantadas = abertas.filter((m) => parte(m) >= 0.3).sort((a, b) => parte(b) - parte(a) || a.meta - b.meta);
  if (comConta && adiantadas.length >= 3) return { comeco: false, medalhas: adiantadas.slice(0, 3) };
  const peso = (m: MedalhaVista) => (PRIMEIRAS.includes(m.tipo) && m.meta === 1 ? PRIMEIRAS.indexOf(m.tipo) : 9);
  return { comeco: true, medalhas: [...abertas].sort((a, b) => peso(a) - peso(b) || parte(b) - parte(a) || a.meta - b.meta).slice(0, 3) };
}

// ---- Emblemas de data ----
export type EmblemaVisto = { id: string; nome: string; como: string; imagem: string | null; data: string; quando: string; /** Dias até começar; 0 = valendo. */ em: number | null; tem: boolean; valor: number; meta: number; acao: Acao | null };

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const extenso = (dia: string) => `${Number(dia.slice(8)) === 1 ? "1º" : Number(dia.slice(8))} de ${MESES[Number(dia.slice(5, 7)) - 1]}`;
const curto = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;
const FAZER: Record<string, [um: string, muitos: string, acao: Acao]> = {
  check_in: ["Faça o check-in", "Faça # check-ins", { rotulo: "Fazer o check-in", to: "/check-in" }],
  post_read: ["Leia uma notícia", "Leia # notícias", { rotulo: "Ler notícias", to: "/noticias" }],
  follow: ["Siga uma pessoa", "Siga # pessoas", { rotulo: "Conhecer pessoas", to: "/#pessoas" }],
  comment: ["Comente numa notícia", "Faça # comentários nas notícias", { rotulo: "Comentar numa notícia", to: "/noticias" }],
  quiz: ["Termine um quiz", "Termine # quizzes diferentes", { rotulo: "Ver os quizzes", to: "/quiz" }],
  room_interact: ["Interaja com uma pessoa no Quarto Otaku", "Interaja com # pessoas no Quarto Otaku", { rotulo: "Visitar quartos", to: "/quartos" }],
  anime_favorite: ["Favorite um anime", "Favorite # animes", { rotulo: "Escolher animes", to: "/animes" }],
  sticker_pack: ["Abra um pacote de figurinhas", "Abra # pacotes de figurinhas", { rotulo: "Abrir um pacote", to: "/figurinhas" }],
};
export const acaoDoEvento = (atividade: string): Acao | null => FAZER[atividade]?.[2] ?? null;

export function textosDoEvento(j: Janela, hoje: string, atividade: string, meta: number): Pick<EmblemaVisto, "como" | "data" | "quando" | "em"> {
  const em = Math.max(0, Math.round((Date.parse(j.inicio) - Date.parse(hoje)) / 86_400_000));
  const umDia = j.inicio === j.fim;
  const f = FAZER[atividade];
  const oQue = f ? (meta === 1 ? f[0] : f[1].replace("#", n(meta))) : "Participe";
  return {
    como: `${oQue} ${umDia ? `em ${extenso(j.inicio)}` : `de ${extenso(j.inicio)} a ${extenso(j.fim)}`}.`,
    data: umDia ? curto(j.inicio) : `${curto(j.inicio)} a ${curto(j.fim)}`,
    quando: em === 0 ? (umDia ? "É hoje" : `Até ${curto(j.fim)}`) : em === 1 ? "Amanhã" : em <= 30 ? `Em ${em} dias` : umDia ? curto(j.inicio) : `${curto(j.inicio)} a ${curto(j.fim)}`,
    em,
  };
}
