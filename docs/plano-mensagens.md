# Plano: Mensagens (`/mensagens`)

Pedido do dono em 2026-12-29. **Status: fatias 1 (banco e regras), 2 (telas) e 3 (pedidos e privacidade), 4 (denúncia e painel) 5 (figurinha, anime e histórico) e 6 (dados e textos) feitas em 2026-12-29. Visível só com o sistema em "Para mim" (dono e contas de teste). Próxima: fatia 7 (conferência e teste do dono).**

## Objetivo

Conversa particular entre duas pessoas do site, fácil no celular, em que ninguém recebe mensagem de quem não quer. Traz de volta o
histórico do site antigo. Nasce só para o admin (e contas de teste escolhidas) e abre depois.

## Contexto

- Existe só a casca: `mensagens` em `app/lib/sistemas.ts` (`telaExiste: false`), o ícone em `HEADER_ACOES` (`app/lib/nav.ts`) e a rota em
  `FEATURE_SOON` (`app/routes.ts`), que mostra "volta em breve".
- As tabelas `chat_*` já existem (migration 021) com o histórico importado (338 mensagens). O código novo só as usa para contar na ficha do
  usuário e para apagar ao excluir a conta.
- Bloqueio (`user_blocks`), seguir, amigos (os dois se seguem) e a fila de denúncias (`reports`) já funcionam.
- `profiles.dm_privacy` já existe, com os valores do antigo: `everyone`, `mutuals`, `none`. Lá o padrão era `mutuals`.
- **Falha do antigo que não pode voltar:** a função `chat_open_dm` não conferia `dm_privacy` nem bloqueio. Qualquer conta escrevia a qualquer outra.
- **Não existe push no site novo** (está em "Depois da versão 1"). O aviso é só dentro do site.
- A [arquitetura](arquitetura.md) já escolheu consulta periódica: 60 s para não lidas, 3 s com a conversa aberta.

## O que o antigo tinha

| Recurso do antigo | Agora | Motivo |
|---|---|---|
| Página com lista à esquerda e conversa à direita | Traz | É a base; no celular, uma tela por vez |
| Botão "Mensagem" no perfil e ícone no topo com número | Traz | Caminhos que as pessoas já conhecem |
| Responder uma mensagem, separador de dia, mensagem aparece na hora | Traz | Funcionava bem |
| Silenciar conversa (8 opções de tempo) | Simplifica | Só liga e desliga |
| Apagar conversa | Traz, melhor | Lá sair criava outra conversa; aqui limpa só para quem apagou |
| Histórico | Traz | Decisão do [inventário](inventario.md) §8 |
| Janelas flutuantes (`ChatDock`, até 3) | Deixa | Cobria botões, foi a origem da maioria dos defeitos e roda em toda página |
| Grupos, convites, enquetes, mensagem fixada | Só leitura | Grupo aberto com menores pede moderação própria (pergunta 2) |
| GIF | Deixa | Depende de serviço externo e chave; o Feed também ficou sem |
| Bolinha de online e "amigo entrou" | Deixa | Expõe a rotina da pessoa, e a sessão só atualiza a cada hora |
| Um aviso no sino por mensagem | Deixa | Enchia o sino; agora há contador próprio |
| Foto, áudio, vídeo | Não terá | Site com menores de 18: é o maior risco, e a equipe não vê a conversa |

**Novo:** pedidos de conversa, mandar figurinha da coleção e anime, apagar mensagem para os dois, denúncia com trecho.

## Regras

### Quem fala com quem

Editar perfil, Privacidade, "Quem pode começar uma conversa comigo" (`dm_privacy`):

| Opção na tela | Valor | Efeito |
|---|---|---|
| Só amigos (padrão, também para `NULL`) | `mutuals` | Só quem se segue dos dois lados |
| Amigos, e os outros mandam um pedido | `everyone` | Amigo ou quem eu sigo entra direto; o resto cai em Pedidos |
| Ninguém | `none` | Ninguém começa; eu ainda posso começar com alguém |

- A opção vale para **começar**. Conversa aceita continua até alguém bloquear, mesmo que deixem de se seguir.
- Quem começa uma conversa com alguém que já tinha mandado pedido para ele aceita o pedido automaticamente.
- **Pedido:** uma única mensagem, até 300 caracteres, sem link, figurinha ou anime. Quem recebe vê em "Pedidos" e escolhe Aceitar, Recusar ou
  Bloquear. Quem mandou vê só "Pedido enviado", nunca que foi recusado. Recusado: some para quem recusou e a pessoa não pode pedir de novo. O texto não é apagado na hora, senão quem
  mandou descobriria a recusa; a limpeza de 30 dias (fatia 6) o apaga, como um pedido sem resposta.
  Sem resposta em 30 dias: apagado pela limpeza diária (os importados não).
- **Bloqueio:** para quem bloqueou, a conversa some da lista (volta ao desbloquear). Para o bloqueado, ela fica legível e o campo vira "Não dá
  para enviar mensagem nesta conversa agora.". O mesmo texto vale para conta suspensa ou saindo, para ninguém descobrir o motivo.
- Escrever exige o mesmo que comentar: `podeComentar` (conta ativa, @, termos, e-mail confirmado).

### Limites contra spam (`REGRAS_MENSAGENS` em `app/lib/mensagens.ts`)

| Limite | Valor |
|---|---|
| Tamanho | 1.000 caracteres, 30 linhas, 2 links |
| Ritmo | 20 por minuto, 300 por dia |
| Conversas novas por dia | 10 (3 na conta com menos de 24 h) |
| Pedidos por dia | 5 (0 na conta com menos de 24 h) |
| Mesmo texto (15 caracteres ou mais) para pessoas diferentes | até 3 em 1 hora |
| Denúncias por dia | 20 (a conta já somada em `reports`) |

### O que a equipe pode ler

- **Não existe tela para abrir a conversa de alguém.** Nem `/admin/users/:id` ganha uma: continua só a contagem.
- Quem denuncia envia uma cópia do trecho: a mensagem denunciada, até 5 antes e até 5 depois. A tela avisa isso antes do envio.
- A equipe vê só essa cópia. Cada abertura fica em `admin_log` (`mensagem_denuncia_ver`).
- Texto de mensagem nunca vai para `console`, `admin_log`, GA ou e-mail.
- A tela não promete sigilo total: as mensagens não têm criptografia de ponta a ponta, e a política diz isso.

### Guardar e apagar

- **Apagar mensagem:** quem escreveu, a qualquer hora, some para os dois; o texto é apagado do banco e fica "Mensagem apagada".
- **Apagar conversa:** some só para quem apagou (a tela diz isso). Mensagem nova faz a conversa reaparecer sem o passado.
- Quando os dois apagaram, a limpeza diária remove de verdade o que os dois já limparam.
- **Excluir a conta** apaga tudo que a pessoa mandou (já é assim) e recusa os pedidos dela. A outra pessoa fica com o que ela mesma escreveu.
- **Baixar meus dados** inclui as conversas (só o @ do outro) e o que a pessoa enviou. O que os outros escreveram não entra: é dado deles.
- **Cópia de denúncia:** o trecho é apagado 6 meses depois de encerrada; o registro sem texto segue a regra de 24 meses.

### Histórico importado

- Conversa de duas pessoas em que os dois escreveram, ou que hoje são amigos: volta normal. Só um escreveu: vira pedido. Sem mensagem: não aparece.
- Entra tudo como lido, para ninguém voltar com dezenas de avisos.
- Remetente que não existe mais: "Conta removida", só leitura.
- Grupos: em "Grupos antigos", no fim da lista, só leitura, para quem participava. Enquete mostra a pergunta e os votos.
- GIF antigo: botão "Ver GIF"; a imagem externa só carrega no toque (`referrerPolicy="no-referrer"`).

## Design

### Direção visual

Conversa calma, com o texto em primeiro lugar e a cara do site nos detalhes: o boneco de cada um e as figurinhas em carta. Nada de papel de
parede, balão com brilho, bolinha verde ou janela flutuante. **O olho vê primeiro** a última mensagem; **depois** o campo de escrever; **por
último** nome e opções. Na lista: não lidas, nome, trecho.

### Estrutura

**Celular (até 1023 px): uma tela por vez.**

1. **Lista (`/mensagens`)**, com topo e barra de baixo do site. Sem rodapé.
   - Rótulo "Comunidade", título "Mensagens" (`text-3xl`), descrição "Suas conversas, só entre vocês." e, à direita, botão redondo de 44 px (`SquarePen`, "Nova mensagem").
   - Se houver pedidos: faixa `bg-brand-soft`, raio 18 px, 56 px de altura, até 3 rostos de 28 px sobrepostos, "2 pedidos de conversa" e seta.
   - Conversas em linhas. "Grupos antigos" recolhido no fim, só para quem tem.
2. **Conversa (`/mensagens/:id`)**, tela cheia: sem topo, barra de baixo, rodapé e botão de voltar ao topo.
   - Cabeçalho de 60 px, mensagens rolando no meio, campo preso embaixo.

**Computador (1024 px ou mais): duas colunas** dentro do `CONTEINER`, altura `calc(100dvh - var(--altura-topo) - 32px)`, 16 px de respiro em cima e
embaixo, um cartão só (`CARTAO`, raio 24 px, `overflow-hidden`). Lista de 340 px com borda à direita; conversa no resto, mensagens com no
máximo 720 px, centradas. De 1024 a 1279 px a lista cai para 300 px. Só as duas colunas rolam, a página não. O título fica no alto da lista
(`text-2xl`). Sem rodapé. Nada aberto: à direita, a cena vazia.

### Tokens

Só os de [design.md](design.md). Nenhuma cor nova.

| Parte | Escuro | Claro |
|---|---|---|
| Fundo da lista | `surface` `#181818` | `#ffffff` |
| Fundo da conversa | `paper` `#0d0d0d` | `#fcfafa` |
| Balão meu | `brand` `#c94a40`, texto `#ffffff` | `#c2352b`, texto `#ffffff` |
| Balão do outro | `sunken` `#262626`, texto `ink` | `#f3f0f0`, texto `ink` |
| Conversa aberta na lista | `sunken` | `sunken` |
| Hora, dia, avisos | `ink-soft` | `ink-soft` |

- Balão liso, **sem gradiente** (o contraste do branco cairia) e sem sombra. `BOTAO_MARCA` só em Aceitar e no convite da tela vazia.
- Texto do balão 16 px, entrelinha 1,45. Nome na lista 16 px semibold. Trecho 14 px. Hora e dia 12 px. Nada abaixo de 11 px.
- Balão: raio 20 px, 6 px no canto de baixo do lado de quem fala, só no último do grupo. Preenchimento 10 px por 14 px. Largura até 78% (520 px no computador).
- 3 px entre mensagens da mesma pessoa em até 5 minutos; 14 px quando muda. Margem lateral 12 px no celular, 24 px no computador.

### Componentes (`app/components/mensagens/`)

| Peça | Como é |
|---|---|
| `LinhaConversa` | Link de 72 px: foto de 48 px (`AvatarMoldura`), nome (`NomeVisual`), trecho em uma linha ("Você: ..."), hora à direita ("14h20", "ontem", "12/11"). Não lida: nome e trecho em negrito `ink` e selo `bg-brand` com número (até "9+"), com `sr-only` "não lidas". Silenciada: `BellOff` de 16 px, sem número. Hover e foco `hover-soft`. Aberta: `bg-sunken` e `aria-current` |
| `CabecalhoConversa` | Voltar (44 px, só celular), foto de 40 px e nome que levam ao perfil, @ embaixo, três pontinhos (44 px): Ver perfil, Silenciar, Apagar conversa, Denunciar, Bloquear (os dois últimos em vermelho) |
| `Mensagens` | `role="log"`, `aria-live="polite"`. Pílula do dia ("Hoje", "Ontem", "12 de novembro"). Hora só no fim do grupo. No alto, depois de carregar tudo, o aviso de segurança |
| `Balao` | Toque no balão (celular) ou hover e foco (computador) mostra Responder, Copiar e, no meu, Apagar; no do outro, Denunciar. Fileira de botões de 40 px abaixo do balão, nunca gesto escondido. Apagada: contorno `line`, itálico, "Mensagem apagada" |
| Resposta | Bloco dentro do balão, traço de 3 px à esquerda, nome e 1 linha. Tocar leva à original e pisca o fundo por 1,2 s (com "reduzir movimento", só foca) |
| Figurinha | Fora do balão: a carta (`Carta` com `foil="lista"`) com 148 px de largura; tocar leva ao álbum |
| Anime | Cartão de 260 px: capa de 56 por 80 px, título e "Ver anime" |
| `CampoMensagem` | Borda em cima, `bg-surface`. Botão "+" de 44 px abre menu com Figurinha e Anime. `textarea` de 44 px que cresce até 132 px, raio 22 px, letra 16 px, "Escreva para Ana". Enviar redondo de 44 px `bg-brand` (`Send`), apagado sem texto. Contador só a partir de 900 |
| Teclas | Computador: Enter envia, Shift+Enter pula linha. Celular: Enter pula linha, só o botão envia (`matchMedia("(pointer: coarse)")`). Ignorar Enter com `isComposing` |
| "Mensagem nova" | Pílula sobre o campo quando chega algo e a pessoa está lendo acima. Só rola sozinho a menos de 120 px do fim, ou se a mensagem é minha |

**Estados**

- **Enviando:** balão a 60% e "Enviando". **Falhou:** ícone `CircleAlert`, "Não enviou" e "Tentar de novo"; o texto nunca se perde.
- **Sem internet:** faixa fina `bg-warn-soft` sob o cabeçalho: "Sem conexão. Tentando de novo."
- **Carregando:** 6 linhas `Esqueleto` na lista; 5 balões na conversa. Mensagens antigas: botão "Ver mensagens anteriores" que mantém a posição da tela.
- **Lista vazia:** cena com dois bonecos lado a lado (`avatars.body_url`; sem ela, `public/mundo/boneco-padrao.webp`), 160 px de altura: "Nenhuma
  conversa ainda", "Escolha um amigo e mande a primeira mensagem." e o botão "Nova mensagem". Sem amigos: "Amigos são pessoas que se seguem." e "Encontrar pessoas" (`/busca`).
- **Conversa vazia:** o meu boneco e o da pessoa, 140 px: "Você e Ana ainda não conversaram.".
- **Não pode começar:** a mesma cena com o motivo em palavras simples e a saída. "Ana só recebe mensagens de amigos. Sigam um ao outro para conversar." e `BotaoSeguir`.
- **Pedido recebido:** no lugar do campo, "Ana quer conversar com você. Ela só vai saber se você aceitar." e Aceitar (marca), Recusar (secundário), Bloquear (texto vermelho).
- **Pedido enviado:** no lugar do campo, "Pedido enviado. Você pode escrever de novo quando Ana aceitar."
- **Conta sem requisito:** `FaltaNaConta` (exportada de `components/feed/CaixaPublicar.tsx`), com o texto vindo por prop.
- **Aviso de segurança**, no começo de toda conversa: "Só vocês dois veem esta conversa. Não passe senha, endereço nem telefone. Algo estranho?
  Denuncie nos três pontinhos: a equipe lê só o trecho denunciado."

**Janela "Nova mensagem":** campo "Buscar pelo nome ou @", amigos em linhas de 60 px (os com conversa recente primeiro) e, ao digitar, outras
pessoas. **Denunciar:** aviso do que vai junto, motivos, nota opcional e a caixa "Bloquear também", marcada.

**Movimento:** balão novo sobe 6 px e aparece em 140 ms; menu em 120 ms. Tudo com `motion-reduce:`. Sem som.

### Teclado do iPhone

`100dvh` **não** encolhe com o teclado no iPhone. No celular a conversa é `fixed inset-x-0`, com altura e topo vindos de `window.visualViewport`
(`height` e `offsetTop`, ouvindo `resize` e `scroll`, em `usarAreaVisivel.ts`, gravados em `--alt-visivel` e `--topo-visivel`; reserva `100dvh` e `0`).
O `env(safe-area-inset-bottom)` só entra com o teclado fechado. Ao abrir o teclado, manter o fim da conversa visível. A lista de mensagens usa
`overscroll-behavior: contain`. Não mudar a `meta viewport` do site.

### Onde aparece

- **Topo:** ícone de Mensagens com o mesmo selo do sino, contando **conversas** com novidade mais pedidos. `aria-label="Mensagens (2 não lidas)"`.
- **Perfil:** botão "Mensagem" ao lado de Seguir (`ACAO` com texto no computador, `ACAO_REDONDA` no celular; abaixo de 360 px vira o primeiro
  item dos três pontinhos). Leva a `/mensagens/com/:username`. Só para quem entrou, com o sistema visível e sem bloqueio.
- Não entra na barra de baixo nem no menu lateral. Entra no menu do usuário, em "Seu espaço", para quem não reconhece o ícone.

## Banco: migration `086_mensagens.sql`

Conferir antes se 085 ainda é a última. Reaproveita as tabelas `chat_*`; só acrescenta.

```sql
ALTER TABLE chat_threads
  ADD COLUMN pair_key VARCHAR(73) CHARACTER SET ascii NULL,          -- "<menor id>:<maior id>"; impede duas conversas do mesmo par
  ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'aceita',           -- aceita | pedido | recusada
  ADD COLUMN requested_by CHAR(36) CHARACTER SET ascii NULL,
  ADD COLUMN last_seq INT UNSIGNED NOT NULL DEFAULT 0,               -- número da última mensagem
  ADD COLUMN rev INT UNSIGNED NOT NULL DEFAULT 0,                    -- sobe a cada mudança (enviar, apagar, aceitar)
  ADD UNIQUE KEY uq_chat_pair (pair_key);
ALTER TABLE chat_participants
  ADD COLUMN last_read_seq INT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN cleared_seq INT UNSIGNED NOT NULL DEFAULT 0;            -- "apagar conversa": só mostra seq maior que este
ALTER TABLE chat_messages
  ADD COLUMN seq INT UNSIGNED NULL,
  ADD COLUMN rev INT UNSIGNED NULL,
  ADD COLUMN client_id CHAR(36) CHARACTER SET ascii NULL,            -- gerado no navegador: repetir o envio não duplica
  ADD COLUMN content_hash CHAR(16) CHARACTER SET ascii NULL,
  ADD COLUMN attach_type VARCHAR(12) NULL,                           -- figurinha | anime
  ADD COLUMN attach_id VARCHAR(64) NULL,
  ADD COLUMN deleted_at DATETIME(3) NULL,
  ADD UNIQUE KEY uq_chat_client (sender_id, client_id),
  ADD KEY idx_chat_rev (thread_id, rev),
  ADD KEY idx_chat_sender (sender_id, created_at);
ALTER TABLE profiles ADD COLUMN dm_blocked_until DATETIME(3) NULL;   -- a equipe tirou só o direito de mandar mensagem
CREATE TABLE IF NOT EXISTS chat_reports (
  report_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  thread_id CHAR(36) CHARACTER SET ascii NOT NULL,
  reported_user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  excerpt JSON NULL,                                                 -- [{autor, quando, texto, alvo}]; NULL depois de 6 meses
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_chat_reports_user (reported_user_id, created_at),
  CONSTRAINT fk_chat_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

Depois, na mesma migration, preencher só as colunas novas, nesta ordem:

1. `chat_messages.seq` e `rev` = `ROW_NUMBER() OVER (PARTITION BY thread_id ORDER BY created_at, id)`; então `ADD UNIQUE KEY uq_chat_seq (thread_id, seq)`.
2. `chat_threads.last_seq` e `rev` = maior `seq`; `chat_participants.last_read_seq` = `last_seq`.
3. `pair_key` nas conversas com `is_group = 0` e exatamente 2 participantes. **Par com duas conversas:** só a mais recente recebe a chave; a outra
   fica com `NULL`, aparece na lista e é só leitura.
4. `status = 'pedido'` e `requested_by` nas de 2 pessoas em que só uma escreveu e que não são amigas.

Riscos do SQL, a testar antes: `UPDATE` com `JOIN` numa subconsulta da própria tabela deve rodar no MySQL dos testes **e** no MariaDB da VPS (se um
recusar, usar tabela auxiliar comum e apagá-la no fim); a migration não volta sozinha se parar no meio, então fazer cópia do banco antes.

**Antes de escrever a fatia 1**, contar na produção, só números, sem ler texto: conversas de 2, grupos, sem mensagem, pares repetidos, mensagens por `kind`.

## Servidor e rotas

| Arquivo | Papel |
|---|---|
| `app/lib/mensagens.ts` | Puro: limites, tipos, `conferirMensagem`, `quemPode(relacao, dm_privacy)`, agrupamento por pessoa e dia, partes do texto com link |
| `app/server/mensagens/leitura.server.ts` | Lista, conversa por página, novidades desde uma `rev`, contagem |
| `app/server/mensagens/escrita.server.ts` | Enviar, aceitar, recusar, apagar, limpar, silenciar, marcar lida |
| `app/server/mensagens/moderacao.server.ts` | Denunciar, fila, decidir |
| `app/server/mensagens/limpeza.server.ts` | Pedidos vencidos, conversas limpas pelos dois, trechos de 6 meses (na limpeza diária de `cron/jobs.server.ts`) |
| `app/routes/mensagens.tsx` | Página mãe: lista e moldura; `shouldRevalidate` falso ao trocar de conversa |
| `app/routes/mensagens-vazio.tsx`, `mensagens-conversa.tsx` | Filhas: índice, `com/:username` e `:id` |
| `app/routes/api.mensagens.ts` | Rota sem página, no modelo de `api.feed.ts` |
| `app/routes/admin/mensagens.tsx` | Painel |

Em `app/routes.ts`: `route("mensagens", "routes/mensagens.tsx", [index(...), route("com/:username", ..., { id: "mensagens-com" }), route(":id", ..., { id: "mensagens-id" })])`,
`route("api/mensagens", ...)` e tirar `mensagens` de `FEATURE_SOON`. No catálogo: `rotas: ["/mensagens", "/api/mensagens"]`, `requer: ["perfil", "amigos"]`,
`telaExiste: true` e os `arquivos` com loader ou action. `/mensagens/com/:username` leva à conversa existente ou mostra o começo;
**a conversa só nasce no banco com a primeira mensagem**.

**API.** GET: `?lista=1`, `?conversa=<id>&desde=<rev>`, `?conversa=<id>&antes=<seq>` (40 por vez), `?pessoas=<texto>`. POST (`intent`): `enviar` (`conversa` ou
`para`, `texto`, `envio`, `responde`, `figurinha`, `anime`), `aceitar`, `recusar`, `lida`, `apagar`, `limpar`, `silenciar`, `denunciar`. Bloquear usa o `/api/eu/seguir` atual.

**Enviar, numa transação só:** ler ou criar a conversa pelo `pair_key` (par repetido por corrida: ler de novo) e travar a linha dela (`FOR UPDATE`);
conferir participante, bloqueio, `status`, privacidade, conta do outro e limites; `last_seq + 1` e `rev + 1`; gravar a mensagem com `uuidv7`;
atualizar `last_message_at` e o meu `last_read_seq`. A trava garante a ordem, então a consulta por `rev` nunca pula mensagem. Repetir o mesmo
`envio` devolve a mensagem já gravada.

**Contagem barata:** não lidas = `last_seq - last_read_seq`, sem contar a tabela de mensagens.

### Tempo real: consulta periódica, não SSE

| | Consulta periódica | SSE |
|---|---|---|
| Custo | Curto, só com a conversa na tela | Conexão aberta por aba, mesmo parada |
| Riscos | Até 3 s de atraso | `compression()` segura os eventos, cai a cada deploy, precisa de reserva por consulta de qualquer jeito |
| Escolha | **Agora**: 20 conversas abertas dão no máximo 7 pedidos por segundo | Só se os números pedirem |

- Conversa aberta: 3 s; sem novidade há 1 minuto, 6 s; há 5 minutos, 15 s. Volta a 3 s ao digitar, enviar ou receber. Aba escondida: para. Ao
  voltar para a aba ou a internet voltar: consulta na hora. Erro: 6, 12 e 30 s. Nunca dois pedidos ao mesmo tempo (`setTimeout` depois da resposta).
- `rev` igual: uma leitura da conversa (com o participante no mesmo SQL) e `{ ok: true, rev }`.
- **Contador do topo sem pedido novo:** `/api/eu/notificacoes?contagem=1`, que já roda a cada 60 s, passa a devolver também `mensagens` quando o
  sistema está aberto para a conta. O valor fica num módulo pequeno que o `Sino` alimenta e o ícone lê.

### Contas de teste

Hoje o "Para mim" só deixa entrar o admin, e conversa precisa de dois. Criar em `system_config` a chave `teste.mensagens` (lista de até 5 ids),
editada em `/admin/mensagens`, aba Teste. Com o sistema em "Para mim":

- `liberado()` (`sistemas.server.ts`) aceita também a sessão de uma conta da lista. O caminho "Para todos" continua sem ler cookie.
- `abertoParaConta()` (`missoes/catalogo.server.ts`) aceita as mesmas contas; `/api/eu` devolve a prévia para elas, e `useSistemas` mostra o ícone.
- Só se conversa entre o admin e as contas da lista. Os demais nem recebem mensagem nem aparecem na busca de pessoas.
- As contas da lista só ganham Mensagens, nunca o painel nem outro sistema em prévia.

## Segurança

- Toda leitura e escrita parte do usuário da sessão e confere `chat_participants`. Conversa de outra pessoa: **404**, igual a inexistente.
- POST com `sameOrigin`; ids validados com `zod`; figurinha tem de ser da pessoa e anime de `anime_catalog` com `is_adult = 0`.
- `responde` só aceita mensagem da mesma conversa, não apagada e depois do `cleared_seq` de quem lê; senão a citação vazaria o que foi apagado.
- Texto simples, sem HTML. Vira link só `http` e `https`, em conversa aceita, com `rel="nofollow ugc noopener noreferrer"` e `target="_blank"`. Sem prévia de link.
- Páginas e API com `private, no-store` e `noindex`, fora do sitemap, sem anúncio. GA e contador de visitas veem só `/mensagens`: conferir que o id e o @ não vão no endereço.
- Rascunho fica só na memória da aba. Nada de conversa em `localStorage`, por causa de aparelho dividido.
- Repositório público: protótipo, testes e imagens com nomes inventados, nunca com o histórico real.

## Moderação (`/admin/mensagens`)

- Abas **Denunciadas**, **Resolvidas** e **Teste**; no alto, só números (abertas, conversas ativas em 7 dias, pedidos recusados em 7 dias).
- Motivos: Ofensivo ou ódio (`ofensivo`), Assédio ou insistência (`assedio`), Spam ou golpe (`spam`), **Risco a menor de idade** (`menor`), Outro (`outro`).
  "Menor" fica sempre no topo da fila, com selo vermelho.
- Cartão fechado: motivo, quando, quem foi denunciado e quantas denúncias já teve. "Ver o trecho" abre a cópia e registra o acesso.
- Decisões: Descartar; Impedir mensagens por 7 ou 30 dias (`dm_blocked_until`); Suspender a conta (função `suspender`). Todas com motivo e registro.
- Nada é punido sozinho pelo número de denúncias: numa conversa de dois, só o outro denuncia.
- `reports.target_type = 'mensagem'`, `target_id` = id da mensagem. Acrescentar o tipo em `/admin/denuncias` e o item em `app/lib/admin-nav.ts`.

**Achado:** a página [Proteção a menores](../app/content/paginas/legal-menores.md) promete o motivo "Risco a menor de idade" nas denúncias, mas
comentários, Feed e Blog não têm. A fatia 4 acrescenta `menor` a `MOTIVOS_COMENTARIO` e `MOTIVOS_DENUNCIA`, para o site cumprir o que publicou.

## Textos legais

- **Privacidade**, item novo 2.3.1 "Mensagens entre membros": só os participantes veem; não têm criptografia de ponta a ponta; a equipe lê apenas o
  trecho denunciado, ou o que uma ordem legal exigir; como apagar. No item 7, três linhas: mensagens (até apagar ou excluir a conta), pedidos sem
  resposta (30 dias), trecho denunciado (6 meses após encerrar). Atualizar `updated`.
- **Proteção a menores:** uma frase sobre as mensagens (só amigos por padrão, sem foto) e o caminho da denúncia.
- **Editar perfil:** "Seus dados" cita as mensagens; "Excluir conta" ganha "As mensagens que você mandou são apagadas.".
- `ContasEmBreveConteudo.tsx` diz que os grupos "voltam junto" com as Mensagens: trocar conforme a resposta da pergunta 2.
- Publicar esses textos **junto com a abertura**, não antes.

## Arquivos que mudam

`app/routes.ts` · `app/root.tsx` (sem rodapé e sem `VoltarTopo` em `/mensagens`; na conversa, abaixo de 1024 px, também sem `Header`, `BottomNav` e
`AvisoMissao`, por CSS, para o HTML servir às duas larguras) · `app/lib/{sistemas,nav,admin-nav,comentarios-regras,blog-regras}.ts` ·
`components/layout/{AcoesLogado,UserMenu,FaixaPrevia}.tsx` (a faixa vira selo "Prévia" no título da lista) · `components/social/MenuPerfilMais.tsx` ·
`routes/{perfil-publico,configuracoes,api.eu,api.eu-notificacoes}` · `routes/admin/denuncias.tsx` · `server/sistemas/sistemas.server.ts` ·
`server/missoes/catalogo.server.ts` · `server/perfil/{perfil,privacidade}.server.ts` · `server/cron/jobs.server.ts` ·
`components/feed/CaixaPublicar.tsx` (só exportar `Janela`, `EscolherFigurinha`, `EscolherAnime` e `FaltaNaConta`; nada muda no Feed).

## Fatias

0. **Protótipo para o dono aprovar.** Uma página HTML solta, fora do repositório, com dados inventados, que funciona de verdade no toque: lista (com
   pedidos), conversa, menu do balão, figurinha, pedido recebido, "só amigos", lista vazia, denúncia. Em 390 e 1440 px, escuro e claro. **Parar e esperar o sim.**
   Protótipo entregue ao dono em 2026-12-29 (o dono aprovou as três recomendações ao pedir o protótipo) e aprovado.
1. **Banco e regras.** Contagem na produção, migration 086, `lib/mensagens.ts`, leitura e escrita, com testes. Nada aparece no site.
   Feita em 2026-12-29. A 086 foi conferida na MariaDB 11.8.9 em cópias temporárias das tabelas (338 mensagens numeradas). Ficaram para as
   fatias donas: contas de teste (2), figurinha e anime (5), denúncia (4), limpeza e exclusão de conta (6).
2. **Telas.** Rotas, contas de teste, lista, conversa, envio, consulta periódica, teclado do iPhone, contador do topo, botão no perfil.
   Feita em 2026-12-29, conferida no navegador em 320, 390 e 1366 px. O balão já tem Responder e Copiar. O painel `/admin/mensagens` nasceu só
   com as contas de teste. Abaixo de 412 px, com o ícone de Mensagens, o topo mostra só o desenho do logo (o nome não cabia). Ficaram: telas de
   pedido e "Nova mensagem" (3); moldura e emblemas na lista, e o menu dos três pontinhos (3 e 5). Teclado do iPhone só se confere num iPhone.
3. **Pedidos e privacidade.** Opção em Editar perfil, pedidos, bloqueio na conversa, silenciar, apagar, "Nova mensagem".
   Feita em 2026-12-29, conferida no navegador em 320, 390 e 1366 px. Recebendo um pedido, a resposta é só Aceitar, Recusar ou Bloquear.
   Moldura e emblemas na lista passaram para a fatia 5. O item "Denunciar" do menu e do balão entra na fatia 4.
4. **Denúncia e painel.** Trecho, `/admin/mensagens`, impedir de enviar, motivo "menor" nos outros lugares.
   Feita em 2026-12-29, conferida no navegador (390 e 1366 px). "Risco a menor de idade" entrou em comentários, Feed, Blog e também no Quarto,
   porque a página de Proteção a menores promete o motivo em qualquer publicação; ele aparece primeiro em `/admin/denuncias`. Sem migration.
   A limpeza do trecho depois de 6 meses fica na fatia 6.
5. **Figurinha, anime e histórico.** Anexos, mensagens e grupos antigos.
   Feita em 2026-12-29, conferida no navegador em 320, 390 e 1366 px. Botão "+" com figurinha da coleção e anime (não vai em pedido). Antes de
   enviar, a escolha aparece acima do campo. Na produção o antigo é pequeno: 2 grupos (só leitura, em "Grupos antigos"), 17 GIFs ("Ver GIF",
   carregam só no toque) e 1 enquete. A lista e o cabeçalho mostram moldura, cor e emblemas. Sem migration.
6. **Dados e textos.** Baixar, excluir, limpeza diária, textos legais prontos (sem publicar).
7. **Conferência e teste do dono**, com o sistema em "Para mim" e duas contas.
8. **Abrir para todos, só com o sim do dono:** interruptor em "Para todos", publicar os textos legais, esvaziar a lista de teste, atualizar README,
   `historico.md`, `design.md` e `banco-de-dados.md`.

Cada fatia termina com testes, `npm run build`, commit e push. **Sem missão nova** (exceção à regra permanente): prêmio por mandar mensagem vira spam.

## Riscos e cuidados

- Loaders usam `routePath(request)`, nunca o `pathname` direto.
- `tests/sistemas.test.ts` exige `portaoSistema` ou `exigirSistemaApi` na primeira linha de cada loader e action; `tests/celular.test.ts` confere letra e grade.
- Ao anonimizar, as tabelas `chat_*` continuam na lista atual; acrescentar `chat_poll_votes`, recusar os pedidos da conta e tirar o texto das enquetes dela.
- Sair do site no meio do envio: a mensagem fica em memória; avisar com `beforeunload` só se houver envio pendente ou com falha.
- Desligar o interruptor esconde tudo sem apagar nada: é o jeito de voltar atrás.

## Como verificar

**Testes** (rodar de `C:\` maiúsculo): `tests/mensagens-regras.test.ts` e `tests/mensagens-db.test.ts`, cobrindo:

- terceiro recebe 404 ao ler, enviar, apagar, denunciar e responder; bloqueio nos dois sentidos; as três opções de privacidade;
- pedido só com uma mensagem e sem link; recusado não pede de novo; quem mandou não descobre a recusa;
- dois envios ao mesmo tempo criam uma conversa só e números seguidos; `envio` repetido não duplica;
- limites; citação não mostra o que foi apagado; apagar some para os dois; limpar some só para um;
- migration sobre dados do formato antigo: par repetido, grupo, remetente ausente, conversa vazia, tudo como lido;
- baixar dados sem texto de terceiros; excluir conta; limpeza de 30 dias e 6 meses;
- com "Para mim", conta fora da lista de teste recebe 404, e a de teste não ganha outro sistema.

**Na tela**, em 320, 390, 844×390, 1100 e 1440 px, nos dois temas:

- nada rola para o lado; toque de 24 px ou mais; campo com 16 px;
- iPhone de verdade, Safari e app instalado: campo sempre acima do teclado, cabeçalho no lugar, a última mensagem visível;
- só com teclado: abrir conversa, responder, enviar, menu, fechar com Esc;
- duas contas em dois aparelhos: chega em até 3 s; aba escondida não consulta; desligar a internet, enviar, religar e tocar em "Tentar de novo".

**Na VPS**, com o teste do dono: `docker stats` e o tempo de `/api/mensagens?conversa=...&desde=...`. Meta: menos de 50 ms no servidor sem novidade.

**Pronto quando** a tela bate com o protótipo aprovado e os itens acima passam.

## Fica para depois

Grupos novos; aviso no celular (push); uma linha "você tem mensagens não lidas" no resumo semanal por e-mail, sem o texto; reações.

## Perguntas em aberto

1. **Quem pode começar uma conversa, por padrão?** (a) Só amigos, e quem quiser libera os pedidos; (b) todos, com desconhecido caindo em
   Pedidos. **Recomendo (a):** há menores de 18 no site, e quem veio do antigo já está assim. O preço é um começo mais parado.
2. **E os grupos?** (a) Agora só conversa de duas pessoas, com os grupos antigos para leitura; (b) grupos já na primeira versão. **Recomendo (a).**
3. **Tudo bem a equipe só ler o trecho denunciado, sem foto nas mensagens?** **Recomendo que sim** nos dois: protege as pessoas e você.

## Notas da fatia 6 (2026-12-29)

- **Baixar meus dados** traz a seção `mensagens`: cada conversa com o @ da outra pessoa (ou o nome do grupo), o que a própria pessoa enviou e os votos dela.
- **Excluir a conta:** os pedidos sem resposta (mandados ou recebidos) ficam recusados; somem as mensagens, os votos e o texto das enquetes dela; a conversa de quem ficou não guarda linha vazia.
- **Limpeza diária** (tarefa `limpeza`): pedido parado ou recusado há 30 dias perde o texto e some das duas listas (os importados ficam); o que todos apagaram sai do banco; 6 meses depois de encerrada, a denúncia perde o trecho e a observação.
- **Textos legais:** prontos em [textos-mensagens.md](textos-mensagens.md), sem publicar. Entram no envio da fatia 8.
- Em Editar perfil, as frases sobre mensagens aparecem só para quem já tem as Mensagens abertas.

**Grupos antigos retirados (pedido do dono, 2026-12-29):** a lista "Grupos antigos" e a tela `/mensagens/grupo/:id` saíram. Em 2026-12-30, a pedido do dono, as 57 mensagens, a enquete e os 4 votos de grupo foram apagados do banco de produção; restam só os 2 registros dos grupos, vazios. Onde este plano fala em grupo só para leitura, vale esta nota.

## Mudanças do teste do dono (2026-12-30)

- **Sem figurinha no envio.** No lugar entra GIF, buscado no Klipy direto do navegador (os termos deles não permitem passar pelo nosso servidor sem autorização por escrito). O servidor só guarda endereço `static*.klipy.com`. A opção só aparece com `KLIPY_API_KEY` no servidor.
- **Denúncia é da pessoa, não da mensagem** (três pontinhos, "Denunciar usuário"). Vai junto a cópia das últimas 20 mensagens da conversa. Onde este plano fala em denunciar mensagem ou em "5 antes e 5 depois", vale esta nota.
