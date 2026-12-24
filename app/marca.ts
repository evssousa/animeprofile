// DO SITE (adaptar ao copiar o módulo para outro site)
// MARCA: tudo o que muda de um site para outro, num arquivo só. Ao copiar os módulos social e vídeo para outro site, este é o
// arquivo que se edita (mais as pastas de fontes, o logo e o banco). `app/social/config.ts` e `app/video/config.ts` derivam daqui
// e mantêm os mesmos nomes exportados. Puro: sem node:*, sem banco (vale no navegador). Guia: docs/modulo-video.md.
import type { Modelo } from "./social/tipos";

export const MARCA = {
  site: "Anime Profile",
  /** Logo em texto da arte. */
  marca: "Anime Profile",
  /** @ da conta no Instagram (sem o @ na frente). */
  handle: "animeprofilebr",
  dominio: "animeprofile.com.br",
  baseUrl: "https://animeprofile.com.br",
  /** Logo PNG quadrada, relativa à raiz do projeto. */
  logo: "public/icons/icon-512.png",
  /** Entram no prompt do roteiro do vídeo. */
  descricao: "portal brasileiro de notícias de anime, mangá e cultura pop japonesa",
  tom: "Tom de fã para fã.",
  cores: {
    fundo: "#0d0d0d",
    painel: "#181818",
    painel2: "#262626",
    linha: "#2e2e2e",
    linhaSuave: "#333333",
    texto: "#f5f5f5",
    corpo: "#c9c4c4",
    apagado: "#a4a4a4",
    destaque: "#e0564b",
    destaqueFundo: "#4a1a16",
    alerta: "#ffb020",
    ruim: "#ff9a90",
    sobreDestaque: "#ffffff",
  },
  /**
   * Fontes da arte. O satori não lê WOFF2 nem fonte variável: arquivos WOFF/TTF estáticos em app/social/fonts.
   * `titulo`, `corpo` e `mono` são nomes de família.
   */
  fontes: {
    titulo: "Outfit",
    corpo: "Inter",
    /** Rótulos e botões. Aqui não há fonte de máquina de escrever: é a Inter em negrito. */
    mono: "Inter",
    arquivosSatori: [
      { name: "Outfit", file: "outfit-latin-700-normal.woff", weight: 700 },
      { name: "Outfit", file: "outfit-latin-800-normal.woff", weight: 800 },
      { name: "Inter", file: "inter-latin-400-normal.woff", weight: 400 },
      { name: "Inter", file: "inter-latin-600-normal.woff", weight: 600 },
      { name: "Inter", file: "inter-latin-800-normal.woff", weight: 800 },
    ] as { name: string; file: string; weight: 400 | 600 | 700 | 800 }[],
    /** Fonte da legenda do vídeo (o libass precisa de TTF). */
    legenda: { familia: "Outfit ExtraBold", ttf: "app/video/fonts/Outfit-ExtraBold.ttf" },
  },
  /** Título: caixa alta, largura média de cada letra (em × tamanho; Outfit 800 em minúsculas ≈ 0,54) e tamanhos tentados. */
  titulo: { maiusculo: false, largura: 0.54, tamanhos: [84, 76, 68, 60] },
  /** Editorias: id → rótulo na arte, nome no painel e perfil de duração do vídeo. */
  secoes: {
    noticias: { rotulo: "NOTÍCIAS", nome: "Notícias", perfil: "curto" },
    artigos: { rotulo: "ARTIGO", nome: "Artigos", perfil: "longo" },
  } as Record<string, { rotulo: string; nome: string; perfil: "curto" | "longo" }>,

  /** Textos e regras do módulo social (Instagram). */
  social: {
    frases: {
      /** Linha embaixo do "SIGA" no rodapé da notícia. */
      rodape: "Anime, mangá e cultura pop todo dia",
      /** CTA da legenda (sempre "link na bio": no Instagram o link da legenda não é clicável). */
      legenda: "Matéria completa no link da bio. Siga @animeprofilebr pra não perder nenhuma.",
      ctaFinal: "Notícias, artigos, calendário de animes e figurinhas.",
      botaoFinal: "MATÉRIA COMPLETA: LINK NA BIO",
      /** Convite no rodapé das artes de revista (feed e capa do carrossel). */
      linkBio: "MATÉRIA COMPLETA NO LINK DA BIO",
    },
    /** Perguntas de engajamento (uma por matéria, escolhida pelo id, sem sorteio). */
    perguntas: {
      noticia: ["O que achou?", "Você estava esperando por isso?", "O que mais chamou sua atenção?", "Conta pra gente: você acompanha?"],
      artigo: ["Qual é o seu favorito?", "Faltou algum na lista?", "Qual seria o seu primeiro?"],
      semana: ["Qual você vai ver primeiro?", "Algum desses está na sua lista?"],
    },
    /** Hashtag-base por tipo (máximo de 3 hashtags no total). */
    hashtagsBase: { noticia: "animebrasil", artigo: "animebrasil" } as Record<string, string>,
    hashtagsPlataforma: {} as Record<string, string>,
    /** Rótulo de plataforma curto no chip da arte. */
    plataformaCurta: {} as Record<string, string>,
    /** Padrões da conta (o painel pode mudar). */
    limites: { limiteDia: 4, intervaloMin: 90, inicioHora: 9, fimHora: 22 },
    /** Modelos ligados por padrão. */
    modelosLigados: { N: true, C: true, P: true, S: true } as Record<string, boolean>,
    /** Prioridade na fila e validade em horas, por modelo. */
    fila: {
      S: { prioridade: 40, validadeH: 48 },
      P1: { prioridade: 50, validadeH: 48 },
      P2: { prioridade: 35, validadeH: 48 },
      "C-review": { prioridade: 30, validadeH: 48 },
      "C-guia": { prioridade: 20, validadeH: 48 },
      "C-artigo": { prioridade: 20, validadeH: 48 },
      N: { prioridade: 10, validadeH: 48 },
    } as Record<Modelo, { prioridade: number; validadeH: number }>,
    /** Stories: padrões, fila e texto do botão por modelo do feed. */
    story: {
      padrao: { ligado: false, limiteDia: 6, intervaloMin: 45 },
      noFeed: "NOVO NO FEED",
      apontar: "TOQUE NO @ LÁ EM CIMA",
      cta: {
        N: "MATÉRIA COMPLETA: LINK NA BIO",
        "C-artigo": "LISTA COMPLETA: LINK NA BIO",
        "C-review": "TODAS AS NOTAS: LINK NA BIO",
        "C-guia": "REQUISITOS COMPLETOS: LINK NA BIO",
        P1: "COMO RESGATAR: LINK NA BIO",
        P2: "TODAS AS OFERTAS: LINK NA BIO",
        S: "CALENDÁRIO COMPLETO: LINK NA BIO",
      } as Record<Modelo, string>,
      fila: {
        P1: { prioridade: 50, validadeH: 24 },
        S: { prioridade: 40, validadeH: 24 },
        P2: { prioridade: 35, validadeH: 24 },
        "C-review": { prioridade: 30, validadeH: 24 },
        "C-guia": { prioridade: 20, validadeH: 24 },
        "C-artigo": { prioridade: 20, validadeH: 24 },
        N: { prioridade: 10, validadeH: 6 },
      } as Record<Modelo, { prioridade: number; validadeH: number }>,
    },
    /** Parâmetros de rastreio dos links. */
    utm: "utm_source=instagram&utm_medium=social",
  },

  /** TikTok (docs/tiktok.md): só os vídeos prontos de /admin/videos vão para lá. */
  tiktok: {
    /** @ do TikTok (trocar quando a conta existir). */
    handle: "animeprofilebr",
    cta: "Matéria completa no link do perfil.",
    /** Somadas às hashtags do Instagram; no total, no máximo `maxHashtags`. */
    hashtagsExtras: ["otakubr"],
    maxHashtags: 5,
    /** Padrões da automação (o painel muda). Horário de Brasília. */
    limites: { limiteDia: 2, intervaloMin: 240, inicioHora: 11, fimHora: 22 },
    /** A API recusa a partir de ~5 rascunhos não publicados em 24 h. */
    maxRascunhosPendentes: 4,
    /** Prioridade e validade (horas) do vídeo na fila, pelo modelo da matéria. */
    fila: {
      P1: { prioridade: 50, validadeH: 72 },
      S: { prioridade: 40, validadeH: 72 },
      P2: { prioridade: 35, validadeH: 72 },
      "C-review": { prioridade: 30, validadeH: 168 },
      "C-guia": { prioridade: 20, validadeH: 168 },
      "C-artigo": { prioridade: 20, validadeH: 168 },
      N: { prioridade: 10, validadeH: 48 },
    } as Record<Modelo, { prioridade: number; validadeH: number }>,
    /** Frases exigidas pelas diretrizes do TikTok na tela de publicação direta. */
    consentimento: "Ao publicar, você concorda com a Confirmação de Uso de Música do TikTok.",
    consentimentoMarca: "Ao publicar, você concorda com a Política de Conteúdo de Marca e a Confirmação de Uso de Música do TikTok.",
    utm: "utm_source=tiktok&utm_medium=social",
  },

  /** Textos e nomes do módulo de vídeo. */
  video: {
    /** Vídeo horizontal longo (docs/video-horizontal.md). fonteVideo: "steam" baixa trailer, screenshots e arte da loja
     *  (cache de 7 dias); "nenhuma" = só imagens (sites sem fonte oficial de vídeo, como o animeprofile). */
    longo: {
      fonteVideo: "nenhuma" as "steam" | "nenhuma",
      /** Sem trailer na Steam, usa o vídeo do YouTube incorporado na própria matéria (baixa com o yt-dlp do servidor; falhou = só imagens). */
      videoDaMateria: true,
      /** 3 hashtags em minúsculas no fim da descrição do YouTube (decisão de 2026-11-29). */
      hashtags: ["anime", "noticiasdeanime", "otakubr"],
      /** Tags fixas do YouTube (somadas aos nomes dos animes). */
      tags: ["notícias de anime", "resumo da semana", "anime", "mangá", "Anime Profile"],
      /** Quantos blocos viram corte vertical fora do calendário (criado à mão); no calendário, ver `calendario.cortes`. */
      cortes: 3,
      /**
       * Calendário automático (VH12, Decisão 10; horário de Brasília; 0 = domingo). Resumo: rascunho no sábado 3h, prazo de
       * aprovação domingo 9h (sem aprovação não sai), publicação domingo 11h. Lista (semana A): rascunho na quarta 3h,
       * publicação quinta 11h. Cortes: dias depois da publicação (Resumo seg–qua, + sex na semana B; Lista qui–sáb).
       */
      calendario: {
        // Nasce desligado: o dono cria o primeiro Resumo à mão e, gostando, é só trocar para true.
        ligado: false,
        semanasA: "pares" as "pares" | "impares",
        resumo: { criarDia: 6, criarHora: 3, prazoDia: 0, prazoHora: 9, publicarDia: 0, publicarHora: 11 },
        lista: { criarDia: 3, criarHora: 3, publicarDia: 4, publicarHora: 11 },
        cortes: { resumoA: [1, 2, 3], resumoB: [1, 2, 3, 5], lista: [0, 1, 2], hora: 12 },
      },
      /** Estilo "programa de TV" (docs/video-formato-tv.md): nomes do programa por tipo, despedida falada e tetos de trailer. */
      tv: {
        nomes: { resumo: "Resumo da semana", lista: "Lista", mes: "Estreias do mês" },
        despedida: "Obrigado por assistir e até o próximo vídeo.",
        /** Parte mínima de cada bloco com o locutor falando (o resto é trailer com som) e pausa máxima só de trailer (s). */
        fracaoVozMin: 0.6,
        pausaMaxS: 10,
        /** Tela dividida (trailer + cartão de informação) em 1 fala de cada bloco: quebra o trailer corrido (direitos) e mostra o dado. */
        dividido: true,
        // Legenda queimada (palavra por palavra): ligada de novo a pedido do dono (2026-12-10). O .srt também é gerado.
        legenda: true,
      },
      /** Fechamento falado e na tela do corte vertical (gerado 1 vez; depois vem do cache). */
      fechamentoCorte: "Essa saiu no resumo da semana. Vídeo completo no canal.",
    },
    /**
     * Notícia quente (VH13): vertical que sai SEM revisão quando a notícia passa de `visitas` nas primeiras `horas` horas (ou
     * pelo botão na matéria). Precisa de trailer da Steam; no máximo `maxSemana` por semana; a automática só nos `dias`
     * (qui e sáb) da semana B (a sem Lista), entre `inicioHora` e `fimHora`.
     */
    // Desligada pelo dono em 05/12/2026: quer ver o roteiro e enviar o vídeo antes de sair, e o site ainda tem poucas visitas.
    quente: { ligado: false, visitas: 150, horas: 3, maxSemana: 2, dias: [4, 6], soSemanaB: true, inicioHora: 8, fimHora: 22 },
    /** Frase fixa do fechamento (falada) e texto do botão do cartão final. */
    fechamento: "Confere mais detalhes, matéria completa no link do perfil.",
    /** Fechamento quando há pergunta: a pergunta vem antes (falada e no cartão). */
    fechamentoPergunta: "Confere mais detalhes, matéria completa no link do perfil.",
    ctaCartao: "MATÉRIA COMPLETA: LINK NO PERFIL",
    /** Hashtag extra do TikTok e frase de aviso de voz sintética. */
    hashtagTikTokExtra: "otakubr",
    avisoVoz: "Narração gerada por voz sintética.",
    userAgent: "animeprofile-video",
    /**
     * Cartões que o vídeo horizontal pode usar (o Gemini e o editor só oferecem estes). No respawnou há também preço, nota da crítica,
     * requisitos de PC, jogo grátis e plataformas, que não existem para anime.
     */
    cartoesLongo: ["lancamento", "status", "citacao"] as ("preco" | "lancamento" | "nota" | "requisitos" | "gratis" | "plataformas" | "status" | "citacao")[],
    /** Séries de vídeo: rótulo na tela (chip da abertura e da moldura), estilo da trilha e pergunta padrão do fechamento. */
    series: {
      top5: { rotulo: "TOP 5", nome: "Top 5", trilha: "energia", perguntaPadrao: "Qual seria o seu número 1?" },
    } as Record<string, { rotulo: string; nome: string; trilha: string; perguntaPadrao?: string; ativa?: boolean }>,
    /** Como a voz deve falar siglas e nomes (vale para todo vídeo; o dono acrescenta/troca no painel). Não muda a legenda. */
    pronunciaBase: [
      { de: "OVA", para: "ôva" },
      { de: "TV", para: "tê vê" },
      { de: "MAPPA", para: "mápa" },
      { de: "CG", para: "cê gê" },
      { de: "IA", para: "i á" },
      { de: "ONA", para: "ôna" },
      { de: "OST", para: "ô ésse tê" },
      { de: "CGI", para: "cê gê í" },
      { de: "HD", para: "agá dê" },
      { de: "4K", para: "quatro ká" },
    ] as { de: string; para: string }[],
    /** Pastas na casa do servidor (fora do app e fora de /media). */
    pastaBin: "animeprofile-bin",
    pastaTrabalho: "animeprofile-trabalho",
  },
};
