// Mídia kit: textos do site [SITE]. Nenhuma frase pode prometer audiência: números só nos tiles (validarTextos).
export const ROTA_KIT = "/midia-kit";
/** Parcerias (semana de lançamento, módulo da home) desligadas até o dono definir o formato. */
export const PARCERIAS_ATIVAS = false;
export const ASSUNTO = "Publicidade";
export const ARQUIVO = "Anime Profile - Midia kit";

/** Regras de toda matéria paga (usadas no /anuncie e no mídia kit). */
export const SEMPRE = [
  "Selo “Publicidade” no topo, nos cards e no fim do texto, com o nome de quem pagou",
  "Links pagos marcados como patrocinados para o Google",
  "Revisão da redação antes de publicar",
  "Sai do site e do Google quando o prazo vence",
];

export const NUNCA = [
  "Nota, ranking, Top 10, quiz ou lugar em lista",
  "Entrar na home, nas “mais lidas”, no RSS ou nas redes do site",
  "Apostas, cripto ou NFT, remédios, conteúdo +18, bebida, vape ou tabaco",
  "Pirataria de anime ou mangá",
];

export const KIT = {
  titulo: { antes: "Fale com quem", destaque: "vive anime", depois: "em português" },
  lead: "O Anime Profile é um site brasileiro de anime e mangá: notícias todo dia, temporada, calendário, Otaku TV, quiz, blog, feed e uma comunidade com figurinhas e quarto otaku. Publicidade aqui é sempre marcada e nunca muda a cobertura.",
  publico: {
    intro: "Quem lê o Anime Profile acompanha anime e mangá e quer saber, em português, o que estreia, onde assistir legalmente e o que vale a pena.",
    procura: [
      "o que estreia na temporada e onde assistir",
      "notícias de anime e mangá traduzidas e com fonte",
      "guias de ordem para maratonar e listas",
      "quiz, blog, feed, figurinhas e comunidade",
    ],
    nota: "Perfil descrito pelo que o site publica e pela contagem de visitas. Não é uma pesquisa com leitores.",
  },
  notaNumeros:
    "Visitas contadas pelo próprio site, sem cookies, sem robôs e sem as visitas da equipe. Seguidores e páginas no Google são informados pela equipe na data indicada.",
  /** `conta` = chave em DadosKit.porEditoria; `aceita` = recebe matéria patrocinada. */
  editorias: [
    { nome: "Notícias", texto: "Anúncios, estreias, mangá e indústria, todo dia e com a fonte.", conta: "news", aceita: true },
    { nome: "Artigos", texto: "Guias, listas, ordem para assistir e análises.", conta: "article", aceita: true },
    { nome: "Animes", texto: "Catálogo com temporada, calendário e ficha de cada anime.", conta: "animes", aceita: false },
    { nome: "Otaku TV", texto: "Trailers, aberturas e vídeos oficiais.", conta: "", aceita: false },
    { nome: "Quiz", texto: "Testes de personagem e de conhecimento sobre animes.", conta: "", aceita: false },
    { nome: "Blog", texto: "Opiniões, listas e teorias escritas por quem usa o site.", conta: "", aceita: false },
    { nome: "Figurinhas", texto: "Álbuns de anime para sortear e colecionar.", conta: "", aceita: false },
    { nome: "Comunidade", texto: "Feed, perfis, comentários, missões, ranking e quarto otaku.", conta: "", aceita: false },
  ],
  parcerias: [] as { titulo: string; texto: string }[],
  bannerNota:
    "Quando estão ligados, os banners do site são do Google AdSense: o Google escolhe e vende esses anúncios. Não vendemos espaço de banner direto nem mudamos onde eles aparecem.",
  passoPedirPeloSite: "Você pede o link em animeprofile.com.br/anuncie/pedir",
  passoPedirPorEmail: "Você escreve para a gente e recebe o seu link pessoal",
  passos: ["No link pessoal você envia o texto e as imagens e escolhe o pacote", "Aprovado, você paga por Pix ou cartão e a matéria entra no ar"],
  corpoEmail: [
    "Olá, equipe Anime Profile.",
    "",
    "Marca, produto ou projeto:",
    "Site ou rede social:",
    "Pacote (matéria pequena ou maior):",
    "Sobre o que é a matéria:",
    "Quando gostaria de publicar:",
  ],
  rodape: "Mídia kit do Anime Profile gerado em {data}. Preços desta data; o valor é confirmado quando o pedido é aprovado. A versão atual fica em animeprofile.com.br/midia-kit.",
};
