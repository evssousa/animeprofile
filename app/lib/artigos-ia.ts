// Tipos de artigo evergreen do painel "Artigos com IA" (portado de animeprofile-old/src/lib/ai-news/article-kinds.ts).
// Serve à tela (rótulos, exemplo, se precisa de anime) e ao gerador (instruções e ângulos de título).
// O tipo "quiz" do antigo saiu: quizzes de verdade terão a tela própria (tela 6).
export const ARTICLE_KINDS = [
  "ordem",
  "nova-temporada",
  "parecidos",
  "onde-assistir",
  "temporada",
  "personagem",
  "curiosidades",
  "glossario",
  "cultura",
  "indicacoes",
  "lista",
  "guia",
  "produtos",
  "review",
] as const;
export type ArticleKind = (typeof ARTICLE_KINDS)[number];

export type ArticleKindInfo = {
  label: string;
  /** Exemplo de assunto para o campo do painel. */
  example: string;
  categorySlug: string;
  /** Precisa escolher um anime do catálogo. */
  needsAnime: boolean;
  /** Instruções específicas do formato (vão no prompt). A 1ª frase aparece no painel. */
  brief: string;
  /**
   * Ângulos de título: o robô sorteia um por artigo (e evita os títulos recentes do site), para os
   * artigos não saírem todos "Onde assistir X…", "Animes parecidos com X…". São ideias, não moldes.
   */
  titleAngles: string[];
};

/**
 * Estruturas de título sorteadas junto com o ângulo (ângulo × estrutura dá dezenas de combinações por
 * tipo). A IA adapta quando a estrutura não combina com o tema.
 */
export const TITLE_STRUCTURES = [
  "uma pergunta direta, do jeito que a pessoa digitaria no Google",
  "um número no começo (ex.: \"7 …\")",
  "palavra-chave, dois-pontos e uma promessa clara",
  "começando com \"Como\" ou \"Por que\"",
  "uma frase afirmativa curta e forte",
  "\"O que saber antes de…\" ou \"Tudo sobre…\"",
  "um contraste (X ou Y? / do começo ao fim / antes e depois)",
  "para um público específico (para quem…, para iniciantes, para fãs de…)",
  "um mito ou erro comum que o artigo desfaz",
  "um guia (\"guia\", \"passo a passo\", \"do jeito certo\")",
] as const;

export const ARTICLE_KIND_INFO: Record<ArticleKind, ArticleKindInfo> = {
  ordem: {
    label: "Ordem para assistir",
    example: "Monogatari",
    categorySlug: "onde-assistir",
    needsAnime: true,
    brief:
      "Guia da ordem certa para assistir a obra. Liste em ordem cronológica de lançamento E, se fizer sentido, a ordem da história, usando SÓ as obras de RELAÇÕES (prequel, sequência, filmes, OVAs) do contexto, com formato, ano e episódios. Diga o que é essencial e o que é opcional (side story, recap). Termine com onde assistir.",
    titleAngles: [
      "o problema do leitor (se perder entre temporadas e filmes) e a solução",
      "o guia para quem vai começar agora, sem pular nada importante",
      "o que é obrigatório e o que dá para pular",
      "a ordem de lançamento versus a ordem da história",
      "a maratona completa: quanto tempo leva e por onde começar",
      "onde entram os filmes e os OVAs",
      "o caminho mais rápido para chegar na temporada nova",
      "o erro mais comum de quem começa a obra",
      "a ordem ideal para quem nunca viu nada da obra",
      "a ordem para rever antes da continuação",
      "o mapa de toda a franquia, do começo ao fim",
    ],
  },
  "nova-temporada": {
    label: "Vai ter nova temporada?",
    example: "Frieren",
    categorySlug: "temporadas-e-lancamentos",
    needsAnime: true,
    brief:
      "Responde se a obra vai ter continuação. Diga logo no 1º parágrafo o que o contexto confirma (sequência anunciada nas RELAÇÕES ou não). Explique onde a história do anime parou e quanto material da obra original ainda resta, só se estiver no contexto; senão marque ✍️ [CONFERIR: …] (no modo comunidade, omita). Nada de data inventada.",
    titleAngles: [
      "a pergunta direta sobre a próxima temporada e o que já foi confirmado",
      "o futuro do anime: o que se sabe e o que falta adaptar",
      "onde o anime parou e o que vem depois na história",
      "a espera dos fãs: status oficial e o que esperar",
      "o que o mangá/novel ainda tem para virar anime",
      "os sinais de que a continuação pode (ou não) acontecer",
      "o que rever ou ler enquanto a nova temporada não chega",
      "o que o estúdio e a produção já indicaram",
      "por que a continuação demora (ou está garantida)",
      "o resumo de tudo o que aconteceu até agora e o que falta",
    ],
  },
  parecidos: {
    label: "Animes parecidos com…",
    example: "Jujutsu Kaisen",
    categorySlug: "indicacoes",
    needsAnime: true,
    brief:
      "Indicações para quem terminou a obra e quer mais do mesmo estilo. Use as RECOMENDAÇÕES do contexto (de 6 a 10). Para cada uma: <h2> com o nome, 2–3 frases de por que lembra a obra (gênero, tom, tipo de protagonista) e onde assistir se houver. No modo com opinião, uma marcação ✍️ [ESCREVA AQUI: sua favorita da lista e por quê].",
    titleAngles: [
      "o vazio de quem acabou de terminar a obra e o que assistir em seguida",
      "o elemento que a pessoa mais gostou (lutas, clima, protagonista) e onde reencontrar",
      "um número exato de animes com a mesma pegada",
      "a próxima maratona de quem é fã da obra",
      "o que os fãs da obra costumam assistir depois",
      "animes menos conhecidos que lembram a obra",
      "do mais parecido ao mais diferente",
      "a mesma sensação em outros universos",
      "para quem gostou do protagonista",
      "opções curtas e longas para continuar no clima",
      "o que assistir se você quer algo no mesmo tom (mais leve ou mais pesado)",
    ],
  },
  "onde-assistir": {
    label: "Onde assistir (legendado/dublado)",
    example: "Solo Leveling",
    categorySlug: "onde-assistir",
    needsAnime: true,
    brief:
      "Guia prático de onde ver a obra no Brasil. Use SÓ os links de streaming do contexto; dublagem em português só se o contexto disser — senão ✍️ [CONFERIR: tem dublagem em PT-BR?] (no modo comunidade, omita). Inclua quantos episódios/temporadas e a ordem resumida.",
    titleAngles: [
      "onde ver dublado e legendado, de forma oficial",
      "o streaming certo para assistir a obra completa",
      "o guia para começar a assistir: plataforma, episódios e ordem",
      "todas as temporadas e onde cada uma está disponível",
      "como assistir sem cair em site pirata",
      "o que está disponível no Brasil e o que ainda falta",
      "quantos episódios são e quanto tempo leva para ver tudo",
      "a forma mais fácil de maratonar a obra",
      "dublagem em português: o que existe e onde está",
      "o passo a passo para começar hoje mesmo",
    ],
  },
  temporada: {
    label: "Guia da temporada",
    example: "Inverno 2027",
    categorySlug: "temporadas-e-lancamentos",
    needsAnime: false,
    brief:
      "Guia das estreias da temporada. Use a LISTA DA TEMPORADA do contexto; para cada anime, <h2> com o nome, data de estreia, estúdio, sinopse curta e onde assistir se houver. Destaque as sequências de obras conhecidas.",
    titleAngles: [
      "as estreias que mais valem a pena na temporada",
      "o guia completo da temporada: datas, estúdios e onde assistir",
      "as continuações e as novidades da temporada",
      "o que entra na lista de quem acompanha a temporada",
      "as apostas da temporada para quem curte cada gênero",
      "o calendário de estreias, dia a dia",
      "as surpresas e as obras mais esperadas da temporada",
      "a temporada para quem tem pouco tempo",
      "os estúdios e as adaptações que chamam atenção",
      "o que assistir primeiro na temporada",
    ],
  },
  personagem: {
    label: "Análise de personagem",
    example: "Gojo Satoru (Jujutsu Kaisen)",
    categorySlug: "analise-de-personagens",
    needsAnime: true,
    brief:
      "Análise do personagem: quem é, papel na história, personalidade, poderes/habilidades, relações e por que é marcante. Use os fatos do contexto; spoilers dentro de <details class=\"spoiler-box\">. No modo com opinião, pelo menos 2 marcações ✍️ [ESCREVA AQUI: …] com a leitura pessoal de quem revisa.",
    titleAngles: [
      "por que o personagem é tão marcante",
      "os poderes, a personalidade e o papel na história",
      "o que o personagem representa na obra",
      "a evolução do personagem ao longo da história",
      "o lado do personagem que muita gente não percebe",
      "as relações que definem o personagem",
      "o que faz o personagem ser amado (ou odiado) pelos fãs",
      "a força do personagem: até onde ele chega",
      "o passado e as motivações do personagem",
      "os momentos que definem o personagem",
      "o personagem explicado para quem está começando",
    ],
  },
  curiosidades: {
    label: "Curiosidades",
    example: "One Piece",
    categorySlug: "curiosidades",
    needsAnime: false,
    brief:
      "Curiosidades e bastidores sobre o assunto. Cada curiosidade em <h2> + parágrafo. Só fatos do contexto ou muito conhecidos; qualquer coisa sem certeza absoluta vai com ✍️ [CONFERIR: …] (no modo comunidade, omita).",
    titleAngles: [
      "um número de fatos que até fã antigo não conhece",
      "os bastidores da produção",
      "detalhes escondidos que mudam o jeito de ver a obra",
      "fatos surpreendentes sobre o assunto",
      "as referências e inspirações por trás da obra",
      "o que mudou do original para o anime",
      "os nomes, os significados e as origens",
      "os recordes e números que impressionam",
      "o que quase foi diferente",
      "segredos que só aparecem na segunda vez",
    ],
  },
  glossario: {
    label: "Glossário otaku",
    example: "Termos de anime de romance (tsundere, yandere…)",
    categorySlug: "glossario-otaku",
    needsAnime: false,
    brief:
      "Explica cada termo em <h2> com definição clara, origem (japonês) e 1–2 exemplos de anime. Linguagem para quem está começando. Termine com uma tabela-resumo (<table>).",
    titleAngles: [
      "o significado dos termos, com exemplos de anime",
      "o dicionário para quem está começando no mundo otaku",
      "as palavras que todo fã usa e o que querem dizer",
      "os termos explicados sem complicação",
      "de onde vêm as palavras e como usar certo",
      "os termos que confundem até quem já assiste há anos",
      "o guia rápido para entender as conversas dos fãs",
      "as expressões japonesas mais comuns nos animes",
      "a diferença entre termos parecidos",
      "o vocabulário essencial com exemplos famosos",
    ],
  },
  cultura: {
    label: "Cultura otaku",
    example: "Como funciona o mercado de mangá no Japão",
    categorySlug: "cultura-otaku",
    needsAnime: false,
    brief:
      "Texto explicativo e envolvente sobre o tema, com contexto histórico e cultural. Fatos sem certeza absoluta vão com ✍️ [CONFERIR: …] (no modo comunidade, omita). No modo com opinião, uma marcação ✍️ [ESCREVA AQUI: …] com a visão/experiência de quem revisa.",
    titleAngles: [
      "como o tema funciona na prática",
      "a história e a origem do tema",
      "o que o fã brasileiro precisa saber sobre o tema",
      "o tema explicado de um jeito simples",
      "o que muda no Japão em relação ao Brasil",
      "os mitos e as verdades sobre o tema",
      "por que o tema faz tanto sucesso",
      "como o tema aparece nos animes",
      "o lado que pouca gente conhece do tema",
      "o que o tema diz sobre a cultura japonesa",
    ],
  },
  indicacoes: {
    label: "Indicações",
    example: "Animes curtos para maratonar no fim de semana",
    categorySlug: "indicacoes",
    needsAnime: false,
    brief:
      "Lista de 7 a 12 indicações, cada uma em <h2> com nome, por que vale a pena, número de episódios e onde assistir se souber com certeza (senão omita). No modo com opinião, uma marcação ✍️ [ESCREVA AQUI: sua indicação pessoal favorita].",
    titleAngles: [
      "a situação do leitor (pouco tempo, fim de semana, começar no anime) e as indicações certas",
      "um número exato de animes para um gosto específico",
      "as indicações que quase ninguém comenta",
      "a lista para quem já viu os mais famosos",
      "animes para ver com quem não assiste anime",
      "indicações por clima: para rir, chorar ou se arrepiar",
      "animes curtos e completos, sem enrolação",
      "a porta de entrada certa para quem está começando",
      "indicações que valem a pena até o último episódio",
      "joias escondidas do gênero",
    ],
  },
  lista: {
    label: "Lista / ranking",
    example: "Melhores lutas de shonen",
    categorySlug: "listas",
    needsAnime: false,
    brief:
      "Lista numerada em <h2> (\"1. …\"), cada item com 2–4 frases explicando a escolha. Rankings são opinião: deixe o critério claro; no modo com opinião, coloque ✍️ [ESCREVA AQUI: ajuste a ordem e explique seu critério].",
    titleAngles: [
      "o ranking com um critério claro",
      "os momentos mais marcantes do tema",
      "um número exato de itens que todo fã precisa conhecer",
      "do bom ao inesquecível: a lista em ordem",
      "os mais icônicos de todos os tempos",
      "os que mudaram o gênero",
      "a lista que vai gerar discussão (com critério explicado)",
      "os favoritos dos fãs",
      "os subestimados que merecem mais atenção",
      "os melhores para cada tipo de fã",
    ],
  },
  guia: {
    label: "Guia definitivo",
    example: "Como começar a ler mangá",
    categorySlug: "guia-definitivo",
    needsAnime: false,
    brief:
      "Guia completo e prático, passo a passo, com seções <h2> claras, dicas e erros comuns. Termine com perguntas frequentes (<h2>Perguntas frequentes</h2> e cada pergunta em <h3>).",
    titleAngles: [
      "o passo a passo para quem está começando",
      "os erros mais comuns e como evitar",
      "tudo o que você precisa saber, de forma prática",
      "o caminho mais fácil para chegar ao resultado",
      "o guia completo, do básico ao avançado",
      "as dúvidas mais comuns respondidas",
      "o que ninguém te conta antes de começar",
      "o método simples que funciona",
      "o checklist para não errar",
      "como fazer gastando pouco (sem citar preços)",
    ],
  },
  produtos: {
    label: "Produtos",
    example: "Tipos de figure de anime e como escolher",
    categorySlug: "produtos",
    needsAnime: false,
    brief:
      "Guia de compra SEM preços, lojas ou links (nunca invente preço). Explique tipos de produto, o que observar (qualidade, originalidade, pirataria) e cuidados. No modo com opinião, marque ✍️ [ESCREVA AQUI: produtos que você recomenda, com link de onde comprar].",
    titleAngles: [
      "como escolher sem cair em produto pirata",
      "os tipos de produto e para quem cada um serve",
      "o que observar antes de comprar",
      "o guia para montar a coleção do jeito certo",
      "como identificar um produto original",
      "os cuidados para conservar a coleção",
      "o que vale a pena para quem está começando a colecionar",
      "os erros de quem compra pela primeira vez",
      "a diferença entre as categorias e as linhas de produto",
      "presentes certos para quem é fã",
    ],
  },
  review: {
    label: "Review",
    example: "Dandadan (1ª temporada)",
    categorySlug: "reviews",
    needsAnime: true,
    brief:
      "Review da obra. No modo com opinião, a IA NÃO assistiu: escreva só a parte factual (premissa sem spoiler, estúdio, episódios, onde assistir) e deixe as seções de opinião como marcações ✍️ [ESCREVA AQUI: história e ritmo], ✍️ [ESCREVA AQUI: animação e trilha], ✍️ [ESCREVA AQUI: personagens], ✍️ [ESCREVA AQUI: vale a pena? nota de 0 a 10]. No modo comunidade, a opinião vem da seção dos fãs.",
    titleAngles: [
      "se vale a pena assistir",
      "o que funciona e o que decepciona",
      "para quem a obra é (e para quem não é)",
      "a análise sem spoilers",
      "o que faz a obra se destacar (ou não)",
      "a obra cumpre o que promete?",
      "pontos fortes e fracos, sem rodeio",
      "a opinião dos fãs em resumo",
      "o que esperar antes de dar o play",
      "a nota e o porquê",
    ],
  },
};

export const isArticleKind = (k: unknown): k is ArticleKind => typeof k === "string" && (ARTICLE_KINDS as readonly string[]).includes(k);

/** Estados de um pedido na fila (ai_requests.status) e o rótulo na tela. "Travado" é calculado (escrevendo há mais de 30 min). */
export const STATUS_PEDIDO = ["pending", "generating", "done", "failed", "canceled"] as const;
export type StatusPedido = (typeof STATUS_PEDIDO)[number];
export const TRAVADO_MIN = 30;

/**
 * Título sugerido para uma ideia (tipo + anime), sem chamar a IA. Vai nas observações do pedido como sugestão: o robô pode
 * ajustar para caber nas regras de SEO (40 a 65 caracteres, palavra-chave no começo).
 */
export function tituloSugerido(tipo: ArticleKind, anime: string): string {
  const a = anime.trim();
  const t: Partial<Record<ArticleKind, string>> = {
    ordem: `Ordem para assistir ${a}: o guia sem pular nada`,
    "nova-temporada": `${a} vai ter nova temporada? O que já se sabe`,
    parecidos: `Animes parecidos com ${a} para assistir depois`,
    "onde-assistir": `Onde assistir ${a} dublado e legendado`,
    temporada: `Guia da temporada: as estreias que valem a pena`,
    personagem: `Os personagens de ${a} explicados`,
    curiosidades: `Curiosidades de ${a} que até fã antigo não conhece`,
    review: `${a} vale a pena? Review sem spoilers`,
    indicacoes: `Indicações para quem gostou de ${a}`,
    lista: `${a}: os momentos mais marcantes`,
    guia: `Guia de ${a} para quem vai começar agora`,
  };
  return t[tipo] ?? `${ARTICLE_KIND_INFO[tipo].label}: ${a}`;
}
