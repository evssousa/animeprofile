# Documentação e plano do Anime Profile

Site principal, com contas. **Leia só este arquivo ao começar:** ele diz o que falta. O que já foi feito está em
[historico.md](historico.md) (só consulta) e o porquê das escolhas em [decisoes.md](decisoes.md).

## Status

**Versão 1 concluída em 2026-12-24: 8 de 8 metas prontas.**

| Meta da versão 1 | Status |
|---|---|
| Notícias, artigos, animes, Otaku TV e robô no ar | ✅ |
| Contas: login, cadastro novo e perfil | ✅ |
| Economia: check-in, figurinhas, loja, missões e ranking | ✅ |
| Quarto Otaku, amigos e comentários | ✅ |
| Anuncie com pagamento, Instagram e vídeos | ✅ |
| Visual igual ao do site antigo, nas páginas do site | ✅ |
| Visual igual ao do site antigo, no painel | ✅ |
| Conferência final no celular e no computador (celular refeito em 2026-12-24, 320 a 412 px e deitado) | ✅ |

Legenda: ✅ feito · 🔄 em andamento · ⏳ falta

**Abertos para todos (conferido em 2026-12-24):** Figurinhas, Quarto Otaku, Missões, Ranking, Seguir e amigos, Check-in, Meu Perfil,
Cadastro, Loja, Comentários, Otaku TV, Favoritar animes, Anuncie, Reportar, Salvos, Quiz, Blog e Feed (2026-12-28).
**Fechados:** Mensagens (telas prontas, falta ligar "Para mim" no painel), Premium, Indicações. **Feed e Blog** estão prontos, mas o dono os desligou no painel em 2026-12-28; só religar a pedido dele.

## Próximos passos

A fila de layout das páginas terminou em 2026-12-28 (institucionais foram a última).

1. **Mensagens (pedido do dono, 2026-12-29):** fatias 1 (banco, migration 086), 2 (lista, conversa, envio, ícone, botão no perfil) 3 (pedidos, privacidade, bloquear, silenciar, apagar, Nova mensagem), 4 (denúncia com trecho e painel) e 5 (figurinha, anime, GIFs e grupos antigos) feitas, visíveis só em "Para mim". Fatia 6 (baixar dados, excluir conta, limpeza diária; textos legais em [textos-mensagens.md](textos-mensagens.md), sem publicar) feita. Fatia 7 em andamento: do teste do dono saíram GIF no lugar de figurinha (Klipy) e denúncia da pessoa. Antes de abrir: pedir o acesso de produção no Klipy (a chave de teste faz 100 buscas por hora). [Plano](plano-mensagens.md).
2. **Cartão internacional (Stripe) nas publicidades:** ligado para todos em 2026-12-29 e testado no modo de teste. Falta um pagamento real de valor baixo. [Plano](plano-stripe-anuncie.md).
3. **Divulgação paga no Instagram (pedido do dono, 2026-12-29):** fatia 0 aprovada (2026-12-29) e fatia 1 feita: `/admin/divulgacao` dá o link de cada peça e mostra entradas, contas e custo (migration 085). Fatia 2 feita (feed e story finais entregues ao dono para publicar e testar). Fatia 3 feita: Reel `quarto-r1` sem narração (só texto e sons). O dono não quer as peças no painel (ficam no computador), então caíram as fatias 4, 6 e 7. Fatia 5b feita: 3 posts e 3 Reels fixados do site inteiro, os Reels com narração do ElevenLabs (2026-12-30); postados pelo dono em 2026-12-30 (pelo celular; no computador o Instagram dava erro). Próxima, se ele pedir: fatia 5 (peças de figurinhas e baú); em aberto, a seção "Comece por aqui" em `/links`. [Plano](plano-divulgacao-instagram.md).
4. **Direitos autorais no YouTube (pedido do dono, 2026-12-31):** ferramenta refeita (3ª versão): seção "Problemas com direitos autorais" (começo, fim, vídeo ou áudio) e "Gerar vídeo corrigido", que troca a imagem desses trechos pela ficha técnica ou a lista de animes e o som pela trilha, sem mudar os tempos. Todo vídeo TV agora é dinâmico (cortes curtos sorteados, ficha em tela cheia e na tela dividida, lista no fechamento). Falta: conferir a Lista #3 corrigida no YouTube. [Plano](plano-reivindicacoes.md).
5. **Vídeo longo de matéria explicativa (pedido do dono, 2026-12-29):** planejado, nada construído. Começa pela fatia 0, a prévia do visual. [Plano](plano-video-tema.md).

Aprovados pelo dono em 2026-12-31, parados no meio: **carregamento** (medido: mudar só a ordem do CSS não acelera, 4,4 s nos dois casos; falta testar os ~60 `modulepreload` com prioridade baixa ou depois do conteúdo) e **avisos importados do site antigo** como lidos (1.133 em 42 contas, `imported_at` preenchido e `read_at` vazio; nada mudado ainda).

### Pedidos do dono para depois das Mensagens (anotados em 2026-12-29)

- [x] (2026-12-30) **Topo:** tirar o botão "Instalar app" e deixá-lo só no menu que abre; ocupa espaço.
- [x] (2026-12-30) **Foto e capa:** encaixe ao enviar, com zoom e escolha do trecho que aparece.
- [x] (2026-12-30) **Loja:** 21 cenas animadas ao abrir o perfil, com desenho e nomes próprios. As 21 estão à venda. [Detalhes](plano-loja-personalizacao.md).
- [x] (2026-12-30) **Pessoas:** janela de boas-vindas depois do cadastro, e bloco "Pessoas para conhecer" na página inicial, com setas e "Ver mais" para `/pessoas`: gente diferente a cada visita, fora do menu (2026-12-31). [Plano](plano-pessoas.md).
- [x] (2026-12-30) **Perfil, coluna ao lado de "Sobre mim":** conquistas, gosto em animes e Nakamas, na medida do texto. [Plano](plano-coluna-perfil.md).
- [x] (2026-12-30) **Conquistas:** voltaram a ser entregues sozinhas, com aviso no sino e sem AP. [Como funciona](plano-conquistas.md).
- [x] (2026-12-31) **Conquistas, página própria:** `/conquistas` no ar, no menu Recompensas: trilhas com o que falta, "Quase lá" e emblemas de data. [Como funciona](plano-conquistas.md).
- [x] (2027-01-01) **Painel, ordem das figurinhas:** imagens entram em ordem crescente pelo número (ou nome) do arquivo, e cada figurinha tem número com setas, antes de enviar e no álbum.
- [x] (2026-12-31) **Emblemas de data:** tarefas trocadas, só com sistemas abertos. [Tabela](plano-conquistas.md).
- [x] (2026-12-31) **Conquistas, topo:** título e descrição no mesmo padrão das outras páginas.
- [x] (2026-12-30) **Perfil, "Sobre mim":** título ou subtítulo abaixo do texto abre um espaço grande demais (ver no perfil do dono, acima da saudação).
- [x] (2026-12-30) **Perfil, botões:** com o botão Mensagem, a bio quebra a linha e sobra um vazio à direita; "Amigos" vira "Deixar de seguir" no cursor, muda de largura e também quebra a bio.
- [x] (2026-12-30) **Perfil, nome e listas:** nome sempre em uma linha no computador, sem botão por cima dos emblemas; seguidores e avisos mostram a foto de perfil (não o boneco), e a lista também moldura, cor e emblemas.
- [x] (2026-12-30) **Perfil, Figurinhas em destaque:** o brilho não é o mesmo das figurinhas atuais.
- [x] (2026-12-30) **Animes, ficha:** ao rolar, sobra um vazio abaixo da coluna Ficha.
- [x] (2026-12-30) **Notícias do robô sem a imagem da fonte:** o robô pulava a 1ª imagem do texto no O Vício; agora só tira a que repete a capa. As 12 matérias já publicadas que tinham perdido a imagem foram corrigidas.
- [x] (2026-12-30) **Publicidade, checagem:** cada aviso mostra a quantidade, o limite e o trecho exato. Em Pedir ajuste e Recusar, a opção "Outro" deixa escrever um motivo fora da lista.
- [x] (2026-12-30) **Animes, personagens:** mostrar todos os do AniList, com "Mostrar mais".

## Pendências suas

- **Conquistas:** decidir se devem dar AP e se as secretas voltam.
- **Lista #3 (Black Clover):** versão nova montada em 2027-01-01 (ficha fixa à direita, One Piece ligado ao catálogo). Nos trechos com problema do One Piece e da Wistoria entram por enquanto a capa e o banner do catálogo: para ficar melhor, envie até 5 imagens ou um vídeo substituto de cada um em "Problemas com direitos autorais" e clique em "Gerar vídeo corrigido". Depois, subir no YouTube.
- **Loja, efeitos novos:** abrir num celular de verdade e ver se algum trava.
- **Mensagens:** mandar um GIF, testar num celular (se for iPhone, ver se o campo fica acima do teclado) e pedir o acesso de produção em partner.klipy.com.
- **Blog, sua assinatura:** os 4 posts da conta do dono assinam com o @, não com o nome completo. O próximo post publicado por ela volta a usar o nome do perfil; para evitar, trocar o nome em Editar perfil.
- **Feed e Blog:** desligados por você em 2026-12-28. Antes de reabrir o Feed, apagar as publicações de teste da sua conta, se houver.
- **Stripe:** perguntar ao suporte se aceitam matéria patrocinada e fazer um pagamento real de valor baixo.
- **Divulgação:** fixar no perfil os posts e Reels do site inteiro (postados em 2026-12-30) e, ao impulsionar, usar o "Link do anúncio" de `scripts/divulgacao/saida/fixados/legendas-e-links.txt`. Ainda por publicar: Reel, feed e story do quarto.
- **Divulgação no Instagram:** responder, no [plano](plano-divulgacao-instagram.md), sobre a verba (antes de gastar). Limites do cadastro subidos e frase de privacidade publicada em 2026-12-29; ao fim da campanha, voltar os limites (3 e 6 por rede, 30 por hora, 100 contas por dia).
- **Vídeo de matéria explicativa:** responder às 3 perguntas do [plano](plano-video-tema.md) (nome na tela, fundo das cenas, fotos da matéria) e aprovar a prévia.
- **Destaques pagos, teste de R$ 1:** opcional, só antes de começar a vender os destaques. Roteiro em [historico.md](historico.md).

## Depois da versão 1

Congelado: só entra em Próximos passos quando as 8 metas estiverem prontas, ou se o dono trocar por algo da lista acima.

- Outros sistemas fechados: Premium com Rubis, Indicações.
- Loja de personalização: capas, efeito do nome, aura, fundo e outros ([plano](plano-loja-personalizacao.md), a partir da fatia 10).
- Turnstile no cadastro (barra robôs). Entrar com Google: não vamos fazer (decisão do dono, 2026-12-24).
- Quarto Otaku: mural de recados.
- Ranking com setas de subiu e desceu e prêmio semanal. Meta semanal no check-in.
- Avisos no celular (push). Imagem do personagem na página do anime.

## Regra das missões (permanente)

Recurso novo pede missão nova ([plano-missoes.md](plano-missoes.md)): uma linha em `EVENTOS` (`app/lib/missoes/eventos.ts`);
`registrarEvento(userId, "<tipo>", { ref })` no servidor depois do sucesso; a missão entra por migration (`INSERT IGNORE INTO missions`, com
`is_active = 0` se o sistema estiver fechado) ou em `/admin/missoes`; conferir o orçamento (tetos diário e semanal, nunca Rubis).

## Documentos

**Uso no dia a dia:** [arquitetura](arquitetura.md) · [banco de dados](banco-de-dados.md) · [design](design.md) · [deploy na VPS](deploy-vps.md) ·
[endereços](enderecos.md) · [Instagram e vídeos](redes-e-videos.md) · [AdSense](adsense.md)

**Planos já executados (consulta), por assunto:**

- Contas e perfil: [login](plano-contas-login.md) · [importação](plano-contas-fase2.md) · [abertura](plano-fechar-menus-e-abrir-usuarios.md) ·
  [cadastro](plano-cadastro.md) · [Meu perfil](plano-meu-perfil.md) · [Editar perfil](plano-editar-perfil.md) ·
  [e-mail de reabertura](email-reabertura.md) · [layout do e-mail](plano-email-reabertura-design.md)
- Economia: [etapa 2](plano-economia-etapa2.md) · [check-in v2](plano-checkin-v2.md) · [AP Coins e loja](plano-loja-coins.md) ·
  [personalização](plano-loja-personalizacao.md) · [missões](plano-missoes.md) · [ranking](plano-ranking.md) · [Rubis em AP](plano-rubis-em-ap.md)
- Quarto Otaku: [ampliação de 25/12](plano-quarto-otaku-2.md) · [base](plano-quarto-otaku.md) · [visual do QG](plano-quarto-visual-qg.md) · [voxel chibi](plano-quarto-voxel-chibi.md) ·
  [social](plano-quarto-otaku-social.md) · [laços e loja](plano-quarto-lacos-loja.md) · [amizades](plano-quarto-amizades-retorno.md)
- Em andamento: [Mensagens](plano-mensagens.md) · [cartão internacional no Anuncie](plano-stripe-anuncie.md) · [divulgação paga no Instagram](plano-divulgacao-instagram.md) ·
  [vídeo de matéria explicativa](plano-video-tema.md) · [reivindicações do YouTube](plano-reivindicacoes.md)
- Conteúdo: [quiz, blog e figurinhas](plano-quiz-blog-figurinhas.md) · [blog dos usuários](plano-blog-usuarios.md) ·
  [comentários](plano-comentarios-materias.md) · [robô de notícias](plano-robo-noticias.md) · [Otaku TV](plano-otaku-tv.md) ·
  [favoritar animes](plano-animes-favoritos-seguir.md)
- Menus e navegação: [visual do site antigo](plano-paridade-lovable.md) · [menu lateral](plano-sidebar-esquerda.md) · [barras laterais](plano-sidebars.md) · [topo](plano-navbar.md) ·
  [menus de quem entrou](plano-menus-logado.md) · [design dos menus](plano-design-menus.md) · [celular](plano-navegacao-celular.md)
- Painel: [telas](plano-telas-painel.md) · [visitas](plano-painel-visitas.md) · [sistemas](plano-sistemas-interruptores.md) ·
  [molduras, emblemas e receita](plano-painel-molduras-emblemas-receita.md)
- Publicidade: [Anuncie](plano-anuncie.md) · [editor do cliente](plano-editor-patrocinado.md) · [destaques pagos](plano-extras-patrocinado.md)
- Infraestrutura: [Google Analytics](plano-google-analytics.md) · [VPS](plano-vps.md) · [virada](plano-virada-parcial.md) ·
  [avisos da virada](avisos-virada.md) · [inventário do site antigo](inventario.md) · [deploy antigo](deploy-hostinger.md)

## Como atualizar este arquivo

- **Terminou uma tarefa:** apague a linha de Próximos passos, marque a meta no Status e escreva 1 ou 2 linhas no topo de
  [historico.md](historico.md). Não deixe tarefa pronta, nem relato do que foi feito, em Próximos passos.
- **Ideia nova:** vai para "Depois da versão 1", em uma linha. Não vira próximo passo nem plano enquanto a versão 1 não fechar.
- **Erro no ar ou pedido urgente do dono:** pode passar na frente.
- **Pendências suas:** só o que depende do dono e ainda vale. Pergunta com resposta recomendada segue a recomendada e não vira pendência.
- **Limites:** até 8 próximos passos, até 6 pendências, uma ou duas linhas cada. Detalhe vai no documento da área.
