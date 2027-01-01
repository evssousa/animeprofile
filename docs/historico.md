# Histórico

O que já foi feito, mais recente no topo. **Só consulta:** o que falta está no [README.md](README.md). Procure por palavra em vez de ler inteiro.

- 2027-01-01: **Vídeo: ficha fixa à direita e material para os trechos com problema** (retorno do dono): em cada anime o vídeo fica à esquerda e a ficha fixa à direita o bloco inteiro (antes a tela dividida piscava a cada corte curto e durava pouco), com troca para o cartão de onde assistir na 2ª metade; nos trechos com problema entra o vídeo substituto ou as imagens que o dono enviar (até 5) ou, sem elas, as do catálogo, em vez de sumir o vídeo do anime. Item sem anime ligado acha a ficha pelo nome; One Piece ligado na Lista #3.
- 2026-12-31: **Direitos autorais, 3ª versão** (pedido do dono): seção "Problemas com direitos autorais" com começo, fim e vídeo ou áudio de cada trecho; "Gerar vídeo corrigido" monta de novo com os mesmos vídeos e a mesma linha do tempo, trocando a imagem dos trechos pela ficha técnica do anime (ou a lista de animes) e o som pela trilha. **Montagem dinâmica** em todo vídeo TV: cortes de 1,6 a 3,2 s em pontos sorteados do trailer, ficha técnica em tela cheia e na tela dividida, selos de estreia e onde assistir, e lista dos animes no fechamento e na tela final. A ficha vem do catálogo. A tela antiga de reivindicações saiu.
- 2026-12-31: **Reivindicações do YouTube, passo 4** (migration 096): memória de vídeos, canais e animes bloqueados. Na montagem, vídeo ou canal que bloqueia a imagem é trocado por outro achado na busca do YouTube, e o que bloqueia o som entra mudo; com 2 vídeos do mesmo anime bloqueados, ou sem vídeo liberado, a montagem para e diz o que fazer. Regra do dono: **todo item tem vídeo**, o "Só imagens" saiu. A Aniplex já entra como canal bloqueado. Lista em Vídeos → Configuração.
- 2026-12-31: **Reivindicações do YouTube, passo 3**: seção "Reivindicações do YouTube" na página do vídeo. O dono cola o texto de "Mais detalhes", a ferramenta preenche nome, tipo, efeito e trechos, diz de qual item veio (e onde mais esse trailer aparece) e sugere a correção: só imagens, sem som, outro vídeo do YouTube ou deixar. "Corrigir e montar de novo" aplica no roteiro e põe na fila; vídeo publicado mostra os cortes para o Studio.
- 2026-12-31: **Reivindicações do YouTube, passo 2**: cada vídeo longo montado grava o mapa de onde veio cada trecho da imagem e do som (trailer de qual item, com vídeo e canal do YouTube; imagem; nossa trilha; música do dono), em `video_longos.fontes` (migration 094, que também cria `reivindicacoes` e a tabela `video_fontes_bloqueadas` dos passos 3 e 4).
- 2026-12-31: **Reivindicações do YouTube, passo 1** ([plano](plano-reivindicacoes.md)): a Lista #3 levou bloqueio (trailer do Demon Slayer, da Aniplex, e música de um trailer). Agora os trailers entram **sem som por padrão** (configuração "Som dos trailers por padrão"; cada item ainda pode ligar o som), com a nossa trilha contínua por baixo, que sobe mais (−10 dB) quando nenhum item tem som de trailer. Cada item tem "Trailer / Só imagens", e no "Só imagens" entram o banner e a capa do anime (a capa em pé fica inteira sobre o fundo desfocado). A origem do trailer (vídeo e canal do YouTube) passa a ficar guardada no item.
- 2026-12-29: **Vídeos do YouTube** (pedidos do dono): dá para enviar uma imagem de fundo própria para as miniaturas; a Lista ignora introdução, "o que dizem os fãs" e perguntas frequentes e leva até 12 itens (antes 7, o que cortava artigos de 9 indicações); e em `/admin/posts` há o botão "Criar vídeo longo" em cada matéria publicada.
- 2026-12-29: **Molduras da Loja mais baratas** (aprovado pelo dono), só no banco: as 15 vendidas em AP foram de 15.000-37.500 para 3.000-12.000, na mesma ordem. Antes (AP): Folhas da Primavera 15000; Doces Corações 17000; Neve de Inverno 18000; Soneca do Gatinho 19000; Hora da Festa 20000; Lua & Nuvens 21000; Brilho Estelar 22000; Borboletas Lilás 23000; Outono Encantado 24000; Jardim de Vagalumes 24000; Sakura Carmesim 25000; Chapéu de Palha 25000; Café Doce 25000; Relâmpago Gélido 30000; Venom Sombrio 37500.
- 2026-12-29: **Formas de pagamento no painel** (pedido do dono): em `/admin/patrocinado`, Pix e cartão (Mercado Pago) e cartão internacional (Stripe) ligam e desligam separados (`sponsored_meios`, `patrocinado/meios*.ts`). Sempre sobra pelo menos uma que funcione; desligar vale só para pagamento novo, e páginas, e-mails e textos prontos citam só o que está ligado.
- 2026-12-29: **Stripe ligada no Anuncie para todos**, depois do pagamento e do estorno de teste (pedido 12). Página de pagamento com a marca do Anime Profile; comprador de fora escolhe a moeda dele ou real.
- 2026-12-28: **Stripe no lugar do PayPal no Anuncie** (pedido do dono, migration 084): cartão emitido fora do Brasil, em real e com o mesmo preço. O PayPal saiu sem nunca ter sido ligado, porque a conta que libera as chaves pede CNPJ. Desligada até a chave entrar no Coolify.
- 2026-12-28: **PayPal no Anuncie construído** (matéria, prorrogação e destaques), em real ou dólar, com a tarifa somada no preço em dólar. Desligado até as chaves entrarem no Coolify. A regra do pagamento aprovado virou uma só para os dois meios, e pagar um pedido já pago agora manda o e-mail de estorno também no Mercado Pago.
- 2026-12-28: **Feed aberto para todos**, com as 4 missões ligadas (`u_feed_1`, `u_feed_10`, `u_pergunta_1`, `u_pergunta_7`). Entrou no Sobre (cartão com a pergunta do dia), no mídia kit, no `llms.txt` e no manifesto. Fica fora do sitemap: a página só é indexável com 5 publicações ou mais.
- 2026-12-28: **Feed construído, ainda fechado** (protótipo aprovado pelo dono, migration 082, [plano](plano-feed.md)): publicar texto, fotos, figurinha, quarto e anime, com spoiler; pergunta do dia (60 no banco), curtir, responder (`post_comments`), denunciar, bloquear, "Para comemorar" e o painel `/admin/feed`. `/explorar` e `/membros` levam a `/feed`. Na barra do celular, o Feed aberto toma o lugar do Quiz.
- 2026-12-28: **Comentários no Blog** (aprovado pelo dono, migration 081): os posts usam o mesmo sistema das matérias (`post_comments`, com o id do post do Blog em `post_id`): responder, curtir, denunciar, limites e `/admin/comentarios`. Quem escreveu o post recebe aviso no sino (`blog_comment`). Os comentários antigos foram copiados; `blog_post_comments` ficou só como arquivo.
- 2026-12-28: **Blog refeito e aberto para todos, com escrita** (aprovado pelo dono): lista, post, autor e categoria novos; qualquer conta escreve em `/blog/editor`. Dois defeitos impediam publicar e foram corrigidos: as ações respondiam a tela em vez do JSON (agora `/blog/acao`) e publicar sem ter salvo antes não fazia nada.
  Caminho completo testado no celular e no computador. Conteúdo: post "Pokémon GBA PT-BR" escondido, trecho de download tirado do post do FireRed e imagens dos posts copiadas para `/media/blog/`. O Blog voltou ao Sobre, mídia kit, manifesto e llms.txt.
- 2026-12-28: **Quizzes de personagem equilibrados** (aprovado pelo dono), só no banco: 6 dos 7 mudaram a ordem das perguntas (a 1ª ficou) e 4 deles também o personagem de algumas respostas. Respondendo ao acaso, cada resultado sai entre 8% e 21% (antes, de 2% a 34%). Ao criar quiz de personagem: repartir as respostas por igual e lembrar que o empate vai para a resposta mais recente.
- 2026-12-28: **Quiz refeito e aberto para todos** (aprovado pelo dono): lista, jogo e resultado novos com arte na cor do anime e retratos dos personagens; o aparelho guarda o que a pessoa já fez (`ap-quiz`); perguntas, respostas e textos dos 16 quizzes corrigidos no banco, sem mexer nas partidas contadas; a porcentagem "das pessoas" só aparece a partir de 50 partidas. As três missões de quiz (25, 50 e 100 AP) passam a valer. O Quiz voltou ao Sobre, mídia kit, manifesto e llms.txt; menu, rodapé e home seguem o interruptor.
- 2026-12-28: **Padrões editoriais, uso de IA:** a frase que prometia revisão humana antes de publicar virou "passa por checagens automáticas antes de ser publicado e pode ser revisado e corrigido pela equipe depois" (aprovado pelo dono). A apresentação padrão dos autores do robô (`routes/taxonomia.tsx`) seguiu o mesmo ajuste, e o schema.org das matérias (`routes/post.tsx`) diz só "Autor de IA".
- 2026-12-28: **Páginas institucionais refeitas** (aprovadas pelo dono): Sobre e Como instalar viraram rotas próprias (`routes/sobre.tsx`, `routes/como-instalar.tsx`, sem o `.md`), Contato e Anuncie refeitos, e as seis políticas com menu entre elas e o quadro "Em poucas palavras" (`lib/politicas.ts`). Texto legal sem mudança. Peças em `components/institucional/Pecas.tsx`.
- 2026-12-28: **Cutucar com animação nova** no Quarto Otaku (pedido do dono): um chega de fininho e cutuca duas vezes, o outro pula de susto e reclama, e quem cutucou ri. Ciclo de 2,8 s, os dois no mesmo relógio
  (`TOQUES_CUTUCAR` em `lib/mundo/animacoes.ts`).
- 2026-12-27: **Editar perfil refeito** (pedido do dono, protótipo aprovado): topo do perfil ao vivo, uma seção por vez, favoritos em capas que trocam de lugar no toque e redes só com o usuário.
  Conta e Privacidade no mesmo visual; saiu o "Google em breve". O que cada campo grava não mudou.
- 2026-12-27: **Capa da matéria volta para trás do título** (pedido do dono), como no site antigo, e não se repete no texto. A legenda da foto retirada vai para o fim da matéria.
- 2026-12-26: **Ciclo das figurinhas** (pedido do dono, protótipo aprovado, migration 080): pacote do dia com 3 grátis (vira ao meio-dia, não acumula, sem dourado) e venda de repetidas por AP Coins
  (comum 20, rara 60, épica 200, lendária 800). A última cópia nunca sai e cada venda gasta 1 fragmento. Preços no painel, que recusa valores com que um pacote se pagaria. Corrigido: dois pedidos simultâneos da mesma
  pessoa podiam travar a carteira (`operacao`). Números e simulação no [plano](plano-figurinhas-ciclo.md).
- 2026-12-26: **Busca refeita** (pedido do dono, protótipo aprovado): `/busca` procura matérias, animes, álbuns de figurinhas e pessoas, juntos ou por aba (`?em=`), com o anime em destaque, "Você quis dizer" (`lib/parecido.ts`)
  e o que está em alta quando não há busca nem resultado. Só consulta o banco. Nome de figurinha não entra na busca, porque quem não a tem vê "???". Corrigido: @ com sublinhado não aparecia na busca de pessoas.
- 2026-12-26: **Salvos refeito** (pedido do dono, protótipo aprovado): virou fila de leitura, com "Para ler" e "Já li", a próxima em capa grande, tempo de leitura somado e "Guarde também". Migration 079 (`read_at` nos salvos):
  a matéria sai da fila pelo botão ou quando a leitura termina (o cronômetro das missões), se ela começou depois de guardar.
- 2026-12-26: **Site sem estilo logo após publicar, corrigido:** os arquivos de `/assets` das versões recentes ficam guardados por 7 dias em `<MEDIA_DIR>/_assets` (`versoes.mjs`), e `/assets` que não existe não entra em cache.
- 2026-12-26: **Fim da home** (pedido do dono, protótipo aprovado): o quadro de Figurinhas explica raridades, chances e como funciona; abaixo, "O que dá para fazer aqui" (quarto, calendário, moedas,
  comunidade e o pódio do mês) e "Chegou agora?", com cinco dúvidas. Peças em `components/home/Fecho.tsx`.
- 2026-12-26: **Notificações refeitas** (pedido do dono, protótipo aprovado), página e janela do sino: rosto de quem fez a ação, capa do anime ou da matéria, prêmio em destaque, avisos parecidos juntos, filtros por Pessoas, Animes e Prêmios,
  "Só novas" e, ao lado, o prêmio de hoje e os próximos episódios. Migration 078: preenche o autor e a matéria dos avisos antigos.
- 2026-12-25: **Loja refeita** (pedido do dono, protótipo aprovado): virou um provador, com o perfil em miniatura mostrando o item antes da compra; um menu só de categorias, "Meus itens" juntando todos os tipos e "Cabe no saldo".
  Trocar de categoria não vai mais ao servidor. Preços e regras não mudaram; endereços antigos (`?aba=`, `?area=`) continuam valendo.
- 2026-12-25: **Perfil refeito** (pedido do dono, protótipo aprovado): boneco de corpo inteiro no topo, abas em pílula, Top 5 e favoritos em capas, figurinhas em destaque, quarto com interação no próprio palco e "Quem passou por aqui".
  O dono vê o progresso do nível, os passos que faltam e "ver como visitante". Migration 077 (`avatars.body_url`, foto do boneco inteiro): em perfis que já tinham boneco salvo, ela aparece depois que o dono abre o próprio perfil.
- 2026-12-25: **Estilos de quarto na loja** (pedido do dono, migration 076): 18 pisos, 24 papéis de parede e 7 climas (pétalas, neve, vaga-lumes...), quarto de 14 (800 AP) e de 16 (1.800 AP) e 10 conjuntos
  prontos com 25% de desconto. Tocar mostra no quarto antes de comprar. Até 200 peças por quarto (eram 120). Os estilos ficam em `app/lib/mundo/estilos.ts` e `conjuntos.ts`; a posse, em `world_unlocks`. 2 missões novas.
- 2026-12-25: **Avatar: rosto e cabelo novos**: 8 olhos, 3 sobrancelhas, 5 bocas, 9 marcas (até 3 juntas), um olho de cada cor, peles de fantasia e segunda cor em qualquer cabelo (`cabelo.ts`). Tudo grátis.
- 2026-12-25: **Quarto Otaku: 154 móveis e 121 roupas novos** (pedido do dono, migration 075): roupas à venda no Avatar, provando antes de comprar; cor livre nos móveis; 93 itens de época, em 12
  épocas, que só são vendidos na época e ficam com quem comprou. Os itens entram sozinhos na produção (`sincronizarKit`, no cron). 3 missões novas. Para criar mais: `app/lib/mundo/kit/` e `scripts/quarto/`.
- 2026-12-25: **Quarto Otaku refeito, fatia 1** (pedido do dono, protótipo aprovado): Início com o quarto em destaque, baú dos amigos e a última interação em 3D; Decorar com gaveta de móveis,
  barra da peça e cores no próprio painel; Avatar por partes; Visitar e a visita no mesmo padrão. A foto do quarto agora sai com o boneco e se refaz ao abrir Decorar.
  "Em alta" sem curtidas mostra os mais novos. O que vem a seguir está no [plano](plano-quarto-otaku-2.md).
- 2026-12-25: **Otaku TV refeita** (pedido do dono, protótipo aprovado): sala sempre escura com o player, "A seguir" ao lado e duas ações; a grade não repete o que está em cima; trailers com
  gêneros e streaming; músicas em lista. Um vídeo por matéria (também na Home) e fileiras só com 3 matérias ou mais. A tarefa `videos-materias` agora confere no YouTube e tira das
  listas os vídeos apagados ou privados (tabela `videos_fora`, migration 074; eram 8 de 275).
- 2026-12-25: **menu Animes refeito** (pedido do dono, protótipo aprovado): capa da temporada, Top 10 em lista, filtro por gênero (`?genero=`, noindex) e 24 por página; calendário com um dia
  por vez, faixa do próximo episódio e filtro "Com streaming no Brasil"; ficha e personagem com arte nítida, contagem até o episódio e visitante vendo Favoritar e Seguir (vão ao login).
  O rótulo "Sobre o anime" do cartão nas matérias ganhou fundo próprio, porque sumia em arte clara.
- 2026-12-25: **pacote Clássico saiu de venda** (pedido do dono: era igual ao Comum+). O presente grátis continua com 9 figurinhas; `pacote.ap10` fica no banco sem uso.
- 2026-12-25: **News refeita** (pedido do dono, protótipo aprovado): notícias por dia, artigos em grade de capas, matéria com a foto inteira e o título fora dela, índice, e a
  mesma capa, cartões e faixa vermelha da Home. A lateral ficou só com índice, mais lidas e assuntos (saíram destaque, comentários, categorias, anime e convite). A foto da capa
  não se repete mais no texto. Corrigido junto: o editor do painel desmanchava tabelas ao salvar (`no-tabela.ts`), e a do artigo da ordem de One Piece foi refeita (migration 073).
- 2026-12-25: **Home refeita** (pedido do dono, protótipo aprovado): destaque na largura toda no celular, "seu dia" para quem está logado (`/api/eu/dia`) e convite do
  pacote grátis para visitante, linha do tempo "No ar hoje" com o próximo em destaque, notícias em lista, Otaku TV escura e o pódio do ranking. Saíram "O diferencial" e a
  faixa vermelha do fim. Corrigido junto: "Mais lidos do mês" somava as visitas de sempre; agora são as matérias dos últimos 30 dias.
- 2026-12-25: **ranking refeito** (pedido do dono) no estilo do check-in e das missões: pódio de três degraus com coroa, sua posição com quanto falta para passar quem está acima, lista em linhas (17 e "Ver todos") e contagem para a semana recomeçar. Saíram os quatro cartões de números e a tabela. Regras e contas não mudaram.
- 2026-12-25: **check-in e missões refeitos** (pedido do dono, protótipo aprovado): baú do dia que abre ao resgatar, cartela de 30 dias com carimbo, "próximo pacote" enchendo com os AP, missões em linhas com as prontas no topo e a trilha até o baú do dia completo. Valores e regras não mudaram.
  Saíram os quatro números zerados, o "Rumo a" e o cartão "Seu dia" (o teto foi para "Como funciona"). O atalho das missões no check-in diz quanto AP ainda dá para ganhar.
- 2026-12-25: **aba "Álbuns" do perfil refeita** (pedido do dono, `AbaAlbuns.tsx`): resumo com total, álbuns completos e contagem por raridade; cada álbum é um cartão na cor do pacote dele, com as 3 mais raras da pessoa em leque.
  Corrigido junto: as capas saíam vazias (álbum sem capa própria) e a lista parava em 6 álbuns.
- 2026-12-25: **figurinha ampliada refeita** (pedido do dono, `FigurinhaAmpliada.tsx`): no celular tudo cabe sem rolar e a carta não cobre mais o fechar; no computador, carta de um lado e informações do outro. Dá para passar para a anterior e a próxima (botões e setas do teclado) e fechar com Esc.
- 2026-12-25: **pacotes de 9 e de 6** (pedido do dono; eram de 10 e de 5), presente de boas-vindas com 9. Clássico a 1.400 AP (era 1.800, migration 072), para compensar mais que o Comum+; os outros preços não mudaram. As chaves do banco seguem `ap10`, `geral5_*` e `album5`.
  Junto: na revelação, a próxima figurinha vem para a frente enquanto a de cima sai (antes trocava de elemento e aparecia de uma vez).
- 2026-12-25: **álbuns e figurinhas pelo painel** (pedido do dono, migration 071): em `/admin/figurinhas`, "Novo álbum" cria um rascunho que só o painel vê;
  dá para enviar várias imagens de uma vez, com nome tirado do arquivo, raridade e prévia da carta pronta; "Publicar" põe o álbum no site e no sorteio.
  Também edita nome, descrição, anime e capa, troca imagem e exclui figurinha que ninguém tem. O tema do pacote é automático. As imagens ficam em `media/figurinhas`, fora do git.
  Junto: o aviso "Comece a sua coleção" da página do álbum não espreme mais o texto no celular.
- 2026-12-25: **figurinhas em estilo photocard** (pedido e protótipo aprovados pelo dono): sem moldura, com nome, anime, número, símbolo da raridade e a logo do site (para prints) sobre a arte, e o foil de cada raridade, no álbum, na carta ampliada, no pacote, no perfil e na home.
  Substitui a moldura 3D do mesmo dia (abaixo), que saiu do código. Os 208 recortes foram apagados do servidor (com o sim do dono).
- 2026-12-25: **moldura 3D nas épicas e lendárias e foil na lista do álbum** (pedido do dono): moldura de cristal (épica) e de ouro (lendária) desenhadas
  por nós, com o personagem recortado saindo da carta, na lista do álbum, na carta ampliada, na abertura do pacote e no resumo. 51 das 52 artes têm recorte; o Asta
  `131862387f914a35a0a8d452` fica só com a moldura (o recorte não ficou bom). Na lista, a luz do foil segue a rolagem e o mouse.
  Primeira versão rolava a 7 a 10 quadros por segundo; com o foil em folhas que só deslizam, 51 a 61 (medido no computador, em 390, 320 e 1366 px).
- 2026-12-24: **foil da épica separado do da lendária** (pedido do dono): épica é cristal roxo em losangos; a lendária é a mais rica (arco-íris que tinge até o branco, estrelas, pó de ouro e clarão no ponteiro).
- 2026-12-24: **pacotes novos** (pedido do dono, migration 068): geral de 10 (Clássico, 1.800 AP, era 2.700, migration 070) ou de 5 com raridade mínima em todas as
  figurinhas: Comum+ 1.000 (era 1.400; baixado a pedido do dono, migration 069), Rara+ 3.000, Épica+ 9.000 e Lendária 30.000 AP; álbum só de 5 (2.300 AP). Preços propostos pelo Claude, ajustáveis
  em Custos. Saíram os de 1 e 3, o "Escolher quantidade" e os especiais em Rubis (as chaves antigas ficam no banco, sem uso). Loja e "De onde
  sortear?" viraram prateleiras de pacotinhos que rolam para o lado; cada tipo tem o próprio desenho. O alvo "um pacote" do check-in é o Comum+.
- 2026-12-24: **pacote temático por álbum** (pedido do dono): cores, símbolo, recorte da capa, frase e papel picado próprios para os 9 álbuns
  (`app/components/pacotes/temas.tsx`); álbum novo ganha um tema automático. O pacote aparece também na loja e na página do álbum.
- 2026-12-24: **ajustes do dono no iPhone:** nome "Anime Profile" no topo do celular, em uma linha, janela de notificações inteira na tela
  e brilho girando junto com a figurinha (ficava um vão escuro atrás).
- 2026-12-24: **limpeza automática do disco da VPS** (vale para todos os sites): `scripts/vps/limpeza-disco.sh`, instalado em `/usr/local/bin/limpeza-disco`,
  roda a cada 10 minutos e, acima de 80%, apaga cache e imagens antigas do Docker (nunca volumes, bancos nem mídia). Durante um deploy espera; acima
  de 95%, limpa só o cache. Registro em `/var/log/limpeza-disco.log`. Mudou o arquivo aqui: copiar de novo para a VPS.
- 2026-12-24: **figurinha na mão e pacotinho para rasgar** (pedido do dono): a figurinha de cima da revelação e a ampliada no álbum giram com o
  mouse ou o dedo (`useInclinar`, classes `inclina` e `foil-vivo` no `app.css`) e o foil acompanha; antes das figurinhas, a pessoa rasga o
  pacote arrastando (toque ou Enter também rasgam). "Pular tudo" continua. Quem pede menos movimento no aparelho não vê giro nem voo.
- 2026-12-24: **capas menores no celular**: o servidor cria versões de 320, 640 e 960 px no primeiro pedido (`miniaturas.mjs`, pasta
  `/media/_mini`, pode ser apagada que se refaz), para as capas do robô e as antigas. Usadas em home, listas, matéria, busca, "Agora" e Salvos.
- 2026-12-24: **verificação do celular** (42 telas de visitante no ar, 24 com conta e 38 do painel, em 320, 360 e 412 px, mais visitante deitado em 844×390).
  Corrigido: aviso de cookies menor, barras menores com o celular deitado, letra mínima de 11 px, campos sem zoom no iPhone, cortes a 320 px
  em Notícias/Artigos, Instagram, Vídeos e Missões do painel, textos sobrepostos no Quarto, nomes do pódio, tela cheia do Quarto no iPhone,
  código cru na Política de Privacidade e carregamento no 4G lento (folha de estilo primeiro, ícones juntos).
- 2026-12-24: **Salvos aberto para todos** (o dono confirmou; estava ligado em Sistemas desde 01h37 e os documentos diziam fechado).
  Fluxo testado com conta: salvar na matéria, ver em `/salvos`, tirar pela lista; as 4 missões de salvar aparecem.
- 2026-12-24: **versão 1 concluída** (8 de 8 metas); o dono deu o "ok" no visual do site e do painel (fatias 10 a 15).
- 2026-12-24: menu e rodapé de visitante com Figurinhas, Quarto Otaku, Missões e Ranking (quando abertos em Sistemas); Sobre, mídia kit, home,
  manifesto e llms.txt sem quiz, blog, feed, mensagens, trocas e pets. **Ao abrir Quiz ou Blog, recolocar nesses textos.**
- 2026-12-24: **conferência final** em 45 telas (31 de visitante no site no ar, 14 com conta de teste), 390 e 1440 px, claro e escuro,
  com medição de toque, contraste, sobra lateral e erro de JavaScript. Corrigido: Editar perfil cortado no celular; texto por cima de texto
  em `/quarto` e botão Salvar por cima das poses no Avatar; aba aberta fora da tela em Artigos, Favoritos e Seguindo; erro de hidratação da
  Loja; vermelho escuro demais no tema escuro (textos e mensagens de erro); selos dourados e raridades fracos no tema claro; links abaixo
  de 24 px; temporada lançada de uma vez vira um cartão só no calendário; `/quartos` "Em alta" não fica mais vazia.
- 2026-12-24: documentação reorganizada. O README passou a ter só metas, próximos passos e pendências; o texto anterior está abaixo.

---

# README até 2026-12-24 (cópia fiel)

Pendências e "próximos passos" daqui para baixo **não valem mais**.

# Documentação e plano do Anime Profile (versão nova)

Esta pasta (`docs/`) é a memória do projeto. Tudo o que for decidido ou construído entra aqui, para que qualquer
pessoa (ou o Claude, depois de perder o contexto) saiba onde estamos e o que vem a seguir.

**Regra:** toda tarefa concluída atualiza o status abaixo e o documento da área.

**Regra das missões (permanente, desde 2026-12-10):** a cada recurso novo, novas missões ([plano-missoes.md](plano-missoes.md)).
1. Ação nova: uma linha em `EVENTOS` (`app/lib/missoes/eventos.ts`).
2. Chamar `registrarEvento(userId, "<tipo>", { ref })` no servidor depois do sucesso (o teste `missoes-chamadas` cobra).
3. As missões entram por `INSERT IGNORE INTO missions` na migration do recurso (`is_active = 0` se o sistema ainda estiver fechado) ou em
   `/admin/missoes`.
4. Conferir o orçamento (tetos diário e semanal; nunca Rubis).
5. Ao abrir o sistema "Para todos", ligar as missões dele.

O site antigo (repositório privado `animeprofile-old`) sai do ar no fim de 2026-11-18, quando acabam os créditos do
Lovable Cloud. Por isso, o domínio animeprofile.com.br passa para cá numa **virada parcial**, sem contas, em
2026-11-17 ([plano-virada-parcial.md](plano-virada-parcial.md)).

## Documentos

| Arquivo | Conteúdo |
|---|---|
| [decisoes.md](decisoes.md) | Registro de decisões (o quê, quando e por quê) |
| [inventario.md](inventario.md) | O que vem do site antigo, o que muda e o que fica para trás |
| [arquitetura.md](arquitetura.md) | Stack, pastas, o que substitui o Supabase, login, economia, cron, imagens, variáveis |
| [banco-de-dados.md](banco-de-dados.md) | MySQL: migrations, conversão do PostgreSQL, tabelas por área, importação |
| [enderecos.md](enderecos.md) | Endereços que continuam e redirecionamentos do que saiu |
| [redes-e-videos.md](redes-e-videos.md) | Instagram automático, vídeos verticais e horizontais: o que faz, como ligar, o que muda em relação ao respawnou |
| [design.md](design.md) | Identidade visual: cores, tipografia, estrutura e componentes |
| [deploy-vps.md](deploy-vps.md) | **Como o app roda hoje:** VPS com Coolify (app, domínios, banco, imagens, tarefa `tick`, rótulos do proxy, comandos) |
| [deploy-hostinger.md](deploy-hostinger.md) | Histórico: como o app rodava na Hostinger (Cloud Startup) até 2026-11-26 |
| [plano-quiz-blog-figurinhas.md](plano-quiz-blog-figurinhas.md) | Plano (temporário): Quiz, leitura do Blog da comunidade e catálogo de figurinhas, com migrations 009–011, exportação e cópia das imagens |
| [plano-virada-parcial.md](plano-virada-parcial.md) | **Plano urgente (temporário):** resgate dos dados do Lovable Cloud e virada parcial do domínio em 4 dias (sem contas), com cronograma por dia, o que é do dono e as fases depois da virada |
| [plano-sidebar-esquerda.md](plano-sidebar-esquerda.md) | Plano (temporário): menu lateral esquerdo como no site antigo (recolhível, sem piscar), topo com slot de menus extras e o celular no estilo do antigo (barra inferior, faixas que rolam, topo compacto, rodapé em 2 colunas) |
| [avisos-virada.md](avisos-virada.md) | Textos prontos dos avisos da virada para as redes (temporário) |
| [plano-robo-noticias.md](plano-robo-noticias.md) | Plano (temporário): robô de notícias por IA no cron do site novo (fase A, antes das contas), com inventário do robô antigo, migration 012, ensaio sem publicar e ligação na virada |
| [plano-otaku-tv.md](plano-otaku-tv.md) | Plano (temporário): Otaku TV com cara de "YouTube" como no site antigo (palco escuro com player e "A seguir", abas, busca, grade com fileiras de outras categorias, músicas no mesmo player, troca de vídeo sem recarregar, SEO) |
| [plano-painel-visitas.md](plano-painel-visitas.md) | Plano (temporário): painel `/admin` com contador de visitas próprio, sem cookie (sinal `/api/v`, agregado por dia, login do admin por variáveis de ambiente) e o módulo `app/visitas/` copiável para criasite, vibecoin e respawnou |
| [plano-contas-login.md](plano-contas-login.md) | Plano (temporário): `/login` no formato do site antigo, **fase 1 só para o administrador** (sessão das variáveis `ADMIN_*`, menu do usuário com "Administração", estado lido no navegador por `/api/eu` sem quebrar o cache da CDN); fases 2 (contas de todos, importação) e 3 (Google) resumidas, "não agora" |
| [plano-contas-fase2.md](plano-contas-fase2.md) | **Plano (temporário): importação completa dos usuários.** Parte A (agora): tudo o que é dos usuários no dump de 15/11 (contas, perfis e fotos, economia, coleção e cosméticos, conquistas e missões, social, arquivo do quarto) pela tela `/admin/importacao` (pacote na VPS, ensaio por `ROLLBACK`, conflitos, log, conferência por contagem e soma, reimportação idempotente) + tela Usuários só leitura; inventário importar/arquivar/descartar; 7 entregas, migrations 016–021; 9 perguntas. Parte B (login, e-mails, perfil, cadastro, aviso, Google) só depois que todos os menus e telas estiverem 100% |
| [plano-menus-logado.md](plano-menus-logado.md) | Plano (temporário): menus de quem está logado no formato do antigo, em 4 entregas: menu lateral, navbar (sino), menu do usuário e barra lateral do painel `/admin`, sem quebrar o cache da CDN (itens por CSS `logado:`/papéis no marcador, sem links para "em breve" no HTML público) |
| [plano-telas-painel.md](plano-telas-painel.md) | Plano (temporário): as próximas telas reais do `/admin` na ordem do dono (Painel, Métricas, Posts, Notícias IA, Artigos com IA, Quizzes) com desenho, migrations 014–016 e passos; fichas curtas dos outros 21 itens da barra; correção de segurança dos loaders do painel (etapa 0) |
| [plano-navbar.md](plano-navbar.md) | Plano (temporário): topo mais rico para visitante e logado: busca com sugestões e atalho `/`/Ctrl+K (diálogo no celular), botão "Agora" (última hora, no ar hoje, em alta), instalar o app (PWA) e pílulas da equipe (robô e visitas de hoje), sem mudar o HTML público |
| [plano-vps.md](plano-vps.md) | Migração da Hostinger para a VPS (feita em 2026-11-26): passos, andamento e o acompanhamento que falta |
| [plano-google-analytics.md](plano-google-analytics.md) | Plano (temporário): Google Analytics 4 só com consentimento de "Estatística" (banner com "Personalizar", consentimento v2 com migração da v1), page_view manual na navegação, sem medir o dono nem o `/admin`, textos legais e o módulo `app/analytics/` copiável para respawnou, vibecoin e criasite |
| [plano-quarto-otaku.md](plano-quarto-otaku.md) | Plano (temporário): quarto otaku em 3D (three.js) com visual arredondado de anime (chibi, contorno) e **avatar personalizável**, sobre um motor de "lugar", catálogo único e avatar independente (base para um futuro "metaverso"); começa pelo painel: catálogo, montador, provador e quarto de teste; migration 023; entregas 1 a 5 feitas (a 5: quarto e boneco do usuário atrás do login fechado, inventário, retrato, prévia "ver como"; migration 025); **entrega 6** (visitar quartos, curtidas, vitrine `/quartos`, privacidade, moderação e denúncias; migration 026) planejada |
| [plano-quarto-visual-qg.md](plano-quarto-visual-qg.md) | Plano (temporário): troca do visual do quarto otaku para o **formato do QG** do site antigo (tudo de blocos, luz e sombra de verdade, sem contorno, câmera na diagonal, boneco de blocos de ~1,80 m com rosto em pixels), sem migration e sem quebrar quartos, looks e inventários (mesmos ids, pegadas, tampos, slots e variantes; botão "Atualizar kit"); 6 fatias, passos 1 a 36 |
| [plano-quarto-voxel-chibi.md](plano-quarto-voxel-chibi.md) | Plano (temporário): boneco, roupas e móveis em **voxel chibi** (cabeça grande ~44%, boneco de 1,33 m, cubinhos de 3,5 a 5 cm com 2–3 tons, acessórios grandes em pirâmide de degraus), forma nova `voxel` no JSON v1 gerada por helpers, render nítido (sem pixelação; o "pixel" é o detalhe em voxel), mesmo rig e `lookSchema`, sem migration; fatias A a F, passos 1 a 30 |
| [plano-sidebars.md](plano-sidebars.md) | Plano (temporário): inventário das barras laterais do site antigo e o sistema único de lateral (blocos por página, cache curto) para a matéria, Central, categoria/tag, blog, Otaku TV e quiz |
| [plano-navegacao-celular.md](plano-navegacao-celular.md) | Plano (temporário): navegação no celular do site **e do painel `/admin`**: auditoria por página e componente (bugs x melhorias, com arquivo e linha), 21 ideias de implementar e 10 de remover para o dono escolher, design dos componentes novos (cookies compacto, topo que some, voltar ao topo, voltar no app instalado, gaveta central, calendário em abas, barra de baixo e barra de ações do painel, editor em abas, filtros), 5 fatias (a 1ª só correções seguras), 3 perguntas |
| [plano-fechar-menus-e-abrir-usuarios.md](plano-fechar-menus-e-abrir-usuarios.md) | **Plano de 2026-12-06 (temporário): fechar os menus e abrir aos cadastrados.** Triagem dos 16 itens do painel, dos menus do site e do dropdown; Parte B enxuta do login (sessão no banco, senha do Supabase, criar senha por e-mail, aceite, interruptor fechado/lista/todos com rollback); migration 028; fatias 0 a 11 (marco do dia: fatias 1 a 5 e o dono entrando em "Só a lista"); 6 perguntas |
| [plano-economia-etapa2.md](plano-economia-etapa2.md) | **Plano de 2026-12-06 (temporário): economia, etapa 2.** Regras do antigo extraídas (check-in com virada ao meio-dia, ciclo de 30, baú, saves, Premium, níveis; pacotes 60/28/10/2, dourado, figurinha do dia, álbum, Rubis, estrelas) e o que não vale mais; migrations 029 (`economy_config` editável, `economy_ops` com chave única, `wallet_ledger`) e 030 (`sticker_pulls`); porta única da carteira com trava; telas `/check-in`, loja e revelação de pacotes, sino e `/notificacoes`, painel Custos, Figurinhas e Níveis; testes com banco de verdade; fatias 0 a 11; 6 perguntas |
| [plano-design-menus.md](plano-design-menus.md) | Plano (temporário, 2026-12-06): design dos menus do painel e do site: painel em 5 grupos (Visão geral, Conteúdo, Comunidade, Economia, Sistema), "Em construção" recolhido também na lateral, um estilo de item único (tokens existentes), contadores no painel (denúncias, rascunhos, falhas), menu do usuário em blocos com título e cartão da conta recolhível no alto da gaveta; 5 fatias, sem migration, 3 perguntas |
| [plano-meu-perfil.md](plano-meu-perfil.md) | Plano (temporário, 2026-12-06): tela "Meu perfil", 1º item do redesenho do menu do usuário: `/u/:username` com cabeçalho novo, números públicos, vitrine de 6 figurinhas (fixar no diálogo), coleção, blog, animes favoritos e quarto; faixa só do dono no navegador (check-in, saldos, nível, atalhos, "complete seu perfil", "ver como visitante") sem mudar o HTML público; 5 fatias, sem migration, 5 perguntas |
| [plano-paridade-lovable.md](plano-paridade-lovable.md) | **Plano (temporário, 2026-12-06): visual igual ao do site antigo (Lovable).** Escuro neutro padrão (claro como opção), vermelho/ouro/rubi, Outfit + Inter locais, raios e sombras do antigo; casca (lateral com logo, topo da cor do fundo, rodapé) e home na ordem do antigo; componentes base (`base.tsx`); `/admin` acompanha; 17 fatias (0 a 16), sem migration, sem perguntas em aberto (dono delegou: "o mais parecido possível") |
| [plano-sistemas-interruptores.md](plano-sistemas-interruptores.md) | **Plano (temporário, 2026-12-07): Sistemas com dois interruptores.** `/admin/sistemas` de volta com os 16 sistemas (Quiz, Otaku TV, Feed, Blog, Figurinhas, Quarto Otaku, Missões, Ranking, Mensagens, Check-in, Meu Perfil, Salvos, Loja, Premium, Indicações, Reportar), cada um com "Para mim" (prévia do admin) e "Para todos"; catálogo único `app/lib/sistemas.ts`; menus, páginas (404 + noindex quando fechado), APIs, sitemap e home obedecem; estado público no loader da raiz e o do admin pelo `/api/eu` (cache intacto); migration 031; 7 fatias; 6 perguntas |
| [plano-editar-perfil.md](plano-editar-perfil.md) | **Plano (temporário, 2026-12-07): Editar perfil e contêiner único.** `/configuracoes` em 2 colunas como Meu Perfil (formulários + prévia ao vivo com foto e capa), Sobre mim em Markdown com barra e prévia, aniversário (só dia e mês), gênero, local, ideias para escolher (Top animes, redes, vitrine...), abas Conta (aparelhos, trocar e-mail) e Privacidade (cookies, e-mails, dados, documentos, consentimentos, excluir conta) auditadas com o antigo; contêiner padrão `app/lib/layout.ts` para todas as páginas; migrations 032–033; fatias 0 a 8; 7 perguntas |
| [plano-comentarios-materias.md](plano-comentarios-materias.md) | **Plano (temporário, 2026-12-07): abrir os comentários das matérias.** Sistema novo "Comentários" (nasce desligado; leitura dos antigos sempre visível), migration 034 (`origin`, editado/apagado/oculto, `likes_count`, hashes de IP e texto), autor lido ao vivo ("Conta excluída", nível, link `/u/@`), escrever/responder (1 nível)/curtir/editar 15 min/apagar com atualização otimista, limites por conta e IP, reportar e `/admin/comentarios`, aviso de resposta no sino (opcional); 7 fatias; 6 decisões do dono |
| [plano-checkin-v2.md](plano-checkin-v2.md) | **Plano (temporário, 2026-12-08): check-in v2.** Sequência congelada até o 1º resgate (conta nova e importada; corrige o aviso falso de "dias fora" da importada), tela nova com um cartão herói "Hoje" (9 estados, baú animado, motion-reduce), "Rumo a" (pacote de figurinha, próximo nível com prêmio real, bônus do ciclo), "Amanhã" com gancho, "N resgataram hoje", calendário leve; 6 fatias sem migration; 12 ideias para depois; 4 perguntas |
| [plano-loja-coins.md](plano-loja-coins.md) | **Plano (temporário, 2026-12-08): AP Coins e Loja de perfil.** Saldo de AP visível com Check-in/Figurinhas (fatia 0); catálogo de cores e emblemas no banco (migration 035, com o seed do antigo) e molduras em `profile_frames`; comprar pela porta única (`loja:<user>:<pedido>`) e equipar 1 moldura, 1 cor, 1 emblema e até 3 especiais; tela `/loja` com "Seu visual" e provador; visual no perfil, comentários e cartão da conta; painel Molduras e Emblemas; avatar (roupas do boneco) depois; fatias 0 a 8; 6 perguntas |
| [plano-loja-personalizacao.md](plano-loja-personalizacao.md) | **Plano (temporário, 2026-12-08): Loja de personalização.** ~20 recursos de perfil e conta (título, capa, efeito do nome, estilo do comentário, forma e aura do avatar, cor de destaque, fundo, modelos de perfil, efeito de visita, fonte da bio, status do dia, favoritos extras, pílula, ícone da curtida, assinatura moderada, cor do site, cartão para compartilhar), **cada um um sistema `p-*` com "Para mim"/"Para todos" em `/admin/sistemas`, nascendo desligado** (desligar esconde, não apaga); posse e equipado genéricos (`user_cosmetics`, `user_slots`), Loja em áreas, mais cores/degradês/emblemas, promoção de lançamento; fatias 0 a 22, migrations 037+; 12 perguntas |
| [plano-ranking.md](plano-ranking.md) | **Plano (2026-12-17): Ranking** em `/ranking`: XP, check-in e colecionador; semana, mês e geral; todos ou quem eu sigo; pódio, Top 100 e a sua posição. Sem prêmio semanal por enquanto |
| [plano-rubis-em-ap.md](plano-rubis-em-ap.md) | **Feito (2026-12-17): Rubis viram AP Coins com o Premium desligado.** Loja, figurinhas (aba Especiais), save do check-in e prêmio de nível cobram/pagam em AP; plano Premium não vale nada até ligar o sistema. Taxas em Custos ("Rubis em AP"). Saldos de Rubis guardados, sem conversão |
| [plano-animes-favoritos-seguir.md](plano-animes-favoritos-seguir.md) | **Feito (2026-12-17): Favoritar e seguir animes.** Botões na ficha do anime, abas Favoritos e Seguindo em Animes, aviso no sino de episódio novo (tarefa `episodios-seguidos`). Sistema novo em `/admin/sistemas`, começa desligado. Corrige o editor do perfil, que apagava favoritos além de 10 |
| [plano-missoes.md](plano-missoes.md) | **Plano (temporário, 2026-12-10): Missões.** Catálogo orientado a dados (tipos de evento no código, missões no banco), `registrarEvento` chamado depois de cada ação, progresso gravado no servidor, repetição e cronômetro anti-abuso, diárias (meio-dia), semanais (segunda ao meio-dia) e únicas, resgate manual pela porta única (`missao:<user>:<code>:<periodo>`), bônus "Dia completo", tetos diário/semanal, legado das épicas do antigo; tela `/missoes`, atalhos (faixa do dono, check-in), painel `/admin/missoes`; migration 050; fatias 0 a 8; 9 perguntas |
| [email-reabertura.md](email-reabertura.md) | E-mail aos cadastrados (fatia 11): texto aprovado em 2026-12-13 e como enviar |
| [plano-email-reabertura-design.md](plano-email-reabertura-design.md) | Plano (temporário, 2026-12-13): layout HTML do e-mail de reabertura (faixa escura com logo, cartões "Como entrar", botão largo, painel escuro "O que tem para fazer agora", rodapé), tabelas e CSS inline, 600 px, Gmail/Outlook/modo escuro; texto não muda |
| [plano-quarto-otaku-social.md](plano-quarto-otaku-social.md) | **Plano (2026-12-11): Quarto Otaku social**, no estilo do Buddypoke do Orkut. Hub `/quarto` (decorar foi para `/quarto/decorar`), 8 interações entre bonecos em 3D (oi, abraço, toca aqui, cutucar, dança, coração, reverência, batalha) com balão de mangá, aba e cartão "Quarto Otaku" no perfil, visita `/u/:username/quarto`, vitrine `/quartos`, missões `interagir_quarto`, migration 052; 4 perguntas |
| [plano-quarto-lacos-loja.md](plano-quarto-lacos-loja.md) | **Plano (2026-12-11): laços e loja de móveis do Quarto Otaku.** Loja na gaveta do Decorar (comprar com AP, vender por metade, kit inicial grátis), laços entre pares (Conhecidos → Colegas → Parceiros → Melhores amigos → Nakama) com prêmio de AP por nível (teto 100 AP/semana), interações que liberam por nível, sequência diária a dois; migration 053 (`room_bonds` + 3 missões únicas) |
| [plano-quarto-amizades-retorno.md](plano-quarto-amizades-retorno.md) | **Plano (2026-12-12): amizades e motivos para voltar.** Seguir de verdade (amigos = os dois se seguem, como no antigo), bloqueio e privacidade da interação; laço para em Colegas sem amizade; sequência que paga (marcos 3/7/14/30) e aviso de risco no sino; Rodada dos amigos (baú diário); e-mail de retorno opt-in; "Pessoas para conhecer" (amigos em comum, gosto parecido); vitrine semanal de móveis; estrelas e Nakamas no perfil; teto social de 150 AP/semana e conta apta (3 dias, nível 3); migrations 054–058; fatias 1 a 8; 6 perguntas |
| [plano-painel-molduras-emblemas-receita.md](plano-painel-molduras-emblemas-receita.md) | Plano (temporário, 2026-12-13): os 3 últimos itens "em construção" do `/admin`, no formato do antigo: **Molduras** (abas, à venda, ordem, editor com envio de PNG/WebP/GIF sem converter e encaixe com prévia, nova/duplicar/apagar sem dono, "Quem tem" com dar/tirar), **Emblemas** (personalizados e de nick), **Receita** (sem pagamento integrado: fluxo real de AP/Rubis do `wallet_ledger`, circulação, Premium herdado, mais vendidos + histórico em R$ do antigo até 15/11 com CSV); sem migration; fatias 1 a 7 (a 1 conserta `tests/admin-nav.test.ts`); 6 perguntas. Substitui a fatia 6 do plano-loja-coins |
| [plano-blog-usuarios.md](plano-blog-usuarios.md) | Plano (temporário): recriar o Blog dos usuários: auditoria das páginas do blog, escrita completa (Meu blog `/blog/dashboard`, editor `/blog/editor`) atrás do login com prévia "ver como" no painel, moderação `/admin/blog` com promover a artigo, curtir/salvar/seguir/denunciar, design concreto, 15 ideias de implementar e 8 de remover para o dono escolher, fatias A–G (passos 1 a 29), migration 027, 4 perguntas |
| [plano-anuncie.md](plano-anuncie.md) | **Plano (2026-12-14): Anuncie e matérias patrocinadas**, instalando o módulo `app/patrocinado/` do respawnou: `/anuncie` com preços e regras (fatia 1, sem banco), migration 060, ponte `site.server.ts`/`blocos.ts`, exclusões (home, RSS, Google News, Otaku TV, robô, missões, comentários), página da matéria com selo, link do cliente, Mercado Pago (aplicação nova, prefixo `anp`), painel `/admin/patrocinado`, `/anuncie/pedir`, mídia kit desligado; Vitrine e extras depois; fatias 1 a 8 (passos 1 a 42); 9 perguntas, nenhuma bloqueia |
| [plano-editor-patrocinado.md](plano-editor-patrocinado.md) | **Plano (2026-12-16): editor visual na seção "04 · A matéria" do link do cliente** (animeprofile e respawnou): barra igual à do editor de Posts do painel, enxuta (título, negrito, itálico, lista, citação, link, imagem no meio do texto, vídeo), limites do pacote, mesmo texto com marcas no banco (`[texto](https://...)` e `[video]` novos, sem migration), Tiptap só por `lazy`, modo simples de reserva, `tema.ts` por site; fatias 1 a 7; 5 perguntas, nenhuma bloqueia |
| [plano-cadastro.md](plano-cadastro.md) | **Plano (2026-12-17): abrir o cadastro de contas novas** (B6). `/cadastro` na moldura do login (e-mail, @ com checagem ao vivo, senha com força, caixa de 16 anos e termos, novidades opcional), pedido em `signup_requests` e conta criada só ao confirmar o e-mail (`/confirmar-conta`, `/boas-vindas`), anti-robô sem chaves (isca, carimbo de tempo, limites por rede/e-mail, teto global, descartáveis, MX, e-mail canônico) e Turnstile quando houver chaves, sistema "Cadastro" em `/admin/sistemas` como rollback, indicação guardada sem prêmio, `/w/:code` de volta, Segurança com cadastros e domínios, textos legais; migration 063; fatias 0 a 9; Google depois; 9 perguntas, nenhuma bloqueia |
| [plano-extras-patrocinado.md](plano-extras-patrocinado.md) | **Plano (2026-12-16): destaques pagos da matéria patrocinada e comentários à escolha do anunciante.** O motor de extras veio do respawnou mas não tem painel, formulário nem exibição; plano: núcleo v3 nos dois sites (tipo `ExtraCodigo` no config, `capaMin`, extra novo nasce desligado), Destaque do dia, Card na home, Matéria de capa (código novo `capa_lista`) e Destaque na lateral, com design concreto (pílula PUBLICIDADE neutra), regras de vaga e fila, comentários grátis e fechados por padrão (migration 062), opcionais Botão de ação e "Leia também"; fatias 0 a 8; 5 perguntas, nenhuma bloqueia |

## Status

Legenda: ✅ feito · 🔄 em andamento · ⏳ próximo · 💤 depois · ❓ esperando decisão do dono

| Fase | Item | Status |
|---|---|---|
| 0 | Decisão: tudo na Hostinger, MySQL, repositório novo de portfólio | ✅ |
| 0 | Inventário do site antigo: o que vai e o que não vai | ✅ |
| 0 | Respostas do dono às perguntas do inventário | ✅ |
| 0 | Números do banco antigo (linhas por tabela, tamanho dos arquivos) | ✅ |
| 0 | Renomear o repositório antigo para `animeprofile-old` e criar o `animeprofile` | ✅ |
| 1 | Arquitetura, banco, endereços e deploy (no modelo do respawnou) | ✅ |
| 2 | Esqueleto do app no ar em `novo.animeprofile.com.br` (build, banco, migrations, cron) | ✅ |
| 2 | Layout novo "Top 10 claro" (topo, rodapé, cabeçalhos, tema claro e escuro) | ✅ (será substituído pelo visual do antigo, linha abaixo) |
| 2 | **Paridade visual com o site antigo**: tokens neutros e escuro padrão, Outfit + Inter locais, casca e home do antigo, telas e `/admin` ([plano](plano-paridade-lovable.md)) | 🚧 fatias 0 a 10 feitas (a 10 em 2026-12-24); faltam 11 a 16 |
| 2 | Páginas institucionais e legais e formulário de Contato (a página "Faça parte" saiu em 2026-11-13) | ✅ |
| 2 | Notícias e artigos: listas, matéria, categoria, tag, autor, busca e página inicial | ✅ |
| 2 | Importação das matérias do site antigo pelo script `exportar-conteudo-antigo.mjs` (refazer na virada) | ✅ |
| 2 | Sitemaps (índice, fixas, Google News, matérias, taxonomia) e RSS em `/rss.xml` | ✅ |
| 2 | Animes: `/animes` (busca, no ar hoje, Top 10, temporada), ficha `/animes/:id`, calendário e seções da home | ✅ |
| 2 | Personagens (`/animes/personagem/:id`): sobre (spoilers escondidos), ficha, animes e dublagem | ✅ |
| 2 | Matéria com barra lateral (anime da matéria, destaque, últimas, comentários, índice e em alta), compartilhar e comentários (leitura) | ✅ |
| 2 | Otaku TV: vídeos das matérias, trailers da temporada e aberturas/encerramentos (AnimeThemes, no navegador) | ✅ |
| 2 | Redirecionamentos do que saiu (Clãs, Comunidades, jogos, `/en`, Faça parte) | ✅ |
| 2 | Quiz sem login: `/quiz`, `/quiz/:slug`, pontuação no servidor, sitemap e seção da home ([plano](plano-quiz-blog-figurinhas.md) §1) | ✅ código pronto e testado; falta enviar os quizzes do site antigo (na virada) |
| 2 | Blog da comunidade (só leitura): lista, post, autor, categoria, tag, RSS e sitemap ([plano](plano-quiz-blog-figurinhas.md) §2) | ✅ código pronto e testado; falta enviar o blog do site antigo (2026-11-16, depois das 15h) |
| 2 | **Recriar o Blog dos usuários**: escrita (Meu blog, editor), moderação `/admin/blog`, curtir/salvar/seguir/denunciar, correções da leitura ([plano](plano-blog-usuarios.md)) | 🚧 plano de 2026-12-02; o dono mandou seguir as recomendadas (2026-12-02): **fatias A a G feitas e no ar; o dono testou a escrita e confirmou que está tudo funcionando (2026-12-03)** (A: passos 1, 3 a 7, faltam 2 e 8, que precisam de consulta na produção; B: migration 027 + regras + servidor de autoria); C–F prontas atrás do login com prévia no painel; migration 027 |
| 2 | **Navegação no celular** (site e painel): correções de toque e de barras fixas, páginas mais curtas, gaveta central, voltar/topo, painel com barra de baixo, editor em abas e filtros ([plano](plano-navegacao-celular.md)) | 🚧 plano de 2026-12-03, recomendadas aplicadas: **fatias 1, 3 (parte), 4 e 2 (parte) feitas em 2026-12-03**; faltam a barra de ações única e os filtros do painel, sobras da fatia 3 e a fatia 5 (ver "Próximos passos"); o dono ainda vai conferir no celular |
| 2 | Catálogo de figurinhas (só ver), com as imagens copiadas para `/media` e a Coleção da home com dados reais ([plano](plano-quiz-blog-figurinhas.md) §3) | ✅ código pronto e testado, figurinhas em silhueta; falta enviar o catálogo e as imagens do site antigo (2026-11-16, depois das 15h) |
| 2 | Barras laterais do site antigo: sistema único de lateral na matéria, Central, categoria/tag, blog, Otaku TV ("A seguir") e quiz ([plano](plano-sidebars.md)) | ✅ feito (passos 1 a 8 e 10); o dono respondeu as 3 perguntas com as recomendadas em 2026-11-17 |
| 2 | Otaku TV no esquema do site antigo ("YouTube"): palco com player e "A seguir", fileiras por categoria, músicas no mesmo player ([plano](plano-otaku-tv.md)) | ✅ feito em 2026-11-17 (passos 1 a 7; dono conferindo). Recomendadas aplicadas: `?v=`, sem botões de conta, "A seguir" com 3 itens no celular. `VideoObject` na matéria com vídeo feito em 2026-11-28 |
| 2 | `/login` do administrador no formato do antigo, menu do usuário com "Administração", `/admin/login` → `/login`, sem cadastro ([plano](plano-contas-login.md), fase 1) | ✅ feito em 2026-11-19 (fase 1; recomendadas aplicadas) |
| 2 | Menus de quem está logado no formato do antigo: lateral, navbar, menu do usuário e barra lateral do `/admin` ([plano](plano-menus-logado.md)) | ⏳ plano pronto em 2026-11-19; 4 entregas na ordem; 5 perguntas ao dono (nenhuma bloqueia) |
| 2 | Topo (navbar) mais rico para visitante e logado: busca com sugestões, "Agora", instalar o app, pílulas da equipe ([plano](plano-navbar.md)) | ⏳ plano pronto em 2026-11-19; 3 entregas, 15 passos, sem migration; 5 perguntas ao dono (nenhuma bloqueia) |
| 2 | Telas reais do painel `/admin`: Painel, Métricas, Posts, Notícias IA, Artigos com IA, Quizzes; depois Agendamentos, Categorias e tags, Mídias ([plano](plano-telas-painel.md)) | ⏳ plano pronto em 2026-11-19: etapa 0 (segurança dos loaders do painel, **fazer primeiro**) + 6 telas, 29 passos, migrations 014–016; 10 perguntas ao dono (nenhuma bloqueia) |
| 2 | Quarto otaku em 3D com avatar (three.js, formas arredondadas de anime): catálogo `/admin/quarto`, montador, provador do boneco e quarto de teste; o `/quarto` dos usuários depois das contas ([plano](plano-quarto-otaku.md)) | 🚧 **entregas 1, 2 e 3 feitas em 2026-12-01** (motor 3D, migration 023, catálogo, montador de móveis e roupas, kit de 24 móveis e 30 roupas, boneco chibi com rosto e animações, provador, quarto de teste com o boneco andando, sentando e deitando). Painel pronto; o `/quarto` dos usuários espera as contas (entrega 5). Perguntas 1 a 3 respondidas: as recomendadas. **Entrega 4 planejada em 2026-12-01** (passos 32 a 62, migration 024): fatia A tampos → B quartos-modelo → C `.glb`; 3 perguntas, nenhuma bloqueia (seguidas as recomendadas). **Entrega 4 feita em 2026-12-01** (A: tampos e itens pequenos, migration 024, 4 pequenos novos no kit; B: quartos-modelo com foto; C: móveis de arquivo `.glb`, com textura desde 2026-12-01). **Entrega 5 planejada em 2026-12-01** (passos 63 a 91, migration 025 `world_inventory` + `avatars.face_url`): quarto e boneco de cada usuário prontos atrás do login fechado + prévia "ver como" na ficha `/admin/users/:id`; 5 fatias; 5 perguntas, seguidas as recomendadas. **Entrega 5 feita em 2026-12-01** (migration 025; prévia "ver como" do quarto e do avatar na ficha do usuário, com inventário, dar/tirar itens e retrato; `/quarto` e `/quarto/avatar` prontos e fechados até o login abrir). **Entrega 6 planejada em 2026-12-01** (passos 92 a 124, migration 026: colunas de visibilidade/foto/destaque/escondido em `places`, `place_likes`, `reports`): visita `/u/:username/quarto`, vitrine `/quartos` (escolhidos + Em alta/Mais curtidos/Novos), foto do quarto ao salvar, cartão "Visitas" no Meu quarto, moderação `/admin/quarto/vitrine` e `/admin/denuncias`; pronta atrás de `VISITAS_ABERTAS = false` com prévia `?como=` no painel; 7 fatias (A dados → B foto → C visita e curtidas → D vitrine → E Visitas e moderação → F denúncias → G docs); 5 perguntas, nenhuma bloqueia |
| 2 | Quarto otaku com o **visual do QG** (blocos, luz e sombra, sem contorno, boneco de blocos de ~1,80 m), pedido do dono em 2026-12-01 ([plano](plano-quarto-visual-qg.md)) | ⏳ **plano pronto em 2026-12-01**, vem **antes** das fatias B–G da entrega 6 (pausadas; a fatia A, só dados, fica). 6 fatias: A motor/luz/sombra/câmera → B boneco → C formato e montador → D roupas em blocos + "Atualizar kit" → E móveis em blocos → F fotos dos quartos-modelo e docs. Sem migration. 5 perguntas, nenhuma bloqueia |
| 2 | **Design dos menus** do painel e do site: grupos, estilo único de item, "Em construção" recolhido, contadores no painel, menu do usuário em blocos ([plano](plano-design-menus.md)) | ✅ feito em 2026-12-06 (fatias 1 a 5, sem migration; valeram as respostas recomendadas); falta só o dono conferir no navegador |
| 2 | Contas: cadastro, login com senha (inclusive as do Supabase), sessão, recuperação de senha, Google ([plano](plano-contas-fase2.md); resumo antigo em [plano-contas-login.md](plano-contas-login.md), fases 2 e 3) | ✅ login em "Todos" (conferido na produção em 2026-12-17); cadastro novo na linha própria; falta só o Google |
| 2 | **Fechar os menus e abrir aos cadastrados** (login em ondas, perfil, editar perfil, coleção real, quarto e avatar, chave de abertura e Acesso em Usuários) ([plano](plano-fechar-menus-e-abrir-usuarios.md)) | 🚧 **fatias 0 a 10 no ar em 2026-12-06** (login fechado por padrão; falta o dono liberar a própria conta; a chave fica no topo de `/admin/users`); falta a fatia 11 (aviso por e-mail e "Todos"); migration 028 |
| 2 | **Tela "Meu perfil"** (`/u/:username` novo + faixa do dono), 1º item do redesenho do menu do usuário ([plano](plano-meu-perfil.md)) | ✅ **fatias 1 a 5 no ar em 2026-12-06** (dono aprovou as recomendadas e pediu visual parecido com o site antigo); falta ele conferir em 390/1100/1440 px |
| 2 | **Sistemas com dois interruptores** ("Para mim" e "Para todos") em `/admin/sistemas`, obedecidos por menus, páginas, APIs, sitemap e home ([plano](plano-sistemas-interruptores.md)) | ✅ feito em 2026-12-07 (fatias 1 a 7, migration 031); as 6 perguntas seguiram as recomendadas; falta o dono conferir `/admin/sistemas` no navegador e ligar o que quiser |
| 2 | **Editar perfil** (`/configuracoes` em 2 colunas, Sobre mim em Markdown, Conta e Privacidade completas) e **contêiner único** das páginas ([plano](plano-editar-perfil.md)) | ✅ **fatias 0 a 7 no ar em 2026-12-07** (o dono mandou seguir as recomendadas): contêiner único, casca em 2 colunas com prévia ao vivo, Sobre mim em Markdown, Detalhes, Top animes, redes, vitrine, @ disponível, aviso de saída, Conta (aparelhos, trocar e-mail), Privacidade (cookies, novidades, documentos, histórico, dados completos) e exclusão com 7 dias; migrations 032 e 033. **Falta o dono conferir no navegador e testar a exclusão com uma conta de teste** |
| 2 | **Comentários das matérias abertos** a quem está logado (sistema "Comentários", escrever, responder, curtir, editar, apagar, reportar, `/admin/comentarios`) ([plano](plano-comentarios-materias.md)) | ⏳ em andamento (2026-12-07): código e docs prontos (fatias 1 a 7); falta só abrir: "Para mim", testar e depois "Para todos" (roteiro nas Pendências suas). Plano: fatias 1 a 7 (a 6, aviso no sino, opcional), migration 034; 6 decisões do dono (nenhuma bloqueia; sem resposta, valem as recomendadas) |
| 2 | **Cadastro de contas novas** (`/cadastro`, confirmação de e-mail, boas-vindas, anti-robô, interruptor "Cadastro", Segurança) ([plano](plano-cadastro.md)) | ✅ no ar em 2026-12-17 (fatias 0 a 8, migration 063), **desligado**: falta o dono testar e ligar (Pendências suas); Google fica para depois |
| 2 | Base: contas, login, perfis, notícias, artigos | 💤 |
| 3 | **Economia, etapa 2:** check-in `/check-in`, abrir pacotes e coleção, notificações, painel Custos, Figurinhas e Níveis ([plano](plano-economia-etapa2.md)) | ⏳ plano pronto em 2026-12-06: fatias 0 a 11, migrations 029–030; 6 perguntas (nenhuma bloqueia) |
| 3 | **Check-in v2**: congelado até o 1º resgate, tela nova com herói "Hoje", "Rumo a" e baú animado ([plano](plano-checkin-v2.md)) | ✅ fatias 1 a 6 feitas em 2026-12-08 (regras, dados, peças, tela nova, faixa do perfil), sem migration; falta conferir no navegador e a meta semanal (I1) depois de 2 semanas no ar |
| 3 | **AP Coins e Loja de perfil** (molduras, cores do nome, emblemas; avatar depois), painel Molduras e Emblemas ([plano](plano-loja-coins.md)) | 🟡 fatias 0 a 5 feitas em 2026-12-08 (AP Coins visíveis, migration 035, servidor, peças, tela /loja, visual no perfil e comentários); faltam conferir as molduras importadas na produção, ver a tela no navegador, fatia 6 (painel) feita em 2026-12-13 pelo plano do painel; falta a 7 (abrir "Para mim"); Loja segue DESLIGADA (dono: Coins e Loja primeiro, Figurinhas por último); fatias 0 a 8, migration 035; 6 perguntas (nenhuma bloqueia as fatias 0 a 3) |
| 3 | **Loja de personalização** (~20 recursos, cada um com interruptor próprio em `/admin/sistemas`) ([plano](plano-loja-personalizacao.md)) | ⏳ plano pronto em 2026-12-08 (dono aprovou todas as ideias); fatias 0 a 22, começar pela 0 (interruptores) e 1 (mais cores/emblemas); 12 perguntas, nenhuma bloqueia as fatias 0 a 9 |
| 3 | **Missões** (diárias, semanais e únicas com AP e XP, só com o que o site já tem; uma missão nova a cada recurso novo) ([plano](plano-missoes.md)) | 🟡 código das fatias 0 a 8 no ar em 2026-12-10 (migration 050, `/missoes`, `/admin/missoes`); "Para mim" ligado, "Para todos" fechado; falta o dono testar e ver no navegador (roteiro nas Pendências suas) |
| 3 | Economia, etapa 3: Premium, Rubis (Mercado Pago), Receita | 💤 |
| 3 | **Anuncie e matérias patrocinadas** (módulo do respawnou: `/anuncie`, link do cliente, aprovação, Pix/cartão pelo Mercado Pago, selo "Publicidade", saída automática, painel, pedido pelo site, mídia kit) ([plano](plano-anuncie.md)) | 🟡 **fatias 1 a 7 feitas em 2026-12-14** (`/anuncie` no ar; migration 060 e núcleo; matéria paga com selo "Publicidade", vencimento e exclusões); link do cliente, aviso do Mercado Pago e painel Publicidade no ar; `/anuncie/pedir` pronta, abre sozinha quando o Mercado Pago for configurado; mídia kit no ar e desligado; falta só a fatia 8 (teste real de R$ 1), que depende da aplicação nova no Mercado Pago |
| 3 | **Editor visual do cliente na seção "04 · A matéria"** (barra do painel em miniatura, imagem/link/vídeo no texto com o limite do pacote; animeprofile e respawnou) ([plano](plano-editor-patrocinado.md)) | ✅ fatias 1 a 7 feitas em 2026-12-16, nos dois sites; sem migration |
| 3 | **Destaques pagos e comentários da matéria patrocinada** (Destaque do dia, Card na home, Matéria de capa, Destaque na lateral; comentários à escolha do anunciante) ([plano](plano-extras-patrocinado.md)) | ✅ fatias 0 a 7 no ar em 2026-12-16 (migration 062), com os opcionais; extras nascem desligados. Falta a fatia 8 (teste de R$ 1 e ligar), do dono |
| 4 | **Quarto: amizades e motivos para voltar** (seguir/amigos/bloqueio, sequência que paga, aviso de risco, baú diário, e-mail opt-in, descoberta, vitrine semanal, Nakamas no perfil) ([plano](plano-quarto-amizades-retorno.md)) | 🟡 fatia 1 feita em 2026-12-12 (sequência que paga + aviso no sino, migration 054), atrás do sistema quarto; próxima: fatia 2 (seguir, amigos e bloqueio); 6 perguntas |
| 4 | Social: Feed, mensagens, blog, comentários, quarto otaku, Otaku TV | 💤 |
| 5 | **Instagram automático e vídeos** verticais e horizontais ([guia](redes-e-videos.md)) | 🟡 no ar em 2026-12-20 (migration 067), desligado; faltam as chaves e a conta do dono |
| 5 | Painel admin e robôs (notícias por IA, redes sociais) | 💤 |
| 5 | Painel `/admin` de visitas sem contas (contador próprio sem cookie, base para os outros 3 sites) ([plano](plano-painel-visitas.md)) | ✅ concluído em 2026-11-29 (passos 1 a 15): login do admin, migration 013, coleta `/api/v`, `views_count` voltando a andar, limpeza, tela, textos legais, idioma no lugar de país (sem CDN na VPS) e guia `app/visitas/README.md`. Conferido em produção. Falta o passo 16 (irmãos) |
| 6 | **Virada parcial (sem contas) em 4 dias:** backup completo do Lovable Cloud, imagens no `/media`, páginas das contas honestas, ensaio e DNS ([plano](plano-virada-parcial.md)) | 🔄 urgente. **Dia 1 (15/11) feito:** backup do banco validado, storage inteiro baixado (6.757 arquivos), 2.436 imagens no `/media`, páginas das contas, faixa, `/site-novo`, redirects, arquivos públicos, Mercado Pago/descadastro guardados, conferência de 1.898 endereços com zero falhas, cache de 60 s para a CDN. Faltam o ensaio e a DNS (dias 2 e 3). Site antigo sai do ar no fim do dia 4 (18/11) |
| 6 | Importação das contas e da economia a partir do dump de **15/11** (`animeprofile_261115.backup`; o dump final foi dispensado), em fases (A robô, B contas, C perfil e comentar, D economia, E figurinhas e missões, F resto) | ⏳ **prioridade agora (2026-11-29):** importação completa (B a F, só dados, sem login) planejada na Parte A do [plano-contas-fase2.md](plano-contas-fase2.md): 7 entregas, migrations 016–021, tela `/admin/importacao` |
| 5 | Google Analytics 4 com banner de consentimento por categoria (Estatística x Anúncios), módulo `app/analytics/` para os outros 3 sites ([plano](plano-google-analytics.md)) | ✅ no ar em 2026-11-26 (ID `G-GFBZ97L4WX`, módulo `app/analytics/`, banner em 2 camadas, textos legais novos); falta conferir no DebugView e levar para os outros 3 sites |
| 6 | Migração da Hostinger (Cloud Startup) para a VPS com Coolify, no módulo do criasite ([plano](plano-vps.md)) | ✅ no ar na VPS desde 2026-11-26 ([deploy-vps.md](deploy-vps.md)); site antigo apagado; 24 h conferidas em 2026-11-27; 7 dias concluídos em 2026-12-03 |

## Onde paramos

2026-11-14:
- **Feito até aqui:**
  - notícias e artigos com barra lateral e comentários (leitura), sitemaps e RSS;
  - animes: catálogo, ficha, calendário e personagens, com o Top 10 com setas na home e em `/animes`.
- **Quiz, leitura do blog e catálogo de figurinhas:** prontos no código (migrations 009–011). Falta só enviar o conteúdo
  do site antigo (ver "Próximos passos").
- **Decisões de 2026-11-15:** figurinhas aparecem em silhueta (constante para trocar depois); a atualização do conteúdo
  do site de teste (notícias, artigos, quizzes, blog, figurinhas) fica para 2026-11-16 depois das 15h, tudo de uma vez.
- **Migration 009 (quiz):** conferida no site de teste, rodou no deploy (`/quiz` responde 200 lendo a tabela).


## Feito em 2026-11-15 (além do dia 1 da virada)

- **Barras laterais da direita** ([plano-sidebars.md](plano-sidebars.md), passos 1 a 8 e 10): matéria (com "Mais sobre o
  anime" e "Ver tudo"), Central `/noticias` e `/artigos`, categoria e tag, blog, "A seguir" na Otaku TV e lateral fixa
  no quiz. Cache em memória de 5 a 10 min. O passo 9 (cartão "Em breve") ficou de fora, como o dono recomendou.
  Em 2026-12-01: a parte fixa (a partir de "Nesta matéria") não tem mais rolagem própria; se for mais alta que a tela,
  rola junto com a página até o fim e só então fica parada (`StickyGroup` em `app/components/sidebar.tsx`).
- **Menu lateral esquerdo e celular** ([plano-sidebar-esquerda.md](plano-sidebar-esquerda.md), passos 1 a 4, 6 a 13):
  lateral clara de 256/72 px que se recolhe, gaveta no celular, topo com busca e espaço para menus extras
  (`HEADER_LINKS`), barra inferior no celular, topo de 60 px, faixas que rolam na home e rodapé em 2 colunas. A dica
  flutuante (passo 5) ficou como `title` nativo.
- **E-mail do Contato** por SMTP (sem as variáveis `SMTP_*` só grava no banco).
- **Robô de notícias, passos 1 a 3** ([plano-robo-noticias.md](plano-robo-noticias.md)): migration 012 no ar, a importação
  do site antigo não apaga o que o robô publicar (`posts.origin`) e o spoiler passou a sobreviver à limpeza do HTML.

- **Menu como no -old (2026-11-15, noite):** "Notícias" e "Artigos" viraram "News" (ativo também em `/artigos`); o Calendário
  saiu da navbar e virou aba de Animes (Temporada, Calendário, Favoritos e Seguindo, as duas últimas "em breve"); a rolagem
  da lateral esquerda não tem mais barra (as bordas desvanecem quando há mais itens). **Contato** sem formulário: seis
  canais com `mailto:` e assunto pronto (como nos outros sites), para não receber spam.
- **Robô de notícias, passos 4 a 11 (ensaio aprovado em 2026-11-15):** `app/server/robot/` (funções puras, Gemini com
  fila de modelos e contagem de uso por modelo, RSS, leitura da matéria, mídia com cópia própria em `/media/robo/`,
  seleção, publicação numa transação, rodada `runRobot`), tarefa `robo-noticias` no cron (minuto 20), `/api/robo/{status,modo,ensaio,url,previa,config}`
  e `scripts/importar-config-robo.mjs`. O guia editorial e as personas estão no banco (nunca no git). Configuração importada
  (10 fontes, 6 autores, 10 tópicos, 14 horários, guia) com teto 6/dia, 33% fora de anime, 3 imagens, modelo
  `gemini-3-flash-preview`. **Banco da Hostinger é MariaDB:** nada de `CAST(? AS JSON)` (gravar o JSON como texto). Um tempo esgotado
  no Gemini passa ao próximo modelo da fila (90 s, raciocínio baixo no 3-flash-preview). Ensaio: 6 prévias, as 3 de anime aprovadas pelo
  dono; modo continua `desligado`. Falta: ligar `publicar` na virada.

## Próximos passos

- **PARIDADE VISUAL, FATIA 16 (guia de design) FEITA em 2026-12-24.** `design.md` reescrito para a identidade "Antigo escuro": cores, formas, alturas, alvos de toque medidos em 14 páginas a 390 px e regras do painel. O plano da paridade foi marcado como concluído e teve os acentos consertados (estavam corrompidos desde `cb55736`). Achado e corrigido no caminho: botão de tema do topo invisível para visitante no computador com o tema claro; links do pé do rodapé com 16 px de altura; raio dos cartões de Visitas igual ao dos outros.
- **PARIDADE VISUAL, FATIA 15 (painel: telas) FEITA em 2026-12-24, falta o "ok" do dono.** Acabaram os cartões pretos fixos: Visitas, Notícias IA, Sistemas e Login dos usuários usam `CARTAO_DESTAQUE`; o aviso do Baú em Custos virou caixa neutra. Filtro ligado = `corFiltro` (contorno e fundo vermelho suave); abas e opções em faixa = `corOpcao` (gradiente), tudo em `admin/ui.tsx`. Cartões de lista em `rounded-2xl` com sombra, números e títulos em Outfit. Instagram, Vídeos e YouTube deixaram o visual quadrado e em CAIXA ALTA herdado do respawnou. O módulo `app/visitas` continua copiável: raio, sombra, fonte e destaque são variáveis em `ui/visitas.css`. Corrigido no caminho: "hoje" do gráfico de visitas escrito na vertical, editor de móvel e filtros do Quarto estourando no celular, aviso do boneco espremido no quarto (vale também para o site), nomes cortados em Emblemas (`Interruptor` ganhou `visivel`), rótulos quebrados nos cartões de número no celular e a corrida de relógio em `cancelarPendentes`. O palco 3D não mudou.
- **PARIDADE VISUAL, FATIA 14 (painel: casca e kit) FEITA em 2026-12-24, falta o "ok" do dono.** `AdminShell`, `AdminNav`, `AdminBottomNav` e `admin/ui.tsx` usam as peças e cores do site: topo da cor do fundo com selo em gradiente, lateral e gaveta `bg-sidebar`, cartões `CARTAO`, `Numero escuro` virou destaque com borda e brilho vermelhos, botão principal em gradiente, abas em pílula, tabela com cabeçalho `bg-sunken`, títulos em Outfit. **Fica para a fatia 15:** cartões pretos fixos (`bg-night`) em Visitas, Notícias IA, Sistemas, Custos e Login dos usuários, e os filtros ativos em preto e branco.
- **Textos sem Premium (2026-12-24):** o dono confirmou que o Premium fica desligado; Sobre, Termos e Privacidade deixaram de vender Rubis e planos. A seção 6.1 dos Termos ficou como "venda suspensa", porque quem comprou no site antigo mantém os direitos (reembolso por e-mail; `/pagamentos` está fechado). `TERMOS_VERSAO` não mudou: ninguém precisa aceitar de novo. Ao religar o Premium, rever as três páginas.
- **PARIDADE VISUAL, FATIA 13 (institucionais, contas e 404) FEITA em 2026-12-24, falta o "ok" do dono.** 404 no formato do antigo ("Página perdida no multiverso") com a rota `*` (`app/routes/nao-encontrada.tsx`), que faz o menu da 404 respeitar os sistemas abertos; `/contato` com o e-mail em destaque; `/como-instalar` em 3 cartões e sem a promessa de avisos no celular, que não existem; "Veja também" nas páginas de texto; botões e títulos do site no login, cadastro, senha, aceite, confirmação e descadastro (`SubmitButton` usa `BOTAO_MARCA_QUADRADO`); `/aceite` sem topo nem menu; "volta em breve" do convite de grupo sem dizer que as contas estão fechadas. **Não entrou:** mural de avatares da comunidade atrás do login, título e subtítulo no login (o dono tirou em 2026-11-19) e Entrar com Google (depois da versão 1). Quarto Otaku já tinha cabeçalho próprio.
- **PARIDADE VISUAL, FATIA 11 (check-in) FEITA em 2026-12-24, falta o "ok" do dono.** Comparada com a do antigo e ajustada sem desfazer o check-in v2: título "Volte todo dia, cresça mais rápido", marcas dos dias 7, 14, 21 e 30 na barra do ciclo e "Top sequências" (5 maiores, do Ranking; só aparece com 5 ou mais sequências vivas e o Ranking aberto; `app/server/ranking/sequencias.server.ts`). Saldo de AP do topo legível no tema claro. **Não entrou, por pedido do dono em 2026-12-08** (poucos cartões, sem espaço sobrando, sem ícones e enfeites "com cara de IA"): ícones, cartão do dia com brilho e a grade com prêmio em cada dia.
- **PARIDADE VISUAL, FATIA 10 (perfil e conta) FEITA em 2026-12-24, falta o "ok" do dono no navegador.** `/salvos` como no antigo: abas Tudo/Notícias/Artigos/Blog com contagem, busca (sem acento), ordem, grupos por período, cartões com capa e resumo em 2 colunas e "Desfazer" (`app/lib/salvos.ts`); com o Blog fechado, os posts dele ficam guardados mas não aparecem. `/notificacoes` e perfil nos componentes e cores do antigo; Editar perfil já estava. **Não entrou:** avisos no celular (push) e suas preferências, que o antigo tinha em `/notificacoes`. Próximo da paridade: **fatia 11 (check-in)**, que já foi refeita no check-in v2: conferir e seguir para a **12 (blog)** ou a **13 (institucionais e contas)**, já que o Blog está desligado.
- **Home e perfil (2026-12-20):** Destaque do dia = as 3 últimas matérias publicadas (sem preferir imagem larga); Coleção nova (números, leque com uma figurinha de cada raridade com foil, faixa de álbuns); Otaku TV sem faixa preta; "Mais lidos do mês" com 6 itens espalhados; cards de notícias/artigos sem título vermelho no hover; perfil sem "Figurinhas em destaque" na visão geral (o cartão Álbuns ganhou moldura e foil).
- **Capa em alta para o Instagram (2026-12-20):** robô e painel guardam cópia até 2400 px só para as artes; notícia com capa pequena (ampliação > 1,5× no post 4:5) não vai sozinha para o Instagram. **Conferido em 2026-12-24** (matérias 1174 a 1188, 21 a 23/12): 8 de 15 entraram e 7 ficaram de fora: 4 do O Vício (a fonte só tem 1200×675), 2 do Anime Corner (o robô pega a miniatura `-1024x576`, mas o original de 1920 px existe no mesmo endereço sem o sufixo) e a agenda da semana (banner 1900×400).
- **Bloco "Do blog" segue o interruptor do Blog (2026-12-24):** a lateral de Notícias e Artigos mostrava o bloco com o Blog fechado, e os links davam 404. Bloco novo na lateral que aponte para um sistema precisa consultar `sistemasPublicos()` em `app/server/sidebar.server.ts`.
- **Capa original do WordPress no robô (2026-12-24):** quando a imagem de destaque da fonte vem como miniatura (`-1024x576`), o robô usa a original se for maior e tiver a mesma proporção (`wordpressOriginalUrl` e `isLargerSameImage` em `app/server/robot/media.ts`). Vale para as notícias novas; as antigas não foram refeitas nem postadas (decisão do dono). O Vício (1200×675) continua de fora do Instagram.
- **Botão "Fazer carrossel do Instagram" (2026-12-20):** no editor de artigo publicado; cria o carrossel na hora (ou uma variante nova, se já foi postado) e abre o item em `/admin/instagram` para revisar e postar. Detalhes em [redes-e-videos.md](redes-e-videos.md).
- **INSTAGRAM E VÍDEOS: no ar em 2026-12-20 (commit eb59fae), desligado** ([guia](redes-e-videos.md)). Copiado do respawnou: `/admin/instagram` (feed,
  carrossel, stories), `/admin/videos` (verticais para Reels e Shorts), `/admin/videos/youtube` (Resumo da semana e Lista, 16:9) e `/links`
  (link da bio). Migration 067. Falta o dono pôr as chaves e conectar a conta (Pendências suas). Depois: conferir o primeiro post em modo de
  teste, o primeiro vídeo de cada tipo na VPS (tempo de montagem) e só então abrir a automação. Aberto: o YouTube bloqueia o download de
  trailers na VPS; por ora o dono envia o arquivo pelo painel ou o vídeo sai só com imagens.
- **Visual das artes e da capa do vídeo: feito (2026-12-20).** Feed e capa do carrossel em estilo revista (foto de fundo inteiro, título em
  faixas); story e capa/abertura do vídeo vertical com foto em tela cheia e título grande com sombra vermelha; corrigido o degradê
  cortado embaixo do título do vídeo. Detalhes em [redes-e-videos.md](redes-e-videos.md). Slides internos do carrossel (itens com
  número em selo, foto de fundo inteiro), slide de foto e slide final também no estilo novo. Story do carrossel (ST-M: slide 1 num quadro de
  mangá com selo "NOVO NO FEED") e fechamento do vídeo (Siga/@ em faixas, pergunta em título de impacto) também. Todas as artes no
  visual novo, inclusive o vídeo horizontal (telas, cartões e miniaturas). Legenda do vertical um pouco menor.
- **Degradê do topo: feito (2026-12-18).** `BrilhoTopo` (usado pelo `PageHeader`) agora aparece também em Missões, Figurinhas, Quarto Otaku
  (início, decorar, avatar) e `/quartos`. Página nova com cabeçalho próprio: contêiner `relative`, `<BrilhoTopo />` e cabeçalho `relative`.
- **CRIAR PUBLICAÇÃO (autores): feito (2026-12-18).** Quem tem o papel de autor ganha o menu "Criar publicação" (grupo Equipe da lateral,
  gaveta do celular e menu da conta) e usa `/publicacoes`, dentro do site: lista só com as próprias notícias e artigos, o mesmo editor do
  painel, prévia, agendamento e versões. Publica direto, assinado pela conta. As telas são as de `/admin/posts` (`TelaPosts`,
  `EditorMateria`, `PreviaMateria`), com `dono` conferido no servidor. O papel se dá em `/admin/users/:id` → Acesso → "Tornar autor".
  Falta o dono conferir (Pendências suas). Regras em [decisoes.md](decisoes.md).
- **Otaku TV no padrão das outras páginas (2026-12-17):** PageHeader, abas em pílula, fundo claro e sem ícones decorativos. Concluído: conferido e aprovado pelo dono.
- **FAVORITAR E SEGUIR ANIMES: feito (2026-12-17), [plano-animes-favoritos-seguir.md](plano-animes-favoritos-seguir.md).** Conferido e aprovado pelo dono em 2026-12-17. **O card de favoritos voltou ao perfil** (Visão geral, como no antigo: Top 5, "Outros favoritos" com prévia de 21 e "Ver todos", e para o dono "Gerenciar" e "Editar Top 5"); aparece com o sistema desligado também, porque é dado do perfil. Depois, se quiser: botões para visitante, aviso por e-mail/push.
- **RUBIS EM AP: feito (2026-12-17), [plano-rubis-em-ap.md](plano-rubis-em-ap.md).** Com o Premium desligado tudo que era Rubi sai em AP Coins e o plano Premium fica sem efeito (multiplicador, desconto, selo). Volta sozinho ao ligar o Premium. Conferido e aprovado pelo dono em 2026-12-17.
- **RANKING: concluído (2026-12-17, aprovado pelo dono), [plano-ranking.md](plano-ranking.md).** Depois: setas de subiu/caiu (foto diária) e, se o dono quiser, prêmio semanal.
- **"Pessoas para conhecer" refeito (2026-12-17):** cartões iguais no celular e no computador, sem botão azul, e "Ver outras pessoas" gira os grupos de 4 (até 12). Falta o dono ver no navegador.
- **CADASTRO DE CONTAS NOVAS: concluído (2026-12-17, confirmado pelo dono), [plano-cadastro.md](plano-cadastro.md).**
  Agora: acompanhar `/admin/seguranca` e `/admin/emails`
  por 48 h e ajustar os tetos em Custos → Cadastro. Não conferido no navegador: botões "Criar conta" do site, bloco vermelho da home
  e as telas do painel (Segurança e Users). Google fica para um plano próprio.
- **Destaques pagos e comentários da matéria patrocinada ([plano](plano-extras-patrocinado.md)):** feito em 2026-12-16 (fatias 0 a 7, com o Botão de ação e o
  "Leia também"). Falta só a **fatia 8**, o teste real de R$ 1 (Pendências suas). Junto entrou o **Despublicar / Republicar** nos dois painéis: esconde a
  matéria sem encerrar o pedido (o prazo segue contando); "Encerrar de vez" continua definitivo.
- **Editor do cliente da matéria patrocinada ([plano](plano-editor-patrocinado.md)):** feito nos dois sites em 2026-12-16 (fatias 1 a 7).
- **Pedido pelo site igual ao respawnou (2026-12-15):** `/anuncie/pedir` abre sem o Mercado Pago (só exige SMTP, segredo e a chave do painel): a pessoa pede o link, preenche o formulário todo e você só confere e decide. Sem o Mercado Pago dá para analisar, mas **não aprovar** (o painel avisa). Falta só o Mercado Pago (ver "Pendências suas").
- **Interruptor "Anuncie" (2026-12-14, migration 061):** em `/admin/sistemas`, grupo Publicidade, ligado. Desligar esconde `/anuncie`, `/anuncie/pedir`, `/midia-kit`, o link do rodapé, do Contato e da matéria patrocinada; pedidos abertos, pagamento e matérias publicadas continuam. Atenção: com ele desligado, o link das regras no link do cliente dá 404.
- **Anuncie e matérias patrocinadas (plano de 2026-12-14, [plano-anuncie.md](plano-anuncie.md)):** fatias 1 a 7 feitas em 2026-12-14; falta a **fatia 8** (teste real de R$ 1), que depende do dono. Mercado Pago configurado em 2026-12-16. Vale o que está nas "Perguntas em aberto" do plano (recomendadas) até o dono dizer outra coisa.
- **Painel Molduras, Emblemas e Receita: concluído em 2026-12-13** ([plano](plano-painel-molduras-emblemas-receita.md), fatias 1 a 7, sem migration). Não há mais item "em construção" no `/admin`. Falta só o dono conferir no navegador (ver "Pendências suas").
- **Amizades e retorno, fatia 1 feita (2026-12-12):** sequências de 3, 7, 14 e 30 dias pagam 5, 15, 25 e 50 AP aos dois (uma vez na vida por dupla), aviso das 19h no sino, estrelas a cada 30 dias, teto social de 150 AP/semana, só contas com 3 dias e nível 3 geram AP; nível "Amigos" virou **Parceiros**. Migration 054. 
- **Amizades e retorno, fatia 2 feita (2026-12-12):** botão Seguir no perfil e na janela de interação (amigos = os dois se seguem), listas de seguidores/seguindo/amigos, bloqueio e "quem pode interagir comigo" (já valem nas interações), aviso de novo seguidor e de amizade, 2 missões. Sistema novo **"Seguir e amigos"**, desligado; migration 055. 
- **Amizades e retorno, fatia 3 feita (2026-12-12):** sem amizade o laço para em Colegas (os pontos ficam guardados), batalha e coração são só entre amigos e os prêmios de sequência também; ao virar amigos o laço salta e paga os níveis; deixar de seguir não tira nível. Hub com abas Amigos/Outros e botão de seguir no laço travado. **Só passa a valer com "Seguir e amigos" aberto para todos.** 
- **Página `/quarto/amigos` removida (2026-12-12, pedido do dono):** sem lista de pessoas; o quarto mostra só até 4 sugestões.
- **Amizades e retorno, fatias 4 a 8 feitas (2026-12-12): plano concluído.** 4: e-mail de retorno com consentimento próprio (resumo no domingo 18h e sequência de 7+ dias às 19h, descadastro em um clique; migration 056). 5: Rodada dos amigos e Baú de 15 AP, cartão "Seu dia no quarto" (057). 6: "Pessoas para conhecer" no hub e página `/quarto/amigos`. 7: Vitrine da semana (móveis "só na vitrine"; 058). 8: até 3 Nakamas no perfil (059). **Próximo:** o dono testar no navegador (nada foi conferido visualmente) e abrir os sistemas.
- **Quarto: amizades e motivos para voltar (planejado em 2026-12-12): [plano-quarto-amizades-retorno.md](plano-quarto-amizades-retorno.md).**
  Uma fatia por commit (typecheck, testes de `C:\`, build antes do push): **1** sequência que paga (marcos 3/7/14/30, estrelas, teto
  social, conta apta) + aviso de risco no sino às 19h (migration 054) → **2** seguir, amigos e bloqueio, sistema `amigos` desligado (055) →
  **3** amigo × não amigo (laço para em Colegas sem amizade) → **4** e-mail de retorno opt-in (056) → **5** Rodada dos amigos (baú diário) →
  **6** Pessoas para conhecer e `/quarto/amigos` → **7** vitrine da semana (057) → **8** Nakamas no perfil (058).
- **Quarto Otaku: laços e loja de móveis (2026-12-11), prontos atrás do sistema "quarto" ("Para mim")** ([plano](plano-quarto-lacos-loja.md)). O Decorar ganhou a aba "Loja": os móveis do kit inicial são grátis, os outros custam AP, e a venda devolve metade do preço (venda não conta no ranking). Cada par de pessoas tem um laço que sobe com as interações (retribuir vale 2 pontos) e paga AP aos dois a cada nível. Abraço/dança, batalha e coração liberam em níveis. A sequência diária conta quando os dois interagem no dia. O hub `/quarto` mostra "Seus laços" com quem está para perder a sequência primeiro. Migration 053. Também corrigidos (commit `7fd8663`): girar e guardar peças já colocadas, e a foto do quarto que não aparecia. Próximo: o ok do dono, ajustar preços se preciso e abrir o sistema.
- **Quarto Otaku social (2026-12-11), pronto atrás do sistema "quarto" ("Para mim"), falta o "ok" do dono** ([plano](plano-quarto-otaku-social.md)). O hub `/quarto` mostra: a foto do seu quarto, a área "Hoje no seu quarto", as interações recebidas com "Ver e retribuir", quem pode visitar, os amigos do quarto, os quartos em alta e o "como funciona". No perfil, a Visão geral ganhou um cartão do quarto com interações rápidas e há uma aba "Quarto Otaku" nova. Também ficaram prontas a visita em 3D com o painel de interações, a vitrine `/quartos` e a janela de interação 3D com os dois bonecos, o balão de mangá e as partículas. Há limites de 30 interações por dia e 3 por pessoa por dia, sem texto livre. A pessoa recebe uma notificação. As 3 missões novas vêm na migration 052. Próximo: abrir o sistema para todos depois do ok; depois, o mural de recados (se aprovado).
- **Missões, layout novo (2026-12-11), falta o "ok" do dono.** Refeita no formato da "Central de missões" do animeprofile-old. Mudanças: título "Aceite o desafio. Conquiste o loot." (sem ícone); 4 números (concluídas, prontas, AP e XP a resgatar); faixa "Dia completo" com barra por diária; abas com "Resgatar todas" à direita; blocos em grade de 2 colunas com cartões verticais coloridos por período (botão largo "Ir para missão" / "Resgatar recompensa"); lateral com "Seu dia" (anel, tetos do dia e da semana, relógios) e "Como funciona". A ordem das missões é: prontas, em andamento, bloqueadas, resgatadas. A troca de missão por Rubis do site antigo não entrou, porque o site novo não tem esse sistema.

- **Figurinhas, ajustes do dono (2026-12-11):** título sem ícone (o site não usa mais emoji/ícone no título; "✨" do Gold Pull saiu); "Destaque da semana" e "Figurinha do dia" saíram do cartão de sorteio e foram para o quadro da direita, agora **"Destaques de hoje"** (capa do álbum da semana com desconto, progresso e "Sortear deste álbum", que troca o cartão de sorteio para ele; figurinha do dia com moldura; números compactos; últimas sorteadas). A figurinha do dia vem com a página (`figurinhaDoDiaHoje`). O cartão grande de Álbuns virou "Novo álbum" (o mais recente que não é o da semana), como no antigo. **Perfil:** a figurinha favorita saiu da capa e virou o cartão "Figurinha favorita" no topo da coluna da direita da Visão geral (moldura e brilho de raridade, estrelas, "Ver álbum").
- **PARIDADE VISUAL, FATIA 9 (Figurinhas) FEITA em 2026-12-11, falta o "ok" do dono no navegador:** `/figurinhas` igual ao antigo (comparado por captura com animeprofile.lovable.app): cabeçalho numa linha, cartão "Sortear Figurinha" (Trocar álbum, abas AP/Rubis/Grátis, Pull x1/x10/Escolher com janela de quantidade, figurinha do dia, chances e Gold Pull), "Sua coleção agora" (Poder, figurinhas, álbuns completos, 5 estrelas, fragmentos, últimas sorteadas), **Ranking de Poder da Coleção** (regra do antigo: raridade 10/50/250/1000 × 2^(estrelas−1)), álbum da semana, álbuns com progresso, lateral com busca/filtros/Poder e "Próximo passo"; revelação em pilha (toque descarta, NOVO, raios na lendária, resumo); `/figurinhas/:slug` com "Faltam:" por raridade e filtros; figurinha ampliada sempre em 3:4 com moldura. `/api/eu/colecao` ganhou `albuns`, `recentes` e `poder`. CSS das molduras em `@layer components` (fora da camada, o `position: relative` dele vencia o `absolute` do Tailwind). **Não entrou:** histórico de pulls e pull grátis semanal do Premium. Depois veio a fatia 10.
- **MISSÕES (planejado em 2026-12-10, prioridade do dono: pausa nas personalizações para criar mais sistemas): [plano-missoes.md](plano-missoes.md).**
  Uma fatia por commit (typecheck, testes de `C:\`, build antes do push):
  **0** ✅ feita em 2026-12-10 (formato `código:chave` confirmado; Comentários e Loja abertos, então as missões deles nascem ligadas; Quiz, Figurinhas, Blog, Quarto e Otaku TV fechados) →
  **1** ✅ feita em 2026-12-10 (migration 050, `eventos.ts`, `regras.ts`, 7 chaves em Custos, `tests/missoes-regras.test.ts`; falta só aplicar no deploy) — migration 050 (`missions` com 19 missões, `mission_progress`, `mission_events`, `mission_bonus`, chaves `missoes.*`) + `eventos.ts`/`regras.ts` + testes puros →
  **2** ✅ feita em 2026-12-10 (`app/server/missoes/`: catálogo, progresso, valores, estado, resgate; `tests/missoes-db.test.ts` com 22 casos; nada chama `registrarEvento` ainda, então o site não muda) — servidor (`registrarEvento`, cronômetro, estado, resgate, bônus, legado) + testes de banco →
  **3** ✅ feita em 2026-12-10 (check-in e sequência, pacote, quiz, blog curtir/publicar, perfil, figurinha fixada, quarto, comentário, Loja comprar/equipar; `tests/missoes-chamadas.test.ts`; a leitura de matéria fica na fatia 4) — chamadas nos pontos do código (check-in, pacotes, quiz, blog, perfil, quarto, comentários, loja) + teste `missoes-chamadas` →
  **4** ✅ feita em 2026-12-10 (`/api/eu/missoes`, `useCronometroMissao` na matéria, `AvisoMissao` na raiz e no fim do quiz; falta o dono ler uma matéria logado para ver contar) — `/api/eu/missoes` + cronômetro de leitura no navegador →
  **5** ✅ feita em 2026-12-10 (rota `/missoes`, `MissoesTela`, `ResumoHoje`, `MissaoCartao`, relógio até a virada, `tests/missoes-ui.test.tsx`; falta o dono ver no navegador em 390/1100/1440 px) — tela `/missoes` (sistema com `telaExiste`, no-store no `server-app.js`) →
  **6** ✅ feita em 2026-12-10 (menu lateral sem "em breve", atalho com contador na faixa do perfil, `AtalhoMissoes` no check-in, ícone do aviso no sino, `missoesProntas` no topo) — atalhos (menu, faixa do dono, check-in, sino) →
  **7** ✅ feita em 2026-12-10 (`admin.server.ts`, `/admin/missoes` com orçamento, ligar/editar/criar, histórico; regra de orçamento em `salvarConfig`; limpeza no cron; `tests/missoes-admin.test.ts`; `/missoes` ganhou abas com prontas/total, selo "Pronta" e tipo no cartão, inspirado no animeprofile-old) — painel `/admin/missoes` + limpeza →
  **8** ✅ feita em 2026-12-10 (deploy do commit 3161a99 saudável; docs em decisoes, banco-de-dados e arquitetura; roteiro de teste nas Pendências suas) — deploy, "Para mim", roteiro de teste e docs.
  **Mais missões (2026-12-10, migration 051):** +25 missões (44 no total: 6 diárias, 7 semanais, 31 únicas) e 3 eventos novos (`salvar_item` em Salvos e no blog, `curtir_comentario`, `seguir_autor`). Orçamento diário 140 de 150 AP e semanal 400 de 400 AP; ajustar em `/admin/missoes`.
  **Regra (2026-12-10, pedido do dono):** missões de recursos ainda fechados "Para todos" ficam escondidas e não contam, nem para o dono; surgem quando o recurso abrir.
  Missões continuam DESLIGADAS até o dono testar.

- **LOJA DE PERSONALIZAÇÃO (planejado em 2026-12-08): [plano-loja-personalizacao.md](plano-loja-personalizacao.md).** Uma fatia por commit
  (typecheck, testes de `C:\`, build antes do push): **0** interruptores `p-*` no grupo "Personalização" + filtro do visual (migration 037) →
  **1** mais cores, degradês e emblemas (038) → **2** base (`user_cosmetics`, `user_slots`, 039) e Loja em áreas → **3** forma do avatar →
  **4** cor de destaque → **5** efeito de visita → **6** cartão para compartilhar → **7** painel dos itens → **8** títulos → **9** estilo do
  comentário → **10** capas → **11** efeito do nome → **12** aura → **13** pílula → **14** ícone da curtida → **15** fundo → **16** fonte da bio →
  **17** status → **18** favoritos extras → **19** modelos de perfil → **20** promoção de lançamento → **21** assinatura → **22** cor do site.
  Cada recurso termina DESLIGADO; o dono liga "Para mim" para testar.

- **Loja:** quando os Rubis voltarem, atualizar a Loja para mostrar e vender os itens em Rubis (degradês, emblemas animados, molduras); hoje ficam ocultos (decisão de 2026-12-08, ver plano-loja-coins.md).

- **AP COINS E LOJA (planejado em 2026-12-08; ordem do dono: Coins e Loja primeiro, Figurinhas por último): [plano-loja-coins.md](plano-loja-coins.md).**
  Uma fatia por commit (typecheck, testes de `C:\`, build antes do push): **0** saldo de AP visível com Check-in/Figurinhas (sem migration) →
  **1** conferir o catálogo na produção + migration 035 (`cosmetic_items` + chaves `loja.*`) + regras puras → **2** servidor (comprar pela porta
  única, equipar, visual) + testes de banco → **3** peças `AvatarMoldura`/`NomeVisual`/`EmblemaNick` → **4** tela `/loja` → **5** visual no perfil,
  comentários e cartão da conta → **6** painel Molduras e Emblemas → **7** abrir: "Para mim" → "Para todos" com o login em "Só a lista" → **8** (depois)
  aba Avatar com as roupas do boneco. Sem resposta às 6 perguntas, valem as recomendadas.
- **CHECK-IN V2 (feito em 2026-12-08; tela no padrão do site, sem ícones; o dono já viu o estado "feito hoje"; falta conferir os outros estados e o celular): [plano-checkin-v2.md](plano-checkin-v2.md).** Uma fatia por commit (typecheck,
  testes de `C:\`, build antes do push): **1** congelamento correto (`faltou` = 0 para conta importada, campo `inicio`) → **2** dados da
  finalidade (`metas`, `amanha`, `hojeBau`, `resgatesHoje`, `ordem`, prévia sem sessão) → **3** peças (`Bau`, `BarraMeta`, `useContagem`,
  animações em `app.css`) → **4** tela nova (`HeroHoje`, `RumoA`, `CicloCalendario`, `ComoFunciona`) → **5** `FaixaDono` e docs → **6** só
  se o dono aprovar a pergunta 2. Sem migration.
- **COMENTÁRIOS NAS MATÉRIAS — fatia 1 feita em 2026-12-07 ([plano-comentarios-materias.md](plano-comentarios-materias.md)):** migration 034 (origem, apagado/oculto/editado, curtidas, hashes), sistema novo **Comentários** (17º, **desligado**) em `/admin/sistemas`, API provisória `/api/comentarios` atrás do portão, o importador de matérias passou a apagar só os comentários do site antigo e a exclusão de conta limpa também a cópia do autor (`post_authors`). **Fatia 2 feita (2026-12-07):** a matéria lê os comentários pelo autor **ao vivo** (nome, foto, @ e nível atuais; "Conta excluída" quando anonimizada; link `/u/@` só se o perfil é público), mais novo em cima, respostas sob a raiz, apagado/oculto fora; a lateral "Últimos comentários" e "Mais comentados" ignoram apagado/oculto. Código: `app/lib/comentarios-regras.ts`, `app/server/comentarios/leitura.server.ts`, `app/components/comentarios/`. A faixa diz "Os comentários estão fechados por enquanto". **Fatia 3 feita (2026-12-07):** escrita no servidor e `/api/comentarios` de verdade (comentar, responder 1 nível, editar em 15 min, apagar, curtir; GET devolve a lista fresca e o estado de quem está logado). `podeComentar` exige @, termos, e-mail confirmado e conta ativa sem exclusão pedida; limites (intervalo de 15 s, 8 em 10 min, 50 por dia, 5 para conta com menos de 24 h, 100 por IP) e bloqueio de texto repetido; texto simples, no máximo 2 links. Com o sistema desligado a API responde 404. Sem tela ainda. **Próxima: fatia 4 (interface), 5 (reportar e moderação).**
- **COMENTÁRIOS DAS MATÉRIAS (planejado em 2026-12-07, pedido do dono): [plano-comentarios-materias.md](plano-comentarios-materias.md).** Uma fatia por
  commit (typecheck, testes dos arquivos tocados de `C:\`, build antes do push): **1** migration 034 + sistema `comentarios` desligado + trava do importador
  (`origin = 'old'`) + `post_authors` limpo na anonimização → **2** leitura nova (autor ao vivo, nível, link `/u/@`, "Conta excluída", mais novo em cima) →
  **3** escrita no servidor e `/api/comentarios` com limites e testes de banco → **4** interface (campo, convite, curtir, responder, editar 15 min, apagar,
  otimista, prévia do admin) → **5** reportar + `/admin/comentarios` → **6** (opcional) aviso de resposta no sino → **7** docs. A migration de "visitas ao
  perfil" (citada como 034) passa para o próximo número livre.

- **ADMIN PRINCIPAL = contato@animeprofile.com.br (2026-12-07):** `ADMIN_EMAIL` no Coolify passou de evs.link@hotmail.com para **contato@animeprofile.com.br** (a conta antiga, nível 16, `@animeprofile`). O painel `/admin` aceita o e-mail com a senha das variáveis (`ADMIN_PASSWORD_HASH`) **ou** com a senha da própria conta no banco (a criada em "Esqueceu sua senha?"): `app/server/auth/admin-conta.server.ts`, só para o e-mail do `ADMIN_EMAIL`, com papel admin e os mesmos limites do login. A conta vazia evs.link@hotmail.com (criada automaticamente) foi **apagada** em 2026-12-07, depois de o dono confirmar o acesso; esse e-mail não existe mais no site.
- **BUSCAR PESSOAS (FEITO em 2026-12-07):** a barra de pesquisa do topo ganhou a seção **Pessoas** (até 4, por @usuário ou nome; mostra foto, nome, @ e nível) e a página `/busca` tem um bloco "Pessoas" (até 12). Só aparece quem teria perfil público agora: conta ativa, sem exclusão pedida, liberada no modo "lista"; com a abertura em "fechado" ou o sistema Meu Perfil fora do ar para todos, ninguém aparece. Como a resposta é pública e guardada por 5 minutos, uma mudança de abertura pode levar até 5 min para refletir. Código: `app/server/perfil/busca.server.ts`.
- **MEU PERFIL: BARRA DE XP E SEM TOP 5 (FEITO em 2026-12-07):** nível e XP saíram do painel do dono e viraram uma barra no cabeçalho do perfil (`BarraXp`, só o dono vê; o HTML do servidor continua igual para todos). Depois o "Seu painel" foi trocado por uma única fileira de botões sem caixa (check-in, AP, Rubis, atalhos, "Ver como visitante") e uma linha "Complete seu perfil". O **Top 5 / animes favoritos** saiu da tela do perfil (o dado e o campo em Editar perfil continuam; o componente `AnimesFavoritos` ficou sem uso, para voltar depois). A página fica só com **Sobre mim**.
- **ESQUECEU SUA SENHA (FEITO em 2026-12-07):** o `/login` exige senha como antes e tem o botão **"Esqueceu sua senha? Criar ou redefinir"**, que leva a `/esqueci-senha`: a pessoa informa o e-mail e recebe o link (serve para quem entrava com o Google e para quem esqueceu). Resposta sempre igual, exista a conta ou não; limites de 3 e-mails por conta e 10 por IP por hora; conta não liberada não recebe e-mail. Código compartilhado em `app/server/auth/link-senha.server.ts`. (Uma versão que enviava o link sozinho ao digitar o e-mail foi desfeita no mesmo dia: revelava quais e-mails têm conta.) O aviso "As contas da comunidade voltam em breve…" aparece enquanto a chave de abertura está em **fechado** (`/admin/users`).
- **EXCLUIR USUÁRIOS NO PAINEL (FEITO em 2026-12-07):** em `/admin/users` há caixinha por conta, "Selecionar esta página" e botão **Excluir…** (confirmação digitando EXCLUIR, até 500 por vez; a seleção vale entre buscas e filtros). Filtros novos: **Nunca entraram** e **Nível 1** (só ajudam a achar; a escolha é manual). Apaga de verdade (todas as chaves para `users` são em cascata) e **pula sozinho** equipe, premium ativo, quem tem compras, comentários ou posts do blog. Registra `exclusao_em_massa` no `admin_log` sem dados pessoais. Código: `app/server/admin/usuarios-excluir.server.ts`.
- **EDITAR PERFIL + CONTÊINER ÚNICO (FEITO em 2026-12-07, falta conferência do dono): [plano-editar-perfil.md](plano-editar-perfil.md).** Fatias 0 a 7 no ar (uma por commit). **Não entrou (de propósito):** visitas ao perfil (migration 034, depois, quando o login abrir para todos), usuários bloqueados (junto com Feed/Mensagens), botão de imagem no Sobre mim, pronomes, recorte de foto e figurinha da capa. **Limite conhecido:** ao anonimizar uma conta, os arquivos de foto/capa continuam no disco (nome é um hash e nada aponta para eles); limpeza de arquivos órfãos fica para uma tarefa futura. Resta a fatia 8 (este texto e `design.md`).
  Antes: planejado com fatias 0 a 8 — contêiner padrão `app/lib/layout.ts`, casca em 2 colunas, migration 032, ideias, Conta (033), Privacidade, exclusão.

- **SISTEMAS COM DOIS INTERRUPTORES (FEITO em 2026-12-07, pedido do dono): [plano-sistemas-interruptores.md](plano-sistemas-interruptores.md).**
  Fatias 1 a 7 no ar: catálogo `app/lib/sistemas.ts` (16 sistemas) → migration 031 + `app/server/sistemas/sistemas.server.ts` (leitura com cache de 30 s,
  gravação com `admin_log`, portão `portaoSistema`/`exigirSistemaApi`) + `no-store` para pedidos com o cookie do admin → tela `/admin/sistemas` (de volta na
  barra, componente `Interruptor`) → menus obedecem (loader da raiz, `/api/eu` com `sistemasAdmin`, selo "Prévia") → portões em todas as páginas e APIs
  dos sistemas, página fechada 404 + noindex, faixa azul de prévia → sitemaps e home. Usar: ligar "Para mim" para ver; "Para todos" quando terminar.
  **Falta:** conferir `/admin/sistemas` em 1440 e 390 px (claro e escuro) e o selo "Prévia" no menu depois de ligar "Para mim" num sistema; a tela
  ainda não foi vista no navegador (só tipos, testes e o servidor local).

- **Meu Perfil só com o que está aberto (2026-12-07):** no `/u/:username` as abas Álbum e Blog, as seções, o número de figurinhas/posts e a figurinha favorita da capa seguem os sistemas Figurinhas e Blog; na faixa do dono, o cartão de check-in segue Check-in e os atalhos Meu avatar/Meu quarto (Quarto Otaku), Meu blog (Blog) e Abrir pacotes (Figurinhas) seguem seus sistemas; "Fixe uma figurinha" também. Admin vê tudo na prévia. Abas fechadas caem em "Visão geral".
- **News (notícias e artigos) APROVADO pelo dono em 2026-12-07.** Pronto: home (Artigos 2 colunas, cartões iguais), matéria (capa só atrás do título, sem anúncio extra, "Em alta" e "Leia também" de tamanho fixo), `/noticias` e `/artigos` (12 por página, cartões horizontais, "Categorias" em painel), categorias/tags/autores em grade sem lateral. Próximo: retomar o plano de paridade na **fatia 9 (figurinhas)**, uma tela por vez e só com o "ok" do dono. Anúncio "abaixo do rodapé": se for automático (âncora) do AdSense, desligar em Anúncios > Anúncios automáticos no painel do Google (não é bloco do site).
- **VISUAL DO SITE ANTIGO (planejado em 2026-12-06, prioridade do dono): [plano-paridade-lovable.md](plano-paridade-lovable.md).** Uma fatia
  por commit (typecheck, testes de `C:\` e build antes do push): **0** prints "antes" → **1** tokens, Outfit + Inter locais, escuro padrão →
  **2** componentes base, menu e `PageHeader` → **3** casca no computador → **4** celular, gaveta e rodapé → **5** home do antigo →
  **6** notícias/artigos → **7** animes → **8** Otaku TV e quiz → **9** figurinhas → **10** perfil e conta → **11** check-in → **12** blog →
  **13** institucionais, contas e 404 → **14** painel: casca e kit → **15** painel: telas → **16** docs (`design.md` novo). Sem migration.

- **MEU PERFIL (FEITO em 2026-12-06, falta conferência visual do dono), 1º item do redesenho do menu do usuário: [plano-meu-perfil.md](plano-meu-perfil.md).** Uma fatia por
  commit (build antes do push): **1** dados (vitrine, animes, quarto) + testes → **2** layout público novo + teste "sem sessão no loader" →
  **3** faixa do dono no cliente e vazios do dono → **4** fixar figurinha na vitrine → **5** docs. Sem resposta às 5 perguntas, valem as
  recomendadas. Depois: o dono revisa o próximo item do menu do usuário.

- **DESIGN DOS MENUS (FEITO em 2026-12-06; abaixo, o roteiro que foi seguido): [plano-design-menus.md](plano-design-menus.md).** Uma fatia por commit (build antes do push):
  **1** painel em 5 grupos (dados + testes) → **2** estilo único de item (`nav-estilo.ts`) no painel e no site, "Em construção" recolhido na
  lateral → **3** contadores do painel (denúncias, rascunhos, falhas) → **4** menu do usuário em blocos e cartão da conta no alto da gaveta →
  **5** docs. Sem resposta às 3 perguntas, valem as recomendadas.

- **ECONOMIA, ETAPA 2 (planejada em 2026-12-06; fatias 0 a 9 FEITAS em 2026-12-06: migration 029, `economy_config`, porta única `operacao` em `app/server/economia/carteira.server.ts`, nível pago na mesma transação, `/check-in` com saves, Premium e marcos 30/365 e baú do dia; sino com número e lista, `/notificacoes`; pacotes no servidor (`app/server/stickers/pacotes.server.ts`, migration 030, `/api/eu/pacotes`: AP, álbum, Rubis, grátis e evoluir; telas: loja em `/figurinhas`, barra no álbum, revelação, chances e "Evoluir" no diálogo da figurinha; painel Custos em `/admin/configuracoes` (valores por grupo, confirmação de mudança grande, histórico com Voltar); a 7, Rubis e estrelas, já veio junto; painel Figurinhas (`/admin/figurinhas`: resumo, alertas, raridade, nome e "No sorteio"); fatias 0 a 11 FEITAS (docs atualizados); falta conferir os valores reais do dump de 15/11): [plano-economia-etapa2.md](plano-economia-etapa2.md).** Executar as fatias na ordem,
  uma por commit (build antes do push; migrations aplicadas pelo Claude): **0** conferir os valores reais no dump de 15/11 + `importStickers`
  sem apagar figurinha com dono + `recarregarViewer()` → **1** migration 029 (configuração, operações, extrato) e a porta única da carteira →
  **2** `/check-in` com marco simples (30 e 365) e o ponto no ícone do topo → **3** baú, saves e recompensas de nível → **4** notificações
  (sino e `/notificacoes`) → **5** pacotes no servidor (migration 030) → **6** loja e revelação em `/figurinhas` → **7** pacotes com Rubis e
  estrelas → **8** painel Custos → **9** painel Figurinhas → **10** painel Níveis → **11** docs. Sem resposta às 6 perguntas, valem as recomendadas.

- **AGORA (2026-12-06): fechar os menus e abrir aos cadastrados, [plano-fechar-menus-e-abrir-usuarios.md](plano-fechar-menus-e-abrir-usuarios.md).**
  **Feitas e no ar em 06/12 (fatias 0 a 9; o login nasce `fechado`, nada muda para o público até o dono mexer na chave no topo de `/admin/users`):**
  0. Eventos saiu da barra → 1. migration 028 (`sessions`, `login_attempts`, `auth_tokens`, `email_log`, `users.released_at`, chave `contas.abertura`),
  `bcryptjs`, sessão `ap_session` no banco, bcrypt do Supabase regravado em scrypt → 2. `/login` para todos (e-mail ou @), `/sair`, `/api/eu` com
  `username`, foto e saldos da `wallets`, regex `no-store` → 3. `/esqueci-senha` e `/redefinir-senha` (Zoho; link de 30 min, uso único, 3 por conta e
  10 por IP por hora; só sai e-mail para quem poderia entrar agora) → 4. `/aceite` (versão `2026-12`) e cookies `ap_session`/`ap_logado` nos textos
  legais → 5. **chave de abertura** no topo de Usuários (Fechado · Só a lista · Todos, Encerrar todas as sessões; o item Sistemas saiu da barra a pedido do dono) e cartão **Acesso** na ficha (liberar, link de senha, encerrar
  sessões, suspender/reativar) + filtro "Liberados", tudo em `admin_log` → 6. menu do usuário com Meu avatar e Meu blog, Quarto Otaku sem "soon" →
  7. `/u/:username` (público, só de quem pode entrar), `/perfil`, `/configuracoes` (Perfil, Conta, Privacidade; foto e capa; trocar @ 1 vez a cada
  30 dias; baixar dados) → 8. páginas "volta em breve" de recurso (Loja, Premium, Check-in, Missões, Ranking, Feed...) → 9. figurinhas com a coleção
  real (`/api/eu/colecao`, HTML igual para todos). Testes: `tests/auth-db.test.ts` (banco de verdade) e `tests/auth-sessao.test.ts`.
  10. **Segurança, E-mails e Denúncias** só leitura no painel (feitas). **11:** texto aprovado e envio pronto em 2026-12-13; falta o dono abrir para "Todos" e começar o envio;
  conferir o cadastro novo (`/cadastro` continua "em breve"), Google (B7) e Turnstile (sem chaves, valem só os limites e o campo-isca). Depois:
  etapa 2 (Custos, check-in, pacotes; plano próprio), etapa 3 (loja, missões, Rubis). **Painel (2026-12-06):** Categorias e tags e Agendamentos agora são telas só de leitura; Mídias (a biblioteca já está no editor de Posts), Redes sociais e Bug reports saíram da barra (dono liberou tirar o que não precisa). **Ainda em construção (6):** Molduras, Emblemas, Figurinhas (admin), Níveis, Custos e Receita, todos ligados à economia (etapas 2 e 3: Figurinhas, Custos e Níveis primeiro; Molduras, Emblemas e Receita com a loja).

- **Artigos com IA no celular (2026-12-05): corrigida a rolagem lateral** (o `fieldset` do "Tipo" não encolhia; agora tem `min-w-0`, e a grade de
  ideias tem `grid-cols-1`). Falta o dono conferir no celular. Regra: `fieldset` com faixa que rola precisa de `min-w-0`.
- **Navegação no celular, fatia 5 (2026-12-05):** o dono escolheu só o campo "Buscar álbum" de Figurinhas em largura total no celular (feito).
  Ficam para depois: diálogo de link/YouTube no editor (5.1) e conferência da decoração do quarto por toque (5.2, quando o `/quarto` abrir).
- **Navegação no celular, site e painel ([plano-navegacao-celular.md](plano-navegacao-celular.md), 2026-12-03):**
  - **Feito:** fatia 1 inteira (correções seguras); fatia 4 (gaveta como central, tocar no ativo sobe ao topo, voltar ao topo, voltar no app
    instalado, topo que some); fatia 2 em parte (editor de posts em abas, barra de ferramentas compacta, barra de baixo do painel, gaveta com
    "Em construção", gráfico por toque, aviso do montador); fatia 3 em parte (lateral com 2 blocos, pôsteres em 3 colunas, calendário por dia,
    home mais curta, faixa de contas só na home, abas "em breve" escondidas, comentários recolhidos).
  - **Falta, nesta ordem (combinado em 05/12: domingo 06/12 depois das 15h):**
    1. ✅ Fatia 2: **barra de ações única do painel** (`BarraAcoes` no `admin/ui.tsx`, em posts, quizzes e montador; no celular, botão
       principal + menu "Mais") e a variável `--altura-topo`: feitas em 05/12. Passaram typecheck e build; **falta o dono conferir no celular**.
    2. ✅ Fatia 2: **filtros do painel no celular** (`FiltrosCelular` no `admin/ui.tsx`) em Posts, feito em 05/12: abre no próprio lugar
       (não em painel de baixo), com etiquetas "×". Usuários e Blog têm um seletor só e Quizzes só abas: ficaram como estão. Falta conferir no celular.
    3. ✅ Sobras da fatia 3 feitas em 05/12: linha própria do calendário (`AiringRow`), faixa que rola em "No ar hoje" de `/animes` e no
       "Leia também", destaque de `/noticias` menor. Falta o dono conferir no celular.
    4. Fechamento: medir as alturas e os alvos de toque (3.8, "Como verificar" do plano) e atualizar o [design.md](design.md) com a navegação
       nova (4.7) (P).
    5. Fatia 5 (decidida em 05/12): a busca de álbum está feita; ficam sem data o diálogo de link/YouTube no editor e a conferência do
       "Decorar" por toque (quando o `/quarto` abrir).
- **Blog dos usuários ([plano-blog-usuarios.md](plano-blog-usuarios.md)):** o dono mandou seguir as recomendadas (2026-12-02). **Fatia A feita**
  (blog fora do `importBlog`, capa nítida, sem cartão de reações morto, busca por nome do autor e tags, página do autor em lista com lateral,
  nomes reservados). Falta da A: passo 2 (capas do Supabase) e passo 8 (contadores), que são consultas na produção. Próximas fatias: **B** migration 027
  + regras e servidor de autoria → **C** envio de imagens → **D** Meu blog e editor atrás do login, com prévia `/admin/users/:id/blog` →
  **E** `/admin/blog` → **F** curtir, salvar, seguir, denunciar → **G** SEO e docs.

- **Voxel chibi: fatias A a D feitas em 2026-12-01 (boneco, 7 cabelos, 18 roupas e 12 acessórios, arestas vivas).** Em 2026-12-02 o boneco foi refinado pela referência e o dono aprovou a versão com pescoço de 2 cubos (commit fd7ce5d: cabelo em miolo + laje, capuz atrás da cabeça, oclusão ambiente nos cubos, sombra de contato, 1,50 m). **Fatia E feita em 2026-12-02** (8 móveis em cubos: sofá, cama, cadeira gamer, pufe, kotatsu, TV, sakura em vaso e tapete de sakura, em `moveis-voxel.ts`). **Fatia F (os outros 20 móveis) feita em 2026-12-02**, todos os 28 móveis são de cubos. Falta só a produção (Pendências suas): Atualizar kit nos Móveis e Refazer fotos; a entrega 6 recomeçou em 2026-12-03: **fatia B (foto do quarto do usuário, passos 98 a 101) feita**; próxima: fatia C (visita `/u/:username/quarto` e curtidas, passo 102).

- **Quarto otaku: voxel chibi (AGORA, pedido do dono em 2026-12-01, com 2 imagens de referência)**,
  [plano-quarto-voxel-chibi.md](plano-quarto-voxel-chibi.md), passos 1 a 30: A. forma `voxel` + helpers + prévia (sobe
  sozinha) → B. boneco chibi (local) → C. cabelos e roupas de silhueta (congela `kit-*-blocos.ts` antes; local) → D. acessórios e **push de
  B+C+D juntos** + "Atualizar kit" Roupas → E. 8 móveis de maior efeito → F. 20 móveis restantes + "Atualizar kit" Móveis + "Refazer fotos".
  Substitui o desenho do boneco e dos kits do plano do QG (motor, luz e câmera ficam). A entrega 6 continua pausada até aqui.
- **Quarto otaku: visual do QG (AGORA, pedido do dono em 2026-12-01)**, [plano-quarto-visual-qg.md](plano-quarto-visual-qg.md), passos 1 a 36.
  **Feitas em 2026-12-01: A a F** (motor, boneco, montador, roupas, móveis, `FotoQuarto3D` e "Refazer fotos"). Falta só o dono conferir
  no navegador e rodar "Atualizar kit" e "Refazer fotos" (Pendências suas). Depois: **retomar a entrega 6 no passo 99**. Fatias: A. materiais standard + sombra + luzes do QG + câmera na diagonal com arrastar + palco escuro + chão em laje + seleção
  por brilho (sem contorno) → B. boneco do QG no rig de 12 ossos (pivôs e corpo de blocos, rosto em pixels, animações do QG, provador e
  retrato) → C. forma `cunha`, lados do cilindro e montador simplificado → D. 30 roupas em blocos + `kit-vestiveis-v1.ts` + botão "Atualizar
  kit para o visual novo" (troca só o `model`, mesmos ids) → E. 28 móveis em blocos → F. `FotoQuarto3D` (o passo 98 da entrega 6) + "Refazer
  fotos" dos quartos-modelo + docs. Sem migration (a próxima livre segue 027). Depois de D e E no ar: "Atualizar kit" nas duas abas em produção.
- **Quarto otaku: entrega 6 PAUSADA** (a fatia A, só dados, fica como está). As fatias B a G esperam o visual do QG (item acima), porque a foto
  do quarto e a vitrine dependem dele; ao voltar, começar no passo 99 (o 98, `FotoQuarto3D`, sai pronto da fatia F do visual).
- **(Pausada) Quarto otaku: entrega 6 PLANEJADA em 2026-12-01** (seção "Entrega 6" do [plano-quarto-otaku.md](plano-quarto-otaku.md), passos 92
  a 124, migration 026). Executar as fatias na ordem, uma por commit: A. migration 026 + `app/lib/mundo/vitrine.ts` (testes) +
  `social.server.ts`, sem tela → B. foto do quarto do usuário ao salvar (`FotoQuarto3D`, `/quarto/foto`) → C. visita `/u/:username/quarto`
  com curtir (+ regex do `server-app.js` no mesmo commit, prévia `/admin/quarto/vitrine/ver/:username?como=`) → D. vitrine `/quartos` →
  E. cartão "Visitas" no Meu quarto + moderação `/admin/quarto/vitrine` → F. denúncias (`/admin/denuncias`) → G. docs. Tudo atrás de
  `VISITAS_ABERTAS = false` até a B5. Perguntas (nenhuma bloqueia): privacidade padrão, o que o visitante faz, critério da vitrine, SEO,
  limpar curtidas de teste na B5.
- **Quarto otaku: entrega 5 FEITA em 2026-12-01.** Próximo do quarto: ajustes pelo retorno do dono; a entrega 6 (visitar
  quartos, curtidas, vitrine) está planejada (item acima); a 7 (loja) depende da economia. Quando a Parte B abrir o login: trocar o
  `return null` de `obterUsuarioLogado` (`app/server/auth/usuario.server.ts`), tirar o `soon` do "Quarto Otaku" no menu e pôr
  "Meu avatar" no menu do usuário. Resumo do que foi feito (passos 63 a 91 do
  [plano-quarto-otaku.md](plano-quarto-otaku.md); a fatia B virou props `usuario` no `EditorLugar` e no `Provador`):
  A. migration 025 (`world_inventory`, `avatars.face_url`), regra de posse (`app/lib/mundo/posse.ts` + testes) e funções do usuário
  (`app/server/mundo/usuario.server.ts`), sem tela → B. quebrar `EditorLugar` e o provador em peças reutilizáveis, sem mudança visível →
  C. prévia `/admin/users/:id/quarto` (primeira visita com quartos prontos, "Meus itens", tela pública dentro do painel) + cartão
  "Mundo otaku" na ficha (dar/tirar itens) → D. `/admin/users/:id/avatar` com o retrato do rosto → E. `/quarto` e `/quarto/avatar`
  públicos atrás do login fechado (`no-store` no `server-app.js`, "volta em breve" igual ao de hoje). Visitar quartos fica para a entrega 6.
- **Quarto otaku, entrega 4 (agora, pedida pelo dono em 2026-12-01)**, seção "Entrega 4" do [plano-quarto-otaku.md](plano-quarto-otaku.md),
  em 3 fatias que vão ao ar uma de cada vez: ~~A. itens em cima de tampos~~ (**feita em 2026-12-01**: `app/lib/mundo/tampo.ts`,
  peça `surface = 'sobre'`, montador com tampo e "item pequeno", quarto de teste com mira nos tampos, base leva/tira os de cima)
  → ~~B. quartos-modelo~~ (**feita em 2026-12-01**: `/admin/quarto/modelos` com fotos, editor `/admin/quarto/modelos/:id` =
  `app/components/mundo/EditorLugar.tsx` (o mesmo do quarto de teste), nome/descrição/Pronto, foto do palco ao salvar,
  duplicar, copiar para o teste, "Salvar como modelo" no quarto de teste; o salvar do quarto de teste só aceita o id do teste)
  → ~~C. `.glb`~~ (**feita em 2026-12-01, recorte mínimo do plano**: sem textura; leitor próprio `app/lib/mundo/glb.ts` confere no
  servidor até 300 KB e 6.000 triângulos, sem esqueleto/animação/arquivo externo/Draco/KTX2; `POST /admin/quarto/arquivo` grava em
  `/media/mundo/<sha1>.glb`; o salvar do item relê o arquivo; montador com Formato "Formas | Arquivo 3D", medidores, "Ajustar ao
  tamanho", escala, deslocamento, girar 90° e contorno; desenho toon + contorno, emissivo vira "luz", instâncias no quarto;
  `GLTFLoader` e meshopt só por import dinâmico). **Textura feita em 2026-12-01**: PNG, JPEG ou WebP embutidos; malhas com textura
  saem uma a uma com toon + imagem (`materialToonComMapa`), sem perder o contorno. (passos 43 a 51: lista `/admin/quarto/modelos` com fotos, editor igual ao quarto de teste,
  duplicar, copiar para o teste; inclui a correção de segurança do salvar do quarto de teste) → **C. `.glb` para itens especiais**
  (passos 52 a 62: envio no montador, validação no servidor sem dependência nova, traço toon + contorno, carregamento sob demanda).
  Ajustes de visual pelo retorno do dono entram entre as fatias. O `/quarto` dos usuários (entrega 5) é feito agora atrás do login
  fechado, com prévia no painel (item acima); abre ao público com a Parte B.
- **Importação dos usuários: FEITA em 2026-11-29** (as 5 etapas importadas na produção pelo dono e conferidas pelo
  relatório: 15.005 linhas do antigo, 14.576 gravadas, 330 puladas de propósito, 99 de contas que já não existiam; nenhuma
  tabela com diferença). Limpeza da VPS feita em 2026-12-03, antecipada pelo dono (procedimento em
  [scripts/import/README.md](../scripts/import/README.md), "Limpeza"). Login continua fechado até todos os menus e telas
  estarem 100% (Parte B do plano). Histórico das entregas abaixo.
- **(Histórico) importação completa dos usuários (Parte A do [plano-contas-fase2.md](plano-contas-fase2.md)).**
  Só dados, **sem abrir o login** (decisão do dono: login só quando todos os menus e telas estiverem 100%). Ordem:
  (1) pacote do dump na VPS + inventário confirmado + migrations 016–018 + tela `/admin/importacao` só leitura →
  (2) importador genérico + etapas Contas e Perfis (com fotos) → (3) tela Usuários só leitura → (4) Economia (019) →
  (5) Coleção, cosméticos, conquistas e missões (020) → (6) Social e atividade (021) → (7) Arquivo (`legacy_rows`),
  relatório final e limpeza do pacote. A tela "Artigos com IA" usa o próximo número de migration livre (não mais 016).
  **Entrega 1 feita em 2026-11-29:** dump copiado (sha256 conferido) e pacote gerado na VPS em
  `/srv/sites/animeprofile/importacao/pacote` (116 tabelas, 945 colunas, 176 fotos/emblemas), montado no app em
  `/data/importacao` (`IMPORT_DIR`, só leitura pelas permissões), migrations 016–018 no ar, tela `/admin/importacao`
  (números, abas Etapas e Pacote; botões desativados até a entrega de cada etapa), item "Importação" na barra.
  Contagens e mapa de colunas no fim do plano.
  **Limpeza (2026-11-29, [decisoes.md](decisoes.md)):** pacote enxuto, 62 tabelas; sem etapa Arquivo (quarto otaku, trocas,
  clãs, onboarding e históricos que se recalculam ficaram de fora); notificações só as não lidas.
  **Entrega 2 feita em 2026-11-29:** importador genérico (`app/server/importacao/`: runner com ensaio por `ROLLBACK`,
  `copiarTabela`, conflitos, conferência por contagem, log), etapas **Contas** e **Perfis** (fotos do site antigo e do
  Google viram WebP em `/media/perfil`; @ com sugestão), tela com Ensaiar/Importar, progresso, resultado, abas Conflitos e
  Log. Ensaio local com o pacote real: Contas 171 sem conflito (57 só senha, 107 só Google, 7 os dois, 7 papéis);
  Perfis 171, 5 @ com mais de 20 caracteres (resolvidos por "Aceitar sugestões"), 144 fotos (118 avatares, 25 capas),
  8 "segue" e 5 gostos de contas que já não existiam. **Rodado na produção pelo dono em 2026-11-29** (execuções 1 a 4,
  todas ok; perfis em 16 s): 171 contas, 114 identidades Google, 7 papéis, 20 bonificações, 171 perfis (5 @ renomeados
  pela sugestão), 118 avatares e 25 capas (143 arquivos, 4,3 MB em `/media/perfil`), 245 "segue", 442 consentimentos,
  146 links de descadastro, 35 gostos, 128 domínios bloqueados.
  **Entrega 3 feita em 2026-11-29:** tela **Usuários** (`/admin/users`, item da barra marcado como pronto): busca por
  @, nome, e-mail ou ID (com 400 ms de espera), ordem (cadastro, último acesso no antigo, nome), filtros com contagem
  (só senha, só Google, senha e Google, não confirmados, suspensos no antigo, equipe), 25 por página; ficha
  `/admin/users/:id` com Conta, Perfil (capa, seguidores, bio, "dados extras" do `legado`), Atividade (comentários e blog)
  e o histórico de bonificações do painel antigo. Sem ações (Parte B). Código em `app/server/admin/usuarios.server.ts`.
  **Entrega 4 feita em 2026-11-29:** migration **019** (`wallets` com os saldos que ficavam em `profiles` + 18 espelhos:
  check-ins, sequência, extratos de XP e Rubis, compras, ativações de Premium, recompensas de nível, baús, giros, volta,
  convites, ganhos de criador; FK de dono em toda coluna `user_id`; `rubi_purchases` sem os códigos PIX/QR antigos) e
  etapa **Economia** (`app/server/importacao/etapas/economia.server.ts`) com conferência por soma de AP Coins, Rubis e
  XP nas carteiras e da soma dos extratos. Tela Usuários: nível e AP Coins na lista, filtro Premium, ordem por AP Coins e
  por nível; ficha com números (Nível, AP Coins, Rubis, Sequência, Premium) e cartão Economia (totais, check-ins,
  compras, últimos lançamentos). Ensaio local com o pacote real: 171 carteiras (6.473.717 AP Coins, 860 Rubis, 2.613.703
  XP), 854 check-ins, 837 + 350 lançamentos, sem saldo negativo, 4 Premium ativos, 6 compras não concluídas; 14 linhas
  de contas que já não existiam ficaram de fora. **Importada na produção pelo dono em 2026-11-29** (somas iguais ao ensaio).
  **Entrega 5 feita em 2026-11-29:** migration **020** (16 espelhos: figurinhas de cada um, álbuns completos, lista de
  desejos, catálogos de molduras, emblemas, conquistas, calendário de eventos e missões, molduras, cores, emblemas de
  nick e emblemas de cada um, conquistas, missões, vencedores do ranking; + `user_equipped`) e etapa **Coleção**
  (`etapas/colecao.server.ts`, imagens por `cosmeticos.server.ts`), com conferência da soma de figurinhas. Ficha do
  usuário ganha Coleção (por álbum), Cosméticos (com "Em uso") e Conquistas e missões. Ensaio local com o pacote real:
  2.235 figurinhas (17.900 no total), 871 conquistas, 2.008 missões, 49 molduras, 18 emblemas, 50 imagens, 13 contas com
  algo equipado (2 usando algo que não tinham). Na produção só 1 figurinha está fora do catálogo (`sakura-haruno-orpos`,
  1 dono). **Importada na produção pelo dono em 2026-11-29** (a figurinha foi pulada: 2.234 figurinhas, 17.899 cópias).
  Copiador: coluna ausente da linha agora fica com o padrão do banco (antes ia `NULL`).
  **Entrega 6 feita em 2026-11-29:** migration **021** (18 espelhos: curtidas de comentários, matérias salvas, tags
  seguidas, reações, salvos e seguidores do blog, animes favoritos/seguindo/votos/resenhas/status, chat com grupos,
  participantes, mensagens, enquetes e fixados, notificações não lidas) e etapa **Social** (`etapas/social.server.ts`),
  que também conta, sem apagar, autores de comentários e do blog que não estão nas contas e mensagens de remetente
  ausente (o remetente não tem FK). Ficha: o cartão Atividade ganha salvos, animes favoritos, resenhas, mensagens e
  notificações não lidas. O ensaio local com o pacote real pegou dois erros antes da produção: tipo de notificação com
  71 caracteres (coluna agora com 100) e duas tags que só diferem em maiúsculas/acentos (`tag_follows.tag` agora com
  comparação exata, `utf8mb4_bin`). Resultado: 338 mensagens em 20 conversas (todas com remetente), 2.817
  notificações, 348 animes favoritos, 228 votos, 166 tags; 72 linhas de contas que já não existiam ficaram de fora.
  **Importada na produção pelo dono em 2026-11-29** (números iguais ao ensaio).
  **Entrega 7 feita em 2026-11-29:** aba **Relatório** em `/admin/importacao` (`app/server/importacao/relatorio.server.ts`):
  por etapa e tabela, do antigo x gravadas x puladas x sem conta x no banco agora, com selo "Conferida"; lê só o banco,
  então continua depois de apagar o pacote (a tela passa a dizer "Pacote apagado"). A etapa Arquivo não existe mais
  (limpeza de 2026-11-29). Limpeza da VPS feita em 2026-12-03.
  Testes no Windows: rodar o Vitest a partir de `C:\` maiúsculo (com `c:\` minúsculo ele falha com "reading 'config'").
- **Depois (Parte B do mesmo plano), quando todos os menus e telas estiverem 100%:** ações na tela Usuários, login de todos,
  e-mails, perfil, abertura, cadastro novo + Segurança, Google.

- **Painel no celular sem rolagem lateral: feito em 2026-11-28.** Medido com navegador automático a 390 e 360 px em todas as telas prontas
  (Painel, Métricas, Posts, editor, prévia, as 9 abas de Notícias IA), com banco local cheio de textos longos. Causas: texto sem espaço
  (URL, termo, nome de modelo) empurrava a página (Notícias IA › Visão geral e Tópicos) e campos com 14 px faziam o iPhone dar zoom.
  Correção na casca (`AdminShell`): `overflow-wrap:anywhere` no conteúdo e campos com 16 px no celular; telas novas já herdam.

0. **URGENTE: [plano-virada-parcial.md](plano-virada-parcial.md)**, na ordem do cronograma:
   - dia 1 (15/11): **feito** (backup, imagens, páginas das contas, redirects, arquivos públicos, conferência);
   - dia 2 (16/11): **feito pelo Claude:** exportação completa com mídia para o `novo.` (966 matérias, 36 imagens novas, 1 falha de
     envio), conferência de endereços (1.898, zero falhas), conferência visual em 375 e 1440 px (home, matéria, figurinhas, login,
     contato, tema claro e escuro) sem problema, procedimento do domínio registrado em [deploy-hostinger.md](deploy-hostinger.md)
     e textos dos avisos em [avisos-virada.md](avisos-virada.md). **Feito depois:** alias testado e virada decidida (abaixo).
     UptimeRobot adiado e aviso nas redes dispensado pelo dono em 2026-11-17;
   - dia 3 (17/11): **virada feita às 00h30** (o dono preferiu adiantar, sem tráfego): exportação final (970 matérias), alias
     `animeprofile.com.br` no app do `novo.` (`hosting_websites_add-domain`, tipo `parked`; a Hostinger reescreveu o `@` na hora
     para ALIAS `animeprofile.com.br.cdn.hstgr.net`), `www` virou CNAME para o domínio principal (301 para ele), `VITE_SITE_URL` e
     `SITE_NOINDEX` trocados pelo dono. Conferência pós-virada ok: robots liberado, canonical, sitemaps e RSS no domínio novo,
     `/sw.js`, `/ads.txt`, `/manifest.webmanifest` e `/api/health` 200, zero falhas nos 1.898 endereços. Robô em `publicar`,
     teto 6 (publica a partir das 8h de Brasília). Depois, o dono trocou o domínio do site no hPanel ("Alterar domínio": o site
     passou a se chamar `animeprofile.com.br`; o `novo.` deixou de existir) e foi preciso refazer o deploy para o app ler o `.env`.
     Cron da Hostinger recriado (o comando tinha `url` em vez de `curl`; corrigido e rodando); sitemap enviado ao Search Console.
     Menus Feed, Blog, Missões, Ranking, Figurinhas e Quarto Otaku só para logados (`auth` em `app/lib/nav.ts`; escondidos por CSS, sem `LOGGED_IN`).
     **Logs do dia (22h, 17/11):** cron rodando, `/api/health` ok, 15 páginas sem 5xx, robô com as 6 matérias do teto (8h às 13h,
     0 falhas, 13 chamadas ao Gemini sem erro; 398 a 730 palavras, parágrafos curtos, fonte no fim, canonical e RSS certos).
     Teto do robô subido para 10 às 22h25 (vale a partir das 8h de 18/11). **Dump final dispensado (2026-11-26):** as contas usam o dump de 15/11; a exportação final de 17/11 já tinha tudo (conferido em 26/11);

   Tudo o que não estiver nesse plano espera.
1. Conferir no navegador `/quiz`, `/blog`, `/figurinhas`, a home e a ficha de um anime com álbum (exportação feita em 2026-11-15).
2. Barras laterais: **feitas** (ver tabela de status). Respostas do dono em 2026-11-17: sem placeholder "Em breve", lateral da Central em
   todas as páginas da lista e Guia do anime dentro do cartão do anime, na lateral (tudo como recomendado e já implementado).
2a. **Otaku TV:** feita (ver tabela de status). `VideoObject` na matéria com vídeo **feito em 2026-11-28** (dentro do `NewsArticle`/`Article`, campo `video`:
    vídeo do topo ou o primeiro do texto, `uploadDate` = publicação, miniatura `hqdefault`); conferir no Teste de pesquisa aprimorada do Google depois do deploy. Falta a conferência do dono;
    a aba de músicas depende do AnimeThemes (estava com 503 em 2026-11-17, o aviso "Tentar de novo" aparece).
3. Depois: contas/login (por último, decisão do dono), economia, chat, quarto otaku, painel admin, robôs.
   - **Agenda semanal de animes:** feita em 2026-11-19 (tarefa `agenda-semanal`, segunda às 9h de Brasília, a partir de `anime_catalog`).
     A capa gira a cada semana entre os banners dos 8 mais populares e nunca repete a da semana anterior (`source_url` guarda o banner
     de origem). Código em `app/lib/agenda.ts` e `app/server/agenda/agenda.server.ts`; a primeira automática sai em 2026-11-23.
3a. **Painel de visitas** ([plano-painel-visitas.md](plano-painel-visitas.md)): **concluído em 2026-11-29** (passos 1 a 15; país ficou como idioma,
    porque a VPS não tem CDN). Próximo: o passo 16, os irmãos (criasite → vibecoin → respawnou), seguindo `app/visitas/README.md`, depois
    de 3 a 7 dias estável. Importar do backup os totais por dia do site antigo (pergunta 2) fica num passo extra.
3b. **`/login` do administrador:** feito em 2026-11-19 (fase 1 do [plano-contas-login.md](plano-contas-login.md)). Só o admin entra, com **e-mail ou usuário** (usuário padrão `animeprofile`, opcional `ADMIN_USERNAME`;
    variáveis `ADMIN_*` do hPanel), sem cadastro; menu do usuário com "Administração"; `/admin/login` leva a `/login`; marcador `ap_logado` e
    `GET /api/eu` mantêm o cache da CDN. Falta conferir em produção com o dono logado.
3b2. **Menus de logado ([plano-menus-logado.md](plano-menus-logado.md)): feitos em 2026-11-19, nas 4 entregas** (menu lateral com grupo Equipe e itens só
    de logado; Check-in, Mensagens e sino no topo; menu do usuário no formato do antigo; barra lateral do `/admin` com os 27 itens do antigo, grupos
    iguais). Sem selo "em breve" (decisão do dono): os destinos que não existem levam à página "volta em breve" das contas (site) ou "Esta tela
    ainda está sendo construída" (painel, rota coringa `admin/*`). O marcador `ap_logado` agora leva os papéis (`ap_logado=admin`).
    **Falta:** o dono conferir em produção logado.
3b3. **Telas do painel, na ordem do dono (2026-11-19).** Primeiro o que o recebimento de usuários exige, depois o resto. Para cada tela, olhar antes
    como era no `animeprofile-old` (`src/routes/admin*.tsx`). Ordem: Painel (feito: Visitas) · Métricas · Posts · Notícias IA · Artigos com IA ·
    Quizzes · ~~Títulos no Google~~ (retirado pelo dono em 2026-12-01) · Quarto otaku (entrega 1 feita em 2026-12-01) · Redes sociais ·
    Blog dos usuários · Categorias e tags · Mídias · Denúncias · Bug reports · Eventos · Usuários · Segurança · Molduras · Emblemas · Figurinhas ·
    Níveis · Custos · Receita · Sistemas (provavelmente não precisa mais) · Agendamentos (talvez não) · E-mails.
    Código da barra em `app/lib/admin-nav.ts` (campo `pronto` marca as telas feitas).
    **Quarto otaku: plano revisto em 2026-12-01 ([plano-quarto-otaku.md](plano-quarto-otaku.md))** com a visão nova do dono (tema
    otaku, nada quadradão, avatar central, base para "metaverso"): entrega 1 (motor com traço de anime, migration 023, catálogo único,
    montador, kit de 24 móveis otaku), entrega 2 (avatar chibi com 10 slots, animações e provador, kit de 30 roupas) e entrega 3
    (quarto de teste com o boneco andando, sentando e deitando). O dono respondeu "seguir com as recomendadas" (formas por código, desenho
    animado, chibi). **Entrega 1 feita em 2026-12-01** (passos 1 a 17): three + @react-three/fiber (sem drei: OrbitControls e RoundedBox vêm de
    `three/examples`); migration 023 (`world_items`, `places`, `place_pieces`, `avatars`); `app/lib/mundo/` (formato com zod, grade, categorias,
    kit de 24 móveis, testes em `tests/mundo*.test.ts`); motor em `app/components/mundo/3d/` (formas arredondadas, desenhos extrudados, toon de 3 tons,
    contorno por casca, partes fundidas por acabamento); catálogo `/admin/quarto` (abas, status, busca, categoria e coleção, importar kit, duplicar,
    esconder/pôr à venda, apagar rascunho; miniaturas tiradas no navegador e salvas em `/media/mundo`); montador `/admin/quarto/novo` e `/:id`
    (partes, propriedades, perfil girado, variantes, pontos de interação, imagem de pôster, Ctrl+S, aviso de sair sem salvar). O three só baixa nas
    telas do quarto (~950 KB sem compressão).
    **Entrega 2 feita em 2026-12-01** (passos 18 a 24): boneco chibi de 1,10 m com 12 ossos (`app/lib/mundo/avatar.ts`: pivôs, corpo base,
    visual "look" com zod, `vestir` com a regra inteiro × cima/baixo, `conferirLook`, `sortearLook`); `3d/Avatar.tsx` funde corpo + roupas por osso e
    desenha o rosto num canvas (6 olhos, 4 sobrancelhas, 5 bocas, bochecha; piscar e olhos fechados ao deitar, `3d/rosto.ts`); animações por código
    (`app/lib/mundo/animacoes.ts`: parado, andar, sentar, deitar, acenar, transição de 200 ms); o palco com boneco para a GPU com a aba oculta ou fora
    da tela. Kit de 30 roupas (`kit-vestiveis.ts`, 7 do kit inicial grátis) importado pela aba Roupas, com miniatura vestida no manequim. Montador aceita
    roupas (slot, "esconde do corpo", cores livres, osso de cada parte, manequim com Parado/Andar/Sentar). Provador `/admin/quarto/avatar` (pedestal
    girando, Corpo/Rosto, 5 animações, aba Base e 10 slots, variantes e cores livres, Sortear, Tirar tudo, `?item=`, versão contra outra aba;
    `app/server/mundo/avatares.server.ts`).
    **Entrega 3 feita em 2026-12-01** (passos 25 a 31): `app/lib/mundo/lugar.ts` (layout com zod, posição das peças no mundo, ponto de
    sentar/deitar no mundo, `conferirLayout`) e `caminho.ts` (A* em 8 direções sem cortar quina, `chegarPerto`); `app/server/mundo/lugares.server.ts`
    (quarto de teste criado na primeira visita; salvar valida cada peça com `cabe`, confere `version` e roda em transação; item escondido só fica se
    já estava). 3D: `Lugar.tsx` (chão de tábuas na cor escolhida, duas paredes com rodapé), `Pecas.tsx` (uma `InstancedMesh` por item/variante,
    clique pela instância), `Quarto3D.tsx` (Decorar: fantasma com células verde/vermelho, colocar, arrastar, girar; Passear: anda desviando,
    senta e deita pelos pontos dos móveis, acena, câmera segue o boneco). Tela `/admin/quarto/teste`: modos, gaveta do catálogo, barra da peça
    (variante, girar, tirar, abrir no montador), cores do chão e das paredes, tamanho 8/10/12, dia/tarde/noite, desfazer/refazer (50),
    Esvaziar, teclas Q/E/+/−/0/T/F, R, Delete, setas, Esc, `?item=`, versão contra outra aba e aviso ao sair sem salvar.
    **Posts (`/admin/posts`): feito em 2026-11-19** (passos 9 a 15 do plano): lista paginada com abas, filtros e exclusão de rascunhos; **editor completo**
    (`/admin/posts/novo` e `/admin/posts/:id`: Tiptap com título, H2/H3, negrito, itálico, sublinhado, link, listas, citação, imagem com legenda, YouTube, spoiler e "Ver HTML";
    capa e imagens enviadas para `/media/painel`; categorias e tags; palavra-chave e 4 checagens de SEO; checklist "Para publicar"; marcações ✍️; salvar rascunho, publicar,
    agendar (tarefa `publicar-agendados` a cada 5 min), despublicar; endereço travado depois de publicado; 20 versões com ver/restaurar; aviso de conflito; cópia local; Ctrl+S; prévia em `/admin/posts/:id/previa`).
    Migration 015 no ar. O Tiptap só entra no chunk do editor. **Falta o dono conferir** logado (enviar imagem, publicar de verdade) e dizer com qual autor assinar (pergunta 2 do plano; hoje "Sem assinatura").
    **Ajustes pedidos depois (2026-11-19):** (1) imagem, vídeo e card selecionados no editor ganham borda (`.ProseMirror-selectednode`); (2) **card de anime**: botão "Anime" no editor
    (busca no banco e, se achar pouco, no AniList), guardado como `<div data-anime-card="ID">` e trocado no site pelo card completo (`app/server/anime/card-html.server.ts`); o
    mesmo card aparece no fim de toda matéria com `anilist_id` (a não ser que o texto já tenha o card desse anime); (3) "Assinado por" lista só autores de IA e quem já escreveu
    matérias (hoje não há papéis importados; na fase das contas passa a ser por papel admin/autor); (4) a capa agora aparece sempre como imagem no topo do texto (só não repete se o
    texto já começa com ela); (5) topo de quem está logado ganha sequência, AP Coins, Rubis e barra de nível no computador (valores iniciais 0 em `app/server/economia-topo.server.ts`
    até a economia ser refeita); no celular ficam só Check-in, Mensagens e Notificações; a faixa da equipe passou a aparecer só a partir de 1500 px.
    **Mais ajustes (2026-11-19, noite):** o link "Sobre o anime: ..." das matérias importadas do antigo agora vira o card completo (a limpeza da importação tinha apagado o `data-anime-card`; o
    card reconhece também a forma `class="anime-card-embed"` com o link `anime-card-fallback`); anime sem ficha no banco é buscado no AniList; notícia sem `anilist_id` ganha o card do
    anime cujo título é IGUAL à palavra-chave ou a uma tag (só igualdade, sem palpite). Topo do visitante no computador: botão de tema, atalho "Calendário" (≥1280 px) e até 3 assuntos em alta
    (1 a partir de 1400 px, 2 a partir de 1700, 3 a partir de 1900), com dado real de `/api/agora`.
    **Editor de Posts, ajustes do dono (2026-11-29):** a lateral rola sozinha no computador (entre o topo e a barra de ações); **biblioteca de
    mídias** (`/admin/posts/midias`, `app/server/admin/midias.server.ts`, diálogo `BibliotecaMidias`) com as imagens já usadas nas notícias e
    artigos (capa e texto), busca pelo título da matéria e "Carregar mais": serve para trocar a capa ("Da biblioteca", além de enviar arquivo) e
    para inserir imagem no texto (botão de galeria na barra); imagem selecionada ganha **alinhamento** (esquerda, centralizada, largura toda),
    gravado em `<figure data-align>` e respeitado na matéria pública. A barra de ferramentas do texto quebra em mais linhas em vez de rolar de lado
    (as últimas ferramentas ficavam inacessíveis). **Falta o dono conferir** no navegador.
    **Quizzes (`/admin/quizzes`): feita em 2026-11-29** (passos 24 a 28 do plano, sem migration): lista com abas e partidas, "falta N para publicar",
    apagar só rascunho; editor (`/admin/quizzes/novo` e `/:id`) com dados, capa, anime, resultados (faixa de acertos no conhecimento), perguntas e opções
    (certa ou resultado), imagens por envio ou biblioteca, ↑ ↓, "Para publicar" ao vivo (`app/lib/quiz-regras.ts`), endereço e tipo travados depois de
    publicado, resultado com partidas não sai; **Testar** (`/:id/testar`) com o jogador público e sem contar partida; **Pedir quiz à IA** (personalidade ou
    conhecimento, anime do AniList, observações) na fila `ai_requests.kind = 'quiz'`, montado pela tarefa `pedidos-ia` (até 1 por rodada) como rascunho;
    **Ideias de quizzes para hoje** como no antigo (`app/lib/quiz-ideias.ts`): animes mais vistos no site, nas notícias, da temporada, em alta e clássicos, com o
    tipo que mais rende, temas da época e gerais, uma recomendada, "Outras ideias" e pedido com um clique.
    Código em `app/server/admin/quizzes.server.ts` e `app/server/robot/quizzes/`. **Falta o dono conferir** (pedir um quiz, testar e publicar).
    **Artigos com IA (`/admin/artigos-ia`): feita em 2026-11-29** (passos 20 a 23 do plano, migration 022 `ai_requests`): pedido por tipo (14 tipos do antigo, sem o quiz),
    busca de anime no catálogo, observações e "Conheço o tema" (marcações ✍️, assina com o autor do dono) ou modo comunidade (sem marcações, autor de IA); ideias de hoje
    (mais vistos da semana no contador de visitas + populares da temporada, sem anime pedido em 30 dias; "Outras" troca o lote); fila com Na fila, Escrevendo, Rascunho pronto
    (Revisar abre o editor de Posts), Falhou, Cancelado e Travado; Gerar agora (no quadro Pedidos), Cancelar, Tentar de novo, Recriar (rascunho pronto ainda não publicado: apaga o rascunho e volta à fila, com "o que mudar desta vez" opcional nas observações) e Apagar (apaga o rascunho junto). A tarefa `pedidos-ia` (minuto 50)
    escreve até 2 por rodada com AniList + Gemini (cada seção ganha uma imagem já usada nas matérias publicadas do mesmo anime; ideias e formulário mostram o tipo e a categoria; as ideias, em grade abaixo do Novo pedido, mostram um título sugerido que vai para as observações), até 3 versões por texto (checagens de tamanho, seções, marcações, nomes traduzidos e SEO), e só usa o Gemini com 10+
    chamadas de sobra no dia (as notícias têm prioridade). Código em `app/server/robot/artigos/` e `app/lib/artigos-ia.ts`. **Falta o dono conferir** (pedir um artigo
    de verdade e revisar o rascunho).
    **Notícias IA (`/admin/ai-news`): feita em 2026-11-19** (passos 16 a 19 do plano): submenu com 9 abas (Visão geral com modo, "Ensaio agora" e "Rodada agora", hoje x/teto, horários, Gemini 24 h,
    motivos de descarte e últimas rodadas; Aprovação dos rascunhos do robô; Candidatos por status com prévia e ensaio de endereço; Histórico; Fontes com "Testar"; Tópicos e bloqueios; Horários e limites;
    Autores IA; Configurações com modelo, imagens, limites e guia editorial). Código em `app/server/robot/painel.server.ts` (o `/api/robo/*` passou a usar `statusRobo` e `previewHtml` de lá, sem mudar o
    comportamento). O painel nunca expõe o `CRON_TOKEN` nem valores de variáveis de ambiente. Fora desta entrega (como no plano): Desempenho, Tendências e Títulos alternativos. Falta o dono conferir logado
    (trocar o modo, "Ensaio agora" e ver a rodada aparecer).
    **AdSense (2026-11-22, [adsense.md](adsense.md)):** ligado no padrão do respawnou, com o ID do editor já aprovado (`/ads.txt` já estava certo): Modo de Consentimento v2 (negado por padrão), banner de cookies com
    "Preferências de cookies" no rodapé, espaços de anúncio (meio do texto, fim da matéria, barra lateral, multiplex e listas) e textos legais de cookies conferidos. Falta o dono conferir no painel do AdSense
    (site "Pronto" e a mensagem "Regulamentos europeus") e ver os anúncios aparecerem.
    **Métricas (`/admin/retention`): feita em 2026-11-19** (migration 014 `metrics_snapshots` + `metrics_decisions` (esta ficou sem uso: o dono dispensou "Decisões" e o botão de gravar retrato manual, 2026-11-19), tarefa `metricas-semanal` segunda 9h30,
    `app/server/admin/metricas.server.ts`, kit `app/components/admin/ui.tsx` e tokens ok/warn/info). Mostra só audiência e conteúdo com dado real; o funil das contas
    é um bloco "começa quando o cadastro abrir". Falta o dono conferir logado. A Etapa 0 do plano está feita (segurança dos loaders, kit visual); o
    Painel completo (tela 1) e `/admin/visitas` ainda não.
    **Plano pronto em [plano-telas-painel.md](plano-telas-painel.md) (2026-11-19).** Ordem de execução: **etapa 0 primeiro** (passo 1:
    os loaders filhos do `/admin` não conferem a sessão e `/admin.data` sai sem `no-store`; passo 2: kit visual) → Painel (Visitas vai para
    `/admin/visitas`) → Métricas (migration 014) → Posts (015, editor Tiptap) → Notícias IA → Artigos com IA (016) → Quizzes. Depois:
    Agendamentos → Categorias e tags → Mídias; Usuários, Segurança e E-mails na fase 2; economia na fase D. Recomendado tirar da barra
    Eventos, Sistemas e Títulos no Google (pergunta 8 do plano; WhatsApp já saiu por decisão do dono).
3b4. **Topo (navbar) mais rico ([plano-navbar.md](plano-navbar.md)), **FEITO em 2026-11-19, as 3 entregas, com as recomendadas aprovadas pelo dono** (falta o dono conferir no navegador, e o "Instalar app" só aparece onde o navegador oferece). Plano: (1) `/api/sugestoes` e
    `/api/agora` com cache da CDN + busca com sugestões, atalho `/`/Ctrl+K e diálogo no celular; (2) botão "Agora" (última hora, no ar
    hoje, em alta) + registrar o `sw.js` e arrumar o manifesto + "Instalar app"; (3) pílulas da equipe (robô e visitas de hoje, via
    `/api/eu`) e conferência de larguras. Celular (375 px) sem botão novo no topo.
3c. **Contas de todos e Google (fases 2 e 3 do mesmo plano): não agora** (decisão do dono em 2026-11-19). Quando voltar: importação dos
    171 usuários do dump de 15/11 (64 com senha, 114 identidades do Google) com todos os dados, login para todos, SMTP, Turnstile, Google OAuth.
4. Chaves externas (Google OAuth, Mercado Pago, Gemini, Turnstile, Firebase, Klipy) e a virada do domínio:
   [deploy-hostinger.md](deploy-hostinger.md).
5. **Mídia kit e página "Anuncie":** substituído pelo [plano-anuncie.md](plano-anuncie.md) (2026-12-14), que reaproveita o módulo do
   respawnou (piloto); ver o 1º item desta lista.
6. **Depois da VPS ([plano-vps.md](plano-vps.md), passo 19):** 24 h ✅ conferidas em 2026-11-27 (8 matérias em 24 h com imagem em
   `/media/robo`, `publicar-agendados` e `limpeza` ok, backup das 06:30 UTC com o banco, visitas contando). Na 1ª segunda (30/11), `agenda-semanal` e
   `metricas-semanal`; ✅ 7 dias feitos em 2026-12-03: TTL 3600, domínio temporário removido, dump e `.env` de `/root/migracao` apagados.
   Depois, a tela Artigos com IA (migration 016, colada no chat).
7. **Google Analytics:** no ar desde 2026-11-26 ([app/analytics/README.md](../app/analytics/README.md)). Conferir no DebugView
   (`?ga_debug=1`) 1 page_view por página, a busca (`view_search_results`; se não vier, passo 12b do plano), `quiz_complete` e
   `select_content`. Depois, levar o módulo para respawnou → vibecoin → criasite (seção final de [plano-google-analytics.md](plano-google-analytics.md)).

## Pendências suas

- **Paridade, fatia 10 (2026-12-24):** olhar `/salvos`, `/notificacoes` e o seu perfil no computador e no celular e responder "ok" ou o que ajustar.
- **Instagram e vídeos (2026-12-19), na ordem** ([passo a passo](redes-e-videos.md#como-ligar-dono)):
  1. ✅ Chaves no Coolify (2026-12-20).
  2. ✅ Conectado em 2026-12-20 (token do login do Instagram, renova sozinho; vence em 2027-02-18 se não renovar). Era: deixar @animeprofilebr como conta profissional, gerar o token na Meta e colar em `/admin/instagram`. Usar o app que o dono já tem
     na Meta, **"Anime Profile Auto Publisher"** (o site aceita token do login do Instagram, `IG…`, ou do Facebook, `EAA…`).
  3. ✅ `animeprofile.com.br/links` no link da bio (2026-12-24).
  4. ✅ Modo de teste e 1º post conferidos pelo dono; os posts automáticos já saem (visto em 2026-12-24).
  5. Em `/admin/videos`, escolher a voz e aprovar o primeiro vídeo vertical (editor da matéria → "Fazer vídeo desta matéria"); em "YouTube", o
     primeiro horizontal. Para ter trailer, baixar no computador e enviar pelo painel.
- **Criar publicação (2026-12-18):** dar o papel a quem escreve (`/admin/users` → a pessoa → Acesso → "Tornar autor") e conferir
  `/publicacoes` com a sua conta. (Publicar direto, sem aprovação: ✅ decidido pelo dono em 2026-12-18.)
- **Favoritar e seguir animes:** ✅ conferido e aprovado pelo dono em 2026-12-17. Se ainda não estiver, abrir **Para todos** em `/admin/sistemas` (os 11 que já seguiam animes no site antigo voltam a receber aviso no sino).
- **Rubis em AP:** ✅ conferido e aprovado pelo dono em 2026-12-17. Opcional: ajustar as taxas em `/admin` → Custos → "Rubis em AP". Decidir se Termos, Privacidade e Sobre deixam de citar Rubis enquanto o Premium está desligado.
- **Ranking:** ✅ conferido e aprovado pelo dono em 2026-12-17 ("Para mim"). Se ainda não estiver, ligar **Para todos** em `/admin/sistemas`. Opcional: responder as 4 perguntas do fim do [plano](plano-ranking.md).
- **Cadastro de contas novas ([plano-cadastro.md](plano-cadastro.md), 2026-12-17):**
  - Se quiser, responder as 9 perguntas do fim do plano. As principais: confirmar o e-mail antes de entrar (recomendado: sim); idade
    por caixa de declaração (recomendado) ou data de nascimento; nenhum AP de boas-vindas (recomendado); indicação guardada sem prêmio
    (recomendado); teto de 100 contas por dia. Sem resposta, valem as recomendadas.
  - Conferir no painel do Zoho o limite diário de envio do seu plano (cada cadastro manda 1 e-mail).
  - Opcional, antes do "Para todos": criar as chaves do Turnstile na Cloudflare (grátis, domínio `animeprofile.com.br`) e pôr
    `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET` no Coolify.
  - ✅ Teste e abertura concluídos (dono confirmou em 2026-12-17). Olhar `/admin/seguranca` e `/admin/emails` por 48 h.
  - Google: quando quiser o "Entrar com Google" de volta, criar o cliente OAuth no Google Cloud (plano próprio, depois).

- **Destaques pagos (no ar, todos desligados), teste de R$ 1:**
  1. Em `/admin/patrocinado`, quadro de preços, ligar "Oferecer" só no **Destaque do dia**.
  2. Criar um pedido com o seu e-mail, enviar pelo link com capa de 1200 px ou mais, marcando o Destaque do dia 24 h.
  3. Aprovar com valor combinado R$ 1,00 e pagar por Pix.
  4. Conferir a home no computador e no celular.
  5. No painel, Cancelar o destaque e ver a home voltar ao normal em até 1 minuto. Testar também Despublicar e Republicar.
  6. Deu certo: ligar "Oferecer" nos outros destaques que quiser vender.
- **Editor do cliente da matéria patrocinada:** abra o link de um pedido de teste (`/admin/patrocinado`) e experimente o editor no computador e no celular.
- **Anuncie (plano de 2026-12-14, [plano-anuncie.md](plano-anuncie.md)):**
  - No ar: quem escrever querendo anunciar pode receber `https://animeprofile.com.br/anuncie` (modelos prontos em `/admin/patrocinado`).
  - Ao criar pedido, a caixa "Não mandar e-mail" já vem marcada (2026-12-17): para o teste abaixo, desmarque.
  - Testar o painel: em `/admin/patrocinado`, criar um pedido com o seu e-mail, conferir se o e-mail chega, enviar pelo link com 2 imagens, pedir ajuste, reenviar e recusar um segundo pedido. **Aprovar** já funciona (Mercado Pago configurado); não crie pedido de cliente de verdade antes disso.
  - Se quiser, responder as 9 perguntas do fim do plano (preços R$ 19,90/39,90, categoria "Publicidade" pública, comentários fechados etc.); sem resposta, valem as recomendadas.
  - `/anuncie/pedir` (pedido pelo próprio site) está no ar, atrás do interruptor **Anuncie** (hoje em "Só você": ligue "Para todos" em `/admin/sistemas` para abrir). A chave para desligar só o pedido fica em `/admin/patrocinado`, quadro "Pedidos pelo site".
  - Mídia kit: nasce desligado. Em `/admin/patrocinado`, quadro "Mídia kit", informar os seguidores do Instagram e as páginas no Google, clicar em "Ver antes de ligar" e ligar quando os números forem do seu agrado.
  - **Pagamento conferido pelo dono em 2026-12-16:** reconhecido, e a matéria foi ao ar sozinha.
- **Painel Receita (fatia 5, 2026-12-13):** depois do deploy, abrir `/admin/finances` no computador e no celular e conferir se os números e o gráfico fazem sentido (7, 30, 90 dias e Tudo). No fim da página, "Site antigo": conferir a receita líquida com o que você lembra do painel antigo e abrir o CSV no Excel.
- **Painel Emblemas (fatia 4):** em `/admin/emblemas`, criar um emblema com emoji, dar à sua conta, equipar na `/loja` e ver ao lado do nome. **Painel Molduras (fatias 1 a 3, 2026-12-13; testar também o "N têm" → dar a moldura à sua conta e tirar):** depois do deploy, abrir `/admin/molduras` no computador e no celular, criar uma moldura de teste com um PNG, mexer no encaixe, apagar, e dizer se o desenho serve de base para Emblemas. Responder, se quiser, as 6 perguntas do fim do [plano](plano-painel-molduras-emblemas-receita.md).
- **E-mail de reabertura (fatia 11):** envio começado pelo dono em 2026-12-13. Acompanhar em `/admin/emails` (enviados, na fila, falhas) e em `/admin/seguranca` nas próximas 48 h.
- **Vitrine no perfil (2026-12-13):** depois do deploy, abrir o seu `/u/<@>` no computador e no celular e conferir "Figurinhas em destaque" em "Visão geral" (não foi conferido no navegador).
- **Amizades e retorno, o que só você faz (2026-12-12):**
  - Já conferido na VPS em 2026-12-12: migrations 053 a 059 aplicadas, `SMTP_*` e `MAIL_FROM` definidas (Zoho), os dois sistemas em "Para mim".
  - O dono testou e aprovou em 2026-12-12 (telas, Privacidade e valores).
  - ✅ Lançado (dono confirmou em 2026-12-13): "Quarto Otaku" e "Seguir e amigos" abertos para todos em `/admin/sistemas`. Opcional: marcar mais móveis como "Só na vitrine da semana" (há 1).
- **Sequência que paga (2026-12-12):** conferir em `/admin/configuracoes`, grupo "Quarto e amigos", os valores (ajustar se quiser). A tarefa `lacos-risco` (19h) só avisa quem tem o sistema quarto aberto; o quarto já está aberto para todos (2026-12-13).
- **Quarto: amizades e motivos para voltar ([plano-quarto-amizades-retorno.md](plano-quarto-amizades-retorno.md), 2026-12-12):** se quiser, responder as 6 perguntas do fim do plano. As principais:
  - "amigos" = os dois se seguem;
  - o laço para em Colegas sem amizade;
  - os valores (marcos 5/15/25/50 AP, baú de 15 AP, teto de 150 AP/semana);
  - e-mail de retorno só com opt-in.

  Sem resposta, valem as recomendadas. Na fatia 7: marcar pelo menos 8 móveis como "Só na vitrine da semana" em `/admin/quarto`.
- **Quarto: loja e laços (2026-12-11):** em `/quarto/decorar`, abrir a gaveta, aba **Loja**: comprar um móvel, colocar, guardar e vender (a venda devolve metade). Com o quarto aberto para todos, os laços ("Seus laços" em `/quarto`) e as missões do quarto já contam. Se quiser outros preços ou outros itens grátis, ajuste em `/admin/quarto` (preço e "kit inicial" de cada móvel).
- **Quarto: roupas mais estreitas nas pernas (2026-12-11):** a calça, o short, a yukata, o traje de piloto, o tênis, a bota e a geta passavam da lateral do tronco. O desenho foi corrigido no código. Para chegar ao site, abra `/admin/quarto`, aba **Roupas**, e clique em **"Atualizar kit"**, que troca esses 7 itens sem perder ids, variantes e preços. Depois, "Tirar miniaturas" refaz as fotos deles.
- **Quarto Otaku social ([plano-quarto-otaku-social.md](plano-quarto-otaku-social.md), 2026-12-11):** aprovado e aberto para todos (2026-12-13). Se quiser, responda as 4 perguntas do fim do plano: as 8 interações (kamehameha? cafuné?), AP/XP para quem envia ou para quem recebe, se o visitante pode mover o boneco do dono e o mural de recados. Sem resposta, valem as recomendadas.
- **Missões ([plano-missoes.md](plano-missoes.md), 2026-12-10):** se quiser, responder as 9 perguntas do fim do plano. As principais:
  - resgate manual, com o que não for resgatado até a virada se perdendo;
  - valores de ~150 AP/dia para quem faz tudo, com teto de 150 AP/dia e 400 AP/semana.

  Sem resposta, valem as recomendadas. **Código das fatias 0 a 8 pronto e no ar (2026-12-10).** Falta você:
  1. Conferir `/missoes` e `/admin/missoes` em 390, 1100 e 1440 px (claro e escuro).
  2. Com "Para mim" ligado (já está), logado na sua conta: fazer o check-in; ler 2 matérias (ficar uns 40 s em cada, e voltar à aba); comentar numa matéria;
     curtir/comprar na Loja se quiser; abrir `/missoes` e ver as barras andarem. Quiz, blog, figurinhas e quarto só contam depois de abertos "Para mim".
  3. Tocar em "Resgatar" numa missão e em "Resgatar todas"; conferir o saldo no topo e o extrato; terminar as diárias e pegar o bônus "Dia completo".
  4. Em `/admin/missoes` ver o orçamento (fecha em 150 AP/dia com o bônus) e testar ligar/desligar uma missão.
  5. Decidir quando abrir "Para todos" em `/admin/sistemas` (a página `/missoes` é 404 para o público até lá).

- **Loja de personalização ([plano-loja-personalizacao.md](plano-loja-personalizacao.md), 2026-12-08):** responder, se quiser, as 12 perguntas
  do fim do plano (a mais importante: o que fazer com quem comprou um recurso que for removido de vez; recomendado reembolso integral em AP).
  Sem resposta, valem as recomendadas. Itens em Rubis seguem fora da Loja (decisão de 2026-12-08). A cada fatia: ligar o recurso "Para mim" em
  `/admin/sistemas` → Personalização, testar e decidir se fica, muda ou sai.

- **Loja de perfil ([plano-loja-coins.md](plano-loja-coins.md), 2026-12-08):** responder, se quiser, as 6 perguntas do fim do plano (preços do
  antigo mantidos; itens de Rubis fora por enquanto; desconto Premium mantido; visual dos importados só quando a Loja abrir; "Avatar" = roupas do
  boneco numa fatia depois; comprar já equipa). Sem resposta, valem as recomendadas. Depois da fatia 4, ligar Loja "Para mim" e testar uma compra.
- **Check-in v2 ([plano-checkin-v2.md](plano-checkin-v2.md), 2026-12-08):** dono aprovou as respostas recomendadas (1 a 3 feitas; a 4, meta
  semanal, fica para depois de 2 semanas no ar). Conferir `/check-in` com a própria conta em 390 e 1440 px, escuro e claro, e os estados
  (nova, importada, em risco, resgatado, já resgatado) antes de avisar os 171.
- **Roteiro para abrir os comentários:** 1) `/admin/sistemas` → Comentários → "Para mim"; 2) testar numa matéria com 2 contas liberadas (comentar, responder, curtir, editar, apagar, reportar, sino); 3) quando o login estiver em "Todos", mudar para "Para todos".
- **Comentários das matérias ([plano-comentarios-materias.md](plano-comentarios-materias.md), 2026-12-07):** responder, se quiser, as 6 decisões do fim do
  plano (links só como texto; editar até 15 min; ocultar sozinho com 3 denúncias; moderadores depois; "Para todos" junto com o login em "Todos"; aviso de
  resposta no sino). Sem resposta, valem as recomendadas. **Fatia 6 (sino):** com 2 contas, B responde ao comentário de A → o sino de A ganha 1 aviso que leva ao comentário; várias respostas seguidas não geram mais avisos enquanto o primeiro não for lido. **Fatia 5 (reportar e moderação):** com 2 contas de teste liberadas, reportar um comentário no menu "…" → ele aparece em `/admin/comentarios` (aba Denunciados) e em `/admin/denuncias`; 3 contas diferentes ocultam sozinho; testar "Ocultar", "Reexibir", "Descartar denúncias" e "Apagar".
  Para testar denúncias (fatia 5) é preciso ter 2 contas de teste liberadas.

- **Esqueceu sua senha (2026-12-07, no ar):** testar com uma conta de teste que entrou com o Google: `/login` → "Esqueceu sua senha?" → e-mail → link → criar a senha → entrar. Para sumir o aviso "contas voltam em breve", mudar a chave de abertura em `/admin/users` para "lista" ou "todos". Confirmar que o e-mail do Zoho chega (inclusive no spam).
- **Excluir usuários (2026-12-07, no ar):** conferir em `/admin/users` os filtros "Nunca entraram" e "Nível 1" e testar a exclusão primeiro com uma conta de teste. A exclusão não tem volta.
- **Editar perfil ([plano-editar-perfil.md](plano-editar-perfil.md), 2026-12-07, no ar):** conferir em 390, 1100 e 1440 px (claro e escuro) as telas `/configuracoes` (3 abas) e as margens das outras páginas (home, Salvos, Notificações, Check-in, Meu blog); escrever um Sobre mim com a barra e ver no `/u/<@>`; **testar a exclusão com uma conta de teste** (pedir, entrar de novo e cancelar). Nunca pedir a exclusão da sua conta principal. Confirmar que o e-mail do Zoho está enviando (troca de e-mail e exclusão dependem dele).
  1, quais ideias da aba Perfil entram; 2, a home também no contêiner padrão; 6, como fica a exclusão da conta). Sem resposta, valem as recomendadas.
  Depois da fatia 1, conferir as margens em 390, 1100 e 1440 px; depois da 2, a tela nova.

- **Sistemas com dois interruptores ([plano-sistemas-interruptores.md](plano-sistemas-interruptores.md), 2026-12-07):** conferir no navegador e, se
  quiser, mudar alguma das 6 respostas (aplicadas as recomendadas: Blog segue para todos; Check-in ligado até o login "Todos"; sistema fechado dá 404 + noindex;
  Editar perfil/Notificações fora do catálogo; sem prévia na home; dependências só avisam). Sem resposta, valem as recomendadas. Depois
  da fatia 3, conferir `/admin/sistemas` em 1440 e 390 px; depois da 4, ligar "Para mim" num sistema e ver o selo "Prévia" no menu.

- **Visual do site antigo ([plano-paridade-lovable.md](plano-paridade-lovable.md), 2026-12-06):** nada a decidir (você delegou: "o mais
  parecido possível"; o `/admin` acompanha). Depois de cada fatia no ar, olhar os endereços que o Claude mandar em 1440 e 390 px, no escuro,
  e responder "ok" ou o que ajustar. Só discorde se quiser: o vermelho dos botões e o ouro no claro ficaram um tom diferente do antigo para
  passar no contraste AA, e quem já escolheu tema claro continua no claro.

- **Meu perfil ([plano-meu-perfil.md](plano-meu-perfil.md), 2026-12-06):** as 5 recomendadas foram aprovadas (Seguir fica para o Social). Conferir seu perfil em 390, 1100 e 1440 px (claro e escuro) e com "Ver como visitante".

- **Design dos menus ([plano-design-menus.md](plano-design-menus.md), 2026-12-06):** conferir no navegador (claro e escuro; 1440, 1100 e 390 px) painel e site; as 3 perguntas do plano ficaram com as respostas recomendadas
  (ordem nova do menu do usuário; continuar sem selo "em breve"; quais contadores no painel). Sem resposta, valem as recomendadas. Depois de
  cada fatia no ar, olhar o painel e o site no computador e no celular.

- **Economia, etapa 2 ([plano-economia-etapa2.md](plano-economia-etapa2.md), 2026-12-06):** responder, se quiser, as 6 perguntas do fim
  do plano (acabar com a sequência de visita; virada ao meio-dia; usar os valores reais do dump; pacotes com Rubis já; manter as estrelas;
  `/notificacoes` como lista). Sem resposta, valem as recomendadas. Depois das fatias 2 e 6, conferir no celular o check-in e a abertura de
  pacote com a sua conta; depois da fatia 8, revisar os valores em Custos.

- **Abertura aos cadastrados ([plano-fechar-menus-e-abrir-usuarios.md](plano-fechar-menus-e-abrir-usuarios.md), 2026-12-06):**
  depois do marco (fatias 1 a 5 no ar): em `/admin/users` abrir a sua conta → "Liberar" → entrar (senha antiga ou "Enviar link de
  criar senha") e pôr a chave no topo de `/admin/users` em "Só a lista"; testar perfil, editar perfil, figurinhas e quarto. Opcional: criar as chaves
  do Turnstile (Cloudflare) no Coolify; conferir o limite diário de envio do Zoho; aprovar o texto do aviso por e-mail (fatia 11).
  Responder, se quiser, as 6 perguntas do fim do plano (sem resposta, valem as recomendadas).

- **Imagens quebradas no blog (conferido em 05/12, 13 posts):** no tamago sando (_Blenzing_) uma imagem de peteandgerrys.com dá 404 e em
  outra foi colado o link da página do post de onigiri; no Geek Adventurers (j4p0n) um link do Instagram expirou (403). Trocar ou apagar
  pelo painel (Usuários → a conta → Blog).
- ✅ "Atualizar kit" em `/admin/quarto` e Artigos com IA no celular: feitos/conferidos pelo dono em 05/12.
- **Conferir no celular:** os editores de post, quiz e quarto no painel (barra de baixo com "Mais"), os filtros em `/admin/posts`, `/animes/calendario`, "No ar hoje" em `/animes`, "Leia também" numa matéria, destaque em `/noticias` e busca em `/figurinhas`.

- (resolvido em 2026-12-05) **Navegação no celular:** o dono aprovou os menus como estão por enquanto, sem nada a desfazer.

- (resolvido em 2026-12-03) O disco da VPS encheu e travou 2 deploys; o dono liberou, o redeploy passou e a migration 027 foi aplicada. Se voltar a falhar com "no space left on device": Coolify → Servers → localhost → Docker Cleanup.
- **Blog dos usuários ([plano-blog-usuarios.md](plano-blog-usuarios.md), 2026-12-02):** o dono escolheu as recomendadas (editor visual; publicar direto,
  3 por dia; "Blog" no menu também para visitantes; só "Curtir"). Nada a decidir agora. **Testado pelo dono em 2026-12-03 (tudo funcionando):** entrar no painel → Usuários → uma conta com @ → "Blog" na faixa amarela (`/admin/users/<id>/blog`), escrever um post, enviar capa e imagem, publicar e abrir o post; depois voltar para rascunho e apagar. Conferir no ar a fatia A: `/blog`, um post (capa
  nítida, sem o cartão de reações) e `/blog/u/<alguém>` (lista com lateral).

- **Calçados, óculos redondos e chapéu de bruxa refeitos (2026-12-03, pelo seu retorno):** depois do deploy, clicar de novo em "Atualizar kit"
  na aba Roupas de `/admin/quarto` (os 5 itens trocam sem aviso; miniaturas refeitas), conferir no Provador e depois "Refazer fotos".

- **Voxel chibi (2026-12-01): depois do deploy do boneco + roupas + acessórios (fatias A a D), clicar em "Atualizar kit para o visual novo" na aba Roupas de `/admin/quarto`** (o kit de roupas muda de lugar com o corpo novo; até clicar, a roupa vista no boneco fica fora do lugar). Móveis: **só clicar depois das fatias E e F**. Depois, "Refazer fotos" em Quartos-modelo.

- **Voxel chibi, móveis (2026-12-02): depois do deploy da fatia F, clicar em "Atualizar kit" na aba Móveis de `/admin/quarto`**, esperar as miniaturas e então clicar em **"Refazer fotos"** em Quartos-modelo. Conferir no Quarto de teste: sentar na cadeira gamer, no sofá e no pufe, deitar na cama e no futon, objetos pequenos sobre a escrivaninha, a estante e o kotatsu.

- **Quarto otaku, voxel chibi (planejado, não bloqueia):** responder, se quiser, as 5 perguntas do fim do
  [plano-quarto-voxel-chibi.md](plano-quarto-voxel-chibi.md) (chibi de 1,33 m com cabeça 0,56; móveis em escala real; cubinho de 3,5 cm no boneco e 5 cm
  nos móveis; sem editor de cubinhos por enquanto; tons quentes). Sem resposta, seguem as recomendadas. Roupas e móveis já podem ser atualizados (fatias A a F prontas).
- **Quarto otaku, visual do QG (novo, 2026-12-01):** em `/admin/quarto?tipo=vestivel` aparece "N itens do kit ainda estão com o desenho
  antigo": clicar em **"Atualizar kit para o visual novo"** e esperar as miniaturas (se algum item que você mexeu no montador aparecer em
  "não foram trocados", decidir se troca). Fazer o mesmo na aba **Móveis** (`/admin/quarto`). Depois, no **Provador**, vestir e sortear;
  no **Quarto de teste**, passear (sentar na cadeira gamer e no sofá, deitar na cama). Em **Quartos-modelo**, clicar em **"Refazer
  fotos"** (depois do "Atualizar kit" dos móveis) e esperar. Dizer o que ajustar no visual novo.
- **Importação dos usuários ([plano-contas-fase2.md](plano-contas-fase2.md), Parte A):** nada pendente (as 5 etapas
  foram importadas). Se quiser, conferir a aba **Relatório** em `/admin/importacao` e algumas fichas em `/admin/users`.
  O pacote da VPS foi apagado em 2026-12-03 (o `.backup` do seu PC fica).
- **Quarto otaku, entregas 1 a 3:** em `/admin/quarto`, "Importar kit" nas abas **Móveis** e **Roupas e acessórios** (esperar as
  miniaturas de cada uma). No **Provador**, vestir e salvar o boneco. No **Quarto de teste**: decorar (cama, tapete de sakura sob o
  kotatsu, pôster e janela na parede, tentar sobrepor e ver o vermelho), salvar e recarregar; em **Passear**, clicar no chão (anda
  desviando), na cadeira ou no pufe (senta) e na cama (deita); trocar para noite. Dizer o que mudar no visual e no uso.
- **Quarto otaku, entrega 4:** fatia A no ar. Clicar em "Importar kit" (aba Móveis) para entrarem os 4 itens pequenos novos
  (pilha de mangás, luminária de cogumelo, figure de maga, despertador de gato) e as miniaturas deles; no Quarto de teste, pôr
  itens pequenos em cima do kotatsu, da escrivaninha e da estante, mover e girar a mesa (vão junto). As 3 perguntas seguiram as
  recomendadas. Fatia B no ar: em **Quartos-modelo** (botão no catálogo), criar 2 modelos, decorar e salvar (a foto aparece na
  lista), duplicar, marcar como pronto, copiar para o teste, apagar a cópia. Fatia C no ar: "Novo móvel" → Formato "Arquivo 3D",
  enviar um `.glb` (CC0 ou seu, passado no gltf.report com meshopt e texturas WebP de até 512 px), ajustar, salvar e pôr 3 no
  quarto de teste. **Conferir um com textura no navegador:** na prévia sem navegador a textura desenhou certo, mas só numa das tentativas.
- **Quarto otaku, entrega 5 (no ar):** em Quartos-modelo, marque como "Pronto" 1 a 3 modelos feitos **só com itens do kit
  inicial** (são as opções da primeira visita; sem nenhum, o quarto nasce vazio). Depois abra a ficha de um usuário em
  `/admin/users`, cartão "Mundo otaku": "Ver quarto como…" (escolher um começo, decorar, salvar), "Ver avatar como…" (vestir,
  salvar e ver o retrato), e "Dar item" para testar a posse. As 5 perguntas seguiram as recomendadas.
- **Quarto otaku, entrega 6 (planejada, não bloqueia):** responder, se quiser, as 5 perguntas do fim da seção "Entrega 6" do
  [plano-quarto-otaku.md](plano-quarto-otaku.md) (privacidade padrão público; visitante só olha com o boneco do dono acenando; vitrine
  com escolhidos + Em alta/Mais curtidos/Novos; `noindex` com Open Graph; apagar curtidas de teste na abertura). Sem resposta, seguem as
  recomendadas.
- **Quarto otaku, visual do QG (planejado, não bloqueia):** responder, se quiser, as 5 perguntas do fim do
  [plano-quarto-visual-qg.md](plano-quarto-visual-qg.md) (rosto em pixels com as opções de hoje; cabelo do QG quando não há item; palco escuro;
  não trocar itens do kit que você editou; sem mureta na frente). Sem resposta, seguem as recomendadas. Depois de cada fatia no ar, olhar o
  quarto de teste e o provador e dizer se ficou "como o QG". Se o Claude não tiver a sessão de admin em produção: clicar em "Atualizar kit para
  o visual novo" nas abas Roupas e Móveis do catálogo e esperar as miniaturas.
- **Login (Parte B), só quando todos os menus e telas estiverem 100%:** aí entram a senha de aplicativo do Zoho no
  Coolify, os textos do `/aceite` e do aviso por e-mail, o cliente OAuth do Google e as chaves do Turnstile. Nada disso agora.

- **AdSense ([adsense.md](adsense.md)):** não precisa de pedido novo (o editor `pub-4124845154866017` já é aprovado e o `/ads.txt`,
  o consentimento e os textos legais seguem no ar na VPS, conferido em 2026-11-26). No painel do AdSense: ver `animeprofile.com.br`
  como "Pronto" em Sites, ativar a mensagem "Regulamentos europeus" em Privacidade e mensagens e, numa janela anônima, aceitar
  os cookies e ver se aparece anúncio numa matéria.
- **Google Analytics (no ar, ID `G-GFBZ97L4WX`):** configurações do GA feitas pelo dono em 2026-11-26 (histórico desligado, retenção 14 meses,
  sinais do Google desligados) e textos de Cookies/Privacidade publicados. Falta só abrir o site uma vez com `?nao-medir=1` nos navegadores
  seus sem login (celular). O contêiner do Tag Manager (`GTM-T4V9938Z`) não é usado (carregaria antes do consentimento).
- **Painel no celular:** conferir no seu celular se alguma tela ainda rola para o lado (corrigido em 2026-11-28; diga qual, se sim).
- **Depois da VPS:** abrir o site e o `/admin` no celular (4G) e no PC (a sessão antiga caiu porque o `SESSION_SECRET` é novo;
  a senha é a mesma); no Search Console, "Testar URL publicada" na home e ver os sitemaps "Sucesso". Guardar
  `projetos\_segredos\animeprofile-vps.env` no gerenciador de senhas (ou apagar) e apagar `projetos\_migracao\animeprofile-final.sql`
  quando quiser (é a cópia do banco no momento da virada).
- **Editor de Posts:** abrir uma matéria e conferir a lateral rolando sozinha, "Da biblioteca" na capa, o botão de galeria na barra do texto e
  os botões de alinhar ao clicar numa imagem (e a imagem centralizada na matéria publicada).
- **Quizzes (`/admin/quizzes`):** pedir um quiz à IA, revisar no editor, "Testar" e publicar; conferir um quiz antigo abrindo no editor.
- **Artigos com IA (`/admin/artigos-ia`):** pedir um artigo de verdade (de preferência pelo "Pedir este" das ideias), clicar em "Gerar agora"
  e revisar o rascunho em Posts. Se quiser outro critério de assinatura para os artigos "com opinião", diga (hoje: o autor do seu último post do painel).
- **Painel de visitas:** entrar em `/admin` logado e ver se os números de hoje batem com o que espera (o Claude conferiu o
  servidor em 2026-11-29, não a tela com login); se quiser, dar uma lida no item 2.5 da Privacidade e na frase dos Cookies (já no ar).
- **`/login` do administrador ([plano-contas-login.md](plano-contas-login.md)):** nada bloqueia. Se quiser, responda as 3 perguntas do
  plano (botão do Google visível e desativado ou escondido; limite global de 30 tentativas ou 60; itens só para logados escondidos
  também para o admin). Sem resposta, sigo com as recomendadas (visível, 30, escondidos). Depois do deploy: entrar pelo `/login`.
- **Menus de logado:** entrar pelo `/login` e conferir o menu lateral (grupo Equipe), os três ícones do topo, o menu do usuário e a barra do `/admin`
  (no celular também). Dizer o que ajustar. Decidir quais itens do painel saem (Títulos no Google, Sistemas, Agendamentos).
- **Topo (navbar) ([plano-navbar.md](plano-navbar.md)):** nada bloqueia. Se quiser, responda as 5 perguntas do fim do plano ("Agora" ou
  "Ao vivo"; manter "Contas em breve"; menu "Mais" com redes e tema; "Nova matéria" na faixa da equipe; blog nas sugestões). Sem
  resposta, sigo com as recomendadas. Depois de cada entrega, conferir no navegador (computador e celular).
- **Telas do painel ([plano-telas-painel.md](plano-telas-painel.md)):** nada bloqueia. Se quiser, responda as 10 perguntas do fim do plano
  (as mais importantes: 1, Visitas em `/admin/visitas`; 2, com que autor você assina os posts; 4, se a exportação final do site antigo já
  rodou; 8, quais itens saem da barra). Sem resposta, sigo com as recomendadas. Rodar/aprovar as migrations 014, 015 e 016 quando eu colar
  o SQL no chat (uma por tela).
- **Robô de notícias:** nada pendente seu agora (config e chave feitas, prévias aprovadas). Eu ligo `publicar` com teto 6
  depois da virada (17/11); no dia 18 sobe para 10.
- **SMTP:** não é mais necessário para o Contato (decisão do dono em 2026-11-17: sem formulário, só e-mail por `mailto:`). Volta a ser
  necessário na fase das contas (recuperar senha e avisos por e-mail): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` e `MAIL_FROM`.
  **Desde 2026-11-26 o e-mail é o Zoho Mail** (caixa `admin@animeprofile.com.br`, com os apelidos `contato@` dos 4 sites):
  `SMTP_HOST=smtppro.zoho.com`, `SMTP_PORT=465`, `SMTP_USER=admin@animeprofile.com.br`, `SMTP_PASSWORD` = uma senha de
  aplicativo do Zoho (gerar uma só para o site), `MAIL_FROM="Anime Profile <contato@animeprofile.com.br>"`. Login SMTP testado.

- **URGENTE (virada parcial, [plano](plano-virada-parcial.md)):**
  - **Dia 1 (feito até aqui):** banco e storage guardados em `C:\Users\evsli\animeprofile-backup\`. TTL do DNS já em 300 s (feito).
    **Falta:** conferir a propriedade do Search Console (tipo Domínio),
    baixar a lista de páginas do Search Console para `.import/gsc-paginas.csv` e tirar foto da zona DNS e da tela de
    domínio do Lovable (já anotei os valores do DNS em [plano-virada-parcial.md](plano-virada-parcial.md)).
  - **Dia 2:** SMTP no hPanel (opcional). **UptimeRobot adiado** e **aviso nas redes dispensado** (decisões do dono em 2026-11-17). O dono decidiu em 2026-11-16 **não fechar o `.7z` cifrado** (a pasta `animeprofile-backup` fica só no PC).
  - **Dia 3:** hora H às 7h (desativar os workflows antigos, trocar `VITE_SITE_URL` e apagar `SITE_NOINDEX`, ligar o
    domínio, trocar o cron, enviar o sitemap).
  - **Responder as 5 perguntas do fim do plano.**
- Exportação de conteúdo encerrada: a final rodou na virada de 17/11 (970 matérias); em 2026-11-26 o Supabase antigo seguia com 970, sem matéria nem comentário novos (só a agenda 16–22/11 editada pelo robô antigo, irrelevante). Não rodar mais.
- Conferir a Otaku TV no navegador (`/otaku-tv`, `?tab=trailers`, `?tab=musicas`, `?v=<id>`). As 4 perguntas do plano foram respondidas com as recomendadas.
- Se quiser as figurinhas abertas em vez de silhueta: trocar `MOSTRAR_ABERTAS` para `true` em `app/lib/stickers.ts`.

## Como atualizar o conteúdo do site de teste

- **Para atualizar o conteúdo do site de teste** (matérias, comentários e sinopses):
  `CRON_TOKEN=... node scripts/exportar-conteudo-antigo.mjs ../animeprofile-old/.env`. O token está nas variáveis do
  app no hPanel.
