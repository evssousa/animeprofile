# Plano: divulgação paga no Instagram

Pedido do dono em 2026-12-29. Status: planejado, nada construído. **Começa pela fatia 0 (protótipo) e só segue com o sim do dono.**

## Objetivo

Criar Reels, imagens de feed e stories que mostrem os sistemas do site, para o dono impulsionar, e saber **quantas contas cada peça trouxe**.
A meta é conta criada e usada, não curtida.

## Contexto

- O módulo de Instagram ([redes-e-videos.md](redes-e-videos.md)) só faz peça de **matéria**: toda linha de `social_posts` e `video_jobs` exige um
  `post_id`. Peça de sistema não cabe ali sem gambiarra, então ganha módulo próprio e reaproveita as funções de baixo (arte, voz, trilha, API).
- O contador de visitas já guarda UTM (`visit_dims`, dimensão `campanha`, valor `source / medium / campaign`). Ele ignora `utm_content`: por
  isso o código da peça vai em `utm_campaign`.
- O cadastro **não** guarda de onde a pessoa veio. E `signup_requests` é apagada depois de 48 h (`app/server/cron/jobs.server.ts`).
- O cadastro tem limites que uma campanha pode estourar: 3 pedidos por rede por hora, 6 por dia, 30 por hora no total e 100 contas por dia
  (valores de fábrica). No celular, muita gente divide o mesmo IP da operadora: **pessoas de verdade seriam barradas**.
- Já existem bonecos e quarto voxel próprios (`public/mundo/exemplo/`), o baú do check-in e o pacotinho com a marca do site.

## 1. Campanha

### O que anunciar, em ordem

| Ordem | Sistema | Mensagem | Chamada | Página de destino | Por quê |
|---|---|---|---|---|---|
| 1 | Quarto Otaku | Monte o seu quarto otaku e receba os amigos | Criar meu quarto grátis | `/quarto` | Só o site tem, é muito visual e a arte é toda nossa |
| 2 | Figurinhas | Conta nova ganha um pacote com 9 figurinhas | Abrir meu pacote grátis | `/figurinhas` | O melhor presente de entrada; exige cuidado com a arte |
| 3 | Check-in | Um baú por dia, todo dia | Abrir meu primeiro baú | `/check-in` | Mostra o motivo para voltar; arte nossa |
| 4 | O site inteiro | Um lugar só para a sua vida otaku | Criar conta grátis | `/cadastro` | Para quem já viu uma das outras |

As três primeiras páginas já têm versão de visitante com o botão de criar conta, que volta para o sistema depois da confirmação do e-mail.

**Segunda leva, só depois de ler os números:** Favoritar e seguir animes (aviso de episódio novo no sino) e Quiz. O Quiz não pede conta, então
serve mais ao alcance do que ao cadastro. Missões, Loja, Ranking e Amigos aparecem como apoio, sem anúncio próprio.

**Não anunciar nem citar:** Feed e Blog (desligados pelo dono), Premium, Rubis, Mensagens e Indicações (fechados).

### Regras de texto

- Frases curtas, "você", sem emoji, sem "·" (usar vírgula), sem o nome do dono.
- Não usar "sorteio", "aposta", "sorte" nem "ganhe dinheiro": pacote surpresa e moeda virtual podem ser lidos como jogo de azar. Dizer
  "pacote grátis" e "moedas do site".
- Só prometer o que está valendo. Antes de cada peça, conferir na produção: 9 figurinhas no presente, 3 no pacote do dia, 60 AP no primeiro
  dia, móveis e roupas iniciais grátis. Os números em AP mudam no painel, então **ficam fora das artes**.
- Nada de "milhares de usuários", depoimento inventado ou contagem regressiva falsa.

### Direitos autorais: o que pode e o que não pode aparecer

| Material | Risco | Regra |
|---|---|---|
| Quarto, bonecos, móveis voxel, baú, moeda, logo | Baixo | Usar à vontade. Evitar item que lembre personagem ou marca (conferir pôster, roupa e chapéu de cada cena) |
| Pacotinho geral e o Presente (só a marca do site) | Baixo | Usar |
| Pacote de álbum (tem recorte da capa do anime) | **Alto** | Não usar |
| Figurinhas (mostram personagens protegidos) | **Alto** | Nunca em peça paga. Mostrar só o **verso** e a luz. Borrão ou silhueta do personagem também não |
| Capas, trailers, retratos de quiz, calendário com capas | **Alto** | Não usar em peça paga |
| Nome de anime ou personagem no texto | Médio | Não usar nas peças pagas |
| Música em alta do Instagram | Médio | Não usar: costuma impedir o impulsionamento. Só a trilha sintetizada do projeto |

A página de destino das figurinhas mostra personagens, e a Meta também analisa o destino. Por isso a campanha começa pelo Quarto. Isso reduz o
risco, mas não garante aprovação. Não é parecer jurídico.

## 2. Direção visual: "Miniatura em stop-motion"

O site parece uma casinha de brinquedo sendo montada à mão. Objetos voxel grandes, no centro, sobre um palco liso de uma cor só, movendo-se
em passos (12 quadros por segundo), enquanto o texto entra liso (30). Evitar: moldura de celular flutuando, gradiente roxo, brilho de neon,
colagem de várias telas, texto pequeno e o visual de revista das notícias (foto escura com faixas), que é de outro tipo de post.

**Hierarquia em toda peça:** 1º o objeto, com 55% a 65% da altura útil; 2º a frase, de até 7 palavras; 3º a chamada. A marca fica pequena no topo.

### Tokens

| Cena | Fundo | Texto | Destaque |
|---|---|---|---|
| Quarto (creme) | radial `#fffdf8` → `#f6efe1` 58% → `#e8dcc6` (o `palco-creme` do site) | `#2a1f1c` | `#c2352b` |
| Baú (vinho) | radial `#7a1f27` → `#3b1016` 70% | `#ffffff`, apoio `#ffdcd2` | `#ffb330` |
| Pacote (noite) | `#0d0d0d` com radial `#4a1a16` atrás do pacote | `#f5f5f5`, apoio `#c9c4c4` | `#e0564b` |

- **Fontes** (de `public/fonts`): frase em Outfit 800, entrelinha 0,98, espaçamento -2 px; apoio em Inter 600.
- **Tamanhos em 1080 px:** frase 104 px (mínimo 84); apoio 40; chamada 42; endereço 34. Nada abaixo de 32.
- **Assinatura da campanha:** uma única palavra da frase numa etiqueta na cor de destaque, texto branco (no vinho, `#3a1d00` sobre dourado),
  raio 14 px, giro de -2°, respiro de 6 × 20 px. Só uma por tela.
- **Chamada:** pílula de 96 px de altura, raio 48, na cor de destaque, com a seta de `ui.tsx`. Nos stories e no fim dos vídeos ela diz o
  que fazer, mas não imita botão do Instagram nem cursor de clique.
- **Marca:** logo de 52 px (raio 15) e "Anime Profile" em Outfit 800 de 34 px.
- **Sombra do objeto:** `drop-shadow(0 26px 22px rgb(96 70 40 / .22))` no creme; preto a 45% no escuro. Sem outra sombra.
- **Movimento:** objeto entra com queda de 60 px e amassado de 6% (0,25 s); frase sobe 40 px com opacidade (0,3 s,
  `cubic-bezier(.2,.9,.3,1)`); troca de cena por corte seco no som da batida.

### Formatos e áreas seguras

| Formato | Tamanho | Texto e chamada só dentro de |
|---|---|---|
| Feed e carrossel | 1080 × 1350 (4:5), JPEG | x 72 a 1008, y 72 a 1278 (a grade do perfil corta as laterais) |
| Story | 1080 × 1920, JPEG | x 72 a 1008, y 270 a 1560 |
| Reel | 1080 × 1920, MP4 H.264, yuv420p, 30 q/s, AAC | x 72 a 936, y 270 a 1240 |

- A área do Reel é **mais apertada** que a do módulo de notícias (que vai até y 1500), porque o anúncio ganha botão e legenda por cima.
  O objeto pode passar da área, o texto não.
- Capa do Reel: tudo o que importa entre y 240 e 1680 (corte da grade do perfil).
- Estas medidas vêm do que o projeto já usa e das margens conhecidas da Meta. **Antes da fatia 0, conferir na ajuda da Meta** e ajustar os
  números num arquivo só (`areas.mjs`).

## 3. Primeiras peças

Onze peças. O código é também o `utm_campaign`. A duração de cada cena segue a voz (fala + 0,35 s); os tempos abaixo são o alvo.

### Reels

**`quarto-r1`, "Esse quarto está vazio", 15 s, palco creme**

| Tempo | Imagem | Texto na tela | Narração |
|---|---|---|---|
| 0 a 1,8 | Quarto vazio, só piso e paredes, já montado no 1º quadro. Um boneco entra e olha para a câmera | Esse quarto está **vazio** | Esse quarto está vazio. Por enquanto. |
| 1,8 a 6,5 | Doze peças aparecem uma a uma no ritmo da trilha: tapete, cama, escrivaninha, cadeira, janela, estante, sofá, luminária, planta, TV, máquina de cápsulas, mesinha. No fim as paredes mudam de cor duas vezes | Decore do seu **jeito** | Escolha cada móvel, cada cor, cada cantinho. |
| 6,5 a 9 | Corte para o boneco grande, trocando de visual quatro vezes em cortes secos | Monte o seu **boneco** | Monte o seu boneco. |
| 9 a 11,8 | Dois bonecos dançando sobre o tablado; um terceiro chega acenando | Chame os **amigos** | E chame os amigos para dançar. |
| 11,8 a 15 | O quarto pronto com o boneco no meio. Entram a chamada e o endereço. O último quadro volta ao quarto vazio, para o vídeo emendar | Crie o seu, é **grátis**. animeprofile.com.br | Crie o seu quarto no Anime Profile. É grátis. |

**`pacote-r1`, "Rasga", 12 s, palco noite**

| Tempo | Imagem | Texto na tela | Narração |
|---|---|---|---|
| 0 a 1,5 | O pacotinho Presente enche a tela e treme | Esse pacote é **seu** | Esse pacote é seu. |
| 1,5 a 3,5 | A borda de cima rasga da esquerda para a direita, luz quente sai de dentro | nenhum (o som do rasgo aparece) | silêncio de 0,8 s, só o rasgo |
| 3,5 a 7 | Nove cartas saltam em leque, **todas de verso** (fundo `#181818`, borda dourada, logo). Reflexos de cor passam por elas | **9 figurinhas** no primeiro pacote | Toda conta nova começa com nove figurinhas. |
| 7 a 9,2 | O leque se junta e três cartas caem num calendário simples de blocos | Mais **3** por dia | Depois, tem mais três todo dia. |
| 9,2 a 12 | Uma carta começa a virar e corta antes de mostrar a frente. Chamada e endereço | Quem vem no **seu**? animeprofile.com.br | Quem vem no seu? Descubra no Anime Profile. |

**`bau-r1`, "Um baú por dia", 12 s, palco vinho**

| Tempo | Imagem | Texto na tela | Narração |
|---|---|---|---|
| 0 a 1,6 | Baú fechado no centro, dá três pulinhos | Tem um baú te **esperando** | Tem um baú te esperando. |
| 1,6 a 4 | A tampa abre, moedas saltam e caem empilhando | Abra um por **dia** | Você abre um por dia. |
| 4 a 7,5 | Cartela de 30 casas: carimbos entram em sequência, cada vez mais rápido | Quanto mais dias, **maior** o prêmio | E quanto mais dias seguidos, maior o prêmio. |
| 7,5 a 9,5 | As moedas viram um pacotinho geral e uma luminária do quarto | Troque por pacotes e **móveis** | Troque as moedas por pacotes e móveis. |
| 9,5 a 12 | Novo baú fechado cai no lugar. Chamada e endereço | O primeiro é **hoje**. animeprofile.com.br | O primeiro é hoje, no Anime Profile. |

A tela toda precisa funcionar **sem som**: o texto conta a história sozinho. A narração não ganha legenda palavra por palavra, para não brigar com a frase.

### Feed

| Código | Imagem | Frase | Apoio e chamada |
|---|---|---|---|
| `quarto-f1` | Quarto decorado ocupando 100% da largura, sangrando 30 px de cada lado, y 470 a 1240; boneco em destaque na frente, 1,6× maior que o do quarto | O quarto que você **sempre** quis | "Os primeiros móveis são grátis." Pílula: Criar meu quarto |
| `site-f1` (carrossel de 5) | 1: três bonecos lado a lado de costas para um quarto; 2: quarto; 3: pacote; 4: baú; 5: os bonecos de frente. O piso continua de um slide para o outro | 1: Sua vida otaku num **só** lugar; 2: Monte seu quarto; 3: Colecione figurinhas; 4: Abra um baú por dia; 5: Entra, é **grátis** | Slide 1: "Arrasta". Slide 5: animeprofile.com.br |
| `pacote-f1` | Pacotinho Presente de 620 px de largura, inclinado 8°, quatro cartas de verso saindo por trás | Seu primeiro pacote é por **nossa** conta | "9 figurinhas ao criar a conta." Pílula: Abrir meu pacote |
| `bau-f1` | Metade esquerda: baú fechado, "Hoje"; metade direita: aberto com moedas, "Amanhã tem mais" | Um baú por dia, **todo** dia | Pílula: Abrir o primeiro |

### Stories

| Código | Imagem | Frase | Chamada |
|---|---|---|---|
| `quarto-s1` | Quarto de cima a baixo em zoom, boneco acenando em y 900 a 1450 | Tem um quarto te **esperando** | Monte o seu, é grátis |
| `pacote-s1` | Pacote no centro com o rasgo começado e luz saindo | **Rasga** aqui | 9 figurinhas para começar |
| `site-s1` | Três degraus voxel com quarto, pacote e baú | Crie a conta. Abra o pacote. Monte o **quarto**. | Leva só e-mail, @ e senha |
| `bau-s1` | Baú fechado enorme, luz pela fresta | O que tem no baú de **hoje**? | Abra o primeiro |

No story, a chamada termina em y 1500 e deixa livre a faixa de baixo para o botão do anúncio ou a figurinha de link.

### Legendas

No feed e no Reel o link da legenda não é clicável; o anúncio leva o botão. Reels terminam com "Narração gerada por voz sintética."
Hashtags fixas, no máximo três: `#animebrasil #otakubr` e uma do tema.

- **`quarto-r1`:** Todo quarto começa vazio. O seu pode ter a escrivaninha dos sonhos, a estante cheia e até uma máquina de cápsulas. Monte o
  quarto, vista o seu boneco e receba os amigos no Anime Profile. Criar conta é grátis. Qual seria o primeiro móvel do seu? `#quartootaku`
- **`quarto-f1`:** Sem reforma, sem bagunça e sem limite de pôster. No Anime Profile você monta o seu quarto otaku em 3D e visita o dos outros. Os
  primeiros móveis e as roupas do boneco são grátis. `#quartootaku`
- **`pacote-r1`:** Conta nova no Anime Profile começa com um pacote de 9 figurinhas. Depois, tem mais 3 grátis por dia para completar os álbuns. Você
  é do time que rasga na hora ou guarda para depois? `#figurinhas`
- **`pacote-f1`:** O primeiro pacote é por nossa conta. São 9 figurinhas para começar a sua coleção no Anime Profile. `#figurinhas`
- **`bau-r1`:** Um baú por dia, e a sequência deixa o prêmio maior. Junte as moedas do site e troque por pacotes de figurinhas e móveis para o seu
  quarto. Até que dia você aguenta sem faltar? `#otaku`
- **`bau-f1`:** O baú de hoje já está te esperando, e amanhã tem outro. Entre, abra e comece a sua sequência no Anime Profile. `#otaku`
- **`site-f1`:** Notícias, calendário de animes, figurinhas e um quarto só seu. Tudo na mesma conta, e grátis. Por onde você começaria? `#animes`

## 4. Como gerar

**Decisão: um motor só, no computador.** Cada peça é uma página HTML de 1080 px desenhada como função do tempo. O Chrome sem janela fotografa os
quadros e o ffmpeg monta. Motivos: a VPS tem 1 núcleo e não tem Chrome; o satori não faz 3D nem animação; e feed, story e vídeo saem com o
mesmo visual. O painel recebe os arquivos prontos.

Reaproveitar:

| O quê | De onde |
|---|---|
| Controle do Chrome (abrir, tamanho, foto) | `scripts/video/saida/celular-base.mjs` (fora do git: copiar só o necessário) |
| Recorte do canvas 3D com fundo transparente | `soCanvas` e `png` em `scripts/video/saida/quarto-foto.mjs`, modos `quartos`, `bonecos` e `cenas` |
| Site local com contas de exemplo | `scripts/video/saida/quarto-srv.mjs` (precisa de uma pasta com `cat.json` e `media`; se não existir mais, refazer do catálogo `world_items`) |
| Bonecos e quarto já recortados | `public/mundo/exemplo/*.webp` (servem para o protótipo; para a peça final, recapturar em 2×) |
| Baú, moeda e pacotinho | `app/components/recompensas/Bau`, `app/components/pacotes/PelePacote.tsx` (`tipo="gratis"`), fotografados no site local |
| Voz | `sintetizar` em `scripts/video/elevenlabs.ts`, com a voz escolhida em `/admin/videos`; rascunho com `vozWindows` |
| Trilha e efeitos | `comandoTrilha` (`musica.ts`) e `comandoEfeitos` (`efeitos.ts`) |
| ffmpeg | `caminhoFfmpeg` e `rodar` em `app/video/gerador.server.ts` |
| Publicar | `publicar`, `publicarStory` e `publicarReel` em `app/social/server/instagram.server.ts` |

Stop-motion do quarto: salvar o quarto com 0, 1, 2... 12 peças no banco local e fotografar cada estado com a mesma câmera. A animação é a troca das
fotos, com o quarto inteiro crescendo 2% e voltando a cada peça. Não é preciso animar o 3D quadro a quadro. Para a dança, fotografar
de 12 a 24 poses seguidas e repetir.

### Ferramenta no painel: `/admin/divulgacao`

Grupo "Redes sociais", rótulo "Divulgação", ícone `Rocket`, só `admin`. Peças de `app/components/admin/ui.tsx`, claro e escuro pelos tokens do site.

**Lista**
1. `Cabecalho`: "Divulgação", "Peças prontas para impulsionar e quantas contas cada uma trouxe."
2. Faixa única com quatro números do período (7, 28 dias ou tudo): Entradas, Contas criadas (destaque), Usaram o site, Custo por conta.
3. Filtros em pílula: Todas, Reels, Feed, Stories. Ao lado, o sistema.
4. Galeria das peças na **proporção real**: 2 colunas no celular, 4 a partir de 1024 px, 5 a partir de 1440 px, vão de 16 px, alinhadas pelo topo,
   raio de 18 px. Sobre a imagem só o selo do formato. Embaixo: nome, estado (Falta arquivo, Para aprovar, Pronta, No ar, Encerrada) e "12 contas".
   No hover do computador o Reel toca mudo; com "reduzir movimento", não toca. Foco com contorno `link` de 2 px.
5. Tabela "Resultado por peça", a mais barata por conta no topo. Com menos de 10 contas, selo neutro "Poucos dados" no lugar da posição.

**Peça (`/admin/divulgacao/:codigo`)**
- Computador: prévia grudada à esquerda (360 px) e, à direita, uma coluna de até 640 px. Celular: prévia em cima (68% da largura), depois a
  coluna, e a ação principal na `BarraAcoes`.
- Prévia: a peça com controles de vídeo ou setas do carrossel e o interruptor "Ver área segura", que cobre em vermelho a 25% o que o app tapa.
- Coluna, na ordem: **Baixar** (vídeo, capa, imagens); **Legenda** editável, com contador e "Copiar"; **Link do anúncio** pronto com UTM e "Copiar"
  (o botão vira "Copiado" por 2 s e avisa o leitor de tela); **Aprovar**; **Publicar no Instagram** (fatia 6); **Quanto gastei** (R$, somado à mão);
  **Resultado**.
- Estados: sem arquivo, área de envio com o tamanho esperado; enviando, `Progresso`; tamanho errado, `Aviso` dizendo o recebido e o
  esperado; erro ao publicar, a mensagem da Meta e "Tentar de novo"; **sistema desligado em `/admin/sistemas`, aviso âmbar "O Quarto Otaku está
  desligado, não impulsione" e botão de publicar travado.**

## 5. Medição

- **Link:** `https://animeprofile.com.br/quarto?utm_source=instagram&utm_medium=pago&utm_campaign=quarto-r1`. Na bio e nos posts não pagos,
  `utm_medium=social` e `utm_campaign=bio`.
- **Sem cookie e sem guardar nada no aparelho:** o código é lido do endereço quando o site abre, fica na memória da página enquanto a pessoa
  navega e segue num campo oculto do cadastro. Do pedido em diante fica no servidor, então confirmar o e-mail em outro navegador não perde a origem.
- **Limite:** quem recarrega, fecha ou volta depois conta como "sem origem". O número é um **mínimo**; a comparação entre peças continua justa.
- **Funil por peça:** entradas, pedidos de cadastro, contas confirmadas, contas que usaram (abriram o pacote grátis, fizeram check-in **ou**
  salvaram o quarto) e contas que fizeram check-in em um dia depois do cadastro. Mais o gasto digitado e o custo por conta (gasto ÷ contas).
- **Pixel da Meta: não agora.** Exige consentimento, muda as políticas e envia dados à Meta. Sem ele, a Meta otimiza por visitas ao site, não por
  cadastros. Reavaliar se a campanha virar rotina.

## 6. Impulsionar

1. **Antes:** a conta @animeprofilebr profissional, forma de pagamento da Meta cadastrada, cadastro testado pelo navegador interno do Instagram.
2. **Objetivo:** mais visitas ao site (não "visitas ao perfil" nem "mensagens"). Botão "Cadastre-se" ou "Saiba mais", com o link do painel.
3. **Público:** Brasil, **18 anos ou mais** (os Termos aceitam 16, com autorização do responsável, mas anúncio para menor tem mais restrições), interesses
   anime, mangá, cosplay, cultura japonesa. Um público só no teste, para comparar as peças e não os públicos.
4. **Verba de teste (proposta, não é referência de mercado):** R$ 10 por dia, por 5 dias, para `quarto-r1`, `quarto-f1` e `quarto-s1`: R$ 150 no total.
   Conferir na tela de pagamento se há imposto somado e se impulsionar pelo iPhone cobra taxa a mais (pelo navegador costuma evitar).
5. **Durante:** não mexer nas primeiras 72 h, salvo erro, reprovação ou página fora do ar. Mudar a peça no meio estraga a comparação.
6. **Decidir, com o mesmo gasto em cada peça:**
   - muita gente vê e quase ninguém entra: trocar a abertura (primeiro segundo ou a frase);
   - muita gente entra e quase ninguém cria conta: o problema é a página, não o anúncio. Não aumentar a verba;
   - criam a conta e não confirmam: olhar o e-mail (spam, demora);
   - confirmam e não usam: olhar `/boas-vindas`;
   - a peça com menor custo por conta **que usou o site** fica; a pior sai e dá lugar à próxima da lista.
   - Menos de 100 entradas ou de 10 contas é pouco para concluir: estender o teste em vez de escolher vencedora.
7. **Aumentar aos poucos** (perto de 20% a 30% por vez) e só enquanto o custo por conta couber no valor que o dono definir.
8. **Reprovou:** ler o motivo e não reenviar igual várias vezes, porque reprovações repetidas podem limitar a conta. Se for por direito autoral, encerrar.

Todas as peças podem receber verba, como o dono pediu, mas **em rodadas de três**. Dividir pouca verba em onze não ensina nada.

## Arquivos afetados

- Novos: `scripts/divulgacao/` (`areas.mjs`, `chrome.mjs`, `capturar.mjs`, `gerar.mjs`, `pecas/<codigo>.html`, `base.css`);
  `app/lib/divulgacao/catalogo.ts` (código, formato, sistema, nome, legenda, destino) e `link.ts`; `app/lib/campanha.ts`;
  `app/server/divulgacao/{pecas,resultados}.server.ts`; `app/routes/admin/divulgacao.tsx` e `divulgacao-peca.tsx`;
  `db/migrations/085_divulgacao.sql`; `tests/divulgacao.test.ts`.
- Alterados: `app/routes.ts`, `app/lib/admin-nav.ts`, `app/visitas/client/VisitBeacon.tsx`, `app/routes/cadastro.tsx`,
  `app/server/auth/cadastro.server.ts`, `app/routes/links.tsx`, `app/content/paginas/legal-privacidade.md`, `.gitignore`.

## Passos

### Fatia 0: protótipo para aprovar (nada vai ao ar)
1. Conferir as áreas seguras na ajuda da Meta e gravar em `areas.mjs`.
2. Criar o motor mínimo e gerar `quarto-f1`, `quarto-s1` e o roteiro visual de `quarto-r1` (um quadro por cena), com os recortes que já existem.
3. Desenhar a tela `/admin/divulgacao` e a de peça em HTML, 390 e 1440 px, claro e escuro.
4. Mostrar as imagens ao dono. **Parar até o sim.**

### Fatia 1: medir e deixar o cadastro pronto (antes de gastar um real)
**Feita em 2026-12-29, menos os passos 9 e 10** (esperam o sim do dono). O teste virou `tests/divulgacao-db.test.ts`; a tela também já soma o gasto e copia o link.
5. Migration 085: `signup_requests.campaign VARCHAR(40) NULL`; `users.signup_campaign VARCHAR(40) NULL` com índice `(signup_campaign, created_at)`;
   `campaign_signups (day, code, requests)`, chave `(day, code)`; `promo_pieces (code PK, files JSON, caption TEXT NULL, status, spend_cents INT UNSIGNED
   DEFAULT 0, permalink, media_id, container_id, error, published_at, updated_at)`. Só colunas e tabelas novas.
6. `app/lib/campanha.ts`: lê `utm_campaign` de `location.search` **uma vez, ao carregar o módulo** (com guarda para o servidor), aceita só
   `^[a-z0-9-]{2,40}$` e exporta `campanhaAtual()`. Importar em `VisitBeacon.tsx`, que está em todas as páginas, para o módulo rodar já na entrada.
7. Em `cadastro.tsx`, campo oculto `campanha` preenchido num `useEffect` (o HTML do servidor sai vazio, sem erro de hidratação).
   Em `pedirCadastro`, gravar **só se o código existir no catálogo** (ou for `bio`) e somar 1 em `campaign_signups`; falha na soma não derruba o
   cadastro. Em `confirmarPedido`, copiar para `users.signup_campaign`. Conferir se o "exportar meus dados" (`configuracoes-dados.ts`) precisa do campo.
8. `/admin/divulgacao`, primeira versão: só a tabela "Resultado por peça". Entradas vêm de `visit_dims` (`dim = 'campanha'`, valor
   `instagram / pago / <codigo>`); uso vem de `sticker_pulls` (`kind = 'gratis'`), `check_ins` e `places`.
9. Com o sim do dono, ajustar em `/admin/configuracoes` (Cadastro): por rede 15 por hora e 40 por dia; total de 60 pedidos por hora e 300 contas por dia.
   Conferir o limite diário de envio do e-mail do site e se Turnstile já está ligado.
10. Com o sim do dono, uma frase na Política de Privacidade: "Se você chegou por um anúncio nosso, guardamos o código desse anúncio com o seu
    cadastro, só para saber qual divulgação funcionou."
   (Passos 9 e 10 feitos em 2026-12-29. Depois da campanha, voltar os limites para 3 e 6 por rede, 30 por hora e 100 contas por dia.)
11. Testes, `npm run build`, push, conferir a migration no deploy e fazer um cadastro real com o link de teste.

### Fatia 2: menor pacote publicável
12. Recapturar quarto e bonecos em 2× e finalizar `quarto-f1` e `quarto-s1`. Entregar arquivos, legenda e link. **O dono já pode publicar e testar.**
    **Feita em 2026-12-29.** Arquivos em `scripts/divulgacao/saida/` (fora do git). Link: o botão "Copiar link" de cada peça no painel.
    Legenda do `quarto-f1`: "Monte o seu quarto otaku: escolha os móveis, vista o seu boneco e receba a visita dos amigos. Os primeiros móveis
    são grátis. Crie a sua conta pelo botão do anúncio ou pelo link da bio. #quartootaku #otaku #animebrasil"

### Fatia 3: primeiro Reel
13. Gerar `quarto-r1` com voz de rascunho e mostrar ao dono. Aprovado o ritmo, gerar a voz final uma vez, montar e exportar com a capa.
    **Feita em 2026-12-29, sem narração** (decisão do dono: só texto e sons, desde que dê para entender). Cada cena ganhou uma linha de apoio e o
    tempo é o de leitura (16,6 s). O boneco já está no quarto no primeiro quadro (o site sempre mostra o morador). A regra "nada de dublagem" **foi
    revista pelo dono em 2026-12-30** (fatia 5b); neste Reel a coluna "Narração" da seção 3 serve só de guia para o texto.
    Legenda: "Todo quarto começa vazio. O seu pode ter a escrivaninha dos sonhos, a estante cheia e até uma máquina de cápsulas. Monte o quarto,
    vista o seu boneco e receba os amigos no Anime Profile. Criar conta é grátis. Qual seria o primeiro móvel do seu? #animebrasil #otakubr
    #quartootaku"

### Fatia 4: painel completo
**Cancelada pelo dono em 2026-12-29:** as peças ficam no computador (`scripts/divulgacao/saida/`), sem galeria nem envio pelo painel. Com isso
caem também a fatia 6 (publicar pelo painel) e a 7 (variação no painel). O painel segue só com link, gasto e resultado. Do que estava aqui, só o
passo 15 (bio) não depende disso e fica em aberto.
14. Galeria, tela da peça, envio dos arquivos para `/media/divulgacao/` (seguir a validação dos envios de `uploads.server.ts` e de `adicionarVideo`;
    vídeo até 80 MB), legenda, link, aprovar, gasto e área segura.
15. Em `/links`, seção "Comece por aqui" no topo com Quarto, Figurinhas e Check-in (os que estiverem ligados), com `utm_campaign=bio`.

### Fatia 5: resto da primeira leva
16. `pacote-r1`, `pacote-f1`, `pacote-s1`; depois `bau-r1`, `bau-f1`, `bau-s1`; por fim `site-f1` e `site-s1`. Aprovação por grupo.
    A ordem pode mudar conforme o resultado do Quarto.

### Fatia 5b: peças fixadas do site inteiro (2026-12-30, pedido do dono)
Três posts (todos carrosséis, pedido do dono: `site-f1` e `site-f2` com 6 imagens, `site-f3` com 4) e três Reels (`site-r1` a `site-r3`), sobre o site todo, com o quarto como só um dos
itens. Mesmo visual A e as mesmas regras: sem personagem, capa ou nome de anime, trilha própria.
**Reels com narração do ElevenLabs** (dono, 2026-12-30: o efeito sonoro estava alto demais). A voz fica na frente, a trilha cerca de 20 dB
abaixo e os efeitos são só um toque baixo por cena. As legendas dos Reels terminam com "Narração gerada por voz sintética."
- `objetos.mjs` fotografa baú, pacotinho e medalhas dos componentes reais e empacota as cenas da Loja; `gerar-site.mjs` faz os posts;
  `reel-site.mjs <1|2|3>` os Reels (com `folha`, só a conferência; com `som`, só troca o áudio). Texto falado mudou: gerar a voz
  de novo em `saida/voz/reel-N.mp3` e trocar os tempos em `pecas/voz.js`, que mandam na duração das cenas. Arquivos, legendas e links em `saida/fixados/` (fora do git).
- Desenhos em `pecas/site.js`, `site-posts.html` e `site-reels.html`. Sistema novo ou desligado: trocar a cena e gerar de novo.

### Fatia 6: publicar pelo painel
17. Botão "Publicar no Instagram", com confirmação, usando a conta já conectada. Gravar `container_id` antes de publicar e travar o segundo clique,
    para não duplicar. Story pela API sai **sem figurinha de link**: o painel avisa e sugere postar pelo celular quando ela importar.

### Fatia 7: só se fizer falta
18. "Nova variação": trocar frase, cor e recorte de uma imagem dentro do painel, com modelos em satori. Vídeo continua no computador.

## Riscos e cuidados

- **Repositório público:** nada de chave, verba, resultado ou arquivo final no git. `scripts/divulgacao/saida/` no `.gitignore`.
- **`ELEVENLABS_API_KEY`:** está só no Coolify. Para gerar no computador, o dono a põe no `.env` local. Nunca no chat.
- Loaders usam `routePath` (o `.data` ao clicar). `npm run build` antes do push; testes a partir de `C:\` maiúsculo.
- O cadastro é a parte mais sensível: campanha ausente, inválida ou com erro nunca pode impedir uma conta.
- Afrouxar os limites facilita robô. Olhar `/admin/seguranca` todo dia do teste e voltar aos valores antigos no fim.
- Não ligar nem desligar sistema para a campanha. Antes de cada rodada, conferir `/admin/sistemas`.
- Não mexer na fila das notícias (`social_posts`): peça de divulgação não entra nela.
- Mostrar o produto real: a cena usa móveis e roupas que existem no site.

## Como verificar

- `npx vitest run tests/divulgacao.test.ts` e os testes do cadastro: código válido grava; inválido ou desconhecido é ignorado; sem código o cadastro
  funciona; a soma não derruba o pedido; a confirmação copia o código; o link sai certo; sistema desligado trava a peça.
- `npm run typecheck` e `npm run build`.
- No ar: abrir o link pago num celular, navegar por duas páginas, criar conta, confirmar em **outro** navegador e ver a conta na linha certa.
- `ffprobe`: 1080 × 1920, 30 q/s, H.264, yuv420p, com áudio. Imagens: medida exata e JPEG.
- **Critério de pronto do visual:** ver a peça num celular de verdade (perto de 390 px); a frase se lê em 1 segundo; nada importante sob a área
  segura ligada; só uma etiqueta colorida; o Reel se entende sem som; o objeto ocupa mais da metade da altura útil; nenhum personagem protegido.
- Painel em 320, 390, 1024 e 1440 px, claro e escuro, sem rolagem lateral e usável pelo teclado.

## Perguntas em aberto

1. **Visual:** A, "Miniatura em stop-motion" (este plano, recomendada, a cor muda por sistema); ou B, "Noite na cidade", tudo em fundo quase preto com
   o quarto iluminado por dentro, mais parecido com o site e menos chamativo no feed. O protótipo da fatia 0 sai na A; a B só se ele pedir.
2. **Verba:** R$ 150 no primeiro teste serve? E quanto, no máximo, vale pagar por uma conta que usa o site?
3. **Limites do cadastro:** pode subir para os valores do passo 9 durante a campanha?
4. **Política de Privacidade:** aprova a frase do passo 10?
5. **Figurinhas:** aceita o risco de anunciar a página que mostra personagens, ou elas ficam só em post sem verba?
