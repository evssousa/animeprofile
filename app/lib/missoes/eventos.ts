// Tipos de evento das Missões (docs/plano-missoes.md). Puro: pode ir para o navegador.
// As missões ficam no banco (tabela `missions`); os tipos ficam aqui porque um tipo novo precisa de uma chamada a
// `registrarEvento` no ponto do código onde a ação acontece. REGRA PERMANENTE: recurso novo no site = tipo novo (ou
// missão nova de um tipo existente) + chamada a `registrarEvento`; o teste `missoes-chamadas` cobra isso.
import type { SistemaId } from "../sistemas";

/** soma: cada evento soma `qtd`; valor: o progresso é o valor atual lido do servidor (nível, sequência, perfil). */
export type ModoEvento = "soma" | "valor";
/** livre: toda chamada conta; ref_dia: 1 vez por ref por dia lógico; ref_sempre: 1 vez por ref para sempre. */
export type Repeticao = "livre" | "ref_dia" | "ref_sempre";

export type TipoEventoDef = {
  tipo: string;
  rotulo: string;
  /** Sistema dono do evento: fechado em /admin/sistemas = a missão some e o evento não conta. `null` = sempre no ar. */
  sistema: SistemaId | null;
  modo: ModoEvento;
  repeticao: Repeticao;
  /** Eventos contados por conta por dia lógico (0 = sem limite; "valor" ignora). */
  limiteDia: number;
  /** Chave de economy_config com os segundos mínimos do cronômetro (leitura). */
  cronometro?: string;
  /** Nome do ícone lucide (mapa em app/components/missoes/icones.ts). */
  icone: string;
};

export const EVENTOS = [
  { tipo: "check_in", rotulo: "Check-in do dia", sistema: "checkin", modo: "soma", repeticao: "livre", limiteDia: 1, icone: "CalendarCheck" },
  { tipo: "ler_materia", rotulo: "Ler uma matéria", sistema: null, modo: "soma", repeticao: "ref_dia", limiteDia: 20, cronometro: "missoes.leitura_min_seg", icone: "Newspaper" },
  { tipo: "fazer_quiz", rotulo: "Terminar um quiz", sistema: "quiz", modo: "soma", repeticao: "ref_dia", limiteDia: 10, icone: "Puzzle" },
  { tipo: "abrir_pacote", rotulo: "Abrir um pacote de figurinhas", sistema: "figurinhas", modo: "soma", repeticao: "livre", limiteDia: 50, icone: "Sparkles" },
  { tipo: "curtir_blog", rotulo: "Curtir um post do blog", sistema: "blog", modo: "soma", repeticao: "ref_sempre", limiteDia: 20, icone: "Heart" },
  { tipo: "publicar_blog", rotulo: "Publicar um post no blog", sistema: "blog", modo: "soma", repeticao: "ref_sempre", limiteDia: 3, icone: "PenLine" },
  { tipo: "completar_perfil", rotulo: "Completar o perfil", sistema: "perfil", modo: "valor", repeticao: "livre", limiteDia: 0, icone: "UserCheck" },
  { tipo: "fixar_figurinha", rotulo: "Fixar uma figurinha no perfil", sistema: "figurinhas", modo: "soma", repeticao: "ref_sempre", limiteDia: 1, icone: "Pin" },
  { tipo: "salvar_quarto", rotulo: "Salvar o quarto otaku", sistema: "quarto", modo: "soma", repeticao: "ref_sempre", limiteDia: 1, icone: "Sofa" },
  { tipo: "interagir_quarto", rotulo: "Interagir com alguém pelo boneco", sistema: "quarto", modo: "soma", repeticao: "ref_dia", limiteDia: 10, icone: "HeartHandshake" },
  { tipo: "subir_laco", rotulo: "Subir um laço de nível", sistema: "quarto", modo: "soma", repeticao: "ref_sempre", limiteDia: 5, icone: "HeartHandshake" },
  { tipo: "sequencia_laco", rotulo: "Dias seguidos com alguém no quarto", sistema: "quarto", modo: "valor", repeticao: "livre", limiteDia: 0, icone: "Flame" },
  { tipo: "fazer_amigo", rotulo: "Fazer um amigo (seguir um ao outro)", sistema: "amigos", modo: "soma", repeticao: "ref_sempre", limiteDia: 10, icone: "Users" },
  { tipo: "comprar_movel", rotulo: "Comprar um móvel diferente para o quarto", sistema: "quarto", modo: "soma", repeticao: "ref_sempre", limiteDia: 10, icone: "Sofa" },
  { tipo: "comprar_roupa", rotulo: "Comprar uma roupa diferente para o boneco", sistema: "quarto", modo: "soma", repeticao: "ref_sempre", limiteDia: 10, icone: "Shirt" },
  { tipo: "comprar_estilo", rotulo: "Comprar um piso, papel, clima ou tamanho de quarto", sistema: "quarto", modo: "soma", repeticao: "ref_sempre", limiteDia: 10, icone: "Palette" },
  { tipo: "comprar_epoca", rotulo: "Comprar um item de época do quarto", sistema: "quarto", modo: "soma", repeticao: "ref_sempre", limiteDia: 10, icone: "Sparkles" },
  { tipo: "nivel", rotulo: "Chegar a um nível", sistema: null, modo: "valor", repeticao: "livre", limiteDia: 0, icone: "TrendingUp" },
  { tipo: "sequencia", rotulo: "Sequência de check-in", sistema: "checkin", modo: "valor", repeticao: "livre", limiteDia: 0, icone: "Flame" },
  { tipo: "comentar", rotulo: "Comentar numa matéria", sistema: "comentarios", modo: "soma", repeticao: "ref_sempre", limiteDia: 10, icone: "MessageCircle" },
  { tipo: "publicar_feed", rotulo: "Publicar no Feed", sistema: "feed", modo: "soma", repeticao: "ref_sempre", limiteDia: 5, icone: "MessagesSquare" },
  { tipo: "responder_pergunta", rotulo: "Responder à pergunta do dia", sistema: "feed", modo: "soma", repeticao: "ref_sempre", limiteDia: 1, icone: "MessageCircleQuestion" },
  { tipo: "comprar_loja", rotulo: "Comprar na Loja", sistema: "loja", modo: "soma", repeticao: "ref_sempre", limiteDia: 5, icone: "ShoppingBag" },
  { tipo: "salvar_item", rotulo: "Salvar uma matéria ou post", sistema: "salvos", modo: "soma", repeticao: "ref_sempre", limiteDia: 10, icone: "Bookmark" },
  { tipo: "curtir_comentario", rotulo: "Curtir um comentário", sistema: "comentarios", modo: "soma", repeticao: "ref_sempre", limiteDia: 20, icone: "ThumbsUp" },
  { tipo: "seguir_autor", rotulo: "Seguir um autor do blog", sistema: "blog", modo: "soma", repeticao: "ref_sempre", limiteDia: 5, icone: "UserPlus" },
  { tipo: "equipar_item", rotulo: "Equipar um item", sistema: "loja", modo: "soma", repeticao: "ref_dia", limiteDia: 5, icone: "Shirt" },
] as const satisfies readonly TipoEventoDef[];

export type TipoEvento = (typeof EVENTOS)[number]["tipo"];
export const TIPOS_EVENTO = EVENTOS.map((e) => e.tipo) as TipoEvento[];

const POR_TIPO = new Map<string, TipoEventoDef>(EVENTOS.map((e): [string, TipoEventoDef] => [e.tipo, e]));
export const eventoPorTipo = (tipo: string) => POR_TIPO.get(tipo);
