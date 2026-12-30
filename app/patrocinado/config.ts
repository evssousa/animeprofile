// Matérias patrocinadas: o que muda em cada site (ESPECÍFICO DO SITE). Plano: docs/patrocinado.md.
import type { Duracao, Motivo, Pacote } from "./tipos";

export const PREFIXO = "anp"; // external_reference no Mercado Pago: anp-<id> (cada site só processa os seus)
export const MARCA_FATURA = "ANIMEPROFILE"; // statement_descriptor: até 13 caracteres, maiúsculas, sem acento/espaço
export const REDE = "REDE KEST"; // nome de reserva da conta do Mercado Pago (os 4 sites)
export const SITE_NOME = "Anime Profile";
export const SECAO_DESTINO = "artigos"; // padrão quando o cliente não escolhe

/** Editorias que o cliente pode escolher (quiz, notas e rankings nunca: patrocínio não compra lugar em lista). */
export const EDITORIAS: { slug: string; nome: string; dica: string }[] = [
  { slug: "noticias", nome: "Notícias", dica: "Anúncio, estreia, lançamento, evento ou novidade de um produto." },
  { slug: "artigos", nome: "Artigos", dica: "Texto mais longo: apresentação, bastidores, guia, história ou opinião." },
];
/** Só o animeprofile: a Vitrine não é vendida por enquanto (docs/plano-anuncie.md). */
export const PACOTES_A_VENDA: Pacote[] = ["pequena", "maior"];
export const CATEGORIA_SLUG = "publicidade";
export const ORIGEM_POST = "publi"; // posts.origin VARCHAR(10)
export const TIPO_DO_POST: Record<string, "news" | "article"> = { noticias: "news", artigos: "article" };
export const TAG = "Publicidade";
export const AUTOR = "Publicidade";
export const TEMA_SITE = "anime, mangá, cultura pop japonesa ou algo ligado a quem acompanha";

export const PRAZO_LINK_DIAS = 7;
export const PRAZO_PAGAMENTO_DIAS = 7;
export const RESPOSTA_DIAS_UTEIS = 2;
export const MAX_IMAGEM_BYTES = 5 * 1024 * 1024;
export const MAX_ENVIO_BYTES = 22 * 1024 * 1024;

export const ROTA_PEDIDO = "/pedido-patrocinado";
export const ROTA_TERMOS = "/anuncie#como-funciona"; // termos ficam no /anuncie (o antigo /conteudo-patrocinado redireciona)
export const ROTA_AVISO = "/api/patrocinado/mp";

export const FRASE_FATURA = `A cobrança pode aparecer na fatura do cartão como ${MARCA_FATURA} ou ${REDE}. No Pix, o recebedor aparece como o titular da conta do Mercado Pago.`;

export const PACOTES: Record<
  Pacote,
  { nome: string; centavos: number; minPalavras: number; maxPalavras: number; minImagens: number; maxImagens: number; maxLinks: number }
> = {
  pequena: { nome: "Matéria pequena", centavos: 1990, minPalavras: 150, maxPalavras: 600, minImagens: 1, maxImagens: 2, maxLinks: 1 },
  maior: { nome: "Matéria maior", centavos: 3990, minPalavras: 300, maxPalavras: 3000, minImagens: 1, maxImagens: 6, maxLinks: 3 },
  // Vitrine do jogo: ficha + botão da loja + trailer. Os 2 links são além do link da loja (que fica só no botão).
  vitrine: { nome: "Vitrine do jogo", centavos: 2990, minPalavras: 150, maxPalavras: 600, minImagens: 1, maxImagens: 5, maxLinks: 2 },
};

/** Mostra o aviso "preço de lançamento" no /anuncie. Desligar quando os valores subirem (e revisar modelos.ts). */
export const PRECO_LANCAMENTO = true;

export const SECAO_VITRINE = "vitrine"; // só o pacote "vitrine" vai para cá, e ele só vai para cá
export const ROTA_INICIO = "/anuncie/pedir";
export const CAPA_MIN_DESTAQUE = 1200; // largura mínima da capa para o destaque principal da home

/** Os 4 primeiros são obrigatórios (o núcleo usa estes nomes); o site pode acrescentar os dele. */
export type ExtraCodigo = "home_principal" | "home_log" | "lateral" | "botao" | "capa_lista" | "leia_tambem";

export interface ExtraConfig {
  nome: string;
  curto: string;
  descricao: string;
  opcoes: Record<string, { rotulo: string; horas: number | null; centavos: number }>;
  /** Anunciantes ao mesmo tempo (null = sem limite). */
  capacidade: number | null;
  /** Folga mínima entre o fim de um e o começo do próximo. */
  intervaloHoras: number;
  soNaoVitrine?: boolean;
  /** Largura mínima da capa (px) para este extra. */
  capaMin?: number;
}

// A ordem das chaves é a ordem de reserva (home_principal antes de home_log). Onde cada um aparece: docs/plano-extras-patrocinado.md.
export const EXTRAS: Record<ExtraCodigo, ExtraConfig> = {
  home_principal: {
    nome: "Destaque do dia",
    curto: "Destaque",
    descricao: "Sua matéria no cartão grande do topo da home.",
    opcoes: {
      "24h": { rotulo: "24 h", horas: 24, centavos: 1290 },
      "48h": { rotulo: "48 h", horas: 48, centavos: 1990 },
      "72h": { rotulo: "72 h", horas: 72, centavos: 2690 },
    },
    capacidade: 1,
    intervaloHoras: 24,
    capaMin: CAPA_MIN_DESTAQUE,
  },
  home_log: {
    nome: "Card na home",
    curto: "Card",
    descricao: "Um cartão entre as notícias ou os artigos da home.",
    opcoes: {
      "24h": { rotulo: "24 h", horas: 24, centavos: 490 },
      "3d": { rotulo: "3 dias", horas: 72, centavos: 1190 },
      "7d": { rotulo: "7 dias", horas: 168, centavos: 2290 },
    },
    capacidade: 1,
    intervaloHoras: 0,
  },
  capa_lista: {
    nome: "Matéria de capa",
    curto: "Capa",
    descricao: "O cartão grande do topo da Central de notícias (página 1).",
    opcoes: {
      "24h": { rotulo: "24 h", horas: 24, centavos: 990 },
      "48h": { rotulo: "48 h", horas: 48, centavos: 1590 },
      "72h": { rotulo: "72 h", horas: 72, centavos: 2190 },
    },
    capacidade: 1,
    intervaloHoras: 24,
    capaMin: CAPA_MIN_DESTAQUE,
  },
  lateral: {
    nome: "Destaque na lateral",
    curto: "Lateral",
    descricao: "Cartão no topo da lateral das matérias e da Central de notícias.",
    opcoes: {
      "7d": { rotulo: "7 dias", horas: 168, centavos: 790 },
      "15d": { rotulo: "15 dias", horas: 360, centavos: 1290 },
      "30d": { rotulo: "30 dias", horas: 720, centavos: 1990 },
    },
    capacidade: 3,
    intervaloHoras: 0,
  },
  leia_tambem: {
    nome: "No “Leia também”",
    curto: "Leia também",
    descricao: "Um cartão no “Leia também”, no fim das matérias do site.",
    opcoes: {
      "7d": { rotulo: "7 dias", horas: 168, centavos: 590 },
      "15d": { rotulo: "15 dias", horas: 360, centavos: 990 },
      "30d": { rotulo: "30 dias", horas: 720, centavos: 1490 },
    },
    capacidade: 3,
    intervaloHoras: 0,
  },
  botao: {
    nome: "Botão de ação",
    curto: "Botão",
    descricao: "Botão grande no fim da sua matéria, levando ao seu link.",
    opcoes: { sempre: { rotulo: "Enquanto estiver no ar", horas: null, centavos: 490 } },
    capacidade: null,
    intervaloHoras: 0,
    soNaoVitrine: true,
  },
};

/** Limites do autoatendimento (/anuncie/pedir). */
export const AUTO = { porIpHora: 3, porIpDia: 6, reenviosPorEmailDia: 2, globalDia: 40, minSegundos: 4, maxIdadeHoras: 24, horasParaAbrir: 48 };

export const PLATAFORMAS_VITRINE: { id: string; rotulo: string; postPlataforma?: string }[] = [
  { id: "pc", rotulo: "PC", postPlataforma: "pc" },
  { id: "playstation", rotulo: "PlayStation", postPlataforma: "playstation" },
  { id: "xbox", rotulo: "Xbox", postPlataforma: "xbox" },
  { id: "switch", rotulo: "Switch", postPlataforma: "switch" },
  { id: "celular", rotulo: "Celular", postPlataforma: "mobile" },
  { id: "navegador", rotulo: "Navegador" },
  { id: "roblox", rotulo: "Roblox" },
];

export const DURACOES: Record<Duracao, { nome: string; extraCentavos: number; meses: number | null }> = {
  "6m": { nome: "6 meses", extraCentavos: 0, meses: 6 },
  "12m": { nome: "12 meses", extraCentavos: 990, meses: 12 },
  perm: { nome: "Permanente", extraCentavos: 1990, meses: null },
};

export const MOTIVOS_AJUSTE: Motivo[] = [
  { code: "tamanho", text: "O texto passou do limite de palavras do pacote escolhido." },
  { code: "curto", text: "O texto está curto demais para o pacote." },
  { code: "links", text: "Há mais links do que o pacote permite." },
  { code: "imagem", text: "A imagem está com baixa qualidade ou sem relação com o texto." },
  { code: "direitos", text: "Precisamos que as imagens sejam suas ou de uso liberado (informe o crédito)." },
  { code: "promessa", text: "O texto faz promessas que não podemos publicar (resultado garantido, ganho fácil, \"o melhor do mundo\")." },
  { code: "portugues", text: "O texto precisa de revisão de português." },
  { code: "link_quebrado", text: "Um dos links não abre ou não é seguro (https)." },
  { code: "tema", text: `O texto precisa falar de ${TEMA_SITE}.` },
  { code: "titulo", text: "O título precisa descrever o conteúdo, sem caixa alta ou exagero." },
  { code: "spoiler", text: "O texto tem spoiler sem aviso. Avise antes do trecho ou tire." },
];

export const MOTIVOS_RECUSA: Motivo[] = [
  { code: "apostas", text: "Apostas, cassino ou jogos de azar." },
  { code: "cripto", text: "Criptomoedas ou investimentos com promessa de ganho." },
  { code: "remedios", text: "Remédios, suplementos ou tratamentos de saúde." },
  { code: "adulto", text: "Conteúdo adulto." },
  { code: "noticias", text: "Divulgação de outro site de notícias de anime." },
  { code: "copiado", text: "Texto já publicado em outro lugar." },
  { code: "ilegal", text: "Produto ilegal, pirataria ou suspeita de golpe." },
  { code: "review", text: "Pedido de nota, ranking, Top 10, quiz ou lugar em lista (não vendemos isso)." },
  { code: "pirataria", text: "Site ou app não oficial de anime ou mangá (pirataria)." },
  { code: "publico", text: "Produto impróprio para o público jovem do site (bebida alcoólica, tabaco, vape, conteúdo +18)." },
  { code: "fora", text: "Assunto fora do que o site cobre." },
];

/** "Outro": motivo que o dono escreve na hora. Fica na mesma lista do pedido, como "outro:<texto>". */
export const MOTIVO_OUTRO = "outro";
export const MAX_MOTIVO_OUTRO = 500;
export const motivoOutro = (texto: string) => {
  const t = texto.replace(/\s+/g, " ").trim().slice(0, MAX_MOTIVO_OUTRO);
  return t ? `${MOTIVO_OUTRO}:${t}` : null;
};

/** Os motivos do pedido como o cliente lê (e-mail, página do pedido e texto pronto). */
export const textosDosMotivos = (codigos: string[]): string[] =>
  codigos.flatMap((c) => {
    if (c.startsWith(`${MOTIVO_OUTRO}:`)) return [c.slice(MOTIVO_OUTRO.length + 1)];
    const m = [...MOTIVOS_AJUSTE, ...MOTIVOS_RECUSA].find((x) => x.code === c);
    return m ? [m.text] : [];
  });

/** Termos sem acento, comparados com o texto normalizado como palavra inteira (prefixo quando termina em "*"). */
export const LISTA_RECUSA = [
  "bet", "bets", "aposta", "apostas", "cassino", "casino", "roleta", "slot", "slots", "tigrinho", "blaze",
  "cripto*", "bitcoin", "token", "airdrop", "renda extra", "lucro garantido",
  "remedio*", "emagrec*", "suplemento*", "viagra", "adulto", "+18", "onlyfans", "apk modificado", "crack", "desbloqueado",
  "hentai", "nsfw", "porn*", "nude*", "nft*", "vape", "cigarro*", "bebida alcoolica", "cerveja", "vodka",
  "anime gratis", "animes gratis", "assistir anime online", "manga online", "mangas online", "scan", "scans", "torrent", "iptv", "apk mod*",
];

export const ENCURTADORES = ["bit.ly", "tinyurl.com", "cutt.ly", "encurtador.com.br", "t.co", "is.gd", "rebrand.ly"];
