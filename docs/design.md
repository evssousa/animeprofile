# Design

Guia do visual do Anime Profile (site e painel). Reescrito em 2026-12-24, no fim da paridade com o site antigo
([plano](plano-paridade-lovable.md)). **Regra de ouro:** antes de escrever classes novas, use a peça pronta de `app/components/base.tsx`
(site) ou `app/components/admin/ui.tsx` (painel).

## Ideia central: "Antigo escuro"

O visual do site antigo, com o que o novo faz melhor (servidor, cache, acessibilidade):

- **Escuro é o padrão**, em preto e cinza neutros; o claro é opção de quem quiser (botão de tema).
- **Vermelho da marca em gradiente** só no que é ação principal ou está ativo. Ouro para AP Coins, vermelho rubi para Rubis.
- **Cartões** cinza com borda fina, cantos bem arredondados e sombra.
- **Sem faixa escura no topo:** topo e cabeçalhos ficam na cor do fundo.

Pedidos do dono que valem mais que copiar o antigo (2026-12-08): poucos cartões, sem espaço sobrando, título de página sem ícone, sem
emojis nem enfeites "com cara de IA".

## Cores

Definidas em `app/app.css` e usadas como classes (`bg-paper`, `text-ink-soft`...). Nunca escreva a cor direto na tela.

| Nome | Claro | Escuro | Uso |
|---|---|---|---|
| `paper` | `#fcfafa` | `#0d0d0d` | Fundo da página e do topo |
| `surface` | `#ffffff` | `#181818` | Cartões, campos, janelas |
| `sunken` | `#f3f0f0` | `#262626` | Hover, trilho de barra, cabeçalho de tabela |
| `ink` | `#1a1314` | `#f5f5f5` | Texto |
| `ink-soft` | `#5f5354` | `#a4a4a4` | Texto secundário |
| `line` | `#e5dede` | `#2e2e2e` a 60% | Bordas |
| `sidebar` / `sidebar-line` | `#faf8f8` / `#e5dede` | `#070707` / `#222222` a 50% | Menu lateral, gaveta e rodapé |
| `brand` / `brand-ink` | `#c2352b` / `#ffffff` | `#c94a40` / `#ffffff` | Fundo de destaque e o texto sobre ele |
| `brand-soft` | `#fbedec` | `#2c1917` | Fundo de filtro ligado e de aviso vermelho |
| `link` | `#c2352b` | `#ef7d73` | Links |
| `glow` | `#ff9a90` | `#ef7d73` | Vermelho de texto no escuro |
| `coin` / `coin-soft` | `#946200` / `#fdf3dc` | `#ffb330` / o mesmo a 10% | AP Coins |
| `ruby` / `ruby-soft` | `#b4232c` / `#fbe9ea` | `#ea5a62` / o mesmo a 10% | Rubis |
| `ok`, `warn`, `info` (e `-soft`) | `#1f7a4d`, `#8a5a00`, `#2558b8` | `#4cc98f`, `#f0b04a`, `#6f9cf0` | Sucesso, atenção, informação |
| `night` / `night-ink` | `#111111` / `#f5f5f5` | `#070707` / `#f5f5f5` | Escuro nos dois temas |

- **Vermelho como texto é sempre `text-brand dark:text-glow`.** Sozinho, `brand` reprova no escuro (3,8:1) e `glow` reprova no claro (2:1).
  No hover: `hover:text-brand dark:hover:text-glow`.
- **`night` é exceção:** só sob vídeo, capa ou figurinha, em peça pequena sobre imagem (nota, emblema, título de perfil), na janela de
  interação do quarto e no kit de mídia. Nunca em cartão comum.
- **Gradiente e brilho:** `bg-gradient-brand` já define a cor do texto. `text-gradient-brand` é para um trecho do título ou um número.
  `shadow-card` e `shadow-glow` trocam o `box-shadow` inteiro: não combine com `ring-*` no mesmo elemento.
- **Hover neutro:** `hover-soft`, nunca `hover:bg-white/5` nem `text-white` fora de fundo escuro fixo (some no tema claro).

## Tipografia

- **Outfit** (`font-display`) em títulos e números grandes, sempre `font-bold`; **Inter** no resto. As duas ficam em `public/fonts`: nada de
  Google Fonts.
- `h1` a `h4` já saem em Outfit com espaçamento negativo. Número em lista ou cartão leva `tabular-nums`.
- **Rótulo (`Eyebrow`):** 11 px, negrito, caixa alta, vermelho, acima do título. Caixa alta só em rótulo pequeno e selo; botão, aba e
  título usam frase normal.
- **Título de página:** `text-3xl md:text-4xl`. **De seção:** `text-2xl md:text-3xl`. **De cartão:** `text-xl`; no painel, 1,1rem.
- **Texto longo** (`.prose-ap`): até 70 caracteres por linha, 17 px, entrelinha 1,75.

## Formas

| Raio | Medida | Uso |
|---|---|---|
| `rounded-md` | 12 px | Peças pequenas |
| `rounded-lg` | 14 px | Item de menu |
| `rounded-xl` | 18 px | Campos, avisos, botão quadrado |
| `rounded-2xl` | 22 px | Cartões e janelas |
| `rounded-3xl` | 24 px | Destaques grandes da home |
| `rounded-full` | | Botões, abas, filtros, selos |

As medidas são maiores que as de fábrica do Tailwind (estão no `@theme` do `app.css`).

## Alturas e toque no celular

| Peça | Altura |
|---|---|
| Topo | 60 px no celular, 72 px no computador (`--altura-topo`; use a variável em tudo que gruda no topo) |
| Topo do painel | 56 px |
| Barra de baixo (celular) | 64 px, mais a área segura do aparelho |
| Menu lateral | 260 px aberto, 72 px recolhido |
| Item de menu | 40 px na lateral, 44 px na gaveta |
| Botão principal e campos | 44 px (`min-h-11`) |
| Botão do painel | 44 px no celular, 40 px a partir de 640 px |
| Abas em pílula | 40 px |
| Filtros em pílula | 32 a 40 px |

**Alvos de toque:**

- **44 px:** ação principal, item da gaveta e da barra de baixo, fechar janela, campos.
- **40 px:** abas e botões secundários lado a lado.
- **32 px:** filtros, links do rodapé, ícones de editor.
- **Piso de 24 px** para todo o resto, menos link no meio de uma frase. Texto pequeno que é link ganha `py-1.5`.
- Cartão clicável: um link só, com `after:absolute after:inset-0`, para o cartão inteiro responder ao toque.
- Campo no celular com letra de 16 px ou mais; menor que isso, o iPhone dá zoom sozinho.

**Regras do celular** (verificação de 2026-12-24, telas de 320, 360, 412 e 844×390 px; `tests/celular.test.ts` confere as duas primeiras):

- Letra de 11 px no mínimo.
- Grade com `sm:`/`md:`/`lg:grid-cols-*` sempre leva `grid-cols-1` (ou outra base).
- Campo: o `app.css` já força 16 px abaixo de 1024 px. Campo de título maior leva `data-grande`.
- Celular deitado: use `deitado:` para encolher o que é fixo; barras e avisos somados até uns 40% da tela.
- Tela cheia: o iPhone não oferece; o `Palco` cobre a janela no lugar.
- Folha de estilo antes dos scripts e ícones num arquivo só (`vite.config.ts`).
- Capa de matéria: `mini(src, 320 | 640 | 960)` de `app/lib/images.ts` (320 em linha com miniatura, 640 em cartão) e `CapaGrande` na área grande
  (960 no celular, original no computador). O servidor cria o arquivo no primeiro pedido (`miniaturas.mjs`) e guarda em `/media/_mini`.

**Medido em 2026-12-24** (conferência final, 45 telas em 390 e 1440 px): nada abaixo do piso de 24 px, fora o quadradinho de cor livre do
Avatar, que tem o rótulo inteiro como área de toque.

**Contraste:** selo dourado (`bg-coin`) leva `text-white dark:text-black`; marca de streaming usa `STREAMERS[x].texto`. Em grade que vira uma
coluna no celular e tem campo ou barra que rola dentro, escreva `grid-cols-1` (sem isso a coluna estica e a tela corta à direita).

## Estrutura

- **Contêiner** (`app/lib/layout.ts`): no máximo 1328 px, margens `px-4 sm:px-8 lg:px-14`. `PAGINA` já tem o espaço de cima; `PAGINA_SEM_TOPO`
  vem depois de um `PageHeader` ou de uma capa. Nunca escreva `max-w-[1328px]` solto (um teste confere). Fora dele: telas de conta, capa de
  largura total, rodapé, coluna do editor do blog e o painel.
- **Computador (1280 px ou mais):** menu lateral de altura total com o logo, topo com busca e conta. De 1024 a 1279 px o menu fica
  recolhido em 72 px. A pessoa também pode recolher.
- **Celular:** topo com logo, busca e conta, que some ao rolar para baixo; barra de baixo com "Menu", que abre a gaveta (`<dialog>` nativo).
- **Cabeçalho de página:** `PageHeader` (rótulo, título com trecho em gradiente, introdução) direto no fundo, com o `BrilhoTopo` atrás.
- **Rodapé:** cor do menu lateral, links em colunas.
- **Listas no celular:** `MobileRow` (faixa que rola para o lado, com o próximo item aparecendo pela metade).
- **Bloco que aponta para um sistema fechado não aparece:** consultar os interruptores antes de mostrar o link.

## Peças do site

| Peça | Quando usar |
|---|---|
| `Cartao` / `CARTAO` | Qualquer bloco. `clicavel` acende a borda no hover |
| `CartaoDestaque` | O bloco mais importante da tela, no máximo um |
| `BotaoMarca` / `BOTAO_MARCA` | Ação principal, uma por bloco. `quadrado` em formulários e cartões |
| `BOTAO_SECUNDARIO` | As outras ações |
| `BOTAO_PUBLI` | Conteúdo pago: neutro, para não parecer chamada da redação |
| `TituloSecao`, `TituloComIcone`, `Eyebrow` | Títulos de seção e de cartão |
| `Abas` | Troca de tela com endereço próprio (links de verdade) |
| `Pilula`, `Selo`, `Barra` | Saldo ou nível, categoria, progresso |
| `Vazio`, `Esqueleto` | Lista sem nada, carregamento no navegador |
| `form.tsx` | Campos com rótulo visível e erro embaixo; `SubmitButton` |
| `Interruptor` | Liga e desliga; `visivel` encurta o texto na tela |

Menu do site e do painel usam o mesmo estilo (`app/components/layout/nav-estilo.ts`): ativo em gradiente com brilho, ícone de 18 px.

## Painel (`/admin`)

Mesmas cores e formas. As peças ficam em `app/components/admin/ui.tsx`:

- **Tela:** `Cabecalho`, depois números (`Numero`), abas e cartões (`Cartao`).
- **Destaque:** `CARTAO_DESTAQUE` ou `Numero escuro` (o nome é antigo; hoje é borda e brilho vermelhos). No máximo um por tela.
- **Abas e opções numa faixa:** `Abas` ou `corOpcao` (gradiente). **Filtros soltos:** `corFiltro` (contorno vermelho, fundo suave).
- **`Tabela`** vira lista de cartões no celular. **`Confirmar`** no lugar do `window.confirm`. **`Aviso`** e **`Selo`** com `tom`.
- **Visitas** (`app/visitas`) é um módulo copiado para outros sites: cor, raio, sombra e fonte só em `ui/visitas.css`.
- **Menu:** grupos Visão geral, Conteúdo, Redes sociais, Comunidade, Economia e Sistema, com contadores do que pede atenção.

## Telas com regra própria

- **Home** (`app/routes/home.tsx`, peças em `app/components/home/`), na ordem: destaque do dia (as 3 últimas matérias; no celular ocupa a largura toda);
  "seu dia" (baú, missões e próximo pacote, de `/api/eu/dia`, só com sessão) ou o convite do pacote grátis (sem sessão); no ar hoje (linha do tempo, com o
  próximo em destaque); notícias com mais lidos e assuntos; temporada; Otaku TV (sala sempre escura); artigos; quiz; blog; figurinhas e pódio do mês (com 3
  contas). Seção sem conteúdo ou de sistema fechado some. É a única página sem rótulo e descrição: o destaque faz esse papel. O HTML é igual para todos (cache):
  nada pessoal sai do loader. Título de seção em uma linha, com o "ver mais" na ponta (`Cabecalho`).
  O fim da página explica o site: Figurinhas (com raridades e passos só do tablet para cima), `OQueFazer` (cada cartão some com o sistema dele fechado; o pódio entra ali) e `Duvidas`.
- **News** (`posts-list.tsx`, `taxonomia.tsx`, `post.tsx`; peças em `app/components/news/`, usadas também pela Home): rótulo, título e descrição; filtros em pílulas
  numa linha (no celular rola; no computador o que sobra vai para "Mais"); capa com o título sobre a foto (`CapaMateria`); notícias por dia (`por-dia.ts`; por mês quando
  quase todo dia tem uma só) e artigos em grade de capas; "Mais lidas" e "Assuntos" em cartões na lateral; faixa vermelha no fim (`FaixaFim`: convite, ou missões para quem entrou).
  Matéria: a capa fica atrás do título, na largura toda, e some no fundo da página (`FundoDaCapa`; pedido do dono em 2026-12-27, não separar de novo); índice que marca a seção atual;
  o anime aparece uma vez só. A foto da capa repetida no texto sai na exibição (`capa-no-texto.ts`). Matéria paga: o aviso de publicidade vem antes do título e ela nunca vira capa sem comprar o destaque.
- **Check-in e Missões** (`app/components/recompensas/`): rótulo, título e descrição no alto, como em Figurinhas (toda página tem os três); depois a `Cena` vermelha com raios e o `Bau` em SVG, desenhado por nós (fechado e pulando, ou aberto com moedas e cristais; ele só mostra o que dá: AP e XP). A cena é igual nos dois temas e o que passa da caixa fica dentro dela, para o foco não rolar o conteúdo.
  **Botão dourado (`BOTAO_OURO`) só para pegar prêmio.** `ProximoPacote` mostra o pacotinho ganhando cor conforme os AP juntam. Check-in: cartela de 30 dias com carimbo da logo. Missões: trilha do dia até o baú, abas Hoje, Semana e Conquistas, uma missão por linha (cor por tipo em `icones.ts`: tipo novo pede uma cor), prontas no topo e concluídas recolhidas.
- **Animes** (`components/anime.tsx`): pôster com nota no canto e streaming em bolinha colorida; grade de 6 (4 ao lado de lateral, 3 no celular). Fichas usam `TopoFicha`: arte nítida, retrato sobre a borda, título fora da arte; sem arte larga, o retrato desfocado faz o fundo. Filtros de lista: `LinhaFiltros` (a mesma da News).
- **Ranking:** a mesma `Cena`, com o pódio de três degraus (`Podio.tsx`: ouro, prata e bronze; altura e cor pela posição, lugar sem ninguém é "Vago"). Ao lado, a sua posição com a barra até quem está logo acima e um botão para pontuar.
- **Pacotes:** a loja fica no alto de `/figurinhas`; antes da revelação vem o pacotinho que a pessoa rasga (`Pacotinho.tsx`: verde no grátis, dourado; Comum+, Rara+, Épica+ e Lendária têm papel e emblema próprios; o de álbum
  tem tema próprio, tudo em `temas.tsx`: **álbum novo pede uma linha lá**, com símbolo desenhado por nós, nunca o logotipo do anime); a revelação mostra carta por carta; as chances vêm de Custos.
  À venda (`app/lib/economia/pacotes.ts`): geral de 6 com raridade mínima (as 6 respeitam); só o grátis tem 9; álbum só de 6, sem tipos por raridade. Escolha em prateleira que rola de lado (`Estante.tsx`).
- **Pacote do dia e venda** (`pacotes/Repetidas.tsx`): o pacote do dia é azul com sol e abre a prateleira. Vende-se no resumo do pacote, na figurinha ampliada (dois toques: "Vender 20 AP", "Confirmar") e na janela
  "Vender repetidas", com a lendária desmarcada. A tela sempre diz quanto recebe, que a última cópia fica e que a venda gasta fragmento.
- **Figurinha** (`Carta.tsx`, a mesma em todo lugar): estilo photocard, arte na carta inteira, **sem moldura e sem painel** (o dono recusou o personagem saindo da carta e as molduras). Sobre a arte, pequenos: nome, anime, número e o símbolo da raridade (círculo, losango, estrela, coroa). A raridade aparece no foil. No alto, a logo do site (com o nome na carta grande), para aparecer em prints. Tudo sai dos dados: figurinha nova não pede preparo de imagem.
- **Álbum e figurinha novos:** pelo painel, em `/admin/figurinhas` (Novo álbum → enviar imagens → Publicar). Imagem em pé, 3:4, o ideal é 900x1200; o mínimo é 400 px de largura. A carta e o pacote do álbum saem sozinhos; tema de pacote feito à mão continua em `temas.tsx`.
- **Figurinha ampliada** (`FigurinhaAmpliada.tsx`, `.ampliada` no `app.css`): a carta se ajusta à sobra de tela, então o painel e o fechar ficam sempre à vista; larga ou deitada, vira duas colunas.
- **Figurinha solta** (home, feed, figurinha do dia): usar `CartaNaLuz`, que liga o mesmo foil das listas. O brilho antigo, que corria sozinho, saiu em 2026-12-30.
- **Foil em lista** (`Carta` com `foil="lista"`): as folhas só mudam `transform` e `opacity`, e a variável da luz vai nelas, nunca na carta: fora disso a rolagem trava.
- **Perfil** (`/u/:username`): HTML igual para todos, por causa do cache; o que é do dono nasce no navegador (`useViewer`).
  O boneco de corpo inteiro fica de pé sobre a capa e leva ao quarto; as abas são pílulas (as mesmas no Editar perfil) e cada bloco é um cartão `rounded-3xl`. O número do nível é público; o progresso até o próximo só aparece para o dono, que também vê os passos que faltam e pode ver a página como visitante. Seção vazia não aparece para quem visita.
  **Foto do boneco** (`avatars.body_url`): tirada no navegador ao salvar o Avatar ou quando o dono abre o próprio perfil sem ela (`CorpoDoBoneco.tsx`); quem nunca montou usa `public/mundo/boneco-padrao.webp`.
- **Loja** (`/loja`): um provador. O `Espelho` mostra o perfil da pessoa em miniatura com o item tocado; o botão de comprar fica só nele (computador) ou na `Bandeja` presa embaixo (celular), nunca em cada item.
  Na vitrine cada item é só amostra, nome e preço, sempre com a foto e o nome da pessoa (`Amostra.tsx`); preço cinza é o que não cabe no saldo. As divisões de cada categoria estão em `app/lib/loja/vitrine.ts`; com menos de 7 itens, a categoria não se divide.
- **Notificações** (`/notificacoes` e a janela do sino): o mesmo `ItemAviso` nos dois lugares. O rosto é de quem fez a ação (`actor_id`), a capa é do anime ou da matéria, e o prêmio em AP sai do texto e vira selo dourado. Regras em `app/lib/notificacoes.ts`:
  avisos parecidos viram um só (episódios do dia, visitas ao quarto do dia, lembretes com o mesmo texto) e a lista é separada por período. Aviso novo no servidor: passar `ator` e `post` a `notificar`, e pôr o prefixo do tipo em `PREFIXOS`.
- **Salvos** (`/salvos`): fila de leitura. A primeira em capa grande com "Ler agora"; as outras em linha com "Já li" escrito (ícone sozinho não explica). Toda ação tem Desfazer. Busca e ordem só com mais de 8 itens.
- **Quiz** (`components/quiz/`): palco na cor do anime (`.quiz-palco`, `--cor`), igual nos dois temas. A lista abre com um quiz já em jogo (troca todo dia) e separa os dois tipos em seções. O desenho do cartão sai dos dados (`arteDoQuiz`): retratos dos resultados em leque, ou o pôster com a folha de respostas; a capa enviada só serve ao link compartilhado. Quiz novo precisa do anime ligado (conhecimento) ou de foto em cada resultado (personalidade).
  O resultado de cada um fica no aparelho (`ap-quiz`). Porcentagem por resultado só a partir de 50 partidas.
- **Blog** (`/blog`, peças em `components/blog.tsx` e `components/blog/`): destaque é a escolha da equipe ou o post mais novo; a grade não repete. Sem barra lateral na lista; no post, só o índice e "Mais lidos do Blog". Imagem quebrada some.
  Escrever (`EditorBlog`): Publicar fica sempre ativo e, se faltar algo, diz o quê e leva à lista. Sem login, `EntrarParaEscrever`. As ações vão para `/blog/acao`, rota sem página: rota com componente responde HTML, não JSON.
- **Busca** (`/busca`): campo, abas em pílula com a quantidade (aba vazia some) e, em "Tudo", o anime em destaque, mais animes, matérias e, ao lado, álbuns e pessoas. Sem resultado nunca é beco: sugere o nome certo e o que está em alta.
- **Topo do perfil** (`CabecalhoPerfil`): no computador o nome fica em uma linha só (a letra diminui conforme o tamanho do nome) e os botões ficam à direita; se não couberem, descem para baixo do nome. Nada passa por cima dos emblemas.
- **Foto da pessoa em listas sociais** (seguidores, avisos, Feed): a foto de perfil; o rosto do boneco só quando não há foto. Dentro do Quarto Otaku, o boneco vem primeiro.
- **Encaixe da imagem** (`EncaixarImagem`): ao enviar foto ou capa, a pessoa arrasta e dá zoom antes de salvar; na capa, as linhas mostram o que o celular corta.
- **Boas-vindas** (`/boas-vindas`): a página inicial com a janela `BoasVindas` por cima, em três passos (animes, pessoas, por onde começar). No celular ocupa a tela toda. Cada toque já grava; "Pular" vai ao passo seguinte. Sem anúncio.
- **Editar perfil** (`/configuracoes`): o topo do perfil ao vivo, com trocar foto, capa, boneco e moldura ali mesmo (`PalcoEditar`), e abaixo uma seção por vez (`SecoesConta`): menu ao lado no computador, lista que abre no toque no celular. `#hash` abre a seção, e campo recusado abre a dele. As abas Conta e Privacidade usam as mesmas peças. A barra de salvar só aparece quando há mudança.
- **Institucionais** (peças em `components/institucional/Pecas.tsx`): Sobre e Anuncie abrem com `Abertura` (texto de um lado, cena do outro). Sobre usa capas, figurinhas e números do banco. Contato usa `SecoesConta`: um assunto por vez, com o que resolve na hora antes do e-mail.
  Como instalar mostra um aparelho por vez, com o desenho de onde tocar. Anuncie: preço, passos, destaques, regras e o resto em `Sanfona` (os `#ids` são usados em outras páginas).
  **Políticas** (`pagina.tsx`, `lib/politicas.ts`): menu das seis com o índice da aberta e o quadro "Em poucas palavras", que nunca diz algo que o texto completo não diga. Tabela vira ficha no celular.
- **Telas de conta** (login, cadastro, confirmação, boas-vindas): `AuthMoldura`, sem topo nem rodapé. Convite ao visitante em tela que pede
  conta: `BotoesConta`.
- **Quarto Otaku:** o palco 3D tem cores próprias e não segue o tema; só a moldura da página segue este guia.
- **Feed (`/feed`):** faixa vermelha da pergunta com três figurinhas em leque, caixa de publicar que só abre as opções ao tocar, cartões de
  canto 24 px e lateral de 300 px que some no celular. Peças em `components/feed/`; as respostas são os `Comentarios` com `nome={["resposta", "respostas"]}`.

## Imagens grandes

Imagem pequena esticada fica borrada. As medidas estão em `app/lib/images.ts`:

- **Capa da News:** nítida a partir de 560 px de largura (`CARD_MIN_WIDTH`); abaixo disso, fundo desfocado, nunca pixelada.
- **Topo da matéria:** 1280 px ou mais ocupa a largura toda; de 480 a 1279, nítida do lado direito; abaixo disso, desfocada.
- **Destaque da home:** nítida a partir de 720 px; abaixo disso, desfocada.

Texto sobre imagem precisa do degradê por baixo: `from-paper`, ou escuro com texto branco nos dois temas (capas da home).

## Acessibilidade (piso, não enfeite)

- Contraste AA (4,5:1) nos dois temas. Os pares texto e fundo da tabela de cores foram calculados em 2026-12-24 e passam, com a regra do vermelho acima. O
  menor é texto branco no botão do escuro (4,6:1): não clarear o `brand`.
- Foco sempre visível: anel azul `#2b5bd7` no claro e `#6f9cf0` no escuro.
- "Pular para o conteúdo", respeito a "reduzir movimento" (`motion-reduce:`) e cor nunca como única pista.
- Botão só com ícone leva `aria-label`.

## Como conferir uma tela

1. Em 390, 1100 e 1440 px, no escuro e no claro, como visitante e com conta.
2. Sem rolagem lateral, sem palavra quebrada no meio, sem cartão sozinho deixando buraco na grade.
3. Títulos em Outfit e texto em Inter.
4. HTML igual para todos: nome, saldo e avatar só entram no navegador.

## Histórico

- **"Página de mangá carimbada"** (2026-11-13): reprovada pelo dono por ser diferente demais do site.
- **"Top 10 claro"** (2026-11-13 a 2026-12-06): fundo claro, fonte Sora e faixas escuras no topo e nos cabeçalhos. Trocada porque o dono
  achou pior que o antigo. A versão completa está no git, antes de 2026-12-24.
- **"Antigo escuro"** (desde 2026-12-06): a atual.
