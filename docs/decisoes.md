# Registro de decisões

Mais recente no topo. Cada decisão diz o que foi decidido, quando e por quê.

## 2026-12-30: Reels com narração

- **Os Reels de divulgação passam a ter narração do ElevenLabs, com trilha e efeitos bem abaixo da voz.** Por quê: o dono achou o efeito sonoro
  alto demais. Substitui o "nada de dublagem" de 2026-12-29. A legenda avisa que a voz é sintética.

## 2026-12-29: Mensagens (plano)

Pedido do dono: depois do Feed, fazer as Mensagens. [Plano](plano-mensagens.md). O que o plano propõe (o dono confirma pelas perguntas em aberto):

- **Conversa de duas pessoas; grupos antigos só para leitura.** Por quê: grupo aberto com menores de 18 pede moderação própria.
- **Só amigos começam conversa, por padrão; pedidos são opção de cada um.** Por quê: era o padrão do antigo, que não o conferia no servidor.
- **Sem foto, áudio, vídeo, "online" e "visto".** Por quê: maior risco num site com menores, e expõe a rotina da pessoa.
- **A equipe só lê a cópia do trecho denunciado, e cada leitura fica registrada.** Por quê: é conversa particular.
- **Consulta periódica, não SSE.** Por quê: uso pequeno, VPS de 1 núcleo, e o contador do topo aproveita a consulta do sino.
- **Reaproveitar as tabelas `chat_*`.** Por quê: o histórico já está nelas.
- **Contas de teste escolhidas no painel.** Por quê: o "Para mim" só deixa entrar o admin, e conversa precisa de dois.
- **Sem missão nova** (exceção à regra das missões). Por quê: prêmio por mandar mensagem vira spam.

## 2026-12-29: vídeo longo de matéria explicativa (plano)

Pedido do dono: nem todo vídeo é lista; há matéria de cultura otaku e curiosidades. [Plano](plano-video-tema.md). O que o plano propõe:

- **Tipo novo (`tema`), separado da Lista.** Por quê: a Lista fala número, promete item e descarta seções como "O que é…".
- **O painel sugere o formato e o dono troca.** Por quê: título e categoria acertam a maioria, não todos.
- **Imagens da própria matéria e cenas voxel nossas, feitas uma vez no computador.** Por quê: direitos, e a VPS não tem Chrome.
- **Nada de visual novo sem prévia aprovada** (fatia 0).

## 2026-12-29: divulgação paga no Instagram (plano)

Pedido do dono: Reels, feed e stories sobre os sistemas, todos com verba, para trazer cadastros. [Plano](plano-divulgacao-instagram.md). O que o plano
propõe (o dono confirma pelas perguntas em aberto):

- **Quarto Otaku primeiro.** Por quê: a arte é toda nossa, e anúncio com personagem de anime pode ser recusado. Figurinhas só de verso.
- **Módulo próprio, fora da fila das notícias.** Por quê: `social_posts` e `video_jobs` exigem uma matéria.
- **Peças geradas no computador; o painel guarda, mostra, publica e mede.** Por quê: a VPS tem 1 núcleo e não tem Chrome.
- **Medir antes de gastar, sem cookie e sem pixel da Meta:** o código da peça vai no `utm_campaign` e segue até a conta criada.

## 2026-12-28: Blog aberto para todos

Muda, só para o Blog, a decisão de 2026-12-24 de deixá-lo fechado. Quem tem conta já pode publicar, sem aprovação antes: valem as regras do editor (150 palavras, categoria, 3 por dia) e a moderação em `/admin/blog`. Links para baixar jogos ou emuladores não são aceitos (direitos autorais e AdSense).

## 2026-12-28: Quiz aberto para todos

Muda, só para o Quiz, a decisão de 2026-12-24 de deixá-lo fechado. Motivo: o visual foi refeito e as perguntas corrigidas. O Blog abriu no mesmo dia (acima).

## 2026-12-24: sem entrar com Google

O dono decidiu não fazer o login com Google. Quem usava no site antigo cria senha em "Esqueceu sua senha?".

## 2026-12-24: menu do visitante mostra Coleção e Recompensas

Troca a decisão de 2026-11-17 (só logados viam). Motivo: o cadastro abriu e essas páginas já funcionam para visitante, com convite para criar
conta. Continua valendo o interruptor de cada sistema; o HTML segue igual para todos.

## 2026-12-24 — Salvos aberto para todos
Muda, só para os Salvos, a decisão abaixo. Quiz e Blog continuam fechados.

## 2026-12-24 — Metas da versão 1; Salvos, Quiz e Blog continuam fechados
O dono aprovou as metas da versão 1 do [README.md](README.md) e decidiu não abrir Salvos, Quiz e Blog agora. O visual do Blog (fatia 12) fica
para quando ele abrir. **Por quê:** terminar a parte principal antes de abrir mais coisas.

## 2026-12-19 — Instagram e vídeos copiados do respawnou
Pedido do dono: postar notícias e artigos no Instagram como o respawnou e criar vídeos verticais e horizontais para o YouTube. Guia em
[redes-e-videos.md](redes-e-videos.md).
- **Copiar o módulo, não refazer.** O núcleo fica quase igual e o que é do site vai para `app/marca.ts`. **Por quê:** já foi testado lá e uma
  correção serve aos dois sites.
- **Coluna `posts.num` e view `social_materias`.** **Por quê:** o módulo usa id numérico; assim nenhuma consulta dele precisou conhecer UUID.
- **Trailer do YouTube no lugar da Steam:** primeiro o vídeo da própria matéria, depois o trailer oficial do anime no catálogo; sem trailer, só imagens.
- **Nasce desligado e em modo de teste.** Notícia sai sozinha depois de ligada; artigo (carrossel) e todo vídeo esperam o dono.
- **Nada de notícia quente automática, TikTok nem calendário automático do horizontal** por enquanto.

## 2026-12-17 — Cadastro de contas novas (plano)
Pedido do dono: abrir a criação de contas (hoje só entra quem já tinha conta). Plano em [plano-cadastro.md](plano-cadastro.md) (B6 da Parte B).
Decidido (propostas; o dono pode mudar pelas perguntas do plano):
- **Conta só nasce ao confirmar o e-mail.** O pedido fica em `signup_requests` (migration 063) e vira `users` + `profiles` + `wallets` no
  clique do link (botão, POST). **Por quê:** é a barreira principal contra robôs, `users` não se enche de lixo e ninguém "reserva" o e-mail
  de outra pessoa.
- **Anti-robô que funciona sem chaves:** isca, carimbo de tempo assinado, limites por rede e por e-mail, teto global por hora e por dia
  (em Custos → Cadastro), domínios descartáveis (`blocked_email_domains`, com "pai"), domínio sem MX recusado e e-mail canônico (Gmail sem
  pontos e `+tag`). Turnstile só quando `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET` existirem. **Por quê:** abrir sem depender do dono criar chaves.
- **Resposta igual exista ou não a conta** (quem já tem conta recebe um e-mail "Você já tem conta"). **Por quê:** não revelar quem tem conta.
- **Interruptor = sistema "Cadastro" em `/admin/sistemas`**, nasce desligado e só abre com o login em "Todos"; fechado mostra uma tela
  "fechado" com 200 (não 404). **Por quê:** mesmo padrão dos outros sistemas; rollback sem deploy.
- **Idade por caixa de declaração** (16+, autorização do responsável abaixo de 18) gravada em `user_consents` (`idade_minima`); aceite dos
  Termos no próprio cadastro. **Por quê:** os Termos já dizem 16; não guardar data de nascimento sem necessidade.
- **Sem AP de boas-vindas e indicação sem prêmio** (`referrals` pendente). **Por quê:** nada para robô farmar; o pacote grátis de 10
  figurinhas já é o presente.
- **Sem missão nova para o cadastro** (exceção à regra das missões, como no Anuncie). **Por quê:** a ação acontece antes de existir conta.
- **Google fica para depois** (plano próprio). **Por quê:** não existe código de OAuth e depende do cliente do dono.
- Achados que entram na fatia 0: o aviso de reabertura mandaria "Sua conta está de volta" para conta nova (falta `origin = 'supabase'`);
  `/convite/:code` era convite de grupo do chat e `/w/:code` o link curto do WhatsApp (não eram indicação); `/w/:code` volta como redirecionamento.

**Feito em 2026-12-17:** fatias 0 a 8 no ar, com as recomendadas, e o sistema "Cadastro" desligado. Conferido na produção: migration 063,
nenhum usuário sem `email_canon`, abertura em "todos" e o Traefik não confia no `X-Forwarded-For` do visitante (os limites por rede valem).

## 2026-12-16 — Destaques pagos e comentários da matéria patrocinada (plano)
Pedido do dono depois do 1º pedido pago: os "adicionais" do respawnou também aqui (destaques do dia, home, lateral da matéria, matéria de capa
e outras ideias) e comentários abertos à escolha do anunciante. Conferido: o motor de extras (núcleo, tabelas, reserva no pagamento, e-mails)
já está instalado, mas não há painel, formulário nem exibição, e os 4 extras estão desligados. Decidido ([plano-extras-patrocinado.md](plano-extras-patrocinado.md)):
os 4 códigos do núcleo ficam com nomes de anime (Destaque do dia, Card na home, Destaque na lateral, Botão de ação) e entra o código do site
`capa_lista` (Matéria de capa da Central); para isso, **núcleo v3 nos dois sites** (tipo `ExtraCodigo` declarado no `config.ts` de cada site,
`capaMin` por extra, extra novo nasce desligado quando já há tabela de preços), sem mudar o respawnou. Todo lugar pago usa a pílula neutra
PUBLICIDADE e "Conteúdo pago por X", nunca o vermelho editorial; sem patrocinado, as páginas ficam iguais (sem "Anuncie aqui"). **Sem
interruptor novo em `/admin/sistemas`**: a venda é ligada por extra no painel ("Oferecer"), porque desligar a exibição quebraria destaque já
pago; o teste é um pedido real de R$ 1. Comentários: **grátis, fechados por padrão**, o anunciante escolhe no pedido e muda pelo link, o painel
pode fechar e travar, moderação só da equipe; comentário em matéria paga não conta missão nem entra em "Últimos comentários" (migration 062).
Substitui D5 e completa D4/D10 do [plano-anuncie.md](plano-anuncie.md).

## 2026-12-16 — Editor visual do cliente da matéria patrocinada (plano)
Pedido do dono: na seção "04 · A matéria" do link do cliente (animeprofile e respawnou), ferramentas no mesmo formato do editor de Posts do painel,
mais enxutas, com imagem no meio do texto. Causa de não ver a imagem: o "Colocar no texto" só existe na seção 03 e só para a 2ª imagem; o atalho
"+ IMG" do respawnou não veio na instalação. Decidido ([plano-editor-patrocinado.md](plano-editor-patrocinado.md)): **editor pequeno no próprio módulo**
(`app/patrocinado/editor/`, Tiptap avulso por `lazy`, núcleo igual nos dois sites e `tema.ts` por site), e **não** o `EditorTexto` do painel (grava HTML
livre) nem o `app/editor/` do respawnou (não existe no animeprofile e é maior). O banco continua com o texto com marcas (sem migration); entram
`[texto](https://...)` no texto (mantém a decisão do dono de 2026-11-29 no respawnou: links no texto com o limite do pacote) e `[video]` para o lugar do
vídeo; pedidos antigos seguem funcionando (campo de links e vídeo depois do 1º parágrafo). Servidor continua sem confiar no navegador (só texto,
`validarEnvio` com links do texto, teto de 40 mil caracteres, `rel="sponsored"` na página). Substitui a "fase 2" (EDC1–EDC6) do `editor-visual.md` do
respawnou. Ordem: animeprofile primeiro, depois respawnou.

## 2026-12-14 — Anuncie e matérias patrocinadas (plano)
O dono pediu o "Anunciar" do respawnou porque chegam e-mails de quem quer anunciar ou publicar. Plano em [plano-anuncie.md](plano-anuncie.md):
instalar o módulo `app/patrocinado/` do respawnou com as diferenças do animeprofile (posts com UUID e `content_html`, `system_config`, e-mail com
`email_log`) isoladas em dois arquivos de ponte (`site.server.ts`, `blocos.ts`), para o núcleo continuar igual e virar modelo dos outros sites.
**Primeiro a página `/anuncie`** (sem banco, para responder os e-mails logo), depois o fluxo pago em 7 fatias. Editorias só Notícias e Artigos, na
categoria "Publicidade", sem autor; nunca quiz, nota, ranking ou lista. A patrocinada fica fora da home, das "mais lidas", relacionadas, RSS, Google
News, Otaku TV, ficha de anime e links do robô; comentários fechados; **sem missão nova e sem contar para "ler matéria"** (exceção à regra das
missões: não é ação de usuário logado e pagar AP por ler anúncio fere o AdSense). Preços recomendados um pouco acima do respawnou (R$ 19,90 e
R$ 39,90), editáveis no painel. Mercado Pago com **aplicação nova** e prefixo `anp-`; as rotas antigas `/api/public/payments/*` não mudam. Vitrine
(de criadores: mangá autoral, webtoon, canal, arte) e extras ficam para depois do 1º pedido pago; mídia kit nasce desligado. "Anuncie" no rodapé,
Contato, Sobre e padrões editoriais, não no menu lateral.

## 2026-12-13 — Painel Molduras, Emblemas e Receita (plano)
[plano-painel-molduras-emblemas-receita.md](plano-painel-molduras-emblemas-receita.md), no formato das telas do antigo. Sem migration. Item com dono não
se apaga (só sai da Loja); imagem de cosmético é gravada como veio (PNG/WebP/GIF, sem converter, para não perder transparência e animação). **Receita
não finge venda:** sem pagamento integrado não há receita em reais desde 15/11; a tela mostra o fluxo real de AP/Rubis (`wallet_ledger`) e, à parte,
o histórico em R$ do site antigo. Emblema não dá papel no site novo (papéis só em Usuários). Por quê: fechar os 3 últimos itens "em construção" com o
que o banco já tem, sem número enganoso. Compras com `environment` de teste (`sandbox`/`test`) ficam fora das somas em R$, como no painel antigo.

## 2026-12-13 — E-mail de reabertura com layout do site (plano)
O dono achou o teste "muito simples". Layout novo em [plano-email-reabertura-design.md](plano-email-reabertura-design.md): faixa escura
`#111111` com o logo (`/logo-192.png`, único PNG público; nada de SVG/WebP), fio vermelho, cartões com barra `#c2352b`, botão largo e
painel escuro, em tabelas com CSS inline e 600 px, sem fonte externa e sem media query. O texto aprovado não muda; só ganha marcação
(selo "novo", chip no nome do botão "Esqueceu sua senha?"). Por quê: dar a cara do site sem arriscar o envio em Gmail/Outlook.

## 2026-12-13 — Perfil: só a vitrine de figurinhas
Pedido do dono. A "figurinha favorita" da lateral saiu (não dava para escolher e repetia a vitrine, que mostra até 6). A vitrine passa a
aparecer sempre em "Visão geral" (antes sumia em quem tinha "Sobre mim" ou local) e usa a mesma frente de figurinha do álbum
(`FaceFigurinha` em `app/components/stickers.tsx`).

## 2026-12-12 — Sem página de lista de pessoas no quarto

- A página `/quarto/amigos` (aba "Amigos") foi removida a pedido do dono: ia virar um monte de usuários. Ficam "Seus laços", até 4 "Pessoas para conhecer" no quarto e seguidores/seguindo no perfil.

## 2026-12-12 — Amizades e retorno, fatias 4 a 8

- E-mail só com consentimento próprio (`email_social`), separado das novidades; no máximo um de cada tipo por semana.
- O baú só paga com 3 amigos aptos (evita baú com contas falsas).
- A semana da vitrine vira na segunda à meia-noite de Brasília (o plano dizia meio-dia), como o teto social.
- A vitrine gira em blocos, para a semana seguinte sempre trocar quando há mais móveis que vagas.
- Sugestões sem cache em memória (a base é pequena; o plano previa 10 min).

## 2026-12-12 — Amizade nos laços (fatia 3)

- A exigência de amizade só vale com o sistema "amigos" aberto para todos: antes disso ninguém teria como virar amigo e os laços travariam em Colegas.
- Deixar de seguir não reduz o nível já ganho; só as interações e prêmios entre amigos travam.

## 2026-12-12 — Seguir e amigos (fatia 2)

- Seguir é um clique, sem pedido de aceite; amigos = os dois se seguem. Usa a `user_follows` importada do antigo.
- Bloqueio (`user_blocks`) desfaz os follows e corta interação, curtida, laço, recebidas e listas; a outra pessoa não é avisada.
- "Quem pode interagir comigo" e o bloqueio valem nas interações já nesta fatia (o plano previa a 3), para não haver opção sem efeito.
- Aviso de novo seguidor só para quem já enxerga o sistema, no máximo um por dupla a cada 30 dias.

## 2026-12-12 — Quarto: nível "Amigos" vira "Parceiros"; fatia 1 feita

**Dono:** aprovou começar pela sequência que paga e renomear o nível. **Por quê:** "amigos" passa a significar quem se segue.

## 2026-12-12 — Quarto: amizades e motivos para voltar: planejado

**Dono (2026-12-12):** falta um motivo mais forte para voltar, e interações diferentes com amigos (seguidor e seguindo) e com quem
ainda não é amigo. Detalhes em [plano-quarto-amizades-retorno.md](plano-quarto-amizades-retorno.md).

Decisões do planejador (as do dono estão nas 6 perguntas do plano; sem resposta, valem as recomendadas):
- **Amigos = os dois se seguem** (leitura A), sem pedido de aceite. **Por quê:** é a regra do site antigo (`are_mutual_friends`), e
  `user_follows` já existe com os dados importados. Hoje a tabela só é contada: não havia ação de seguir no site novo. "Amigos em comum"
  (leitura B) entra só na descoberta de gente nova.
- **Sem amizade, o laço para em Colegas**, com os pontos guardados. Ao virar amigos, o laço salta e paga os níveis pulados.
  **Por quê:** dá peso à amizade e um caminho claro (interagir → Colegas → seguir um ao outro → Parceiros → Nakama).
- **A 1ª fatia é a sequência que paga + o aviso de risco no sino.** **Por quê:** corrige duas das três fraquezas sem tabela nem tela nova.
- **Teto social único de 150 AP/semana** (laço + marcos + baú) e **conta apta** (3 dias e nível 3, nos dois lados do par) para gerar AP.
  **Por quê:** missões e check-in já estão no teto; contas falsas não podem virar fazenda (a mesma trava do antigo, `_room_reward_ok`).
- **Motivo semanal = vitrine de móveis que troca toda semana**, que é um ralo de AP e não uma fonte. **Por quê:** as semanais das missões
  já estão em 400 de 400 AP.
- **Bloqueio novo (`user_blocks`)** e privacidade da interação (Todos / Quem eu sigo / Só amigos). Quem é bloqueado não é avisado.
- **E-mail de retorno só com opt-in próprio** (`email_social`, separado das novidades), com descadastro em 1 clique, no máximo 2 por semana.
- **Sistema novo "amigos"**, nascendo desligado ("Para mim" para testar), com o HTML do perfil cacheável (estado pelo navegador).

## 2026-12-10 — Missões: planejado

**Dono (2026-12-10):** pausa nas personalizações; criar Missões para os usuários ganharem mais coins, só com o que o site já
tem, e a cada recurso novo acrescentar missões. Detalhes em [plano-missoes.md](plano-missoes.md).

Decisões do planejador (as do dono estão nas 9 perguntas do plano):
- **Tipos de evento no código, missões no banco** (`EVENTOS` + tabela `missions`, migration 050). **Por quê:** missão nova de um tipo
  existente é só uma linha. Tipo novo exige chamar `registrarEvento` no ponto do código, e um teste cobra isso. Vira a regra permanente
  do README.
- **Progresso gravado por evento** (`mission_progress`), não recalculado por SQL como no antigo. **Por quê:** o MySQL/MariaDB não tem a
  cadeia de funções do Postgres; contar na hora é barato e testável.
- **Anti-abuso no servidor** (`mission_events`):
  - repetição por ref (por dia ou para sempre);
  - limite por dia;
  - cronômetro com `started_at` do servidor para a leitura (40 s) e a Otaku TV (60 s).
- **Diária vira com o check-in (meio-dia); semanal na segunda, na mesma hora.** **Por quê:** uma virada só para o usuário entender.
- **Sistema fechado: a missão não aparece nem conta.** Missões de Comentários e Loja nascem desligadas ("preparadas").
- **Tetos de AP** (150/dia para diárias + bônus; 400/semana) validados no painel e aplicados no resgate. **Por quê:** missões são complemento
  do check-in (~40% da renda de quem faz tudo).
- **Tabelas do antigo como histórico, só leitura**, com `legacy_code` nas únicas de nível e sequência. **Por quê:** os códigos antigos
  dependem de contadores que não existem mais, e quem já resgatou não pode receber de novo.
- **Sem Rubis, sem Premium multiplicando e sem trocar missão** por enquanto.

## 2026-12-08 — Loja de personalização: planejado

**Dono (2026-12-08):** a Loja cresce só com personalização de perfil e conta; aprovou os 4 tipos pedidos e mais 15 ideias; cada recurso precisa
ligar e desligar sozinho no painel para ele testar um por um. Detalhes em [plano-loja-personalizacao.md](plano-loja-personalizacao.md).
Decisões do planejador (as do dono estão nas 12 perguntas do plano):
- **Cada recurso é um sistema `p-*`** em `app/lib/sistemas.ts` (grupo "Personalização", `requer: ["loja"]`, padrão desligado; molduras, cores e
  emblemas ligados para nada mudar). **Por quê:** reusa os dois interruptores, o histórico e a prévia do admin.
- **Desligar esconde, não apaga** (filtro na saída por `recursosAbertos` + `filtrarVisual`). **Por quê:** religar devolve tudo como estava.
- **Posse e equipado genéricos** (`user_cosmetics`, `user_slots`) e catálogo em `cosmetic_items`. **Por quê:** recurso novo sem `ALTER TABLE`.
- **Banco guarda chaves de um registro no código**, nunca CSS cru; textos (título, status) só do catálogo; assinatura moderada antes de aparecer.
- **Loja em áreas** (Foto, Nome, Perfil, Comentários, Conta). **Por quê:** 20 abas não cabem.
- **`visuaisDe` em lote.** **Por quê:** página com muitos autores fazia centenas de consultas.
- **Itens em Rubis continuam fora** (decisão do dono de 2026-12-08); a proposta de preços em AP ficou registrada como pendente.

## 2026-12-08 — AP Coins e Loja de perfil: planejado

**Dono (2026-12-08):** ordem = Coins e Loja primeiro; Figurinhas por último. Detalhes em [plano-loja-coins.md](plano-loja-coins.md).
Decisões do planejador (as 6 do dono estão no fim do plano):
- **Saldo de AP visível com Check-in, Figurinhas ou Loja** (Rubis seguem Premium). **Por quê:** AP já se ganha no check-in; esconder o saldo
  até a Loja abrir não faz sentido.
- **Cores do nome e emblemas de nick ganham catálogo no banco** (`cosmetic_items`, migration 035, mesmos ids do antigo); molduras ficam em
  `profile_frames`. **Por quê:** preço editável no painel, nunca no código; a posse importada já usa esses ids.
- **Preço sempre do banco** (no antigo, cor e emblema recebiam o preço do navegador). Compra pela porta única com chave `loja:<user>:<pedido>`.
- **Só se vende em AP agora**; itens de Rubis e de nível não estão à venda, mas quem tem usa. **Por quê:** Rubis/Premium voltam com o pagamento.
- **Equipar na própria `/loja`** (Editar perfil e a faixa do dono só levam até lá). **Por quê:** um lugar só, com provador, como no antigo.
- **Visual aparece só com a Loja aberta**, no perfil (moldura, cor, emblemas), nos comentários (cor e emblemas) e no cartão da conta; o topo
  de 32 px fica sem moldura. **Por quê:** abrir em etapas; moldura pequena fica ilegível.
- **`/pagamentos` e `/rubi` passam para o sistema Premium.** **Por quê:** abrir a Loja não pode abrir páginas de Rubis "volta em breve".
- **"Avatar" vendável = roupas do boneco do Quarto Otaku**, numa fatia depois; a foto do perfil continua grátis.

## 2026-12-08 — Check-in v2: planejado e feito

**Dono aprovou as respostas recomendadas (2026-12-08).** Sequência importada só continua se estava viva no corte de 15/11 (os dias parados cabem nos saves); quem já tinha quebrado recomeça do dia 1, sem perder saves, e o recorde fica. "N pessoas já resgataram hoje" e "você foi o nº N" aparecem só como número.

Detalhes em [plano-checkin-v2.md](plano-checkin-v2.md). Decisões do planejador (as 4 do dono estão no fim do plano):
- **O gatilho da sequência é o 1º resgate no site novo** (interpretação de "confirmar a primeira entrada", a validar). **Por quê:** já é o
  que as regras fazem (conta nova começa no dia 1; importada com último check-in até o corte continua sem gastar save) e não pede migration.
- **Corrigir `faltou` para conta importada** (achado: a tela dizia "Você ficou 22 dias fora. Ao resgatar, 0 saves serão usados").
  **Por quê:** aviso falso que assusta quem volta do site antigo.
- **Sair o bloco "Ganhe ainda mais XP hoje" (notícias e quiz).** **Por quê:** nada credita XP por notícia ou quiz; era promessa falsa.
  Volta quando existir o sistema Missões.
- **A finalidade vem do que já existe**, sem prêmio novo: progresso até o pacote de figurinha (300 AP; primeiro pacote grátis), até o
  próximo nível com o prêmio real de `level_rewards`, até o bônus do dia 30; "Amanhã" com um gancho calculado; contagem de quem resgatou
  hoje. **Por quê:** dá motivo para voltar sem inflar a economia; prêmios novos (meta semanal, boas-vindas) ficam para depois, com migration.
- **Uma tela com um só foco:** cartão herói "Hoje" com o único brilho, calendário leve (detalhe no toque, sem AP/XP em cada peça),
  regras recolhidas, baú em SVG animado só no resgate e nada animado com "reduzir movimento". **Por quê:** pedido do dono; a tela
  antiga tinha 6 blocos com o mesmo peso.

## 2026-12-07 — Comentários das matérias abertos: planejado

Detalhes em [plano-comentarios-materias.md](plano-comentarios-materias.md). Decisões do planejador (as 6 do dono estão no fim do plano):
- **Sistema novo "Comentários"** (grupo Comunidade, requer Meu Perfil), **nasce desligado**; desligado, só a escrita some (API 404) e a matéria
  continua com os comentários antigos. **Por quê:** regra dos sistemas; abrir aos poucos sem mexer no que o público vê.
- **Migration 034** fica com os comentários; as "visitas ao perfil" (antes citadas como 034) vão para o próximo número livre. **Por quê:** visitas
  estão adiadas e sem aprovação.
- **Autor lido ao vivo** de `users`/`profiles`/`wallets`, com `post_authors` só de reserva; comentários novos não gravam em `post_authors`.
  **Por quê:** a cópia em `post_authors` mostrava nome e foto de conta excluída (achado) e tem `slug` único que pode colidir.
- **Importador só apaga `origin = 'old'`.** **Por quê:** `applySnapshot` apagava todos os comentários (achado), o que apagaria os novos.
- **Texto simples, 2 a 1.000 caracteres, respostas de 1 nível, mais novo em cima, editar até 15 min, apagar lógico (texto esvaziado).**
  **Por quê:** sem HTML não há XSS; 15 min corrige digitação sem reescrever conversa já respondida; com 3 visíveis o novo precisa ficar em cima.
- **HTML da matéria igual para todos**; escrita, curtidas e estado da pessoa desenhados no navegador pela `/api/comentarios` (já `no-store`).
  **Por quê:** manter o cache público da CDN.

## 2026-12-07 — Editar perfil e contêiner único: feito (o dono mandou seguir as recomendadas)

Decididas: ideias I1 a I5 (Top animes, redes, vitrine, @ disponível, aviso ao sair sem salvar) **entram**; home no contêiner padrão; sem botão de imagem no Sobre mim (as
imagens que já existem continuam aparecendo); **visitas ao perfil depois** (migration 034); **usuários bloqueados junto com o Social**; exclusão da conta com **7 dias para
desistir**, posts do blog apagados e comentários mantidos como "Conta excluída"; tela "Editar perfil" com as abas Perfil, Conta e Privacidade.
- **Contêiner único:** `app/lib/layout.ts` (`CONTEINER`, `PAGINA`, `PAGINA_SEM_TOPO`); o teste `tests/layout-conteiner.test.ts` impede escrever a largura solta nas páginas.
  O topo e a base seguem o News aprovado (`pt-8 sm:pt-10` e `pb-12`). **Por quê:** o dono viu a coluna de Editar perfil "encolher"; agora todas as páginas têm as mesmas margens.
- **Sem URL livre nas redes:** a pessoa digita só o usuário e o site monta o link (`rel="nofollow ugc noopener"`). **Por quê:** evita spam e phishing no perfil.
- **Aniversário só com dia e mês**, e só se a pessoa ligar "mostrar". **Por quê:** o ano de nascimento protege menores (idade mínima 16, dos Termos).
- **Troca de e-mail só vale depois do clique no link do endereço novo** (botão POST, para leitores de e-mail não gastarem o link) e avisa o endereço antigo.
- **Exclusão:** o pedido só vale se o e-mail de confirmação sair; contas da equipe não podem ser excluídas por aqui; a tarefa `exclusao-contas` roda todo dia às 05:15.

## 2026-12-07 — Editar perfil e contêiner único das páginas: planejado

Detalhes em [plano-editar-perfil.md](plano-editar-perfil.md). Propostas (o dono pode mudar pelas 7 perguntas):
- **Contêiner único** (`app/lib/layout.ts`: `mx-auto w-full max-w-[1328px] px-4 sm:px-8 lg:px-14`, topo `pt-8 sm:pt-10`, base `pb-12 sm:pb-16`) em
  todas as páginas do site. **Por quê:** é o padrão da maioria das páginas e do News já aprovado; em 1440 px dá os mesmos 1068 px de conteúdo de Meu
  Perfil; acaba com a coluna de 720 px que "encolhia" em Editar perfil. Exceções: telas de entrada (`AuthMoldura`), faixas de capa de largura total
  e o painel.
- **Editar perfil em 2/3 + 1/3** como Meu Perfil, com prévia ao vivo (foto e capa) na lateral. **Por quê:** a pessoa vê o resultado enquanto edita.
- **Sobre mim em Markdown com prévia montada no servidor** (mesmo `markdownToHtml` do blog). **Por quê:** a prévia é igual ao perfil e não há risco
  de script no navegador.
- **Campos de sistema fechado não aparecem e o servidor os ignora**; a lista vem do loader de `/configuracoes` (já sem cache). **Por quê:** regra
  do dono e nada piscando depois de carregar.
- **Aniversário nunca mostra o ano** e só aparece se a pessoa ligar. **Por quê:** proteção de menores e LGPD.
- Achado na auditoria: `/salvos` estava fora da regra `no-store`; entra na fatia 0.

## 2026-12-07 — Sistemas com dois interruptores ("Para mim" e "Para todos"): feito

**Feito em 2026-12-07** (fatias 1 a 7). O dono mandou seguir as recomendadas: Blog, Check-in e pacotes ficam ligados para todos; sistema fechado
responde 404 + noindex; Editar perfil, Notificações e o sino ficam fora do catálogo; sem prévia na home; dependências só avisam. Detalhe de
implementação: `proximoEstado` (regra do interruptor) mora em `app/lib/sistemas.ts` (puro, serve ao servidor e à tela); `useSistemas()` está em
`UserMenu.tsx`, ao lado de `useViewer`, para evitar import circular; o 404 de sistema fechado sai com o cache público de 60 s do `server-app.js`
(a mudança chega aos visitantes em até ~3 min), e só pedidos com o cookie do admin são `no-store`.

**Ajuste no mesmo dia (pedido do dono):** sistema desligado responde o **404 comum do site** ("Página não encontrada"), sem a tela "volta em breve" e sem
pista de que o sistema existe (o portão lança `data(null, 404)`; o `ErrorBoundary` da raiz não tem mais caso especial). "Volta em breve" só aparece
onde ela já era a página do recurso ligado sem tela pronta e nas páginas de contas (cadastro, convite).

**Ajustes seguintes (pedidos do dono, 2026-12-07):** (1) a faixa "Site novo no ar. Login, AP Coins e comentários voltam em breve..." (`AvisoContas`) saiu do site, porque os sistemas agora se ligam e desligam; (2) o **login faz parte do sistema Meu Perfil** (não há sistema à parte): o botão "Entrar" do topo e os de "Entre para..." (check-in, notificações) só aparecem com Meu Perfil aberto para todos, e o pílula "Contas em breve" foi removida; o admin entra digitando `/login` (a rota nunca fecha); (3) **AP Coins seguem o sistema Loja e Rubis seguem o Premium** nos chips do topo, na faixa do dono do perfil e nos cartões do check-in; a sequência de check-in segue o Check-in. Ficaram de fora (seguem o sistema onde estão): os textos de recompensa do check-in e a compra de pacotes de figurinhas com AP/Rubis.

Proposta original do plano:

Detalhes em [plano-sistemas-interruptores.md](plano-sistemas-interruptores.md). Pedido do dono: Sistemas de volta no `/admin`, com
um interruptor para o admin (ver enquanto desenvolve) e outro para os demais. Propostas (o dono pode mudar pelas 6 perguntas):
- **Estado em `system_config`, uma linha `sistema.<id>` por sistema** (migration 031 só semeia). **Por quê:** tabela e padrão já existem
  (`contas.abertura`); gravação atômica e `updated_at` por sistema; quem mudou e quando vai para o `admin_log`.
- **Catálogo único `app/lib/sistemas.ts`** (17 sistemas: rotas, arquivos com portão, sitemaps, dependências, padrão); menus marcam
  `sistema` e um teste confere tudo contra o catálogo e a migration. **Por quê:** menus, páginas, painel e SEO lendo do mesmo lugar.
- **"Para todos" inclui o admin** (efetivo do admin = admin OU todos). **Por quê:** não faz sentido o admin não ver o que todos veem.
- **Independente da chave do login**, que continua em `/admin/users`. **Por quê:** sistema diz o que existe; a chave diz quem tem sessão.
- **Desligado = some do menu, página 404 + noindex com "volta em breve", APIs 404, fora do sitemap e da home.** **Por quê:** proteção no
  servidor e nada de casca vazia no Google.
- **Cache intacto:** a lista pública vem no loader da raiz (igual para todos); a prévia do admin é desenhada no navegador pelo `/api/eu`;
  a página só lê a sessão com o cookie `__ap_admin`, e o `server-app.js` marca esses pedidos como `private, no-store`.
- **Estado inicial = o que está no ar hoje**; recursos que não existem (Feed, Missões, Ranking, Mensagens, Loja, Premium, Indicações)
  saem do menu. **Por quê:** deploy seguro; o dono liga aos poucos. Revê a pergunta 5 de 06/12 ("manter no menu com 'volta em breve'").

## 2026-12-06 (plano) — Paridade visual com o site antigo (Lovable)

Detalhes em [plano-paridade-lovable.md](plano-paridade-lovable.md). O dono achou o layout novo bem pior que o do antigo e mandou
decidir tudo por um critério só: **o mais parecido possível com o antigo, salvo risco técnico real**. Decidido:
- **O `/admin` acompanha** a mudança visual (resposta do dono). **Por quê:** painel e site com a mesma identidade.
- **Tema escuro é o padrão** para quem não tem escolha salva (deixa de seguir o sistema); **o claro fica como opção**, com os tokens
  claros do antigo. **Por quê:** é a cara do antigo que o dono conhece; quem já escolheu claro mantém.
- **Paleta neutra do antigo** (preto `#0d0d0d`, cartão `#181818`, lateral `#070707`, vermelho, ouro, rubi) no lugar da quente.
  **Por quê:** pedido explícito.
- **Outfit + Inter hospedadas no site** (`public/fonts`, sem Google Fonts), no lugar da Sora. **Por quê:** iguais ao antigo e sem
  conexão de terceiro; reservas com métricas para não mexer no CLS.
- **Casca e home iguais às do antigo** (lateral de altura total com logo, topo da cor do fundo, rodapé em colunas, home na ordem do
  `routes/index.tsx` antigo); `PageHeader` deixa de ser faixa escura; painéis `night` só na Otaku TV e na revelação de pacote.
  **Por quê:** é o que mais muda a sensação; o "Top 10 claro" sai.
- **Ficam do novo:** lateral recolhível, barra de baixo com "Menu", busca com sugestões, "Agora", instalar app, foco visível, HTML igual
  para todos. **Por quê:** não mudam a aparência do antigo e são melhores.
- **Ajustes por risco técnico:** vermelho dos botões `#c94a40` no escuro (o `#d5584f` do antigo dá 3,9:1 com texto branco) e ouro/rubi
  mais escuros no claro (AA). Top 10 da semana sai da home (fica em `/animes`); recursos que não existem (Feed, VIP, sazonais) não entram.

## 2026-12-06 (plano) — Tela "Meu perfil"

Detalhes em [plano-meu-perfil.md](plano-meu-perfil.md). Propostas (o dono pode mudar pelas 5 perguntas do plano):
- **Uma página só (`/u/:username`) com uma faixa do dono desenhada só no navegador**; `/perfil` continua redirecionando. **Por quê:** o dono
  vê o mesmo que os visitantes (com "Ver como visitante"), uma tela só para manter, e o HTML público continua igual para todos (cacheável).
- **Público:** nome, @, foto, capa, sobre, membro desde, nível, selo Premium, seguidores/seguindo, figurinhas, posts, vitrine, coleção,
  animes favoritos e quarto (quando as visitas abrirem). **Privado (só na faixa do dono):** AP Coins, Rubis, XP exato, sequência e
  check-in do dia. **Por quê:** saldos e sequência são da pessoa; o resto já era público no antigo.
- **Faixa do dono sem endpoint novo:** usa o `economia` que o `/api/eu` já devolve. **Por quê:** menos código e nada de sessão no loader.
- **Vitrine de 6 figurinhas:** fixadas (`user_stickers.favorite`, importada) primeiro, completando com as mais raras. **Por quê:** nunca
  fica vazia para quem coleciona e dá uso a um dado que já existe.
- **Fora agora:** molduras, emblemas, conquistas, "Seguir", mensagens, ranking. **Por quê:** dependem da etapa 3 ou do Social.

## 2026-12-06 (plano) — Design dos menus do painel e do site

Detalhes em [plano-design-menus.md](plano-design-menus.md). Pedido do dono: "menus organizados e bonitos". Propostas (o dono pode mudar
pelas 3 perguntas do plano):
- **Painel em 5 grupos** (Visão geral, Conteúdo, Comunidade, Economia, Sistema) no lugar de 7, sem grupos de 1 item; nada muda em
  endereços, papéis ou telas prontas. **Por quê:** Moderação e Financeiro tinham 1 item cada; Denúncias, Usuários, Blog e Quarto são a mesma
  área (comunidade).
- **"Em construção" recolhido também na lateral do computador** (hoje só na gaveta). **Por quê:** os 6 itens da economia pareciam telas
  prontas e levavam a um placeholder.
- **Um estilo de item só** (`app/components/layout/nav-estilo.ts`) para a lateral do site e a do painel, com os tokens que já existem.
  **Por quê:** as duas barras já eram quase iguais, mas em código copiado; mudar uma esquecia a outra.
- **Contadores só no painel** (denúncias abertas, rascunhos do robô, falhas de fontes, tarefas e e-mails), calculados no loader do
  `/admin` com cache de 30 s. **Por quê:** o painel é `no-store` e exige sessão; o site público não pode ter estado de login no HTML.
- **Menu do usuário em blocos com título** (Administração no alto para a equipe) e **cartão da conta recolhível no alto da gaveta**.
  Continua sem selo "em breve" (decisão de 2026-11-19). **Por quê:** 13 itens sem título num bloco só; na gaveta o menu da conta
  inteiro ficava no meio da lista.

## 2026-12-06 (plano) — Economia, etapa 2: check-in, pacotes, notificações e painel

Detalhes em [plano-economia-etapa2.md](plano-economia-etapa2.md). Propostas (o dono pode mudar pelas 6 perguntas do plano):
- **Regras do antigo como base**, com a lista do que não vale mais (bônus de clã, Rubis de graça, bônus Premium por gatilho em todo crédito,
  sequência de visita automática, Fig Battle, conquistas automáticas). **Por quê:** os 171 voltam encontrando o que conheciam.
- **Valores numa tabela (`economy_config`) editável no painel Custos, com histórico; o código só conhece as chaves.** Chave ausente faz a
  operação falhar fechada. **Por quê:** pedido do dono; mudar preço ou prêmio sem deploy e sem risco de pagar valor errado.
- **Porta única da carteira (`operacao`)**: transação, `FOR UPDATE` na carteira e em toda leitura de estado, chave única por operação
  (`economy_ops`, que guarda a resposta) e extrato único (`wallet_ledger`). Os extratos importados ficam como histórico. **Por quê:** é a regra
  de `arquitetura.md`; clique duplo, duas abas e repetição de rede não pagam duas vezes.
- **Nível sempre calculado do XP** e recompensas de nível pagas na mesma transação em que o XP sobe. **Por quê:** no antigo o nível podia
  ficar desatualizado e a recompensa só saía ao abrir o site.
- **Dia do check-in no servidor, fuso de Brasília, virada ao meio-dia (configurável)**; a primeira vez no site novo continua a sequência de
  quem parou na importação (corte 16/11). **Por quê:** fidelidade ao antigo e a decisão "ninguém perde a sequência".
- **Loja de pacotes só no navegador** (`/api/eu/pacotes`), sem mudar o HTML público de `/figurinhas`; `/check-in` e `/notificacoes` entram
  no `no-store`. **Por quê:** cache da CDN.
- **`importStickers` deixa de apagar figurinha que alguém tem.** **Por quê:** com a coleção real, apagaria figurinhas dos usuários.
- **Migrations 029 (economia) e 030 (pacotes).**

## 2026-12-06 (plano) — Fechar os menus e abrir aos cadastrados em ondas

Detalhes em [plano-fechar-menus-e-abrir-usuarios.md](plano-fechar-menus-e-abrir-usuarios.md). Pedido do dono: "deixar no ponto para liberar
o acesso dos usuários" hoje. Revê o "login só com tudo 100%" (29/11), como o dono já tinha pedido em 05/12. Propostas (o dono pode mudar):
- **Interruptor `contas.abertura` (`fechado`/`lista`/`todos`) em `system_config` + `users.released_at`.** Em `fechado`, sessões existentes
  são ignoradas. **Por quê:** abrir em ondas e desligar na hora, sem deploy.
- **Parte B enxuta:** sessão no banco (`ap_session`, só o hash), senha do Supabase conferida com `bcryptjs` e regravada em scrypt, criar
  ou recuperar senha por e-mail (Zoho), `/aceite` no 1º login; sem cadastro novo e sem Google por enquanto. **Por quê:** 107 das 171
  contas só tinham Google; o link por e-mail resolve sem esperar o cliente OAuth.
- **Contas do banco entram sem papéis nesta fase** (painel só pelo admin das variáveis). **Por quê:** os papéis importados não foram conferidos.
- **Painel:** Eventos sai da barra; Sistemas vira a tela das chaves (abertura e sessões); Segurança, E-mails e Denúncias nascem mínimas e só
  leitura; Figurinhas, Custos e Níveis com a etapa 2; o resto depois. **Por quê:** só o que a abertura exige entra hoje.
- **Menus sem tela continuam no menu**, com página "volta em breve" de recurso (sem falar de login). Comentários e chat seguem fechados.
- **Migration 028** (`sessions`, `login_attempts`, `auth_tokens`, `email_log`, `users.released_at`, linha `contas.abertura`).

## 2026-12-03 (plano) — Navegação no celular, site e painel

Detalhes em [plano-navegacao-celular.md](plano-navegacao-celular.md). Propostas (o dono pode mudar; sem resposta, valem estas):
- **Correções primeiro, sem esperar resposta** (Fatia 1): alvos de toque de 44 px, área segura do iPhone nas barras e gavetas, banner de
  cookies compacto, título do editor que encolhia no celular (regra do zoom do `AdminShell` com exceção `data-grande`), "Para publicar" do
  quiz visível no celular. **Por quê:** são bugs, não mudam o computador.
- **Tudo que depende do aparelho é CSS ou estado depois de montar**, nunca loader. **Por quê:** as páginas públicas saem iguais para todos (CDN 60 s).
- **No celular, "uma coisa por vez"**: lateral com 2 blocos, calendário com um dia por vez, pôsteres em 3 colunas, marketing da home fora;
  o HTML continua completo. **Por quê:** páginas de 10 a 22 mil px; o conteúdo escondido por CSS segue para o Google.
- **Gaveta "Menu" vira central** (atalhos de Otaku TV, Blog e Calendário no topo, sem repetir a barra de baixo). **Por quê:** essas páginas
  só existiam no meio da gaveta.
- **Painel:** barra de ações única (`BarraAcoes`) com área segura, editor de posts em abas "Texto/Detalhes" no celular, barra de baixo própria
  (some nos editores), itens "em construção" recolhidos. **Por quê:** o dono passou a usar o painel no celular e não dava para publicar direito.
- **Fora agora:** decorar o quarto 3D por toque (só quando o `/quarto` abrir com o login); no celular, aviso "melhor no computador".

## 2026-12-02 (plano) — Blog dos usuários: escrita atrás do login, moderação e correções

Detalhes em [plano-blog-usuarios.md](plano-blog-usuarios.md). Propostas (o dono pode mudar; sem resposta, valem estas):
- **Escrita pronta antes do login abrir**, no esquema do quarto otaku: `/blog/editor` e `/blog/dashboard` mostram o "volta em breve"
  até a Parte B; o admin testa de verdade por `/admin/users/:id/blog` ("ver como"). **Por quê:** o login só abre com todos os menus a 100%.
- **Tirar o blog da importação do site antigo** (`importBlog`) antes de qualquer escrita. **Por quê:** a rotina apaga tudo o que não
  veio do retrato; rodá-la de novo apagaria os posts dos usuários.
- **Editor visual** (o `EditorTexto` do painel em modo usuário), HTML limpo por `sanitizeUserHtml`; o Markdown dos importados fica guardado.
- **Categorias fixas do blog** (8) + tags livres (até 5). **Por quê:** as categorias por autor viravam a mesma coisa com grafias diferentes.
- **Publicação direta** com 3 por dia, denúncia e moderação depois; nada automático. Esconder exige motivo, que o autor vê no Meu blog;
  tudo vai para `blog_moderation_log` (migration 027).
- **Estado do leitor só por `/api/blog/estado`** (sem cache); as páginas públicas do blog continuam no cache de 60 s.
- **Curtidas/salvos por +1/−1**, sem recontar a partir das linhas. **Por quê:** 99 contas do antigo não foram importadas e o número cairia.
- **Fora até a economia:** recompensas em AP Coins, limite por VIP/nível e `/blog/criadores` (segue o 302). Comentar fica com o módulo de
  comentários do site.

## 2026-11-29 — Importação enxuta: só o que o site novo usa

O dono pediu "uma limpa" na importação. Saem do pacote (o dump completo continua no PC do dono):
- **controles técnicos do antigo:** `processed_*`, `checkout_attempts`, `anime_notifications_sent`, `user_push_tokens`
  (Firebase antigo), `user_session_rewards`, `notification_tags`;
- **históricos que se recalculam:** `leaderboard_snapshots`, `gacha_pulls` (as figurinhas ficam em `user_stickers`),
  `post_reads`; notificações só as **não lidas** e sem ligação com feed, fórum ou comunidades (2.848 de 10.557);
- **tudo o que seria só arquivo:** quarto otaku e pets (o quarto 3D começa do zero), trocas e pedidos de figurinha,
  clãs, onboarding (todo importado ganha `onboarding_done_at`), `quiz_plays`, `profile_visits`, leituras do blog,
  `reward_config`/`system_config` do antigo. A etapa "Arquivo" saiu; `legacy_rows` (018) fica sem uso.
Resultado: 62 tabelas no pacote (eram 116). **Por quê:** menos tabela espelho para manter, e o que sai não aparece
para o usuário ou se recalcula.


## 2026-11-27 — Parágrafos das matérias de até ~80 palavras

- **O quê:** `splitLongParagraphs` só divide parágrafos com mais de 80 palavras (antes 65; em 17/11, 40), em pedaços de ~48 ou mais;
  a regra do prompt do robô passou a "3 a 5 frases, no máximo 80 palavras" (antes 60).
- **Por quê:** pedido do dono: os parágrafos estavam curtos demais; até 5 linhas no computador está bom.

## 2026-11-26 (plano) — Google Analytics 4 com consentimento por categoria

Detalhes em [plano-google-analytics.md](plano-google-analytics.md).

- **Decisão (proposta; o dono pode mudar, nenhuma bloqueia):**
  - GA4 por gtag.js reaproveitando o `dataLayer` do `consentBootstrap`; script só no navegador, depois do `load` e ocioso, fora de
    `/admin`, `/login`, `/sair`, `/api`, nunca para quem está logado e com a marca `?nao-medir=1` para o dono.
  - Banner ganha **"Personalizar"** com Estatística (GA) e Anúncios personalizados (AdSense) separados; aceitar e recusar continuam
    do mesmo tamanho. `CONSENT_VERSION` 1 → 2 (`{ v, analytics, ads, at }`); v1 "essenciais" migra sem banner; v1 "aceitar todos"
    vale só para anúncios e vê o banner de novo uma vez.
  - Modo de Consentimento **básico** (o GA nem carrega sem permissão), não o avançado.
  - page_view manual por troca de rota (`send_page_view: false`) e "eventos do histórico" desligados no painel do GA.
  - ID como constante pública em `app/analytics/config.ts` (vazio = desligado); nos irmãos, variável `GA_MEASUREMENT_ID` pelo loader da raiz.
  - Eventos: busca pela medição otimizada, `quiz_complete` e `select_content` ("Leia também"). Sinais do Google e personalização de
    anúncios pelo GA desligados; retenção de 14 meses.
  - O `googleCmpApplies()` do respawnou entra no módulo (visitante europeu vê só o aviso do Google; o GA não carrega para ele).
  - A contagem própria (`/api/v`) segue como número oficial; o GA é para comportamento.
- **Por quê:** LGPD e o guia de cookies da ANPD pedem finalidades separadas e recusar tão fácil quanto aceitar; a Política de Cookies
  já promete "só após consentimento"; o volume do site não ativa a modelagem do modo avançado; o dono não pode sujar os dados; e tudo
  num módulo para copiar nos outros 3 sites (decisão de 2026-11, "tudo como módulo").

## 2026-11-26 (plano) — Migração para a VPS no módulo do criasite

Detalhes em [plano-vps.md](plano-vps.md).

- **Decisão (proposta; 7 perguntas ao dono):** mesmo caminho do criasite (Coolify, `mariadb-sites`, Dockerfile, ensaio em
  endereço `sslip.io` com noindex, dump pelo phpMyAdmin, DNS só A e sem AAAA, lições 1 a 13). Próprio do animeprofile:
  dump com gzip; mídia copiada por SSH da hospedagem em tar (recomendado) em vez da lista do dump; uma tarefa `tick` a cada
  5 min no lugar do Cron Job (os horários continuam no código); app com 1 GB; sem CDN na VPS por enquanto; migration 016
  só depois da virada; site antigo mantido 14 dias como volta; `comunidade.` (Lovable) e o `animeprofile-old` fora.
- **Por quê:** o criasite já provou o caminho na mesma VPS; o animeprofile tem banco e mídia muito maiores (milhares de
  arquivos, inclusive alguns sem referência no banco) e o robô publica todo dia, então a cópia por SSH, a janela fora dos
  horários do robô e uma volta disponível reduzem o risco.

## 2026-11-19 (plano) — Topo (navbar) mais rico, sem mudar o HTML público

Detalhes em [plano-navbar.md](plano-navbar.md).

- **Decisão (proposta; 5 perguntas ao dono, nenhuma bloqueia):**
  - **Entram:** busca com sugestões (animes do banco, matérias e quizzes; buscas recentes no aparelho; "Em alta" com o
    campo vazio; atalho `/` e Ctrl+K; diálogo de tela cheia no celular, com o formulário GET de sempre sem JS); botão
    **"Agora"** (≥ 768 px) com última hora, episódios de hoje e tags em alta, e uma bolinha que pulsa só com notícia nova
    desde a última abertura; **"Instalar app"** só quando o navegador oferece (registrar o `sw.js` que já existe e
    corrigir o manifesto herdado: cor roxa e atalhos para páginas "em breve"); **pílulas da equipe** (≥ 1280 px) com o
    robô ("4/10") e os visitantes de hoje, vindas do `/api/eu` só para admin/moderador.
  - **Ficam de fora:** atalhos de seção no topo (repetem a lateral), faixa rolante de última hora, saldos/nível/XP (sem
    economia seriam "0" falso), decoração de datas, menu "Mais" com redes e tema (pergunta ao dono).
  - **Celular (375 px):** nenhum botão novo no topo; a busca ganha sugestões no diálogo e "Instalar o app" vai para a
    gaveta. O nome no avatar passa a aparecer só a partir de 1280 px, para caber o "Agora" em 1024 px.
  - **Dados:** dois endpoints públicos e iguais para todos (`/api/agora`, `/api/sugestoes`), com cache da CDN e do
    `cached()` em memória; são as únicas rotas de `/api` sem `no-store`. As sugestões nunca chamam o AniList.
- **Por quê:** o dono achou o topo simples demais; o topo é a peça presente em todas as páginas. Tudo o que entra usa dado
  real que o site já tem, mantém o cache de 60 s (nada lido da sessão no servidor) e não cria link indexável para o que
  não existe.

## 2026-11-19 (plano) — Próximas telas do painel `/admin`, com a segurança dos loaders antes

Detalhes em [plano-telas-painel.md](plano-telas-painel.md).

- **Decisão (proposta; 10 perguntas ao dono, nenhuma bloqueia):**
  - **Etapa 0 antes de qualquer tela:** todo `loader`/`action` de `app/routes/admin/*` chama `requireAdmin` (não basta o
    layout: na navegação por clique o React Router pede só o loader filho, `/admin.data?_routes=...`, e o do layout não
    roda, então os números do painel ficavam legíveis sem login); `server-app.js` passa a dar `no-store` e `noindex` também
    a `/admin.data` e `/login.data`; `em-construcao.tsx` usa `routePath`. Um teste percorre todas as rotas do admin.
  - **Painel em `/admin`** (pendências, hoje, robô, recentes) e as visitas completas em `/admin/visitas`.
  - **Métricas sem número falso:** audiência e conteúdo com dado real (visitantes, páginas por visita, busca, conclusão
    do quiz, procura pelas contas, rendimento por origem), retrato semanal e registro de decisões (migration 014); o funil
    das contas aparece só como esqueleto "começa quando o cadastro abrir".
  - **Posts:** lista paginada no servidor e editor Tiptap (como no antigo), endereço travado depois de publicado, excluir
    só rascunho, versões e aviso de conflito, agendamento por tarefa de 5 em 5 min, imagens próprias em `/media/painel`,
    e a importação do antigo não sobrescreve matéria editada no painel (`edited_at`, migration 015).
  - **Notícias IA:** 9 abas sobre as tabelas da 012 (sai Desempenho, Tendências e Títulos alternativos por enquanto); o
    painel chama as funções do robô direto, sem o `CRON_TOKEN` no navegador.
  - **Artigos e quizzes por IA numa fila só** (`ai_requests`, migration 016, tarefa `pedidos-ia`), com a cota do Gemini
    dividida e prioridade do robô de notícias. Banco de imagens e ideias de quiz ficam para depois.
  - **Itens da barra:** Agendamentos fica (o site tem `cron_jobs`) e vem logo depois dos 6; recomendado tirar Eventos e
    Sistemas (os sistemas saíram) e, até decisão do dono, WhatsApp e Títulos no Google.
- **Por quê:** é a ordem do dono (primeiro o que o recebimento de usuários exige); o painel precisa estar seguro antes de
  guardar mais dados; reaproveitar o robô, a agenda, o módulo de Visitas e as tabelas que já existem evita refazer o que
  funciona; números de contas zerados confundiriam a leitura.

## 2026-11-19 (plano) — Menus de logado no formato do antigo, sem mudar o HTML público

Detalhes em [plano-menus-logado.md](plano-menus-logado.md).

- **Decisão (proposta; 5 perguntas ao dono, nenhuma bloqueia):**
  - Os itens só de logado saem sempre no HTML, escondidos por CSS (`hidden logado:block`); o marcador `ap_logado` passa a
    levar os papéis (`ap_logado=admin`) e o script do `<head>` põe `data-papeis`, com as variantes `papel-admin:` e
    `equipe:`. Os itens de logado viram link só no navegador e só para quem está logado: o HTML público (e o Googlebot)
    não tem `href` para páginas "em breve". Saem `LOGGED_IN` e `visibleNav()`. Supera a pergunta 3 do plano de login
    (itens `auth` escondidos também para o admin).
  - Papéis sem tabela: tipo `Papel` em `app/lib/papeis.ts` e `podeVer()`; no painel o filtro é no servidor (loader do
    `/admin`), nos menus públicos pelo marcador, confirmado por `/api/eu`.
  - Regra por item: real se a página existe; "em breve" (com selo) se volta com contas/economia/chat e já tem endereço
    pendente; de fora se o sistema saiu, se é atalho pessoal do antigo ou se mostraria saldo falso (AP Coins, Rubis,
    nível, sequência nunca aparecem com "0").
  - Topo logado: só o sino, com estado vazio; Check-in e Mensagens ficam desligados em `HEADER_ACOES`. Menu do usuário
    com os blocos do antigo (`USER_MENU`), mais "Premium"; "Reportar um problema" vai para `/contato`.
  - Painel: barra lateral com os grupos do antigo (`app/lib/admin-nav.ts`), Visitas real, 8 itens "em breve" sem link, os
    que dependem de contas/economia guardados como "depois" e os sistemas que saíram de fora; mesma pele e mesmo
    "recolher" do menu do site; específico do animeprofile (fora do módulo `app/visitas/`).
- **Por quê:** o dono quer os menus montados agora no formato do antigo; o CSS antes da pintura evita o menu pular e o
  erro de hidratação, e mantém o cache de 60 s da CDN; sem links para "em breve" no HTML, o Google não gasta rastreio em
  páginas `noindex`.

## 2026-11-19 (plano) — `/login` só para o administrador; contas de todos depois

Detalhes em [plano-contas-login.md](plano-contas-login.md).

- **Decisão do dono:** por enquanto só o login do administrador e nenhuma conta nova. Importação dos usuários, login
  para todos, Google, SMTP, Turnstile e cadastro aberto ficam para as fases 2 e 3 ("não agora").
- **Decisões do plano (fase 1):**
  - `/login` no formato do site antigo (marca, título, cartão com Google, divisor, e-mail e senha, rodapé), no visual
    novo e dentro da moldura do site; Google visível e desativado com "Em breve"; sem "Esqueci minha senha"; aviso de
    que as contas da comunidade voltam em breve. `/admin/login` redireciona para `/login?redirect=/admin`.
  - O admin continua definido pelas variáveis `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` e `SESSION_SECRET` (sem tabela
    nova, sem migration). Uma função `getViewer(request)` devolve o usuário com `papeis: ["admin"]`, e `requireAdmin`
    passa a conferir o papel; na fase 2 só `getViewer` muda.
  - O cabeçalho lê o estado no navegador (`GET /api/eu`, `no-store`) e só quando existe o cookie marcador `ap_logado`
    (sem segredo); um script no `<head>` evita o "Entrar" piscar. O HTML público continua igual para todos, com
    `s-maxage=60`. `/login` e `/sair` sem cache.
  - Menu do usuário: avatar com a inicial, "Administrador", "Administração" (só com o papel admin) e "Sair". Os itens
    do menu só para logados continuam escondidos também para o admin (`LOGGED_IN = false`).
- **Por quê:** o dono quer entrar pela mesma porta que todos vão usar, sem depender de SMTP, Turnstile ou Google agora;
  ler a sessão no navegador mantém o cache da CDN, que segura o tráfego do site.

## 2026-11-19 (plano) — Contador de visitas próprio, sem cookie, e painel `/admin` sem contas

Detalhes em [plano-painel-visitas.md](plano-painel-visitas.md).

- **Decisão (proposta, falta o dono responder 6 perguntas):**
  - **Coleta:** um sinal do navegador (`sendBeacon` para `/api/v`) depois que a página abre e a cada troca de endereço.
    Sem cookie e sem nada guardado no aparelho; robôs (`isbot`), pré-carregamentos, o admin e recarregamentos em 30 s
    não contam.
  - **Visitante aproximado:** hash de IP + navegador + um sal aleatório que é trocado e apagado todo dia; o IP nunca é
    gravado. Visitantes únicos só por dia (7 e 30 dias mostram a média diária).
  - **Armazenamento:** contadores agregados por dia (`visit_daily`, `visit_pages`, `visit_dims`, `visit_seen`, migration
    013), gravados em lote a cada 10 s. Páginas e origens por 13 meses; totais por dia sem prazo.
  - **`posts.views_count` e `blog_posts.views_count` voltam a andar** pela mesma coleta (30 min por pessoa e matéria), e a
    importação do site antigo não pode mais baixar o número (`GREATEST`).
  - **Proteção:** o login do admin dos sites irmãos (e-mail + hash scrypt + `SESSION_SECRET` em variáveis de ambiente),
    cookie `__ap_admin` assinado, `HttpOnly`, `SameSite=Strict`, `Path=/`, limite de tentativas por IP e global. Troca
    pelo papel `admin` das contas quando elas voltarem, só dentro de `requireAdmin()`.
  - **Reuso:** o módulo `app/visitas/` é copiado para criasite, vibecoin e respawnou; por site mudam só `config.ts`,
    `db.ts` e as cores em `visitas.css`.
- **Por quê:**
  - **CDN:** com o HTML em cache por 60 s, o servidor não vê a maioria das visitas; o `POST` em `/api` sempre chega.
  - **LGPD e banner:** sem cookie e sem dado pessoal guardado, a contagem não depende do banner de cookies (que ainda não
    existe). O site antigo só contava quem aceitava cookies.
  - **Custo:** uma linha por visita (modelo antigo) chegaria a milhões de linhas por ano; agregado por dia fica em
    centenas de milhares no pior caso.
  - **"Em alta" parado:** desde a virada nada somava `views_count`; as matérias do robô ficavam sempre com 0.

## 2026-11-17 (plano) — Otaku TV no esquema do site antigo, com um "palco" escuro

Detalhes em [plano-otaku-tv.md](plano-otaku-tv.md).

- **Decisão (proposta, falta o dono responder 4 perguntas):**
  - **Estrutura do antigo:** player grande no topo (primeiro vídeo parado quando não há `?v=`), "A seguir" ao lado com
    a altura do player, abas e busca, grade só com vídeos de matérias de anime e fileiras "Veja também" das outras
    categorias a cada 12 vídeos.
  - **Acabamento novo:** cabeçalho, abas, player e fila num palco `night` (modo cinema); grade na página clara; largura
    de até 1600 px só nesta página; músicas (AnimeThemes) no mesmo player.
  - **Endereço:** continua `/otaku-tv?v=<id>`, com a canônica da aba e sem `VideoObject` na lista.
  - **Player:** iframe `youtube-nocookie` só depois do clique; toca sozinho só quando a troca vem de um clique na
    visita, nunca em link compartilhado. Trocar de vídeo não roda o loader (`shouldRevalidate`).
  - **Conta:** curtir, salvar, histórico, comentar e "Sessão pipoca" não aparecem até as contas voltarem.
- **Por quê:**
  - **Pedido do dono:** "a página Otaku TV deve ficar no esquema da página do site antigo, parecendo um YouTube", com
    melhoria de layout.
  - **Cache de 60 s e sem cookie:** o que muda por visitante (vídeo tocando) fica no navegador; o HTML é o mesmo.

## 2026-11-15 (plano) — Robô de notícias volta antes das contas, no cron do próprio site

Detalhes em [plano-robo-noticias.md](plano-robo-noticias.md).

- **Decisão:**
  - **Ordem (resposta do dono à pergunta 2 da virada):** a fase A (robô de notícias) vem antes das contas. Isso
    substitui o "durante a lacuna o robô fica parado" da decisão abaixo: a meta é ligar no dia da virada (17/11).
  - **Onde roda (plano):** tarefa `robo-noticias` no cron do site novo (Node + MySQL), sem GitHub Actions. A única
    chave é `GEMINI_API_KEY` (plano grátis, projeto sem faturamento), cadastrada pelo dono no hPanel.
  - **Ligar e desligar:** pelo modo em `system_config.robo` (`desligado`, `ensaio`, `rascunho`, `publicar`), trocado
    por `/api/robo/modo` com o `CRON_TOKEN`. Só liga `publicar` depois de um ensaio com prévias aprovadas.
  - **Proteção do que o robô publicar:** as matérias ganham `origin` (`old` ou `robo`), e a importação do site antigo
    passa a apagar e religar só as `old`.
- **Por quê:**
  - **SEO:** notícia nova é o que mantém o Google e o Google Notícias.
  - **Opção A em vez de GitHub Actions:** o repositório é público (os logs das Actions seriam públicos), o
    agendamento do GitHub já falhou neste projeto, e a tarefa roda depois do `202`, sem o limite de ~55 s da CDN.
- **Pendente:** as 4 perguntas do fim do plano (guia editorial fora do git, teto do primeiro dia, Firecrawl, cota
  fora de anime).

## 2026-11-15 — Virada parcial em 4 dias, sem contas

Detalhes em [plano-virada-parcial.md](plano-virada-parcial.md).

- **Decisão:**
  - **Prazo e escopo (decisão do dono):** o domínio passa ao site novo só com o que já existe: notícias, artigos,
    animes, personagens, Otaku TV, quiz, blog e figurinhas em leitura, páginas legais e contato. Login, moedas, chat,
    quarto, comentar e admin voltam depois, em fases.
  - **Antes de tudo, o resgate:** backup completo do Lovable Cloud (banco, `auth.users` com o hash bcrypt,
    `auth.identities`, lista e arquivos do storage, contagens). Fica fora do repositório, num `.7z` cifrado com
    AES-256, em 2 cópias.
  - **Dois dumps:** um no dia 1, como garantia, e o **dump final** no dia 4, depois da virada. As contas e os saldos
    são importados do dump final.
  - **Imagens:** todas as que o conteúdo usa vão para `/media/<bucket>/<caminho>`, sem recompressão, antes da
    virada. Os endereços são trocados no retrato da exportação.
  - **Páginas que dependem de conta:** dizem "volta em breve" (200 + `noindex`), sem link para o site antigo. Uma
    faixa em todas as páginas e a página `/site-novo` explicam a mudança.
  - **Mercado Pago e descadastro:** as notificações do Mercado Pago e os pedidos de `/unsubscribe` são só guardados,
    para processar depois.
  - **Hora da virada:** dia 3 (17/11) de manhã, deixando o dia 4 de margem para o rollback pelo DNS.
  - **Durante a lacuna:** o robô de notícias fica parado (os workflows do site antigo são desativados).
- **Por quê:**
  - **O prazo:** o Lovable Cloud passou a cobrar créditos, e o site antigo sai do ar no fim de 2026-11-18. Depois
    disso, não há rollback nem como recuperar dados ou imagens.
  - **Fazer as contas a tempo:** em 4 dias não dá para construir contas e economia com segurança. O que os usuários
    não podem perder (saldo, coleção, senha) fica garantido pelo backup.

## 2026-11-15 (plano) — Um sistema só de barra lateral, lido no servidor e com cache curto

Detalhes em [plano-sidebars.md](plano-sidebars.md).

- **Decisão:**
  - **Componentes únicos:** as laterais (matéria, Central, categoria/tag, blog) usam os mesmos blocos de
    `app/components/sidebar.tsx`, escolhidos por tipo de página numa tabela (`SIDEBAR_PRESETS` em `app/lib/sidebar.ts`)
    e lidos no `loader` por `app/server/sidebar.server.ts`.
  - **Cache em memória de 5 a 10 minutos** para os blocos iguais para todo mundo; a importação do conteúdo limpa o
    cache.
  - **Quadro vazio não aparece**, e cada página tem no máximo 5 quadros (a matéria, 6 contando os fixos).
  - **Fica para depois:** o que depende de contas, economia ou feed (ranking, check-in, estatísticas, histórico de
    pulls, lateral do feed) e o anúncio lateral (espera AdSense e banner de cookies). Comunidades, clãs e eventos não
    voltam.
  - **Menu à esquerda do site antigo:** não volta como lateral; ele já virou o topo.
- **Por quê:**
  - **Pedido do dono:** os elementos das laterais do site antigo são importantes, mesmo com o layout novo.
  - **Velocidade e SEO:** dados no HTML do servidor (sem pular a tela ao carregar) e sem uma consulta extra por
    quadro a cada visita.

## 2026-11-14 (plano) — Quiz pontuado no servidor; blog público em `/blog`; figurinhas em `/media`

Detalhes em [plano-quiz-blog-figurinhas.md](plano-quiz-blog-figurinhas.md).

- **Decisão:**
  - **Quiz:**
    - **Gabarito:** a página não recebe o gabarito (`correct`, `result`, `explain`, `minScore`). O servidor confere
      cada resposta do quiz de conhecimento e calcula o resultado no fim.
    - **Partidas:** são contadas sem login, no máximo uma por IP (só o hash) a cada 10 minutos por quiz, e as de
      robô não contam.
    - **Contagem do site antigo:** fica separada da nova (`plays_old` e `plays_new`). Importar de novo não apaga as
      partidas jogadas aqui.
  - **Blog:**
    - **Lista pública:** `/blog` (no site antigo era só para admin; o público lia em `/news?tipo=blog`, que agora
      leva a `/blog` com 301).
    - **`/blog/criadores`:** vai para `/blog` (302) até a economia existir.
    - **Texto:** o Markdown vira HTML na importação, com uma limpeza própria para conteúdo de usuário: sem iframe e
      sem HTML cru, e os links externos com `nofollow ugc`.
  - **Figurinhas:**
    - **Cópia das imagens:** o script no PC copia o arquivo original, sem recompressão, para
      `/media/figurinhas/<hash>`, por um endpoint protegido pelo `CRON_TOKEN`.
    - **Miniatura:** uma WebP de 400 px para as grades, gerada no PC.
    - **`season_albums`:** não vem (nenhuma tela usa, e `seasons` não vem).
- **Por quê:**
  - **Quiz:** no site antigo o gabarito ficava no código da página. Com a regra no servidor, as missões e as
    recompensas das contas já nascem protegidas.
  - **Blog:** `/blog` é o endereço que estava no sitemap, e o Google via só um carregamento.
  - **Figurinhas:**
    - **Pedido do dono:** as imagens não podem perder qualidade.
    - **Supabase:** o servidor continua sem conhecer o Supabase.

## 2026-11-15 — Otaku TV: o que vem do nosso banco e o que vem do navegador

- **Decisão:**
  - **Das matérias e Trailers da temporada:** o servidor lê do nosso banco. Os vídeos do texto das matérias ficam
    em `post_videos`, e os trailers vêm do AniList guardado em `anime_catalog`.
  - **Aberturas e encerramentos:** o navegador chama o AnimeThemes direto, como o site antigo fazia.
- **Por quê:**
  - **AnimeThemes:** a API leva de 6 a 10 s e respondeu 503 durante o desenvolvimento. Num pedido do navegador, uma
    falha mostra um aviso com "Tentar de novo" e não afeta mais nada. No servidor, travaria a página.

## 2026-11-14 — Robôs não disparam buscas no AniList

- **O que aconteceu:**
  - **O robô:** um robô percorreu o sitemap do endereço de teste, ignorando o `robots.txt`.
  - **O efeito:** cada ficha de anime aberta virou um pedido ao AniList, cerca de 1.400 em 20 minutos.
- **Decisão:**
  - **Cota de buscas por minuto e por processo:** fichas de anime ou personagem ainda não guardadas são buscadas no
    AniList dentro de uma cota. Pessoas podem fazer até 20 buscas e robôs até 5, reconhecidos pelo `isbot`
    (`app/server/anime/remote-guard.server.ts`).
  - **Sem cota:** a página responde 503 com `Retry-After` ("volte daqui a pouco"), nunca 404. O Google tenta de novo
    em vez de tirar a página do índice.
  - **Personagens:** ficam fora do sitemap.
- **Por quê:**
  - **Limite do AniList:** é de cerca de 90 pedidos por minuto. Estourar deixaria o site sem dados novos e lento.

## 2026-11-14 — Animes guardados no banco, vindos do AniList

- **Decisão:**
  - **De onde vêm os dados:**
    - **Temporada, em alta e horários:** a tarefa `animes-anilist` busca no AniList, gratuito e sem chave, a cada
      6 horas, e guarda no MySQL. São cerca de 15 pedidos, longe do limite.
    - **Fichas de animes antigos:** são buscadas na primeira visita e renovadas a cada 3 dias.
    - **No site antigo:** o navegador consultava o AniList a cada visita.
  - **Sinopses em português:** as do site antigo, traduzidas pelo Gemini, vêm na exportação. Animes sem tradução
    mostram a sinopse original em inglês, com aviso, até o robô de tradução existir.
  - **Top 10 da semana:** por enquanto é o "em alta" do AniList, preferindo os que estão em streaming no Brasil,
    como no site antigo. Os favoritos dos usuários entram quando as contas forem migradas.
- **Por quê:** a página fica mais rápida, aparece para o Google e continua no ar se o AniList cair.

## 2026-11-13 — Sem "Faça parte"; o site novo não fala com o Supabase

- **Decisão:**
  - **"Faça parte":** a página sai. O endereço antigo leva ao Contato.
  - **Importação do conteúdo, feita do computador do desenvolvedor:**
    - **Quem lê o site antigo:** o script `scripts/exportar-conteudo-antigo.mjs` lê a API pública e envia um retrato
      compactado ao site novo, em `POST /api/importar/conteudo`, protegido pelo `CRON_TOKEN`.
    - **O que o site novo sabe do Supabase:** nada, nem endereço nem chave.
    - **Repetir:** sem duplicar; o que sai do site antigo sai daqui também.
  - **Sem atualização automática:** o site de teste fica com o conteúdo da última exportação. Na hora de desligar o
    site antigo, uma última exportação traz o que foi publicado depois.
  - **Imagens das matérias:** continuam apontando para o armazenamento do site antigo até a importação final dos
    arquivos (fase 6).
- **Por quê:**
  - **"Faça parte":** não é mais necessária (decisão do dono).
  - **Importação:** a ideia é sair do Supabase. Colocar endereço e chave dele no servidor novo, mesmo
    temporariamente, ia contra isso.

## 2026-11-13 — Visual definitivo: "Top 10 claro"

- **Decisão:**
  - **O que muda:** o layout "página de mangá carimbada" sai e entra o "Top 10 claro", escolhido em 4 rodadas de
    opções.
  - **O visual novo:** capa e cabeçalhos numa faixa escura cinematográfica, página clara, fonte Sora, vermelho
    `#c2352b`, Top 10 com números gigantes e figurinhas num painel escuro.
  - **Página inicial:** mantém a divisão de seções do site atual.
  - **Detalhes:** em [design.md](design.md).
- **Por quê:**
  - **Reprovação:** o primeiro layout ficou diferente demais do site atual.
  - **Escolha:** o dono quis uma evolução bonita, que os usuários reconheçam.

## 2026-11-12 — Contas por último; visual novo com a mesma marca

- **Decisão:**
  - **Ordem:** primeiro tudo o que não precisa de conta (layout, páginas institucionais, notícias, artigos,
    animes, quiz). Cadastro, login e o que depende deles ficam por último.
  - **Visual:** a marca continua (logo e vermelho `#bb0000`), com acabamento novo, no nível do respawnou: "página de
    mangá carimbada" (ver [design.md](design.md)).
  - **Fontes:** Dela Gothic One nos títulos e M PLUS 2 no texto, no lugar de Outfit e Inter.
  - **Páginas de texto:** escritas em Markdown (`app/content/paginas/`). Mudar um texto legal não exige mexer em
    código.
  - **Textos legais atualizados para o site novo:**
    - **Operadores:** Hostinger no lugar de Lovable, Supabase, Cloudflare e Resend. Google Gemini no lugar do gateway
      do Lovable. Entraram o Firebase, o Turnstile e o Mercado Pago, que já eram usados e não estavam listados.
    - **Removidos:** Stripe e assinaturas legadas, eventos e os cookies antigos de sessão (`sb-*`) e de telemetria
      (`ap_pv_*`).
  - **Contato:** a página ganhou formulário (antes era só o e-mail). As mensagens ficam no banco, e o painel admin
    vai listá-las.
- **Por quê:**
  - **Ordem:** o dono quer deixar as contas para o fim.
  - **Visual:** o pedido foi melhorar o layout sem que os usuários estranhem.
  - **Textos legais:** precisam dizer a verdade sobre quem trata os dados.
- **Pendente antes da virada:**
  - **Datas de atualização:** conferir as datas e a versão dos Termos e da Privacidade (a mudança de operadores é
    material: pede novo aceite no login).
  - **Banner de cookies:** fazer, antes de ligar Analytics ou AdSense.

## 2026-11-12 — Arquitetura do site novo

- **Decisão:**
  - **Contas próprias:**
    - **Senhas antigas:** são conferidas no formato bcrypt do Supabase. As senhas novas usam `scrypt`.
    - **Sessão:** fica num cookie `HttpOnly`.
    - **Google:** login com cliente OAuth próprio.
  - **Regras no servidor:**
    - **Onde ficam:** as 813 funções e as regras de segurança do banco viram módulos TypeScript em `app/server/`.
    - **Dinheiro e coleção:** passam por transação, trava de linha e chave única contra pagamento duplicado.
  - **Carteira separada do perfil:**
    - **Onde ficam os saldos:** na tabela `wallets`.
    - **Extrato:** toda movimentação de AP Coins e Rubis grava uma linha no extrato.
    - **Contadores da semana e do mês:** são calculados a partir do extrato.
  - **Tempo real por consulta periódica:** a cada 3 s com o chat aberto e a cada 60 s para avisos, mais o push do
    Firebase.
  - **Uma entrada só no cron da Hostinger** (`/api/cron/tick` a cada 5 min), com a agenda das tarefas no banco.
  - **Imagens das redes sociais:** geradas com `satori` + `sharp` no próprio servidor, sem navegador e sem
    GitHub Actions.
  - **Conteúdo das matérias:** continua em HTML.
  - **Endereço de teste:** `novo.animeprofile.com.br`. O domínio principal só é ligado na virada.
- **Por quê:**
  - **Tudo na Hostinger, sem custo extra:** nenhuma dessas peças depende de serviço pago.
  - **Mesmo modelo do respawnou:** aproveita o que já funciona lá.
  - **O que os usuários não podem perder:** saldo, coleção e login.
- **Detalhes:** [arquitetura.md](arquitetura.md), [banco-de-dados.md](banco-de-dados.md),
  [enderecos.md](enderecos.md) e [deploy-hostinger.md](deploy-hostinger.md).

## 2026-11-12 — O que continua e o que sai, item a item

- **Decisão:**
  - **Continuam:** mensagens diretas (com o histórico), quarto otaku e pets, Otaku TV, blog dos usuários,
    comentários nas notícias e os quizzes gerados no painel admin.
  - **Saem:** eventos, Rádio, Liga semanal e os pedidos de matéria e de quiz feitos pelos usuários.
- **Por quê:** continua o que é usado ou guarda algo dos usuários. Com 171 usuários e um banco pequeno, trazer o
  histórico inteiro do que fica é simples.

## 2026-11-12 — Sem jogos e sem versão em inglês; só a branch main

- **Decisão:**
  - **Fora do site novo:** os jogos (Fig Battle e Jogo da Memória) e a versão em inglês (`/en`). Não vêm nem as
    telas nem os dados.
  - **Repositório:** só a branch `main`, sem `develop`. Cada push em `main` publica.
- **Por quê:** menos coisa para construir e manter. A versão em inglês dobraria o trabalho de cada tela.
- **Consequência:** os endereços `/en/...` e os dos jogos levam, com redirecionamento permanente, para a página
  equivalente em português ou para a mais próxima.

## 2026-11-12 — O site antigo congela

- **Decisão:** nenhuma melhoria ou alteração no site antigo enquanto o novo é construído.
- **Por quê:** para não precisar refazer no novo o que mudar no antigo, e para o inventário não mudar no meio do caminho.

## 2026-11-12 — O que não vem para o site novo

- **Decisão:**
  - **Recursos que saem:** Stripe, Clãs, Fórum e Comunidades. Não vêm nem as funções nem os dados.
  - **Feed:** continua como recurso, mas as publicações antigas não vêm, porque o feed se renova sozinho.
- **Por quê:** não são mais usados. Menos coisa para manter significa menos custo.

## 2026-11-12 — O que precisa vir

- **Decisão:** usuários (com as mesmas senhas), figurinhas, AP Coins e Rubis vêm obrigatoriamente. O resto está em
  [inventario.md](inventario.md).
- **Por quê:** é o que os usuários construíram. Perder isso seria sentido por eles.

## 2026-11-12 — Recriar do zero, tudo na Hostinger

- **Decisão:**
  - **Onde:** o Anime Profile é recriado num repositório novo e público (portfólio, todos os direitos reservados),
    no mesmo modelo do respawnou: React Router + Express no Node.js da Hostinger, MySQL, migrations aplicadas
    ao iniciar, cron da Hostinger e `docs/` como memória.
  - **Repositório antigo:** vira `animeprofile-old` e continua privado.
- **Por quê:**
  - **Custo:** o Lovable saiu caro, e o Supabase cobraria à parte no futuro.
  - **Tudo num lugar só:** todos os sites, os atuais e os próximos, ficam na Hostinger.
  - **Melhoria:** a recriação permite melhorar a arquitetura.
  - **Repositório limpo:** o antigo tem o `.env` com chaves no histórico e nunca pode virar público.
- **Consequências:**
  - **Contas:** passam a ser feitas pelo próprio site (antes, pelo Supabase).
  - **Permissões:** a checagem sai do banco e vai para o servidor.
  - **Tempo real:** o chat e as notificações passam a buscar novidades a cada poucos segundos (o plano Business não
    aceita conexão permanente).
  - **Arquivos:** ficam no disco da Hostinger.

## 2026-11-19: menus de logado (respostas do dono)

- Sem selo "em breve" nos menus de logado: tudo será construído antes de importar as contas dos outros usuários, testando com o admin (`animeprofile`).
- Topo logado: Check-in, Mensagens e sino, como no antigo (sem saldos nem nível por enquanto). Blog e Figurinhas só para logados.
- Barra do painel mostra os itens do antigo (26, sem "Ver escritório" e sem WhatsApp); telas feitas na ordem listada no README (3b3), primeiro o que o recebimento de usuários exige.
- Quarto otaku do painel será refeito com three.js; Títulos no Google, Sistemas e Agendamentos a reavaliar.
- Menu WhatsApp removido do painel (não será mais usado, 2026-11-19). "Níveis e recompensas" virou "Níveis" e "Custos e recompensas" virou "Custos".

## 2026-11-26: sem dump final; contas a partir do dump de 15/11
- O dono decidiu não fazer o dump final do Lovable: a importação das contas, saldos, figurinhas e senhas usará
  `C:\Users\evsli\animeprofile-backup\animeprofile_261115.backup` (validado em 2026-11-15: 171 usuários, 64 com hash bcrypt,
  114 identidades do Google, 2.235 `user_stickers`). O que mudou no site antigo entre 15/11 e o fim dele (check-ins, coins, compras)
  não vem; a lacuna conta a partir de 15/11 (ver pergunta 4 do [plano-virada-parcial.md](plano-virada-parcial.md), Premium).
- Exportação de conteúdo encerrada: a final rodou em 17/11 (970 matérias) e o Supabase antigo, conferido em 26/11, segue com as
  mesmas 970, sem matéria nem comentário novos. O `scripts/exportar-conteudo-antigo.mjs` não precisa rodar de novo.
- O subdomínio `comunidade.` não existe mais; a zona DNS ficou sem nenhum registro do Lovable (DMARC agora para o contato).

## 2026-11-29: contas fase 2 planejada (planejador)
- **Prioridade:** as contas de todos passam à frente (havia "não agora" desde 19/11), porque há usuários esperando para
  voltar. Plano em [plano-contas-fase2.md](plano-contas-fase2.md), 9 entregas; o que o usuário precisa primeiro é entrar
  com a conta antiga e ver o perfil.
- **Como o dump chega ao app:** restaurado num PostgreSQL 17 descartável na VPS e exportado como pacote JSON Lines numa
  pasta `700` montada só leitura (`/data/importacao`). Por quê: o app não ganha dependência de PostgreSQL e o pacote é
  fácil de conferir e de apagar (LGPD).
- **Ensaio = a mesma rotina dentro de uma transação desfeita (`ROLLBACK`).** Por quê: o ensaio não pode divergir da importação.
- **Login aberto por interruptor** (`contas.login_aberto`, padrão fechado): dá para importar e testar com contas reais antes de abrir.
- **Sem limite global de tentativas** (10 por IP e 8 por conta em 15 min, na tabela `login_attempts`): o global de 30 da
  fase 1 travaria a abertura.
- **Admin das variáveis vira acesso de emergência** por 30 dias depois da abertura; o dono passa a entrar pela própria conta importada.
- **Migrations 016 (contas), 017 (perfis), 018 (importação).** A tela "Artigos com IA", que o plano das telas chamava de
  016, usa o próximo número livre quando for feita.
- Pendentes com o dono (recomendadas no plano): abrir antes de terminar as telas de logado; Google depois, com "criar senha
  pelo e-mail" na abertura; aceite obrigatório dos Termos; e-mail de aviso em lotes.

## 2026-11-29: primeiro importar tudo; login só com o site 100% (decisão do dono)
- **Decisão do dono:** "No momento só importe as informações e contas dos usuários, mas não abriremos o login ainda até
  terminar todos os menus e telas e tudo 100% do site. Primeiro temos que importar tudo de informações que tínhamos no
  animeprofile-old, como contas, avatares, figurinhas dos usuários, molduras, emblemas, coins, rubis e etc."
- **Consequência no plano** ([plano-contas-fase2.md](plano-contas-fase2.md)): Parte A (agora) = importação completa em 6
  etapas (contas, perfis, economia, coleção e cosméticos, social, arquivo) + tela Usuários só leitura, 7 entregas,
  migrations 016–021. Parte B (login, e-mails, perfil, cadastro, aviso, Google, ações na tela Usuários) só depois. As
  perguntas sobre a abertura deixam de valer agora; a decisão anterior de "abrir antes" fica sem efeito.
- **Importar, arquivar ou descartar:** tabela de usuário que tem recurso no site novo vira **espelho** (mesmos nomes e
  colunas, IDs do Supabase); a de recurso que será refeito com outro formato (quarto otaku 3D, trocas, onboarding) é
  **arquivada** como JSON em `legacy_rows` (fica no MySQL, com backup diário); a dos recursos que saíram (inventário §9)
  é **descartada** e nem entra no pacote. Por quê: não perder nada do que é do usuário sem desenhar agora telas que ainda
  não existem.
- **DDL gerado do esquema real do dump** (`esquema.jsonl` → `scripts/import/esquema-para-mysql.mjs`) e revisado à mão,
  depois de confirmar tabelas e colunas (passo 1.3). Por quê: cerca de 80 tabelas e migrations imutáveis.
- **Histórico completo** (check-ins, extratos, pacotes) em vez do recorte do inventário, salvo resposta contrária (pergunta 1).

## 2026-11-29: contador de visitas usa idioma, não país (passo 14 do painel de visitas)
- O app roda na VPS com Coolify e o Traefik recebe o acesso direto, sem CDN na frente: nenhum cabeçalho de país chega
  ao `/api/v`. Fica a dimensão **idioma do navegador** (resposta recomendada da pergunta 3). Base de IP → país (DB-IP
  Lite) fica de fora: daria trabalho de atualização mensal por um dado que o Google Analytics já mostra.
- Módulo pronto para os irmãos: guia de instalação em `app/visitas/README.md`.

## 2026-11-29: Artigos com IA no cron do site (tela 5 do painel)
- **Gerador portado do worker antigo** para `app/server/robot/artigos/` e roda na tarefa `pedidos-ia` (minuto 50 de cada hora, até 2
  pedidos). Usa a mesma fila de modelos e a mesma contagem de uso do robô de notícias, mas só chama o Gemini com **10 chamadas de sobra**
  no dia por modelo (pergunta 7, recomendada). Por quê: a cota grátis é a mesma e as notícias são o que traz visita.
- **Migration 022** (o plano dizia 016; 016–021 foram da importação).
- **Assinatura** (pergunta 6, recomendada): modo comunidade = autor de IA escolhido por `pickAuthor`; com opinião = autor do último post
  feito no painel por uma pessoa (sem ele, sem autor; o dono escolhe no editor).
- **Imagens (pedido do dono, 2026-11-29):** cada seção ganha uma imagem já usada nas matérias publicadas do mesmo anime (no lugar
  do banco de imagens do antigo e das cenas da Crunchyroll); a capa é o banner do AniList ou, sem ele, a capa grande de uma matéria do anime.
- **Fora desta entrega:** o tipo "quiz" (vira a
  tela Quizzes); links inventados são removidos antes de gravar (só ficam os da lista que o robô recebeu).

## 2026-11-29: biblioteca de mídias do editor sem tabela nova
- A biblioteca do editor de Posts lê as imagens direto de `posts` (capa e `<img>` do texto), sem tabela de mídias. Por quê: é onde
  estão todas as imagens já usadas, e a tela Mídias (com envio, apagar e organizar) continua na fila do painel; quando ela existir, a
  biblioteca pode passar a ler da tabela dela. Imagens enviadas no painel e nunca usadas numa matéria não aparecem.
- Alinhamento da imagem no texto vai em `<figure data-align="center|full">` (o sanitizador já aceitava `data-align`).

## 2026-11-29: tela Quizzes (tela 6 do painel) e ajustes do site público
- **Quizzes:** regras puras em `app/lib/quiz-regras.ts` (o editor mostra "Para publicar" com a mesma regra que o servidor confere);
  imagens do quiz passam a aceitar `/media/...` (antes só https, e as enviadas no painel seriam descartadas). Pedido à IA na mesma fila
  dos artigos (`kind = 'quiz'`), até 1 quiz por rodada depois dos artigos, com a mesma reserva de cota das notícias.
- **Home:** a seção Artigos deixou de pular os artigos que estão na capa grande (um artigo novo ia para a capa e sumia da seção).
- **Matéria:** a parte fixa da lateral (a partir de "Em alta") rola sozinha quando é mais alta que a tela; o texto dividido para o anúncio
  do meio ganhou espaço entre os blocos (sem anúncio, o 1º parágrafo ficava colado no 2º).

## 2026-12-01: quarto otaku 3D planejado (planejador)
- **Plano:** [plano-quarto-otaku.md](plano-quarto-otaku.md). Começa pelo painel (catálogo, montador de móveis, kit inicial, quarto
  de teste), que não depende de contas nem de economia; `/quarto` dos usuários, visitas e loja ficam para depois delas.
- **Recomendado (esperando o dono, perguntas 1 a 3):** móveis em **blocos descritos em JSON** (como o QG), não `.glb` nem sprites;
  quarto de **duas paredes** com câmera ortográfica limitada; o executor monta um kit de 24 móveis. Por quê: mesmo visual do QG,
  ~2 KB por móvel, sem arquivo para hospedar nem licença, cores trocáveis e poucas chamadas de GPU com instâncias.
- **Banco preparado para mudar de ideia:** `room_items.format` (`blocos`/`gltf`) e `model_url` já na migration 023; `rooms.user_id`
  nulo serve ao quarto de teste e aos modelos do painel.
- **three.js só nas rotas do quarto** (`lazy`, checagem de WebGL no navegador, `frameloop="demand"`), conferido no manifesto do build.
- **Fora do começo:** pets (voltam como móvel animado, sem fome) e toda a economia do quarto antigo (energia, água, plantas, produção,
  concursos), que o dono reavalia na fase da economia.

## 2026-12-01 (mais tarde): quarto otaku revisto com a visão do dono
- **Visão do dono:** tudo voltado a anime e cultura otaku; nada "quadradão" (formas arredondadas, chibi/brinquedo); um **avatar**
  com roupas e acessórios trocáveis é a peça central; a arquitetura não pode impedir um futuro "metaverso" (praça, eventos, lojas).
- **O que mudou no plano** ([plano-quarto-otaku.md](plano-quarto-otaku.md)), substituindo as recomendações da entrada anterior:
  - **Formato:** sai "blocos retos como o QG"; entra **primitivas arredondadas em JSON** (caixa e cilindro arredondados, cápsula,
    esfera, toro, perfil girado, formas extrudadas prontas) com **traço de anime** (material toon de 3 tons + contorno). `.glb` só
    para itens especiais, na entrega 4. Por quê: é o único caminho realista sem modelador 3D em que móveis, roupas e boneco ficam
    no mesmo estilo, e continua leve (~2–4 KB por item, geometria fundida por item).
  - **Avatar:** boneco chibi de 2,5 cabeças com 12 ossos (grupos que giram, sem esqueleto com pesos), rosto desenhado em textura,
    10 slots de itens + escolhas grátis de base (pele, olhos, cabelo), animações por código (parado, andar, sentar, deitar, acenar).
  - **Base do "metaverso":** cena genérica de "lugar" (o quarto é um tipo), **catálogo único** (`world_items`, móveis e roupas),
    **avatar independente do quarto** (`avatars`), estado do boneco serializável e campo reservado de "porta". Fora: multijogador,
    chat no lugar, NPCs, eventos ao vivo, mapas grandes.
  - **Migration 023** passa a se chamar `023_mundo.sql` (`world_items`, `places`, `place_pieces`, `avatars`) no lugar de `room_*`.
  - **Entregas:** 1 motor + catálogo + montador de móveis; 2 avatar + provador; 3 quarto de teste com o boneco; 4 opcional
    (`.glb`, tampos, modelos); 5 em diante dependem de contas/economia.
- Perguntas que bloqueiam: formato (recomendado: formas por código), traço (recomendado: desenho animado com contorno) e, antes do
  avatar, proporção (recomendado: chibi).

## 2026-12-01 (noite): entrega 4 do quarto otaku planejada (planejador)
- **Pedido do dono:** "pode seguir para a entrega 4". Plano na seção "Entrega 4" do [plano-quarto-otaku.md](plano-quarto-otaku.md),
  passos 32 a 62, em 3 fatias que vão ao ar separadas: tampos → quartos-modelo → `.glb` (a mais arriscada por último, com recorte mínimo).
- **Tampos sem coluna de peça-mãe:** a peça em cima (`surface = 'sobre'`) guarda a célula do chão; a base é a única peça de chão
  não-tapete naquela célula. Por quê: peças de chão nunca se sobrepõem e o layout vai inteiro a cada salvar, então não há ambiguidade
  nem referência órfã. Células do tampo numa coluna nova (`world_items.surface_cells`, migration 024) e não no JSON do modelo, para a
  migration poder preencher o kit que já está no banco. Mover/girar a base leva os de cima; tirar a base tira os de cima (Ctrl+Z).
- **`.glb` sem dependência nova no servidor:** o arquivo chega já comprimido (meshopt, preparado no gltf.report); o servidor confere com
  um leitor de GLB próprio (tamanho, triângulos pelos accessors, sem esqueleto/animação/arquivo externo) e relê o arquivo ao salvar.
  Só móveis, 1 variante; desenhado com o mesmo toon + contorno; `GLTFLoader` só por `import()` quando aparece um `.glb`.
- **Quartos-modelo** reaproveitam o editor do quarto de teste (componente `EditorLugar`); foto do palco ao salvar; a migration 024 dá
  descrição, status, foto e ordem a `places`. Cópia de lugar genérica (`copiarLugar`) já serve à entrega 5.
- **Segurança achada ao planejar:** o salvar do quarto de teste aceitava qualquer id de lugar vindo do formulário; passa a conferir
  que é o lugar do painel (fatia B, passo 44).

## 2026-12-01 (noite): entrega 5 do quarto otaku planejada, com prévia no painel
- **Decisão do dono:** "Fazer agora, com prévia": o quarto e o boneco de cada usuário ficam prontos **atrás do login fechado** (o login
  segue fechado até todos os menus e telas estarem 100%, decisão de 2026-11-29) e o admin testa pela ficha do usuário ("ver como").
  Plano na seção "Entrega 5" do [plano-quarto-otaku.md](plano-quarto-otaku.md), passos 63 a 91, 5 fatias que vão ao ar separadas.
- **Inventário agora (migration 025, `world_inventory`, com `qty`)**, mesmo sem loja: a regra de posse vale desde o primeiro salvar e o
  admin pode dar/tirar itens para testar (origem `painel`). O kit inicial não entra na tabela: sempre disponível, sem limite de cópias.
- **Regra "não arranca":** o limite de cada item é `max(cópias no inventário, cópias já salvas no quarto)` (kit inicial ativo: sem
  limite). Tirar algo do kit ou do inventário não tira do quarto nem do boneco; só impede pôr mais. Por quê: ninguém perde o quarto por
  mudança no catálogo.
- **Prévia sem sessão de usuário:** rotas `/admin/users/:id/quarto` e `/avatar` com `requireAdmin`; o usuário vem só da URL; o lugar é
  achado pelo `user_id` (id do formulário ignorado). As telas da prévia são os mesmos componentes da página pública.
- **Rotas públicas fechadas:** `/quarto` e `/quarto/avatar` saem do "volta em breve" genérico para módulos próprios que, sem usuário
  (hoje sempre), mostram o mesmo "volta em breve"; `quarto` entra na regex de `no-store` + `noindex` do `server-app.js` no mesmo commit.
- **Retrato do boneco** (`avatars.face_url`, WebP 256 px) tirado no navegador ao salvar; no perfil (B4), recomendado mostrar para quem
  não tem foto.
- **Quarto antigo:** não há o que converter (a importação enxuta de 2026-11-29 não trouxe `room_*`); a compensação da entrega 7 lê o
  `.backup` do PC do dono. Visitar quartos de outros fica para a entrega 6.

## 2026-12-01 (noite): entrega 6 do quarto otaku planejada (planejador)
- **Mesma linha da 5:** visitas, curtidas e vitrine prontas atrás do login fechado (constante `VISITAS_ABERTAS = false`, vira `true` na B5)
  e testáveis pelo painel em `/admin/quarto/vitrine/ver[/:username]?como=<usuário>` (curtir e denunciar gravam como aquele usuário).
  Plano na seção "Entrega 6" do [plano-quarto-otaku.md](plano-quarto-otaku.md), passos 92 a 124, migration 026, 7 fatias.
- **Endereços:** visita em `/u/:username/quarto` (mora dentro do perfil da B4; `/quarto/:username` colidiria com `/quarto/avatar`) e vitrine
  em `/quartos`. As duas com `no-store` + `noindex` (regex do `server-app.js`), fora dos sitemaps, com Open Graph para compartilhar. Por quê:
  conteúdo de usuário, fino e com nome de pessoa; sem CDN na VPS, `no-store` não custa desempenho e libera o loader para ler quem olha.
- **Privacidade:** "Todos podem visitar" (padrão, recomendado) ou "Só eu"; "só amigos" depois (sem tela de seguir). Privado, escondido,
  conta inativa e `@` inexistente dão a mesma página 404, para não revelar se o quarto existe.
- **Curtidas:** uma por usuário e quarto, sem contador em coluna (`COUNT` em `place_likes`, para não mexer no `updated_at` do lugar),
  60 por hora por usuário, nenhuma moeda (gancho para a entrega 7).
- **Vitrine:** entra quarto público, não escondido, com foto e pelo menos 5 peças; "Escolhidos pela equipe" + abas Em alta (7 dias), Mais
  curtidos e Novos (pela data da foto).
- **Foto do quarto do usuário:** tirada num palco escondido (como o retrato) depois de cada salvar, com espera de 5 s; o palco principal
  continua sem `preserveDrawingBuffer`.
- **Visitante só olha:** boneco do dono acenando, câmera livre e nome do móvel ao tocar. Passear com o próprio boneco é da entrega 8.
- **Moderação:** admin destaca e esconde (com motivo que o dono vê, registrado em `admin_log`); denúncias numa tabela genérica `reports`
  (quarto agora; comentários, blog e perfil depois) e tela `/admin/denuncias`. Nada automático.

## 2026-12-01 (noite): quarto otaku troca para o visual do QG (pedido do dono; plano do planejador)
- **O quê:** o dono não gostou do traço chibi ("o boneco e tudo deve ser no formato do QG ... parecido com o habbo hotel, mas o formato do QG é
  melhor"). Tudo passa a ser desenhado como o QG do site antigo: blocos (caixas, cunhas, cilindros de poucos lados), `MeshStandardMaterial`
  com luz e sombra real, sem contorno nem toon, câmera ortográfica na diagonal (45°, ~37,6°), palco escuro e quente, boneco de blocos de
  ~1,80 m (pivôs e medidas do `Person3D`) com rosto em pixels 16 × 16 e as animações do QG. Plano em [plano-quarto-visual-qg.md](plano-quarto-visual-qg.md).
- **O que não muda:** motor (Cena, Lugar, instâncias, Quarto3D), regras (grade, caminho, tampos, posse), banco, `lookSchema`, rig de 12 ossos,
  slots de roupa e o JSON v1 dos itens (ganha só a forma `cunha` e o número de lados `n`; as formas arredondadas ficam em "Mais formas").
- **Kits:** redesenhados em blocos com os mesmos slugs, ids, pegadas, alturas, tampos, slots, variantes e pontos. Os móveis já estavam em escala
  real; quem era pequeno era o boneco chibi, então nada de tamanho precisa mudar.
- **Produção sem migration:** botão "Atualizar kit para o visual novo" troca só o `model` dos itens iguais ao kit antigo (cópia congelada
  `kit-*-v1.ts`), apaga a miniatura e as fotos se refazem no navegador; itens editados no montador são listados e só trocam se o dono pedir.
  Por quê: mudar o id quebraria quartos, looks e inventários salvos.
- **Ordem:** antes das fatias B–G da entrega 6 (pausadas; a A, só dados, fica), porque a foto do quarto e a vitrine dependem do visual. O
  `FotoQuarto3D` (passo 98 da entrega 6) nasce neste plano, para refazer as fotos dos quartos-modelo.
- **Habbo é só referência de gênero** (sala na diagonal com bonecos); nenhum nome, arte ou elemento dele. O estilo é o do QG, do próprio dono.

## 2026-12-01 (noite): quarto otaku em voxel chibi (pedido do dono; plano do planejador)
- **O quê:** depois do QG no ar (pixelado com `PIXEL = 4`), o dono achou boneco e móveis "muito quadriculados" e mandou duas referências de
  estilo (voxel art chibi e bonecos isométricos de blocos). O pedido "formas menos quadradas/arredondadas" foi **substituído** por voxel
  chibi: cabeça grande (0,56 de 1,26 m, 44%), corpo e pernas curtos, mãos e pés em cubo, tudo de cubinhos de 3,5 a 5 cm com 2–3 tons, acessórios
  grandes e angulosos. Plano em [plano-quarto-voxel-chibi.md](plano-quarto-voxel-chibi.md).
- **Como:** forma nova `voxel` no JSON v1 (uma grade com paleta e tom por cubinho, texto RLE, só as faces expostas são desenhadas), gerada por
  helpers puros e determinísticos (`voxel.ts`); sem editor de cubinhos no montador por enquanto. Por quê: caixas soltas estourariam o limite de
  partes (40) e desenhariam faces escondidas.
- **O que não muda:** rig de 12 ossos, `lookSchema`, slots, ids, pegadas, tampos, pontos e variantes dos kits, motor/luz/câmera do QG. Móveis em
  escala real; o boneco é que fica com 1,33 m. **Sem pixelação de render:** o "mais pixelado" do dono era mais detalhe em cubinhos; a
  renderização em fração da resolução (`PIXEL`) foi desfeita e a cena fica nítida.
- **Produção:** boneco e roupas sobem juntos (os pivôs mudam); "Atualizar kit" compara com o v1 **e** com a cópia congelada do kit de blocos.
- **Referências só de estilo:** nenhum personagem, nome ou arte das imagens.

## 2026-12-06: economia da etapa 2

- **Porta única com idempotência** (`economy_ops`): repetir a chamada devolve o resultado guardado, sem pagar de novo.
- **Valores no banco, não no código:** `economy_config` com histórico e Voltar; mudanças grandes pedem confirmação.
- **Baú do dia sem multiplicador Premium**; prêmio do check-in com multiplicador (arredondado para baixo).
- **Álbum completo conta só figurinhas ativas** e paga uma vez.
- **Rubi é moeda paga:** a trilha de níveis deve dar 0, salvo decisão do dono.
- **Valores reais do dump de 15/11 ainda não conferidos** (fatia 0.1): os padrões vêm das migrations antigas; ajustar em Custos.

## 2026-12-06: perfil (Meu perfil)

- Página única `/u/:username` com faixa do dono no cliente; sem migration. Visual aproximado do `animeprofile-old` (selo Nv. na foto, bio no cabeçalho, figurinha na capa, Top animes).
- Fixar figurinha usa `POST /api/eu/pacotes` (`acao: "fixar"`), não a rota da coleção, para reaproveitar origem, JSON e recarga; trava de linha mantém o limite de 6.
- Saldos, XP exato e sequência ficam só na faixa do dono; nunca no loader público (teste `perfil-sem-sessao`).

## 2026-12-06: o admin também é uma conta de usuário

- O admin das variáveis (`ADMIN_*`) ganha uma conta de verdade no banco (`app/server/auth/conta-admin.server.ts`): reaproveita a que tem o `ADMIN_EMAIL` (ex.: importada) ou cria uma, com @ `ADMIN_USERNAME` (padrão `animeprofile`), carteira, papel admin, liberada e com termos aceitos.
- `getViewer` e `obterUsuarioLogado` devolvem essa conta para o admin, então perfil, check-in, pacotes, coleção, notificações, quarto e blog funcionam para ele mesmo com o site **fechado** (é onde o dono testa tudo antes de liberar as contas).
- O perfil de quem tem papel admin aparece mesmo com a abertura "fechado" (o dono precisa ver o próprio perfil); as outras contas continuam escondidas.

## 2026-12-07 — Home no formato do antigo (fatia 5)
- Destaque virou grade (1 grande + 2 menores, sem carrossel); Top 10 da semana saiu da home (D14); "Top 3 do mês" (`podioDoMes`, só contas liberadas, XP do mês) divide a linha com "Animes no ar hoje" e some com menos de 3 contas.
- Coleção e Otaku TV deixaram de ser painéis escuros: cartões do tema. "Últimos comentários" fica para quando os comentários voltarem.

## 2026-12-08: comentários das matérias

- Só texto (links aparecem, mas não são clicáveis); editar até 15 minutos, com "editado"; apagar deixa "Comentário apagado" se houver respostas.
- 3 denúncias de contas diferentes ocultam sozinho até a equipe revisar; moderação só do admin (moderadores ficam para depois).
- Aviso no sino ao receber resposta, sem enxurrada (um não lido por conversa); menções com @ não avisam.
- Abertura: "Para mim" primeiro; "Para todos" junto com o login em "Todos". Visitas ao perfil passam para a migration 035.

## 2026-12-10: Missões

- Resgate manual ("Resgatar" e "Resgatar todas"); missão completa e não resgatada até a virada se perde. Todas as missões aparecem, as de sistema fechado ficam bloqueadas.
- Diárias viram na virada do check-in (meio-dia, Brasília); semanais na segunda ao meio-dia; únicas valem para sempre. Teto de 150 AP e 120 XP por dia e 400 AP por semana; bônus "Dia completo" de 35 AP e 20 XP ao resgatar todas as diárias.
- Eventos ficam no código (`EVENTOS`); as missões ficam no banco e o dono liga, edita e cria em `/admin/missoes`. O painel recusa o que estourar o orçamento, e Custos recusa baixar tetos abaixo do que as missões ativas pagam.
- Regra permanente: todo recurso novo traz eventos e missões novas (o teste `missoes-chamadas` cobra a chamada de `registrarEvento`).
- Sem missão do Otaku TV (pedido do dono). Ler no blog não conta como "ler matéria". Sem multiplicador Premium. As épicas do site antigo (nível 5 e 10, sequência 30) viram missões únicas e quem já resgatou lá não recebe de novo.
- Layout: a tela segue a do animeprofile-old (abas com prontas/total, selo "Pronta"), adaptada ao tema atual.
- 2026-12-10: missão de um recurso só aparece, conta e se resgata quando o sistema do recurso está aberto "Para todos" (o "Para mim" deles não vale). Só o sistema Missões em si usa o "Para mim" do dono. Ao abrir um sistema, as missões dele surgem sozinhas.

## Matéria patrocinada: destaques, comentários e despublicar (2026-12-16)

- Destaque pago sempre leva o selo "Publicidade", tem poucas vagas e nasce desligado ([plano](plano-extras-patrocinado.md)).
- Comentários: fechados por padrão, grátis, à escolha do anunciante; a equipe pode travar.
- "Despublicar" é reversível e não para o prazo contratado; "Encerrar de vez" (antigo "Tirar do ar agora") é definitivo.

## Criar publicação: autores escrevem pelo site (2026-12-18)

- O autor não entra no painel: escreve em `/publicacoes`, com topo, menu e rodapé do site. Conta sem o papel recebe 404.
- A sessão comum só reconhece o papel `author` de `user_roles`. `admin` e `moderator` da tabela não abrem nada por ela: o painel segue exigindo a sessão do administrador.
- O papel é lido a cada pedido (tirar vale na hora). O dono da matéria vem sempre da sessão; matéria alheia responde como inexistente.
- O autor publica, agenda e despublica sem aprovação (confirmado pelo dono em 2026-12-18). Pode criar tag, mas não categoria (categoria vira página do site).
- Matéria criada ali tem `origin = 'autor'`: aparece como "Autor" no filtro de origem de `/admin/posts` e não muda quem assina os artigos da IA "com opinião" (que seguem o último post do painel).

## Feed da comunidade (2026-12-28)

- Entra sem enquete, GIF, repost, comunidades e sem as publicações do site antigo.
- Uma peça por publicação (fotos, figurinha ou quarto); o servidor confere que é da pessoa. Spoiler sai do servidor sem o conteúdo.
- As respostas são os comentários de sempre: mesmas regras, denúncias e painel.
- 3 denúncias de contas diferentes ocultam até a equipe olhar, como nos comentários.
- Página da publicação fora do Google; a do Feed só entra com 5 publicações ou mais.

## Cenas de visita na Loja (2026-12-30)

- 21 animações com desenho próprio; só a animação, sem marca que fica no perfil (decisão do dono).
- As 21 à venda de uma vez (o dono dispensou as 3 levas por data, 2026-12-30).

## Conquistas voltam a ser entregues (2026-12-30)

- Entrega por rotina, a cada 10 minutos, e não em cada ação. **Por quê:** conta direto das tabelas e não atrasa nenhuma tela.
- Sem AP nem XP. **Por quê:** as Missões já pagam pelas mesmas ações; pagar tudo de uma vez encheria as carteiras.

## Página de Conquistas (2026-12-31)

- "Colecionador" das figurinhas com 3 estrelas virou "Colecionador Estrelado". **Por quê:** havia duas com o mesmo nome.
- Aba "Conquistas" de `/missoes` virou "Únicas". **Por quê:** são missões que pagam AP, e agora existe a página de Conquistas.
- Secretas ficam fora da página, sem nem dizer que existem. **Por quê:** decisão do dono, por enquanto.
- Emblemas de data com tarefas novas, só de sistemas abertos; Independência e Natal voltam a poder ser ganhos. **Por quê:** pediam curtir, compartilhar e ajudar quartos, do Feed e do site antigo.

## Página Pessoas fora do menu (2026-12-31)

- Só pelo "Ver mais" da página inicial, com poucas pessoas por vez, trocando sempre e sem nenhuma contagem. **Por quê:** o dono não quer uma lista de usuários nem mostrar quantos existem.
- Mais gente e menos repetição (pedido do dono, mesmo dia): 12 por vez na página; no bloco, uma fileira só que desliza (2 por vez no celular); entra também quem tem foto, bio ou favorito mesmo sem combinar, com motivo verdadeiro; quem ainda não apareceu naquele aparelho vem antes.
