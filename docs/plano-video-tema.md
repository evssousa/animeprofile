# Plano: vídeo longo de matéria explicativa (formato "tema")

Pedido do dono em 2026-12-29. Só plano: nada construído. Base: [redes-e-videos.md](redes-e-videos.md).

## Objetivo

Um terceiro formato em `/admin/videos/youtube`, para matéria sobre um assunto (cultura otaku, curiosidades, guia): cada seção do artigo vira um
capítulo, sem número de posição, sem ranking e sem "TOP N".

## Contexto

- Existem `resumo` e `lista`. Matéria explicativa hoje só entra como `lista`, que fala "Número três.", mostra "#3 DE 7" e pode sair "TOP N".
- A Lista descarta de propósito "O que é…" e "Sobre…" (`NAO_E_ITEM`), justamente as seções principais de uma matéria explicativa.
- A Lista só mostra imagem do anime do item (`juntarArtes`). Seção sem anime sairia com o fundo de grade.
- Já serve sem mudar: fila, montagem por partes, voz e cache, legenda, miniatura com imagem enviada, vídeo enviado por item, tela final e publicação.

**Decisões deste plano**
- `tema` é um **tipo novo**, não uma variação da Lista: numeração própria (Explicativo #1) e nenhum risco de mudar os vídeos de lista.
- Só manual. Não entra no calendário automático.
- Capítulo não procura trailer pelo nome (casaria com o anime errado). O dono pode enviar um vídeo por capítulo, como hoje.
- Sem "Ainda vem" e, no estilo TV, sem desfile: os dois existem para segurar a contagem.

## Direção visual (precisa de prévia aprovada, fatia 0)

Clima de capítulo de revista: a foto manda, o título do capítulo entra grande, nada de contagem. Mesmas peças do visual atual (`Selo`, `Faixas`,
retícula, vermelho `#e0564b`, fundo `#0d0d0d`, título Anton, texto Inter). O olho vê: título do capítulo, imagem, legenda. Evitar ícones genéricos,
numeração disfarçada e banco de imagens.

| Peça | Hoje (Lista) | No tema |
|---|---|---|
| Cartão do bloco (1,6 s) | `#3` gigante + título | `CartaoCapitulo`: mesmo degradê da esquerda; `Selo` "ENTENDA" 34 px em (104, 300); título em `Faixas` a partir de (104, 390), 120 px (96 px acima de 22 letras), até 3 linhas, largura 1160. Mesma entrada da esquerda |
| Canto do vídeo | "#3 DE 7" | `HudCapitulo`: selo no mesmo lugar (64, 40), altura 64, Inter 800 de 26 px, só o título curto em maiúsculas (máx. 34 letras). Marca à direita igual |
| Vinheta | Selo "LISTA" + título | Selo "ENTENDA" + título do artigo |
| Miniatura A | "TOP N" ou "LISTA" | Selo "ENTENDA" |
| Miniatura B | "#1" ou total à direita | Sem número; palavras podem ir até 1100 px (`larguraMax`) |
| Faixa do nome (TV) | Nome do anime embaixo | Não aparece: repetiria o cartão |
| CTA do meio (TV) | "Ainda vem" | Não aparece |
| Barra de progresso | Um trecho por item | Igual, um por capítulo |
| Corte vertical | "DA LISTA" | "ENTENDA" |
| Capítulos do YouTube | Título do item | Título do capítulo, sem número |

## De onde vêm as imagens

Ordem por capítulo, com pelo menos 2 imagens diferentes e no máximo 6:

1. **Imagens da própria seção** (entre o subtítulo dela e o próximo).
2. **Capa e imagens da abertura**: só no 1º capítulo e na miniatura.
3. **Cenas voxel próprias**, para completar. Com 3 ou mais fotos, só fotos; com 1 ou 2, foto e cena alternadas; sem foto, 3 cenas.

**Direitos:** só arquivo em `/media/` (nunca baixar de outro site). Legenda que pareça crédito (`crédito|reprodução|divulgação|foto|imagem|fonte|©`)
aparece na tela e na descrição. O dono desmarca qualquer imagem antes de montar. Imagem com menos de 640 px de largura não entra.

**Cenas voxel:** 12 imagens de 2304×1296, feitas **uma vez no computador** (a VPS não tem Chrome) e guardadas em `app/video/cenas/*.webp`. Os
arquivos de `public/mundo/itens` têm 320 px e ficariam borrados: renderizar de novo no estúdio `scripts/quarto/estudio`. Uma cena por assunto:

| id | Cena | Palavras que puxam a cena |
|---|---|---|
| `leitura` | boneco e banca de mangá | mangá, leitura, capítulo, autor |
| `maratona` | sofá, TV e pipoca | episódio, temporada, assistir, streaming |
| `quarto` | quarto otaku completo | otaku, fã, coleção, hobby |
| `evento` | dois bonecos e bandeirinhas | evento, convenção, cosplay, encontro |
| `musica` | microfone e caixa de som | abertura, música, idol, dublagem |
| `comida` | lámen e sushi | comida, culinária, ramen |
| `tradicao` | mini torii e lanternas | Japão, tradição, templo, festival |
| `escola` | carteira e armário escolar | escola, estudante, uniforme |
| `jogo` | fliperama | jogo, game, arcade |
| `desenho` | mesa com kit de desenho | estúdio, animação, traço, produção |
| `colecao` | prateleira de figures | figure, produto, loja, comprar |
| `conversa` | três bonecos conversando | opinião, comunidade, termo, significado |

Conferir cada cena: nada que lembre personagem, marca ou obra conhecida. Sem palavra que combine, seguir a ordem da tabela, sem repetir cena até usar todas.

## Como o painel sugere o formato

Função pura `sugerirFormato({ titulo, categoria, intertitulos, trailers, itens })` em `selecao.ts`. Vale a primeira regra que casar:

1. Título de lista (`\d+ (animes|mangás|filmes|personagens|indicações…)`, "melhores", "parecidos com", "top N") → **lista**
2. Título ou categoria explicativa (Curiosidades, Cultura otaku, Glossário otaku, Guia definitivo, Análise de personagens; "o que é", "por que", "entenda", "história de") → **tema**
3. Categoria Listas ou Indicações, ou 3+ subtítulos numerados → **lista**
4. Metade ou mais dos itens com trailer, no mínimo 3 → **lista**
5. O resto → **tema**

O dono sempre pode trocar. É só sugestão.

- **Botão dos Posts:** passa a abrir `/admin/videos/youtube/novo?post=N`, sem `tipo`. O loader calcula e redireciona com o `tipo`.
- **Passo 1:** 3 cartões (1 coluna no celular, 3 a partir de `lg`). O novo: "Matéria explicativa", "Um artigo sobre um assunto vira vídeo, capítulo por
  capítulo." Marca "Sugestão" no formato sugerido. Trocar entre Lista e Matéria explicativa mantém o artigo.
- **Capítulos:** `LinhaItem` com caixa de marcar, miniatura da 1ª imagem e apoio "2 fotos da matéria" ou "Cenas do site". Vêm marcados até 10; mínimo 3,
  máximo 10. Os que passarem de 10 aparecem desmarcados (nada some sem aviso).
- **Artigo sem 3 seções com texto:** aviso "Este artigo tem menos de 3 seções com texto. Acrescente subtítulos e volte."

## Roteiro

**Seções:** nova `capitulosDoCorpo(corpo, limpar)` em `selecao.ts`. Usa h2 (ou h3 se não houver h2), junta `p`, `quote`, `ul` e h3 internos até 2.500
letras, tira só a numeração do título e devolve também as imagens da seção. Ficam de fora: perguntas frequentes, conclusão, fontes, veja também, onde
assistir. **Entram** "O que é…", "Sobre…" e "O que dizem…". O texto antes do 1º subtítulo vai ao Gemini como `ABERTURA`, só de contexto.

**Prompt:** ramo `tema` em `systemLongo` e `systemLongoTV` (reaproveita TOM, FATOS e a regra de spoiler). Trocas:

- formato: `um vídeo EXPLICATIVO para o YouTube a partir do artigo "<título>": cada matéria é um CAPÍTULO do mesmo assunto, na ordem em que vem. NÃO é lista nem ranking: nunca diga número de posição, "top", "primeiro lugar", "próximo item" nem quantos capítulos são.`
- gancho: `Abre com a pergunta ou o fato mais curioso do assunto e deixa claro o que a pessoa vai entender. Sem contar a resposta.`
- cenas: `Explique como quem conta para um amigo: o que é, de onde veio ou como funciona, e um exemplo do texto. A 1ª frase liga com o capítulo anterior sem anunciar "agora vamos falar de".`
- titulo_curto: `nome do assunto do capítulo, até 34 caracteres, sem número.`
- titulos: `sem "TOP", sem "#" e sem contagem.`
- miniatura b: `2 a 4 palavras sobre o assunto.`
- previas: vazia. No TV, sem `desfile` (tirar do `required` do esquema no tema); gancho sobre o assunto, sem exigir nome de anime; `fechamento_fala` resume o que foi explicado.
- piada: no clássico, no máximo uma a cada dois capítulos.

`sugerirChamadas`: no tema, trocar "nome curto do anime" por "assunto".

**Montagem:** `rotulo: ""`, `jogo` ausente, `previas: []`, ordem crescente, `tema: { titulo, tags }` no roteiro, `visuais: string[]` em cada bloco.

**Validação** (`validarRoteiroLongo` e o espelho `problemasDoRoteiro`, com a mesma quantidade de erros):
- palavras por capítulo: os limites do Resumo (70 a 115, aceito 45 a 130) no clássico e os do TV no TV;
- título do YouTube, gancho ou título curto com `top N`, `#N`, "ranking" ou "primeiro lugar" → erro;
- capítulo com menos de 2 imagens e sem vídeo enviado → erro no campo `b{i}_visuais`;
- no TV, não cobrar desfile nem nome do destaque.

## Custo de voz

Só gasta ao montar ou ouvir. Estimativa: `430 + 600 × capítulos` créditos e `34 + 40 × capítulos` segundos.

| Capítulos | Duração | Créditos |
|---|---|---|
| 4 | ≈ 3:14 | ~2.830 |
| 6 | ≈ 4:34 | ~4.030 |
| 10 | ≈ 7:14 | ~6.430 |

A cota padrão do painel é 30.000 por mês. Cenas, Gemini e protótipo com voz do Windows custam zero. Conferir a conta com o 1º vídeo real.

## Arquivos afetados

- **Banco:** próxima migration livre em `db/migrations/` (hoje 085): `ALTER TABLE video_longos MODIFY tipo ENUM('resumo','lista','tema') NOT NULL;`
- **Núcleo** (`app/video/longo/`): `roteiro-longo.ts` (exportar `TipoLongo` e usá-lo onde há `"resumo" | "lista"`), `roteiro-longo.server.ts`,
  `selecao.ts`, `site.server.ts` (`artigosParaTema`, `previaDoTema`), `fila-longo.server.ts` (`criarTema`, materiais, artes), `editor-longo.ts`,
  `painel-longo.ts`, `youtube-texto.ts`, `cortes.ts`, `cortes.server.ts`, `calendario.ts` (tema usa os dias da Lista), `gerador-longo.server.ts`, `gerador-tv.server.ts`
- **Novos:** `app/video/longo/cenas.ts` (tabela, escolha e distribuição, puro), `cenas.server.ts` (copia a cena em JPG para `/media/video/cenas/`), `app/video/cenas/*.webp`
- **Vídeo:** `scripts/video/horizontal.ts`, `horizontal-tv.ts`, `app/video/render/quadros-h.tsx` e `quadros-h.server.ts`, `app/video/fila.server.ts` (`dadosDoCorte`)
- **Painel:** `app/routes/admin/videos-youtube.tsx`, `-novo.tsx`, `-video.tsx`, `app/components/redes/youtube-painel.tsx`, `app/components/admin/TelaPosts.tsx`
- **Marca:** `app/marca.ts` (`longo.tema = { selo: "ENTENDA", hashtags, tags, fechamentoCorte }` e `tv.nomes.tema`)
- **Testes:** `scripts/video/testes/tema.teste.ts`, `scripts/video/fixtures/tema-exemplo.json`, `tests/redes-videos-db.test.ts`

## Passos

Cada fatia fecha com testes, `npm run build`, commit e push.

**Fatia 0: prévia para o dono (não vai ao ar)**
1. Criar `CartaoCapitulo` e `HudCapitulo`; em `MiniaturaB`, número opcional.
2. Renderizar 3 cenas (`conversa`, `tradicao`, `leitura`) em duas versões de fundo: **A** creme `#f3ead9` com sombra suave; **B** `#0d0d0d` com retícula vermelha.
3. Montar uma folha com vinheta, cartão, canto, foto com legenda, cenas A e B e miniaturas A e B, a partir de um artigo real do site.
4. Mostrar ao dono. **Parar até ele aprovar.**

**Fatia 1: base sem tela nova**
5. Migration, `TipoLongo` e revisão de cada `tipo === "resumo" ? … : …` e `tipo === "lista"` nos arquivos acima. O padrão "senão é Lista" não pode sobrar.
6. `capitulosDoCorpo`, `sugerirFormato`, `cenas.ts` e testes.
7. Prompt, montagem e validação nos dois estilos. Rótulo vazio **não** entra em `falasComId` nem em `planoLongo`; desfile vazio não vira parte em `planoTV` (senão a montagem quebra em `vozes.get(id)!`).

**Fatia 2: montagem**
8. Terminar as 12 cenas no fundo aprovado.
9. `planoLongo`: capítulo sem vídeo usa só `imagem`. Hoje o revezamento trailer/imagem mostraria a mesma foto duas vezes seguidas.
10. Gancho nos dois estilos: uma imagem de cada capítulo, em rodízio, em vez de só as do 1º.
11. Estilo TV sem nenhum vídeo: trilha também no gancho, na vinheta e no fechamento, fechamento com as imagens (hoje fundo de grade) e `baixoDb` de −10 no lugar de −18, para a música não sumir.
12. Crédito da foto na tela pelo mesmo `creditos` do `gerarAss`.
13. Montar no computador, nos dois estilos: `npx tsx --tsconfig tsconfig.json scripts/video/teste-horizontal.ts --exemplo scripts/video/fixtures/tema-exemplo.json --voz windows` (e com `--estilo tv`). Mostrar o MP4 ao dono.

**Fatia 3: painel**
14. Passo 1 e botão dos Posts, como descrito. `criarTema(postId, indices, substitui)` relê o artigo e recusa se o título do capítulo mudou. Guardar o índice em `ItemLongo`.
15. Passo 2 no tema: esconder "É fato ou rumor?", medidor de trailer, "Ainda vem", item mais forte, desfile e o texto sobre o #1; trocar "item" por "capítulo". Prévia da miniatura B sem o "#1" fixo.
16. Em cada capítulo, bloco **"Imagens deste capítulo"**: grade de miniaturas 16:9 (2 colunas no celular, 4 no computador), fotos da matéria primeiro e cenas depois. Marcada: borda `brand` e selo "Usar". Desmarcada: 70% de opacidade. Foco visível, alvo de 44 px. Com menos de 2: "Escolha pelo menos 2 imagens."
17. Gravar em `b{i}_visuais` (caminhos separados por `|`). Aceitar só `/media/…` com extensão de imagem e sem `..`; na action, só os que estão entre as opções daquele vídeo.

**Fatia 4: saída**
18. Texto do YouTube: `tema.tags` nas tags, linha "Imagens: …" com os créditos e hashtags próprias.
19. Cortes verticais: imagens do capítulo (`visuais`), selo "ENTENDA" e fechamento "Tem mais sobre isso no vídeo completo, no canal." (gasta uns 50 créditos uma vez).
20. Atualizar `redes-e-videos.md`, `README.md` e `historico.md`.

## Riscos e cuidados

- **Resumo e Lista não podem mudar:** os testes atuais têm de passar sem alteração. Vídeo em fila não pode ser invalidado (não mexer no texto do `hash` de `montarLongo`).
- **Migration antes do código:** sem o ENUM, criar um `tema` falha. Conferir o log no Coolify.
- **Artigo com `✍️ [CONFERIR…]`:** o robô deixa essas marcas em Curiosidades e Cultura. Recusar a criação: "O artigo ainda tem trechos para conferir."
- **Legenda branca sobre cena creme:** conferir a leitura na fatia 0; se falhar, reforçar a `vinheta-escura` só nas cenas.
- **Espaço na VPS:** 12 cenas com até 150 KB cada; nada é gerado por vídeo.
- React Router: usar `routePath` nos loaders, pelo sufixo `.data`.

## Como verificar

- `npx tsx --tsconfig tsconfig.json scripts/video/testes/tema.teste.ts` e os outros `*.teste.ts` da pasta.
- `npx vitest run tests/redes-videos-db.test.ts`, a partir de `C:\` maiúsculo. Depois, `npm run build`.
- Casos obrigatórios: "O que é otaku" entra como capítulo; "Animes parecidos com Black Clover: 9 indicações" → lista; "7 curiosidades sobre o Japão" →
  tema; nenhum "Número", "TOP" ou "#" nas falas, no canto, nas miniaturas e na descrição; artigo sem foto monta com cenas; dois capítulos com o mesmo título.
- Na tela, em 360 e 1280 px: criar pelo botão dos Posts, desmarcar um capítulo, trocar uma imagem, ver a miniatura real.
- No MP4: nenhuma imagem repetida em seguida e nenhum trecho só com o fundo de grade.

## Perguntas em aberto

1. **Nome na tela:** "ENTENDA" (recomendado, serve para tudo) ou "CULTURA OTAKU" / "CURIOSIDADES", conforme a categoria?
2. **Fundo das cenas voxel:** A creme (recomendado, é o do Quarto Otaku) ou B escuro com vermelho? Escolha na prévia.
3. **Fotos da matéria:** usar por padrão as que já estão no artigo (recomendado, com crédito e opção de desmarcar) ou começar só com as cenas próprias?
