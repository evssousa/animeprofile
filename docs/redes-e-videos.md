# Instagram automático e vídeos (verticais e horizontais)

Módulos copiados do respawnou em 2026-12-19. O desenho completo (medidas das artes, regras da fila, formatos de vídeo) está nos documentos
de lá: `respawnou/docs/instagram.md`, `instagram-stories-videos.md`, `video-horizontal.md`, `video-horizontal-pagina.md` e
`modulo-video.md`. Este documento diz **o que muda aqui**, como ligar e onde mexer.

## O que faz

| O quê | Onde | Como sai |
|---|---|---|
| Notícia no feed (1 imagem) | `/admin/instagram` | sozinha, depois de ligada |
| Artigo em carrossel (um slide por ponto) | `/admin/instagram` | entra na fila, o dono revisa e clica em postar |
| Stories (1 por matéria) | `/admin/instagram` → Stories | sozinhos, se ligados |
| Vídeo vertical 1080×1920 (Reels e Shorts) | `/admin/videos` | o Gemini escreve o roteiro, o dono aprova, o site monta |
| Vídeo horizontal 1920×1080 (Resumo da semana e Lista) | `/admin/videos/youtube` | o dono escolhe as matérias, confere o roteiro e monta |
| Página do link da bio | `/links` | matérias citadas no Instagram e as mais recentes (fora do Google e dos menus) |

O upload no YouTube é feito pelo dono, no Studio: o painel entrega o arquivo, as miniaturas, os títulos, a descrição com capítulos e as tags.
O vertical também pode ir direto para os Reels pelo painel.

## Como ligar (dono)

1. **Chaves no Coolify** (aplicação do animeprofile → Environment Variables), e depois um novo deploy:
   - `SOCIAL_KEY`: 64 caracteres hexadecimais (`openssl rand -hex 32`). Guarda o token do Instagram criptografado. Trocar a chave
     obriga a conectar de novo.
   - `ELEVENLABS_API_KEY`: a voz dos vídeos. Sem ela, o painel escreve roteiros, mas não monta vídeo.
   - `GEMINI_API_KEY` já existe (é a do robô de notícias).
2. **Instagram:** a conta @animeprofilebr precisa ser profissional.
   1. developers.facebook.com → usar o app **"Anime Profile Auto Publisher"** (já existe; o do respawnou também serviria).
   2. "Funções do app" → "Funções" → adicionar @animeprofilebr como **Testador do Instagram**; aceitar em instagram.com → Configurações →
      "Apps e sites" → "Convites de testador".
   3. No caso de uso do Instagram, conferir `instagram_business_basic` e `instagram_business_content_publish`.
   4. "Gerar tokens de acesso" → "Adicionar conta" → @animeprofilebr → "Gerar token" → copiar.
   5. `/admin/instagram` → colar o token → "Conectar". Nunca colar o token no chat, no GitHub ou em arquivo.
   6. Se o painel da Meta só oferecer o login do Facebook, seguir o "Caminho B" de `respawnou/docs/instagram.md`.
3. Pôr `https://animeprofile.com.br/links` como link da bio.
4. Marcar **Ligado** com **Modo de teste** marcado: a arte e a legenda aparecem no painel e nada é enviado. Gostou, desmarcar o modo de teste.
5. **Vídeos:** `/admin/videos` → Configurações → escolher a voz; criar um vídeo, aprovar e assistir antes de postar.

O site renova o token sozinho. Se o painel avisar que ele não vale mais, repetir do passo 2.4.

## Onde fica o código

- `app/marca.ts`: **tudo o que é do site** (cores, fontes, textos, hashtags, horários, séries, vozes). É o primeiro lugar para mexer.
- `app/social/`: arte (satori), legenda, fila e API da Meta. `site.server.ts` lê as matérias daqui; `rotina.server.ts` é o que o cron chama.
- `app/video/` e `scripts/video/`: roteiro, voz, montagem com ffmpeg. `longo/` é o horizontal.
- `db/migrations/067_redes_videos.sql`: tabelas `social_*` e `video_*`, a coluna `posts.num` e a view `social_materias`.
- Agendamentos (`app/server/cron/jobs.server.ts`): `instagram`, a cada 10 min, e `videos-redes`, a cada 30 min.

## O que é diferente do respawnou

- **Número da matéria.** Os módulos usam id numérico e aqui a matéria é UUID: `posts.num` é esse número (não aparece no site). A view
  `social_materias` entrega os nomes de coluna que os módulos esperam.
- **O catálogo de animes no lugar da Steam.** Os nomes do núcleo continuam (`steamGame`, `appid`) para o código ser copiável: aqui, `appid` é
  o `anilist_id`. O trailer vem do YouTube (`anime_catalog.trailer_youtube`), mas o vídeo que estiver na própria matéria tem preferência.
  Quem baixa é o `yt-dlp`, instalado pelo `Dockerfile`; se o YouTube recusar (é o que acontece na VPS, ver "Custos e limites"), o vídeo sai só com imagens, sem travar.
- **Entrada na fila.** `social_vistas` guarda as matérias que já passaram: cada uma entra sozinha uma vez só, e as que já estavam no ar antes
  da migration não entram (há um botão para trazer as 30 últimas). Patrocinada não entra sozinha.
- **Sem spoiler:** a tag de spoiler da matéria não vai para a arte nem para o roteiro, e o prompt proíbe contar desfecho.
- **Visual próprio (2026-12-20, escolhido pelo dono entre conceitos renderizados).** Feed (modelo N e capa do carrossel): foto de fundo
  inteiro (recorte "attention" se o dono não escolheu foco), cabeçalho de revista (logo + ANIME em branco e PROFILE em vermelho, data à
  direita, filete vermelho; **sem** a linha "notícias · anime, mangá e cultura pop"), título em faixas de marca-texto alternando branco e
  vermelho, linha fina e rodapé "@ · MATÉRIA COMPLETA NO LINK DA BIO" (ou "ARRASTA PRO LADO"), retícula de mangá no pé. Story ST-N e capa
  do vídeo vertical: foto em tela cheia, selo inclinado da editoria com filete, título grande branco com sombra vermelha; o story leva o @ e
  "LINK NA BIO" no pé (sem caixa de adesivo). No story ST-N e na capa/abertura do vídeo o título vai em faixas branco/vermelho como nos posts (pedido do
  dono: o título branco com sombra mal se lia), com halo e moldura de baixo mais escuros. A abertura do vídeo usa um halo escuro gerado pelo sharp (o satori não suaviza gradiente
  radial), que some antes das bordas da faixa 940–1520 que o ffmpeg recorta: era essa faixa com degradê de largura inteira que aparecia
  "cortada". **Recorte da capa:** `capaDeFundo` (em `imagem.server.ts`) sempre enche a arte (o dono não gostou da versão com a imagem
  inteira sobre fundo desfocado). Sem foco escolhido: recorte pelo centro, deslocado no máximo 20% da janela rumo ao ponto
  "attention" do sharp (sozinho ele fugia do personagem central, como no Sukuna). Ampliação acima de 1,6× ganha nitidez extra; acima
  de 2,4× (capa com menos de ~560 px de altura) o `/admin/instagram` avisa "Imagem pequena: troque por uma maior". O alinhamento do
  slide 1 no painel agora usa a proporção 4:5. Carrossel: os slides de item também têm foto de fundo inteiro (a do trecho, recorte
  central; sem ela, esquerda/direita/centro das imagens da matéria, sem zoom), número em selo, título em faixas e o texto embaixo;
  slide final com a capa escurecida ao fundo e "Curtiu? / Siga @" em faixas. Alinhamento de todos os slides do carrossel em 4:5. Story ST-M: o
  slide 1 num quadro de mangá inclinado (borda branca, sombra vermelha) com selo "NOVO NO FEED" e o pé "@ · LISTA COMPLETA: LINK NA
  BIO". Fechamento do vídeo: retícula vermelha, "Siga / @" em faixas e, com pergunta, selo "RESPONDA NOS COMENTÁRIOS" e a pergunta em
  título de impacto centralizado. O vídeo continua com a regra dele (`enquadrarVertical`: recorte, ou "imagem inteira" escolhida no painel). Peças em `app/social/render/ui.tsx` (`NomeMarca`, `Cabecalho`, `Faixas`, `RodapeRevista`, `FundoFoto`, `CenaVertical`,
  `MarcaVertical`, `SeloEditoria`, `TituloImpacto`). Para conferir com matérias reais: `scripts/video/saida/novo-visual.ts` (ignorado
  no git).
- **Vídeo horizontal no visual novo (2026-12-20):** `quadros-h.tsx` usa `NomeMarca`, `Selo` (etiqueta vermelha inclinada com sombra
  preta) e `Faixas`; retícula vermelha no fundo, no sting e na tela final; número do item num selo grande; contador em selo; prévia,
  tela final e miniaturas A/B com o título em faixas; cartões do dividido com o rótulo em selo. Prévia: `scripts/video/saida/horizontal-visual.ts`.
- **Capa em alta para as artes (2026-12-20):** o robô salva a capa em 1280 para o site e, se a fonte for maior, uma cópia até 2400 px
  (`<chave>-g.webp`, `GRANDE_WIDTH` em `app/server/robot/media.server.ts`); o envio do painel faz o mesmo acima de 1600 px. As artes do
  Instagram e dos vídeos usam a cópia grande (`versaoGrande` em `app/social/render/imagem.server.ts`, chamada em `lerEntrada`). Matérias
  antigas não têm a cópia. **Regra do dono:** capa que precisa ampliar mais de 1,5× para encher o post 4:5 (menos que 1600×900 numa
  16:9) não entra sozinha no Instagram, nem no feed nem no Story (`capaServeNoFeed`, `AMPLIACAO_MAXIMA = 1.5`); à mão (botão, "30
  últimas") entra, com o aviso de imagem pequena no painel.
- **Botão "Fazer carrossel do Instagram" (2026-12-20):** no editor de um artigo publicado, ao lado do "Fazer vídeo". Artigo é evergreen,
  então vira carrossel a qualquer hora (`criarCarrossel` em `app/social/server/fila.server.ts`): reaproveita o item que ainda não foi ao ar
  ou, se o carrossel já foi publicado, cria uma variante nova (coluna `variante`; o antigo fica no histórico). Precisa de 3 subtítulos H2
  (cada um vira um slide); sem isso o painel explica. Sempre manual: abre `/admin/instagram` no item, com a arte gerada, para revisar e
  postar. Itens manuais dos últimos 7 dias aparecem na fila mesmo quando a matéria é antiga.
- **Legenda e linha fina sem a 1ª frase (corrigido 2026-12-20):** o divisor de frases (`frases` em `app/social/core/texto.ts`) descartava
  a frase que tinha "!" ou "?" no meio ("Girl meets Rock!, nova..."), e a legenda começava em ", nova...". Agora só corta onde a
  pontuação vem antes de espaço. Teste: `tests/texto-frases.test.ts`.
- **Legenda do vertical (2026-12-20, de novo em 2026-12-23):** letra de 92 para 76 e depois 70 px (94 e depois 86 na tela dividida),
  porque a palavra da vez cresce 22% e às vezes quebrava a linha. No painel, o 2º gancho se chama "PARA OS FÃS" (era "PARA QUEM JOGA", herança do respawnou).
- **Som do trailer no vertical (2026-12-23):** do jeito do horizontal estilo TV. Enquanto o trailer está na tela (tela dividida: o
  vídeo todo até o fechamento; tela cheia: os trechos de vídeo), o som dele toca 18 dB abaixo sob a voz e sobe nas pausas do locutor;
  a música sintetizada sai nesses trechos e volta onde não há trailer. Trailer sem som (abaixo de −45 LUFS) fica de fora e o vídeo
  segue com a música. A versão sem música do TikTok continua só com voz e efeitos. Código: `scripts/video/som-trailer.ts` (núcleo,
  igual no respawnou) e `somDoTrailer` em `app/video/gerador.server.ts`; teste `scripts/video/testes/som-trailer.teste.ts`.
- **Ficou de fora:** TikTok, jogo grátis, lançamentos da semana, review, notícia quente automática e calendário automático do horizontal.

## Custos e limites

- **O YouTube bloqueia o download na VPS** (conferido em 2026-12-20 com 3 trailers: "Sign in to confirm you're not a bot"). O selo TRAILER do
  painel diz que o trailer existe, não que vai baixar. Em produção o vídeo sai só com imagens, a menos que o dono envie o arquivo: no
  horizontal, "Seus vídeos (opcional)" no passo do roteiro; no vertical, o envio de vídeo do cartão. No computador o download funciona.
  O módulo aceita cookies (`YTDLP_COOKIES`), mas isso usa uma conta do Google no servidor e arrisca o bloqueio dela: só com decisão do dono.
- Imagens e Instagram: grátis. Roteiros: Gemini grátis (cada chamada aparece em Custos).
- Voz: créditos da ElevenLabs. O vídeo horizontal de teste, de 96 a 119 s, custaria perto de 1.000 créditos; o painel mostra a estimativa.
- A VPS tem 1 núcleo: um vídeo é montado de cada vez e o horizontal demora. O painel mostra o andamento e dá para fechar a página.
- Trailers são material de divulgação de terceiros: usar trechos curtos, com narração por cima e crédito (o site já põe na descrição).

## Testar no computador (sem banco, sem crédito)

- Testes: `npx vitest run tests/redes-videos-db.test.ts` (a partir de `C:\` maiúsculo) e os `*.teste.ts` com `npx tsx --tsconfig tsconfig.json <arquivo>`.
- Vertical: `npx tsx --tsconfig tsconfig.json scripts/video/teste-local.ts`.
- Horizontal: `npx tsx --tsconfig tsconfig.json scripts/video/teste-horizontal.ts --exemplo scripts/video/fixtures/resumo-anime.json --voz falsa`.
  Os trailers de exemplo (`scripts/video/fixtures/anime/`) ficam fora do git.
