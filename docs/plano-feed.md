# Plano: Feed da comunidade (`/feed`)

**Status: protótipo pronto em 2026-12-28, esperando o sim do dono. Nada construído.**

## Ideia

O Feed precisa ter vida mesmo em dia de pouca gente. Por isso ele não depende só de postagens: tem uma pergunta nova
por dia, coisas do próprio site para mostrar (figurinha, quarto) e conquistas que entram sozinhas.

## A tela, de cima para baixo

1. **Cabeçalho padrão:** Feed da comunidade, "O papo do dia", descrição.
2. **Pergunta de hoje:** faixa vermelha com três artes de anime. Responder cria uma publicação ligada à pergunta.
3. **Caixa de publicar:** texto, Foto, Anime, Figurinha, Meu quarto e a marca de spoiler (aparece ao abrir a caixa).
4. **Filtros:** Tudo, Quem eu sigo, Pergunta de hoje.
5. **Publicações:** curtir, responder, compartilhar; três pontinhos com editar, apagar, denunciar e bloquear.
6. **Para comemorar hoje:** conquistas agrupadas num só quadro, com o botão Dar parabéns. Some quando não há nenhuma.
7. **Lateral (computador):** Animes no papo, Quem seguir, Combinados. No celular ela não aparece.

Visitante lê tudo; publicar, curtir e responder pedem conta. Letra de 11 px ou mais, toque de 24 px ou mais, dois temas.

## Regras

- Texto de até 500 caracteres. Até 4 fotos, tratadas por `processarImagem` na pasta `feed`. Uma peça do site por publicação.
- Figurinha só se a pessoa tem; quarto só o próprio. O servidor confere, não confia na tela.
- Limites iniciais: 10 publicações por dia e 30 segundos entre uma e outra; mesma trava de repetição dos comentários.
- Escrever exige termos aceitos e e-mail confirmado, como nos comentários.
- Spoiler: o servidor manda o aviso no lugar do texto; o conteúdo vem só ao tocar em mostrar. Vale para foto também.
- Bloqueio (`user_blocks`) esconde os dois lados em tudo: publicações, respostas, conquistas e sugestões.
- Conquista automática só de quem tem perfil público, com opção de desligar em Editar perfil.
  Entram: álbum completo, 30 dias de check-in, figurinha lendária e post no Blog. Validade de 3 dias, no máximo uma por pessoa no quadro.
- Publicações antigas não são importadas (decisão anterior). Ficam fora desta versão: enquete, GIF, repost e comunidades.

## Banco (uma migration)

- `feed_posts`: id, author_id, content, anime_id, spoiler, attach_type, attach_id, prompt_id, likes_count, comments_count,
  created_at, edited_at, deleted_at, hidden_at, hidden_reason, hidden_by, ip_hash, content_hash.
- `feed_post_images`: post_id, posição, caminho, largura, altura.
- `feed_likes`: post_id + user_id.
- `feed_moments`: user_id, tipo, ref (único por pessoa, tipo e ref), created_at; `feed_moment_cheers`: moment_id + user_id.
- `feed_prompts`: pergunta, artes, dia (único), ativa. Começa com 60 perguntas; acabando as datadas, repete a mais antiga.
- Respostas em `post_comments`, com alvo novo, como foi feito no Blog.
- Apagar a conta apaga tudo dela, e o pacote "baixar meus dados" passa a incluir o Feed.

## Rotas e painel

- `/feed`, `/feed/post/:id` (com imagem de compartilhamento) e `/feed/acao`, que é rota sem página: ação em JSON não pode
  ficar numa rota com componente.
- `/explorar` leva a `/feed`. Paginação por cursor, com botão "Ver mais".
- `/admin/feed`: publicações, denúncias, esconder com motivo e devolver; perguntas do dia.
- Página do Feed no Google só depois de haver conteúdo; publicação curta fica sem índice.
- Avisos: curtida (agrupada), resposta e parabéns, com liga e desliga nas preferências.
- Missões: `publicar_feed` e `responder_pergunta`, criadas desligadas e ligadas na abertura, dentro do orçamento de AP.

## Fatias

1. Banco, regras e testes no servidor.
2. Tela, caixa de publicar, curtir e responder.
3. Figurinha, quarto, anime, foto e spoiler.
4. Pergunta do dia e conquistas.
5. Painel, denúncia, avisos e missões.
6. Conferência no celular e no computador, com o Feed visível só para o admin.
7. Abrir para todos, com o sim do dono.
