# Design

A identidade visual do site novo, escolhida pelo dono em 2026-11-13 depois de 4 rodadas de opções. O quadro com todas
as opções e a página inicial completa está em https://claude.ai/artifact/1hMjNhfbgpyySNhVXQoBg1 (privado, do dono).

## Ideia central: "Top 10 claro"

Uma evolução do site atual com cara de app de streaming de anime:

- **Topo:** faixa escura cinematográfica com o menu.
- **Cabeçalho das páginas:** continua a mesma faixa escura e termina com cantos arredondados.
- **Corpo:** página clara, com o papel levemente rosado do site atual.
- **Painéis escuros de destaque:** no meio da página clara, para as figurinhas e a Otaku TV.

A página inicial segue a divisão de seções do site atual (lista abaixo).

## Cores

Definidas em `app/app.css`, com tema claro e escuro. O tema escolhido fica salvo em `ap-theme`, a mesma chave do site
antigo.

| Nome | Claro | Escuro | Uso |
|---|---|---|---|
| `paper` | `#faf7f7` | `#121014` | Fundo da página |
| `surface` | `#ffffff` | `#1b171a` | Cartões, campos, rodapé |
| `sunken` | `#f4eded` | `#231e21` | Hover, cabeçalho de tabela |
| `ink` | `#1c1414` | `#f4eff0` | Texto |
| `ink-soft` | `#6e5f5f` | `#ab9d9f` | Texto secundário |
| `line` | `#efe6e6` | `#2f282b` | Bordas |
| `brand` | `#c2352b` | `#c2352b` | Botões e destaques (texto branco com contraste AA) |
| `brand-soft` | `#fbedec` | `#3a1b19` | Fundo de item ativo e de botões secundários |
| `link` | `#c2352b` | `#ff9a90` | Links |
| `night` | `#0d0d10` | `#0b0b0e` | Faixa escura do topo e dos cabeçalhos |
| `glow` | `#ff9a90` | `#ff9a90` | Rótulos vermelhos sobre fundo escuro |

## Tipografia

- **Sora** em tudo, de 400 a 800.
- **Títulos:** em 800, com espaçamento negativo entre letras.
- **Rótulo:** cada seção tem um rótulo vermelho curto acima do título ("Top 3 do mês", "Ao vivo"), como no site atual.
- **Texto longo** (`.prose-ap`): até 70 caracteres por linha, entrelinha 1,75.

## Estrutura

- **Computador:** topo com logo, menu na linha (Início, Notícias, Animes, Otaku TV, Quiz, Figurinhas, Comunidade),
  busca, tema, Entrar e Criar conta.
- **Celular:** o topo mostra só o logo, a busca, o tema e o Criar conta. O menu abre por cima da tela (`<dialog>`
  nativo), com os grupos completos: Descobrir, Comunidade, Recompensas e Coleção.
- **Páginas de texto:** índice lateral fixo. No celular, o índice vira uma caixa que abre e fecha.
- **Rodapé:** branco, com colunas de links.

## Menus (2026-12-06)

Painel e site usam o mesmo estilo de item (`app/components/layout/nav-estilo.ts`): rótulo de grupo pequeno em caixa alta,
item de 40 px (44 px na gaveta), ícone de 20 px, ativo em `brand-soft` com barrinha de 3 px, hover `sunken`. Só o ativo tem cor.
- **Painel:** 5 grupos (Visão geral, Conteúdo, Comunidade, Economia, Sistema); o que está "em construção" fica numa seção
  recolhida no fim. Contadores vindos de `contadores-menu.server.ts` (cache de 30 s): número vermelho em Denúncias, cinza em
  Notícias IA, ponto de alerta em fonte/tarefa/e-mail com falha; vira ponto na lateral recolhida e na barra de baixo.
- **Site:** Coleção antes de Recompensas. Menu do usuário em blocos (Seu espaço, Conta, Loja; Administração com selo "Equipe"
  no alto); na gaveta do celular a conta é um cartão recolhível no alto.

## Economia na tela (2026-12-06)

- **Check-in:** `/check-in` no padrão das outras páginas (`PageHeader`, cartões `CARTAO`, só texto: sem ícones decorativos, gradientes nem ilustrações). Cartão "Hoje" em duas colunas (prêmio e botão; "Amanhã" ou os 3 passos), cartão único com "Rumo a" (metas) e o calendário de 30 dias, "Como funciona" recolhido. Estados: primeira vez, sequência guardada, em risco, resgatado e já resgatado. Só o número do prêmio conta até o valor no resgate. Código em `app/components/economia/checkin/`.
- **Otaku TV (2026-12-17):** `/otaku-tv` saiu do "palco escuro" e entrou no padrão: `PageHeader` com a busca, `Abas` (Das matérias, Trailers, Aberturas e encerramentos), fundo claro, fileiras sem ícone; só o player continua preto.
- **Ranking:** `/ranking` no mesmo padrão (`PageHeader`, `Abas` para Ranking / Período / Quem, cartões só com texto, sem ícones decorativos nem gradientes; só o 1º lugar leva a cor `coin`).
- **Pacotes:** loja no alto de `/figurinhas`; a revelação mostra carta por carta, e as chances vêm da configuração (Custos).
- **Sino:** painel de avisos no topo (consulta a cada 60 s com a aba visível) e a página `/notificacoes`.
- **Painéis:** Custos, Figurinhas e Níveis no grupo Economia do `/admin`.

## Perfil (2026-12-06)

- **Uma página só**, `/u/:username`, com HTML igual para todos (cache da CDN). `/perfil` só redireciona. O que é do dono nasce no navegador (`useViewer`).
- **Parecido com o site antigo:** capa com a figurinha em destaque no canto, foto com o selo "Nv. N", bio logo abaixo do @, números públicos (seguidores, seguindo, figurinhas, posts) e "Top animes" numerado.
- **Vitrine** de até 6 figurinhas em painel escuro (as fixadas pelo dono primeiro, depois as mais raras); fixar é no diálogo da figurinha.
- **Faixa do dono** ("Só você vê esta parte"): check-in do dia, AP e Rubis, barra de nível, atalhos e "Complete seu perfil"; botão "Ver como visitante".
- **Fica de fora:** molduras, emblemas, conquistas, Seguir, mensagens e ranking (dependem de outras etapas).

## Página inicial (seções, na ordem do site atual)

1. Destaques em carrossel, na capa escura, com miniaturas e barra de progresso.
2. Top 3 do mês, em pódio, e Animes no ar hoje.
3. Top 10 da semana: números gigantes vazados atrás dos pôsteres.
4. Temporada atual.
5. Artigos: filtros por categoria, um artigo grande, quatro menores e "Mais lidos do mês".
6. Notícias.
7. Otaku TV, num painel escuro.
8. Quiz.
9. Coleção de figurinhas, num painel escuro, com o pacote desenhado e a lendária holográfica.
10. Blog da comunidade.
11. Últimos comentários e "No feed agora".
12. O diferencial ("Muito mais que notícias").
13. Em alta e os mais lidos do mês.
14. Chamada "Faça parte da comunidade".

## Imagens grandes

A capa da home e o topo das matérias ocupam a largura da tela. Imagem pequena esticada fica borrada, então:

- **Medida das capas:** a exportação mede o tamanho real de cada uma (`posts.image_width`).
- **Carrossel da home:** prefere as matérias recentes com capa de **1280 px ou mais**.
- **Capa menor numa área grande:** aparece **desfocada como fundo** (efeito proposital), nunca pixelada.
- **Topo da matéria:** capa de 1280 px ou mais ocupa o topo todo; de 480 a 1279 px fica nítida no lado direito, numa área de no máximo 1,5x a largura dela (`SIDE_MIN_WIDTH` e `SIDE_MAX_ZOOM` em `app/lib/images.ts`); abaixo de 480 px vira fundo desfocado.
- **Situação em 2026-11-13:** das 60 capas mais recentes, 45 tinham 1280 px ou mais e 15 tinham de 800 a 1279 px.

## Acessibilidade (piso, não enfeite)

- Link "Pular para o conteúdo".
- Foco visível em azul (`#2b5bd7`), legível sobre o claro e o escuro.
- Contraste AA nos dois temas.
- Respeito a "reduzir movimento".
- Alvos de toque de pelo menos 44 px.
- Nenhuma rolagem horizontal em 390 px (conferido com print).

## Componentes

| Arquivo | O que é |
|---|---|
| `app/components/layout/Header.tsx` | Topo escuro, menu e menu do celular |
| `app/components/layout/Footer.tsx` | Rodapé |
| `app/components/layout/Logo.tsx` | Logo e nome |
| `app/components/layout/ThemeToggle.tsx` | Tema claro e escuro, sem piscar ao carregar |
| `app/components/PageHeader.tsx` | Cabeçalho escuro das páginas internas, com rótulo, título e introdução |
| `app/components/form.tsx` | Campos, botão, avisos e campo-isca contra robôs |

## Contêiner das páginas e Editar perfil

- **Contêiner** (`app/lib/layout.ts`): largura máxima 1328 px, margens `px-4 sm:px-8 lg:px-14`. `PAGINA` = com topo (`pt-8 sm:pt-10`, base `pb-12`); `PAGINA_SEM_TOPO`
  = logo depois de um `PageHeader` ou de uma faixa de capa (que já dão o espaço de cima). Exceções: tela de entrada (`AuthMoldura`), faixa de capa de largura total, rodapé,
  abas do anime, coluna de leitura do editor do blog e o painel `/admin`.
- **Editar perfil** (`/configuracoes`): `PageHeader` + abas Perfil, Conta e Privacidade; cada aba em `grid gap-6 lg:grid-cols-3` (formulários em 2/3, lateral em 1/3, sticky). Na aba Perfil a lateral
  é a **prévia ao vivo** (foto e capa trocadas ali); a barra de salvar gruda embaixo só quando há mudança. Cada cartão é uma `Secao` (`app/components/conta/Secao.tsx`).

## Telas de conta (2026-12-17)

- `/cadastro`, `/confirmar-conta` e `/boas-vindas` usam a moldura do login (`AuthMoldura`), sem topo nem rodapé.
- Senha com medidor (`components/conta/ForcaSenha.tsx`) e @ conferido enquanto se digita.
- Convite ao visitante: `components/conta/BotoesConta.tsx` ("Criar conta" + "Já tenho conta" com o cadastro aberto; só "Entrar"
  com ele fechado). Usar este componente em toda tela nova que pede conta.

## Histórico

O primeiro layout do código ("página de mangá carimbada", com Dela Gothic One e M PLUS 2) foi reprovado pelo dono
em 2026-11-13 por estar diferente demais do site atual.
