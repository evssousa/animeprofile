# Plano: reivindicações de direitos autorais (Content ID) nos vídeos longos

Criado em 2026-12-31, depois que a Lista #3 ("Animes parecidos com Black Clover") levou 5 reivindicações no YouTube.

## Ajustes de 2027-01-01 (retorno do dono sobre a Lista #3 corrigida)

- **Ficha fixa à direita** (ideia do dono): em todo item com ficha, o bloco inteiro fica com o vídeo em 1200 px à esquerda
  (cortes curtos) e o painel à direita. O painel entra uma vez deslizando e, na 2ª metade, cruza para o cartão "posição na
  lista, onde assistir, situação, episódios". Motivo: a tela dividida antiga desenhava o painel de novo a cada corte curto
  (com fade e deslize), por isso "piscava", e durava no máximo 5,5 s. Nos blocos com painel: sem flash nos cortes, sem tremida,
  sem palavra gigante, sem selos; a legenda fica centrada na área do vídeo (margem direita 880). A ficha em tela cheia avulsa saiu.
- **Trechos com problema não apagam mais o vídeo do anime**: no lugar do trailer entra, nesta ordem, o vídeo substituto que o
  dono enviar (em cortes curtos), as imagens que ele enviar (até 5, com movimento) ou a capa e o banner do catálogo. A ficha ou
  a lista só entram se não houver nenhuma imagem. Envio por anime na seção "Problemas com direitos autorais" (arquivos
  `c<item>-f<k>.*` e `c<item>-v.*` na pasta de envios do vídeo).
- **Ficha pelo nome**: item sem anime ligado procura o anime pelo nome exato no catálogo, mesmo sem trailer (`animePorNome`).
  Na Lista #3, o One Piece foi ligado ao id 21 direto no roteiro.

## Como funciona agora (pedido do dono, 2026-12-31, 3ª versão)

1. O vídeo é criado e montado no site e o dono sobe no YouTube.
2. O YouTube aponta os trechos com problema de direitos autorais.
3. Na página do vídeo, seção **"Problemas com direitos autorais"**, o dono anota cada trecho: começo, fim e se é **Vídeo** (a
   imagem) ou **Áudio**. Cada linha mostra o que o mapa diz que há ali ("trailer de Demon Slayer").
4. **"Gerar vídeo corrigido"**: volta ao rascunho (tira a marca de publicado, se houver) e monta de novo, com os **mesmos vídeos**
   da versão anterior e a **mesma semente** do sorteio, então a linha do tempo não muda e os tempos anotados continuam valendo:
   - trecho de vídeo: o que era trailer vira a **ficha técnica do anime** (no bloco dele) ou a **lista de animes** com o item
     aceso (abertura, desfile, fechamento, trechos com vários animes), com 0,4 s de folga em cada ponta;
   - trecho de vídeo ou de áudio: o som do trailer sai e entra a **nossa trilha** (sintetizada, sem direitos de terceiros).
5. O dono sobe a versão nova e vê se resolveu. Os trechos ficam guardados: toda montagem desse vídeo já sai corrigida; se o
   YouTube reclamar de outro trecho, é só anotar mais um. Se a duração mudar (voz regravada), a tela avisa.

**Montagem dinâmica** (todo vídeo no estilo TV, não só o corrigido): o trailer nunca passa em trecho longo seguido. Cortes de
1,6 a 3,2 s em pontos sorteados do trailer (de preferência num corte de cena, sem repetir cena), ficha técnica em tela cheia
(~3 s) e na tela dividida (trailer à esquerda, ficha à direita) em cada item, selos de estreia e onde assistir, e a lista de
todos os animes no fechamento (acendendo um por vez) e na tela final. A duração do vídeo não muda com isso.

Código: `scripts/video/horizontal-tv.ts` (`cortesDinamicos`, `substituirJanela`, `corrigirPlanoTV`, `recortarTrechos`; teste
`dinamico.teste.ts`), `app/video/render/quadros-anime.tsx` + `.server.ts` (ficha em tela cheia, ficha no painel, lista),
`app/video/longo/direitos.ts` + `.server.ts` (teste `direitos.teste.ts`), `components/redes/direitos-painel.tsx`. A ficha
vem do catálogo (`fichaDoAnime` em `fontes/steam.server.ts`) e vai em `BlocoLongo.ficha`. Os trechos ficam na coluna
`reivindicacoes` (o formato antigo do passo 3 é lido e convertido). A tela antiga de reivindicações (diagnóstico por cartão)
saiu; a memória de bloqueios (passo 4) continua valendo só para vídeos novos: no vídeo corrigido os vídeos ficam fixos.

Limites: só no estilo Programa de TV. O Content ID pode reconhecer até cortes curtos; por isso o ciclo "anotar → corrigir →
subir de novo" continua sendo a garantia.

## Histórico (versões anteriores desta ferramenta)

## O que aconteceu e por quê

- Em cada item da Lista, o vídeo usa o **trailer oficial do anime** (`anime_catalog.trailer_youtube`, baixado pelo yt-dlp em
  `fontes/steam.server.ts` → `video-materia.server.ts`). No estilo TV, o **som do trailer** fica baixo por baixo da voz.
- O trailer de um item aparece em **vários lugares**: no bloco do item, no gancho (se ele é o destaque), no fechamento (um
  trecho de cada item) e na tela final. Por isso o YouTube aponta "quase o trecho todo" e às vezes trechos espalhados.
- Reivindicações da Lista #3:
  | Reivindicação | Tipo | Efeito | Origem provável |
  |---|---|---|---|
  | Demon Slayer: Castelo Infinito (filme) | visual | **bloqueado no mundo** | trailer do item Demon Slayer (Aniplex) |
  | I-BULL "ibuWhile" | áudio | **bloqueado em alguns países** | música de fundo de algum trailer |
  | One Piece (trailer oficial) | visual | sem impacto (monetização) | trailer do item One Piece |
  | Wistoria | visual | sem impacto | trailer do item Wistoria |
  | "MSL JFPV FINAL" | visual | sem impacto | provavelmente o trailer japonês do Mashle |
- Quando o vídeo termina, a pasta de trabalho é apagada e **não sobra registro de qual trecho veio de qual trailer**. Só os
  capítulos ficam (`captions.capitulos`).

## A ideia em 3 partes

1. **Mapa de fontes** gravado a cada montagem: cada pedaço do vídeo diz de qual item e de qual trailer (YouTube id, canal) veio
   e se o som dele estava tocando.
2. **Tela "Reivindicações do YouTube"** no vídeo pronto: o dono copia os trechos que o YouTube mostra em "Mais detalhes", o
   sistema diz de qual item veio cada um e já sugere a correção. Um botão aplica tudo e monta de novo.
3. **Memória de fontes problemáticas**: o que bloqueou uma vez não volta. Trailer que bloqueou a imagem vira imagens; trailer
   que bloqueou o som entra mudo; canal que bloqueia sempre (Aniplex) é evitado de cara.

## Parte 1: mapa de fontes

- Migration `094_video_fontes.sql`:
  - `ALTER TABLE video_longos ADD COLUMN fontes JSON NULL AFTER captions, ADD COLUMN reivindicacoes JSON NULL AFTER fontes;`
  - tabela `video_fontes_bloqueadas` (parte 3).
- Tipo (núcleo, `app/video/longo/fontes-video.ts`, puro):
  ```ts
  interface TrechoFonte { ini: number; fim: number; bloco: number; item: string; onde: "gancho" | "bloco" | "fechamento" | "telaFinal";
    youtubeId?: string; canal?: string; origem: "trailer" | "envio" | "imagem" | "trilha"; som: boolean }
  ```
  `mapaDoPlano(plano, roteiro, mudos)` monta a lista a partir do `planoTV` (visuais `trailer`/`dividido` viram trechos de trailer;
  `imagem` vira "imagem"; bloco mudo com plano B vira "trilha"). Junta trechos vizinhos iguais.
- `materiais` do bloco ganha `youtubeId` e `canal` (já temos os dois em `videoDoYoutube`; hoje só vai o crédito).
- `gerarLongoTV` devolve `fontes` e `concluirLongo` grava na coluna. `reabrirLongo` **não** apaga `fontes` nem `reivindicacoes`.
- Vídeos antigos (sem mapa, como a Lista #3): o diagnóstico cai nos capítulos (`captions.capitulos`), que dizem o item pelo
  tempo. É menos preciso no gancho e no fechamento, e a tela avisa isso.

## Parte 2: tela "Reivindicações do YouTube"

Fica na página do vídeo (`admin/videos-youtube-video.tsx`), seção nova depois de "Publicar no YouTube", aberta por padrão
quando já existe reivindicação. Linguagem simples, uma reivindicação por cartão, botões grandes.

**Entrada (por reivindicação):**
- Nome (opcional, colado do YouTube; ex. "I-BULL - ibuWhile").
- Tipo: `Imagem` · `Som` · `Imagem e som` (no YouTube: "Visual" / "Áudio").
- Efeito: `Bloqueado no mundo` · `Bloqueado em alguns países` · `Sem impacto no vídeo`.
- Trechos: "de 1:23 a 2:10", com botão "+ outro trecho" (o YouTube às vezes mostra vários).
- Atalho: caixa "Colar o texto de Mais detalhes". Uma função pura (`lerReivindicacao(texto)`) tira os horários (`m:ss` ou
  `h:mm:ss`), o tipo e o nome, e preenche os campos. O dono só confere.

**Diagnóstico (função pura `diagnosticar(fontes, reivindicacao)`):**
- Cruza cada trecho com o mapa e soma os segundos de sobreposição por item e por fonte.
- Resultado no cartão, por exemplo: "Vem do trailer do **Demon Slayer** (canal Aniplex): 0:45–1:20 no item e 6:30–6:34 no
  fechamento (95% do trecho reivindicado)."
- Som reivindicado num trecho só com trilha sintetizada ou voz: "Esse trecho não tem som de trailer. Confira o horário." (não
  sugere nada às cegas).

**Correção sugerida (o dono pode trocar antes de aplicar):**
| Reivindicação | Sugestão padrão | Outras opções |
|---|---|---|
| Imagem, bloqueado | **Item só com imagens** (sem trailer) | Enviar um vídeo seu para o item · Usar outro vídeo do YouTube (colar link) · Tirar o item do vídeo |
| Som, bloqueado | **Trailer do item sem som** (entra a trilha sintetizada) | Item só com imagens |
| Imagem e som, bloqueado | Item só com imagens | as acima |
| Sem impacto | **Deixar como está** | Trailer sem som · Item só com imagens |

- "Item só com imagens" precisa de imagens suficientes: hoje a Lista usa **uma** (a arte do catálogo). Passa a usar banner +
  capa do catálogo e, se o dono quiser, fotos da matéria escolhidas numa grade (o mesmo componente "Imagens deste capítulo" do
  [plano do vídeo de tema](plano-video-tema.md), passo 16). Com menos de 2, o cartão pede para escolher.
- Novo campo no bloco: `trailerUso?: "normal" | "sem"` (sem = só imagens no estilo TV também; hoje só o clássico escolhe visual
  por cena). O `somTrailer: "mudo"` que já existe cobre o som.
- Botão final **"Corrigir e montar de novo"**: grava as reivindicações, aplica as escolhas no roteiro, registra as fontes na
  memória (parte 3), reabre e aprova. Só vale para vídeo **não publicado**.
- Vídeo **já publicado**: o botão vira "Gerar versão corrigida" (para subir de novo, se o dono quiser) e a tela mostra também
  a receita para o editor do YouTube Studio: "Cortar segmento 0:45–1:20" e "Remover música em 3:10–3:40", com os horários do
  mapa (cobrindo também gancho e fechamento, que o YouTube às vezes nem lista).

## Parte 3: memória de fontes (prevenção)

- Tabela:
  ```sql
  CREATE TABLE video_fontes_bloqueadas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    youtube_id VARCHAR(20) NULL, canal VARCHAR(120) NULL,
    bloqueia ENUM('imagem','som','tudo') NOT NULL,
    motivo VARCHAR(200) NULL, longo_id INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY ix_vfb_yt (youtube_id), KEY ix_vfb_canal (canal)
  );
  ```
- Preenchida pelo botão "Corrigir" (só reivindicações com bloqueio) e por uma lista "Canais que sempre bloqueiam" na
  configuração dos vídeos (começa com **Aniplex**, da reivindicação real da Lista #3).
- `materiaisDoBloco` consulta antes de usar o trailer:
  - vídeo ou canal com `imagem`/`tudo` → item sem trailer (só imagens) e o log diz o motivo;
  - vídeo com `som` → entra com `somTrailer = "mudo"`.
- No cartão do item, antes de montar: aviso "Este trailer já bloqueou um vídeo (Lista #3). Vai sair só com imagens." com
  opção de enviar um vídeo seu.
- Mais uma opção na configuração: **"Som dos trailers por padrão: com som / sem som"**. Com "sem som", todo item entra mudo com a
  trilha sintetizada, e o dono liga o som item a item. Música em trailer é a causa mais comum de reivindicação de áudio, e não
  dá para prever qual trailer tem música registrada. Padrão: a definir pelo dono.

## Ordem de execução

1. ✅ (2026-12-31) `materiais` com `youtubeId`/`canal` + `trailerUso: "sem"` ("Só imagens", vale nos dois estilos) + banner e
   capa por item + **trailers sem som por padrão** (decisão do dono; `somTrailerPadrao` na configuração, `"normal"` antigo = padrão,
   `"com"` = com som). A trilha sintetizada é uma faixa contínua por clima e cobre também gancho, desfile, fechamento e tela
   final quando não há trailer com som; sem nenhum item com som, ela fica a −10 dB sob a voz. A migration 094 ficou para o passo 2.
2. ✅ (2026-12-31) Migration 094 (colunas `fontes` e `reivindicacoes`, tabela `video_fontes_bloqueadas`) + mapa de fontes
   (`app/video/longo/fontes-video.ts`, teste `scripts/video/testes/fontes-video.teste.ts`), gravado nos dois estilos. Formato:
   `{ versao: 1, total, itens: [{ nome, origem: youtube|envio|imagens, youtubeId?, canal? }], imagem: [...], som: [...], musica? }`,
   cada trecho `{ ini, fim, fonte: trailer|imagem|fundo|trilha|musica, bloco?, onde }`. A voz não entra. "Refazer" não apaga o mapa
   (ele é trocado só quando a nova montagem termina). Vídeos montados antes disso não têm mapa: a parte 3 usa os capítulos.
   Era: Migration 094 + mapa de fontes (`fontes-video.ts`, testes de `mapaDoPlano`) gravado na montagem.
3. ✅ (2026-12-31) Tela de reivindicações: `app/video/longo/reivindicacoes.ts` (puro: `lerReivindicacao`, `diagnosticar`,
   `aplicarCorrecoes`, teste `reivindicacoes.teste.ts`), `reivindicacoes.server.ts` (registrar, excluir, corrigir) e
   `components/redes/reivindicacoes-painel.tsx` na página do vídeo pronto (e no rascunho, se houver reivindicação). Cada
   reivindicação guarda o diagnóstico de quando foi registrada e os itens daquela montagem. Ações: só imagens, sem som, outro
   vídeo do YouTube (novo campo `trailerYoutube` no item, também editável no cartão do item) e deixar. "Tirar o item" ficou de
   fora (quebraria a fala do desfile e o "N indicações"). Vídeo publicado: só salva e mostra os cortes para o editor do Studio.
   "Refazer" de um vídeo sem mapa guarda o mapa aproximado dos capítulos. Conferido num banco descartável com Chrome
   (`scripts/video/saida/telas-reiv.mjs`, fora do git): colar, preencher, diagnosticar, validar e corrigir.
   Era: Tela de reivindicações: `lerReivindicacao`, `diagnosticar` (com testes, inclusive a queda para capítulos) e a seção no painel.
4. ✅ (2026-12-31) Memória + troca automática. **Regra do dono: todo item tem vídeo, nunca só imagens** (o "Só imagens" do
   passo 1 saiu da tela; `trailerUso` antigo é ignorado e o editor apaga). `app/video/fontes/bloqueios.ts` (puro, teste
   `bloqueios.teste.ts`) e `bloqueios.server.ts`; migration 096 (coluna `anime_id` e a 1ª regra: canal Aniplex). Na montagem
   (`materiaisDoBloco`): link do item → vídeo enviado → vídeo da matéria (Resumo) → trailer oficial → busca no YouTube
   (`yt-dlp ytsearch10:"<nome> trailer"`, filtra título, duração, reação/review e bloqueios). Vídeo/canal que bloqueia a imagem
   é pulado; o que bloqueia o som entra mudo. Com 2 vídeos do mesmo anime bloqueados, ou sem vídeo liberado, a montagem para
   com erro dizendo o que fazer. A tela de reivindicações sugere "Trocar por outro vídeo" (link opcional), grava o vídeo
   (com o anime) ao salvar/corrigir e tem "evitar todos os vídeos do canal". Configuração dos vídeos: lista dos bloqueios, tirar
   e adicionar canal. Conferido com yt-dlp de verdade (`scripts/video/saida/troca-video.mjs`, fora do git): o trailer da
   Aniplex USA foi pulado e entrou um da Crunchyroll. Limite: o Content ID reconhece as cenas, então o mesmo trailer em outro
   canal pode ser bloqueado também; por isso a regra dos 2 vídeos por anime.
5. Docs: README (status/próximos passos), `redes-e-videos.md` (como usar a tela), histórico.

## Lista #3 agora

- Demon Slayer → só imagens (Aniplex bloqueia qualquer trailer do anime).
- I-BULL → descobrir o item pelo horário em "Mais detalhes" e cruzar com os capítulos; esse item fica sem som de trailer.
- One Piece, Wistoria e Mashle: sem impacto no vídeo. Sem som de trailer, sobra só a reivindicação de imagem (monetização
  dividida ou retida, conforme o dono do conteúdo).
