# Plano (temporário): Quarto otaku em 3D com avatar (painel `/admin/quarto` primeiro)

Planejado em 2026-12-01 (planejador) e **revisto no mesmo dia** com a visão nova do dono: tema 100% otaku, visual
arredondado (chibi/brinquedo, nada "quadradão"), **avatar personalizável como peça central** e a arquitetura pronta
para um futuro "metaverso" otaku. Tela 7 da ordem do dono (README, 3b3).

## Objetivo

Criar um motor de cena 3D leve (three.js) com um catálogo único de itens (móveis e roupas) e um avatar chibi
personalizável, e usá-lo primeiro no painel: catálogo, montador de itens, provador do avatar e quarto de teste.
O quarto de cada usuário, a loja e, um dia, outros lugares (praça, eventos, lojas) usam as mesmas peças.

## Contexto

- **O que existia no antigo** (`../animeprofile-old`): quarto **2D isométrico** com imagens PNG (`src/lib/room/geometry.ts`),
  um jogo inteiro em volta (`src/lib/room/economy.ts`: energia, água, plantas que morrem, produção de moedas, concursos,
  pets com fome) e um painel com 8 abas (`src/routes/admin.quarto.tsx`). **Não havia avatar no quarto.**
- **O QG** (`src/components/admin/office/Office3D.tsx` e `OfficeStage.tsx`): cena feita por código com primitivas
  (`@react-three/fiber` + `drei`), câmera ortográfica, peças repetidas com `<Instances>`, bonecos de blocos com
  animação por código (`Person3D`: andar, sentar, caminho com desvio), `lazy` + checagem de WebGL. Fica o **jeito de
  fazer** (primitivas em código, animação procedural, instâncias, carregamento sob demanda); muda o **visual**: o
  dono não quer caixas retas.
- **Decisões anteriores** ([decisoes.md](decisoes.md)): o quarto 3D começa do zero; nenhuma tabela `room_*` nem pet foi
  importada. Os dados antigos estão só no `.backup` do PC do dono.
- **Site novo hoje:** sem three.js; banco MySQL/MariaDB (`mysql2`, `db/migrations/`, última `022_pedidos_ia.sql`,
  JSON guardado como **texto**); envio de imagem em `app/routes/admin/posts-imagem.ts` + `saveOwnMedia`
  (`app/server/content/media-import.server.ts`, só WebP, pastas `robo|painel|perfil`); kit do painel em
  `app/components/admin/ui.tsx`; item "Quarto otaku" sem `pronto` em `app/lib/admin-nav.ts`; `/quarto` público em
  `ACCOUNT_PENDING` (`app/routes.ts`) e `soon`+`auth` em `app/lib/nav.ts`.
- **Contas e economia ainda não existem** (topo mostra 0 em `app/server/economia-topo.server.ts`).

## Formato dos itens: reavaliação (visual arredondado, sem modelador na equipe)

| Opção | Como é | Para quem não tem modelador 3D | Peso na web | Estilo único com o avatar |
|---|---|---|---|---|
| **A. Primitivas arredondadas em JSON + traço de anime (recomendada)** | Cada item é uma lista de partes: caixa arredondada, cápsula, esfera, cilindro arredondado, toro, **perfil girado** (vaso, abajur, xícara), **forma extrudada** de uma lista pronta (estrela, coração, gota, lua, nuvem, folha, onigiri, pétala), plano com imagem. Desenhado com material "toon" (3 tons) e **contorno escuro**, como desenho animado | **Sim:** o executor (IA) escreve o JSON; o dono ajusta no montador do painel, sem programa externo | ~2–4 KB por item; geometria montada no navegador | Sim: móveis, roupas e boneco saem do mesmo "lápis" |
| B. Modelos `.glb` (pacotes CC0 tipo Quaternius/KayKit, Blender ou gerados por IA) | Arquivo 3D pronto por item | Depende de achar pacote no estilo certo ou de gerar com IA (qualidade irregular, polígonos demais, serviços pagos ou com limite) | 50–500 KB por item; precisa compressão e limite de triângulos | Difícil: cada pacote tem um estilo; roupa de `.glb` exige esqueleto e pesos, que só um modelador faz |
| C. Sprites (imagens planas) | Imagem em pé no 3D | Sim | Leve | Não: some ao girar; é o 2D que se quer deixar |

**Recomendação: A como base de tudo (móveis, objetos, roupas e o próprio boneco)**, com dois reforços:

1. **Traço de anime:** `MeshToonMaterial` com gradiente de 3 tons (luz, meio, sombra, filtro `Nearest`) + **contorno**
   por "casca invertida" (segunda malha com o lado de trás, empurrada 1,2 cm ao longo da normal, cor `#3a2a3a`). Com
   cantos arredondados, isso dá a cara de brinquedo/chibi sem modelar nada.
2. **Porta aberta para `.glb`** em itens especiais (uma figure detalhada, um mascote), na entrega 4: coluna `format`
   (`partes` | `glb`), limite de 300 KB e 6 mil triângulos, compressão meshopt, sem esqueleto (`.glb` não vira roupa).

**Sprites: descartados.** Imagem entra só como textura de pôster, quadro e tela.

### O formato JSON (versão 1, `app/lib/mundo/modelo.ts`)

```ts
type Forma =
  | "caixa"      // caixa arredondada: "rr" = raio do canto em metros (0 a metade do menor lado)
  | "capsula" | "esfera" | "toro" | "cone"
  | "cilindro"   // "rr" arredonda as bordas de cima e de baixo
  | "perfil"     // giro de um contorno: "pts" = até 16 pontos [raio, altura]
  | "forma"      // extrusão de um desenho pronto: "d" = estrela | coracao | gota | lua | nuvem | folha | onigiri | petala | raio
  | "plano";     // "img: true" usa a image_url do item
type Acabamento = "toon" | "brilho" | "metal" | "vidro" | "luz"; // luz = brilha no escuro, sem sombra nem contorno
type Parte = {
  f: Forma; p: [number, number, number]; s: [number, number, number]; r?: [number, number, number];
  rr?: number; pts?: [number, number][]; d?: string; c: string /* "#rrggbb" | "cor1" | "cor2" | "cor3" | "pele" | "cabelo" */;
  a?: Acabamento; sc?: false /* sem contorno */; img?: true;
  osso?: Osso;   // só em roupas: em qual osso do boneco a parte vai presa
};
type Ponto = { tipo: "sentar" | "deitar" | "usar"; p: [number, number, number]; r: number }; // móveis: onde o boneco senta/deita
type Modelo = {
  v: 1; partes: Parte[];
  variantes: { nome: string; cor1: string; cor2?: string; cor3?: string }[];
  pontos?: Ponto[];
  esconde?: ParteDoCorpo[];   // roupas: partes do corpo base que somem (ex.: camiseta esconde "tronco")
};
```

- Origem: chão = centro da base em y = 0; parede = centro da base com z = 0 na face da parede; roupa = coordenadas
  **relativas ao osso** indicado em `osso`.
- Limites (zod): 1 a 80 partes (roupa: 40); coordenadas entre −3 e 3 m; tamanhos de 0,005 a 3 m; até 6 variantes.
  Móvel: a caixa envolvente cabe no tamanho em células com folga de 5 cm (o montador avisa, o servidor recusa).
- **Compilação** (`3d/compilar.ts`): cada item + variante vira **uma geometria só** por acabamento (as partes são
  fundidas com `mergeGeometries` do `three/examples/jsm/utils/BufferGeometryUtils`, com cor por vértice). Guardada em
  cache por `id:variante:hash`. Assim um quarto com 60 móveis de 25 tipos faz ~50 chamadas de GPU (com contorno), e o
  boneco ~25.

## Avatar (peça central)

### Corpo e ossos

- **Proporção chibi de 2,5 cabeças:** altura 1,10 m (pouco mais de 2 células de 0,5 m), cabeça com 0,44 m de diâmetro.
- **Ossos** (grupos do three, sem esqueleto com pesos: cada parte gira inteira, como o `Person3D` do QG, só que com
  formas arredondadas): `raiz` → `quadril` → `tronco` → `cabeca`; `tronco` → `braco_e`/`braco_d` → `mao_e`/`mao_d`;
  `quadril` → `perna_e`/`perna_d` → `pe_e`/`pe_d`. 12 ossos com pivôs fixos em `app/lib/mundo/avatar.ts`.
- **Corpo base** (JSON no código, não no catálogo): cabeça (esfera levemente achatada), tronco (cápsula), braços e
  pernas (cápsulas), mãos (esferas), pés (caixa arredondada). Partes do corpo nomeadas (`cabeca`, `tronco`, `bracos`,
  `pernas`, `pes`) para as roupas esconderem.
- **Rosto:** olhos são planos com textura desenhada em `CanvasTexture` (forma anime: íris grande, 2 brilhos), 6 formatos;
  sobrancelha (4), boca (5 expressões), bochecha rosada (liga/desliga). Piscar = escala Y dos olhos.

### Escolhas grátis (base) e slots de itens

- **Base** (grátis, sempre trocável): tom de pele (12 tons), formato e cor dos olhos, sobrancelha, boca, bochecha,
  **cor do cabelo** (paleta de 24 + seletor livre).
- **Slots de itens do catálogo** (`kind = 'vestivel'`), cada um com 0 ou 1 item:

| Slot | Exemplos | Ossos |
|---|---|---|
| `cabelo` | curto espetado, longo liso, maria-chiquinha, coque, franja reta, rabo de cavalo, cacheado volumoso | cabeca |
| `cabeca` | orelhas de gato, headphone de gato, laço grande, chapéu de bruxa, faixa ninja (sem símbolo) | cabeca |
| `rosto` | óculos redondos, tapa-olho, máscara | cabeca |
| `cima` | camiseta, moletom com capuz, uniforme marinheiro, gakuran, haori | tronco, braços |
| `baixo` | saia pregueada, shorts, calça | quadril, pernas |
| `inteiro` | yukata, roupa de piloto de mecha, roupa ninja (ocupa `cima` + `baixo`) | vários |
| `calcado` | tênis, botas, geta | pés |
| `pescoco` | cachecol longo, colar de magatama | tronco |
| `costas` | mochila randoseru, asinhas, capa | tronco |
| `mao` | espada de madeira, varinha de estrela, microfone de idol | mao_d |

- Roupa com `cores_livres` deixa o usuário pintar `cor1..cor3` com a paleta (mais tempo personalizando, sem custo de conteúdo).
- **Visual guardado** (`look`, JSON): `{ v:1, base:{pele, olhos, corOlhos, sobrancelha, boca, bochecha, corCabelo}, slots:{ cabelo:{item, variante, cores?}, ... } }`, validado por zod.

### Animações (por código, sem arquivos)

| Animação | Como | Quando |
|---|---|---|
| Parado | tronco "respira" (escala 1,00–1,02 em 3 s), piscar a cada 3–6 s, cabeça balança 2° | sempre que não faz outra coisa |
| Andar | pernas ±25°, braços ∓20°, quique de 3 cm, 2 passos/s, 1,2 m/s | clicar no chão do quarto |
| Sentar | anda até o ponto `sentar` do móvel, gira, quadril desce, pernas a 90° | clicar numa cadeira/sofá/pufe/kotatsu |
| Deitar | anda até o ponto `deitar`, raiz deita de lado, olhos fechados | clicar na cama/futon |
| Acenar | braço direito sobe e balança 3 vezes | botão, e ao abrir o quarto |

Transições de 200 ms (interpolação). O caminho usa A* na grade do lugar (`app/lib/mundo/caminho.ts`), desviando dos
móveis; tapete não bloqueia. Pontos de interação vêm de `pontos` no modelo do móvel.

## Pronto para o "metaverso" (sem fazer agora)

**Peças reaproveitáveis desde já:**

1. **Cena genérica de "lugar"** (`app/components/mundo/3d/Lugar.tsx`): recebe a definição de um lugar (tamanho da grade,
   paredes, chão, luz, câmera, peças) e desenha. O quarto é só `kind = 'quarto'`. Uma praça seria `kind = 'publico'`
   com outro tamanho, sem paredes e câmera que segue o boneco.
2. **Catálogo único** (`world_items`): móveis, objetos de parede e roupas na mesma tabela, com `kind` e `slot`.
   Uma loja no metaverso vende os mesmos itens; um evento dá itens do mesmo catálogo.
3. **Avatar independente** (`avatars`, um por usuário): não pertence ao quarto; qualquer lugar carrega o mesmo `look`.
4. **Estado do boneco serializável** (`{ celula, direcao, animacao }`): hoje só local; no futuro pode ir para outros
   jogadores sem mudar o desenho.
5. **Portas:** campo reservado `acao` nos pontos do modelo (`{ ir: "praca" }`), ignorado por enquanto.

**Fica de fora (e por quê):** multijogador em tempo real (WebSocket, presença, sincronizar movimento), chat dentro do
lugar, NPCs, eventos ao vivo, mapas grandes com carregamento por partes, física, voz e moderação de lugares públicos.
É outro projeto; o desenho acima só garante que não será preciso refazer catálogo, avatar nem motor.

## Grade e colocação

- **Célula = 0,5 m.** Quarto padrão 10 × 10 (5 × 5 m), **duas paredes** (fundo z = 0 e esquerda x = 0, 2,75 m,
  espessura 0,14 m com topo arredondado), como o quarto antigo. `places.w/d` de 6 a 16 (lugares públicos até 40, no futuro).
- **Chão:** peça ocupa `w × d` a partir de `(x, y)`; `rot` 0..3 (giro ímpar troca w e d); não sai do lugar nem sobrepõe;
  **tapetes** colidem só com tapetes. **Parede:** `parede_fundo | parede_esq`, `x` ao longo da parede, `y` em níveis
  de 0,25 m. **Em cima de tampo** (entrega 4): `surface_h` e `small`, colunas já na 023.
- O boneco ocupa 1 célula e não entra em célula de móvel (salvo o ponto de interação).
- Regras puras em `app/lib/mundo/grade.ts` (o servidor usa a mesma `cabe` para recusar layout inválido).

## Câmera

- Ortográfica, posição inicial `[12, 11, 12]` olhando o centro do chão; `OrbitControls` com azimute **10° a 80°**,
  vertical **0,45 a 1,15 rad**, zoom de 0,6× a 2,5× do ajuste inicial (calculado pela largura do palco, como o `fit()`
  do QG), **sem arrastar para os lados**, amortecimento ligado.
- Botões sobrepostos: girar (Q/E), aproximar/afastar (+/−), centralizar (0), visão de cima (T), **seguir o boneco** (F).
- No provador e no montador: câmera em órbita livre só no eixo vertical (gira o item/boneco em volta), zoom limitado.
- Durante o arraste de uma peça os controles se desligam. Toque: um dedo no chão gira, um dedo na peça arrasta, dois dedos aproximam.

## Desempenho

1. **three só nas rotas do mundo:** todo código 3D em `app/components/mundo/3d/*`, importado só por
   `lazy(() => import(...))`. As rotas e o servidor usam apenas `import type` de lá.
2. **Só no navegador:** `gl: boolean | null` começa `null`, vira `hasWebGL()` no `useEffect` (padrão do `OfficeStage`).
3. **Quando desenhar:** sem boneco na tela (montador de móveis), `frameloop="demand"` (parado = GPU parada). Com boneco,
   `frameloop="always"`, mas **pausa** (`"never"`) quando a aba fica oculta (`visibilitychange`) ou o palco sai da
   tela (`IntersectionObserver`).
4. **Geometria fundida por item** (seção "Compilação") + `InstancedMesh` por item/variante no quarto.
5. `dpr` `[1, 2]` no computador e `[1, 1.5]` abaixo de 768 px; sombra só a partir de 1024 px (uma luz, mapa de 1024);
   abaixo de 768 px o contorno continua (é a identidade), a sombra vira uma "bolinha" escura sob o boneco e os móveis.
6. **Miniaturas em imagem:** catálogo e gavetas mostram `<img>` (foto tirada no montador ao salvar), nunca um Canvas por item.
7. Nada de `Text`/`Html` do drei; rótulo 3D, se precisar, com `CanvasTexture`.

## Banco: migration 023 (`db/migrations/023_mundo.sql`)

```sql
-- 023: quarto otaku 3D, avatar e base do "mundo" (docs/plano-quarto-otaku.md).
CREATE TABLE IF NOT EXISTS world_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL,
  name VARCHAR(80) NOT NULL,
  kind VARCHAR(10) NOT NULL,                        -- movel | vestivel (depois: emote, pet)
  slot VARCHAR(10) NULL,                            -- vestivel: cabelo | cabeca | rosto | cima | baixo | inteiro | calcado | pescoco | costas | mao
  category VARCHAR(20) NOT NULL,                    -- movel: cama | mesa | cadeira | sofa | estante | colecao | tapete | luz | planta | eletronico | decoracao | poster | parede
  collection VARCHAR(40) NULL,                      -- tema otaku: escola | ninja | festival | idol | mecha | magia | cafe | ...
  placement VARCHAR(8) NULL,                        -- movel: chao | parede
  w TINYINT UNSIGNED NOT NULL DEFAULT 1,
  d TINYINT UNSIGNED NOT NULL DEFAULT 1,
  h TINYINT UNSIGNED NOT NULL DEFAULT 1,
  surface_h DECIMAL(4,2) NULL,
  small TINYINT(1) NOT NULL DEFAULT 0,
  free_colors TINYINT(1) NOT NULL DEFAULT 0,        -- o usuário pinta cor1..cor3
  format VARCHAR(8) NOT NULL DEFAULT 'partes',      -- partes | glb (glb: entrega 4)
  model MEDIUMTEXT NOT NULL,                        -- JSON (texto)
  model_url VARCHAR(500) NULL,
  image_url VARCHAR(500) NULL,
  thumb_url VARCHAR(500) NULL,
  price INT UNSIGNED NOT NULL DEFAULT 0,
  currency VARCHAR(6) NOT NULL DEFAULT 'coins',     -- coins | rubis
  status VARCHAR(8) NOT NULL DEFAULT 'draft',       -- draft | active | hidden
  starter TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_world_items_slug (slug),
  KEY idx_world_items_lista (kind, status, category, sort_order),
  KEY idx_world_items_slot (kind, slot, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS places (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NULL,        -- NULL = lugar do painel (teste, modelo, público)
  kind VARCHAR(8) NOT NULL DEFAULT 'quarto',        -- quarto | teste | modelo | publico
  slug VARCHAR(60) NULL,                            -- só lugares públicos (futuro)
  name VARCHAR(60) NOT NULL DEFAULT 'Meu quarto',
  w TINYINT UNSIGNED NOT NULL DEFAULT 10,
  d TINYINT UNSIGNED NOT NULL DEFAULT 10,
  walls VARCHAR(20) NOT NULL DEFAULT 'fundo,esq',
  style TEXT NULL,                                  -- JSON: cores do chão e das paredes, luz (dia/tarde/noite)
  version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_places_slug (slug),
  KEY idx_places_user (user_id, kind),
  CONSTRAINT fk_places_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS place_pieces (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  place_id BIGINT UNSIGNED NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  surface VARCHAR(12) NOT NULL DEFAULT 'chao',      -- chao | parede_fundo | parede_esq | sobre
  x TINYINT UNSIGNED NOT NULL,
  y TINYINT UNSIGNED NOT NULL,
  rot TINYINT UNSIGNED NOT NULL DEFAULT 0,
  variant TINYINT UNSIGNED NOT NULL DEFAULT 0,
  colors VARCHAR(30) NULL,                          -- "#rrggbb,#rrggbb,#rrggbb" quando free_colors
  KEY idx_place_pieces_place (place_id),
  KEY idx_place_pieces_item (item_id),
  CONSTRAINT fk_place_pieces_place FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
  CONSTRAINT fk_place_pieces_item FOREIGN KEY (item_id) REFERENCES world_items(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS avatars (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NULL,        -- NULL = boneco de teste do painel
  look TEXT NOT NULL,                               -- JSON do visual (base + slots)
  version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_avatars_user (user_id),
  CONSTRAINT fk_avatars_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- O inventário (`user_items`, móveis e roupas juntos) e o extrato de compras entram com as contas/economia (migration própria).
- `UNIQUE (user_id)` em `avatars` aceita vários `NULL`; o painel usa só um (o primeiro com `user_id NULL`).
- Salvar lugar ou avatar = transação que confere `version` e soma 1 (aviso de conflito entre abas).

## Entregas (nova ordem)

| Entrega | O que é | Depende de | Quando |
|---|---|---|---|
| **1** | Motor (cena, traço toon + contorno, compilação), migration 023, catálogo `/admin/quarto` (Móveis e Roupas), montador de **móveis**, kit otaku de 24 móveis | nada | **agora** |
| **2** | **Avatar:** corpo chibi, ossos, rosto, animações, montador de **roupas** (com manequim), provador `/admin/quarto/avatar`, kit de 30 vestíveis | entrega 1 | **agora** |
| **3** | **Quarto de teste com o boneco:** colocar móveis, cores do quarto, dia/tarde/noite, boneco anda, senta, deita e acena | 1 e 2 | **agora** |
| 4 | Itens em cima de tampos, `.glb` para itens especiais, quartos-modelo (vitrine do painel) | 3 | opcional, logo depois |
| 5 | `/quarto` e "Meu avatar" do usuário, inventário, kit inicial grátis, avatar no perfil (foto do rosto gerada) | **contas** | Parte B das contas |
| 6 | Visitar quartos, curtidas, vitrine dos melhores | contas | depois da 5 |
| 7 | Loja (AP Coins/Rubis), coleções por temporada, compensação aos antigos | **economia** | fase da economia |
| 8 | "Metaverso": praça, eventos, lojas, outros jogadores | tudo acima | futuro, plano próprio |

Este plano detalha as entregas **1 a 3**.

## Arquivos afetados

Novos:
- `db/migrations/023_mundo.sql`
- `app/lib/mundo/modelo.ts` (+ `modelo.test.ts`), `grade.ts` (+ `grade.test.ts`), `caminho.ts` (+ teste), `avatar.ts`
  (ossos, pivôs, slots, corpo base, `look` com zod, + teste), `categorias.ts`, `paletas.ts`, `kit-moveis.ts`,
  `kit-vestiveis.ts` (+ teste que valida os dois kits)
- `app/server/mundo/catalogo.server.ts`, `lugares.server.ts`, `avatares.server.ts` (sem regra de admin dentro: as rotas
  conferem; a entrega 5 reaproveita para o usuário)
- `app/routes/admin/quarto.tsx` (catálogo), `quarto-editar.tsx` (ids `quarto-novo`/`quarto-editar`), `quarto-avatar.tsx`,
  `quarto-teste.tsx`, `quarto-imagem.ts`
- `app/components/mundo/Palco.tsx` (moldura sem three)
- `app/components/mundo/3d/`: `Cena.tsx` (Canvas, luzes, câmera), `materiais.ts` (toon, gradiente, contorno),
  `compilar.ts`, `Lugar.tsx` (chão, paredes, grade), `Pecas.tsx` (instâncias), `Item.tsx` (um item solto),
  `Avatar.tsx`, `animacoes.ts`, `Colocar.tsx`, `foto.ts`

Alterados: `package.json`, `app/routes.ts` (rotas dentro de `admin`, antes do `*`), `app/lib/admin-nav.ts` (`pronto`,
`desc`), `app/server/content/media-import.server.ts` (pasta `"mundo"`), `docs/README.md`, `docs/decisoes.md`,
`docs/banco-de-dados.md`.

## Design

### Direção visual

**Quarto de anime ao entardecer, em versão brinquedo:** formas gordinhas e arredondadas, traço de contorno como em
desenho animado, sombras em 2 ou 3 tons chapados, cores pastel nas paredes e saturadas nos objetos otaku (pôsteres,
figures, lanternas). Referência de clima: cenas de "slice of life" e brinquedos de vinil chibi. Evitar: caixas de
canto vivo, realismo, neon gamer, texturas fotográficas. O painel em volta segue o kit claro/escuro do site; o
**palco é sempre um céu de anoitecer** para o quarto "acender". Hierarquia: (1) boneco/quarto no palco, (2) ação
principal (Salvar, Colocar, Vestir), (3) propriedades e filtros.

### Tokens

- Painel: tokens de `app/app.css` (`--surface`, `--sunken`, `--line`, `--ink`, `--ink-soft`, `--brand #c2352b`,
  `--ok`, `--warn`), Sora, `Cartao` com `rounded-[14px]`.
- Palco (igual nos dois temas): `background: linear-gradient(180deg, #2b2147 0%, #4a2f5e 55%, #c9798a 100%)`,
  `rounded-[14px] border border-line overflow-hidden`.
- Sobreposições do palco: `rounded-xl border border-white/15 bg-[#1c1528]/80 text-white/85 backdrop-blur`, botões
  `h-9 w-9 rounded-full`, hover `bg-white/10 text-white`, foco `ring-2 ring-[#ff9a90]`.
- Traço: contorno `#3a2a3a`, espessura 0,012 m (itens) e 0,015 m (boneco); gradiente toon `[0.45, 0.75, 1]`.
- Quarto padrão: chão `#e8c9a0` (madeira clara) com tábuas em listras de 2 tons (`#e8c9a0`/`#dfbd92`, textura gerada em
  `CanvasTexture`), parede do fundo `#fbe3ea`, esquerda `#f4d4de`, rodapé `#b07a54`, topo da parede `#ffffff`.
  Paletas prontas: chão `#e8c9a0`, `#b07a54`, `#f1e4d0`, `#9aa5b1`, `#c8e6c9`, `#3f2a3a`; paredes `#fbe3ea`,
  `#dbeafe`, `#e0f2e9`, `#fff3c4`, `#e9ddff`, `#2b2147`.
- Pele (12): `#ffe3d3 #fcd5bf #f7c6a3 #eab38a #dca27a #c98e64 #b57a52 #9c6644 #845436 #6b432b #ffe9e0 #f2d0c4`.
  Cabelo (24, anime): `#2b2b2b #5a3b2a #8b5a2b #d9a066 #f2d16b #fff1a8 #f4a6c1 #e75480 #c2352b #ff8c42 #7ac74f #2e8b57 #4fb3e8 #2f5fd0 #6a4fc4 #b388eb #ffffff #c0c0c0 #9aa5b1 #ff6f91 #00b8a9 #ffd166 #3a2a3a #8ecae6`.
- Seleção e colocação: célula livre `#4cc98f` 40%, ocupada `#ff5a4f` 45%, contorno da peça selecionada passa de
  `#3a2a3a` para `#ff9a90` e pulsa 1,2 s.
- Luz: dia (`ambient 0.6`, direcional `#fff3e0` 0,9), **tarde** (padrão: ambient 0,5, direcional `#ffc9a3` 0,8 vindo
  da janela), noite (ambient 0,15, direcional `#aab8ff` 0,25; acabamento `luz` brilha).
- Microanimações: item colocado "quica" (escala 1 → 1,08 → 1, 180 ms); trocar roupa = item novo "pousa" (de 1,15 para
  1 em 160 ms) e o boneco faz meio aceno; botões com `transition-colors 150ms`. `prefers-reduced-motion`: sem quiques.

### Tela 1: Catálogo `/admin/quarto`

1. `Cabecalho` "Quarto otaku", desc "Móveis, objetos e roupas do mundo otaku. Os preços valem quando a loja abrir.";
   ações: "Novo item" (primário, menu: Móvel / Roupa ou acessório), "Provador" (`Shirt`), "Quarto de teste" (`Home`).
2. `Abas` de tipo: **Móveis** · **Roupas e acessórios** (`?tipo=`), e abaixo segmentado de status: Todos · À venda ·
   Rascunhos · Escondidos (com contagem).
3. Filtros: busca (`?q=`, 300 ms), chips de categoria (móveis) ou de slot (roupas) com ícone e chips de **coleção**
   (Escola, Ninja, Festival, Idol, Mecha, Magia, Café), em rolagem lateral própria no celular. Chip ativo `bg-brand text-brand-ink`.
4. Grade: 2 / 3 / 4 colunas (< 640 / ≥ 640 / ≥ 1024), `gap-4`. Cartão: miniatura quadrada sobre `bg-sunken` com
   gradiente radial claro atrás (`radial-gradient(circle at 50% 60%, #ffffff 0%, transparent 70%)`), nome, linha
   `text-ink-soft` (categoria/slot · tamanho · coleção), preço com `Coins` (`#d99a1e`) ou `Gem` (`#c2352b`), `Selo` de status
   (À venda `ok`, Rascunho `neutro`, Escondido `aviso`), "Kit inicial" `Selo info`, bolinhas das variantes. Hover: borda
   `border-brand/40`, sombra `0 6px 18px rgba(28,20,20,.10)`, miniatura sobe 2 px. Menu de 3 pontos: Duplicar, Testar
   (no quarto ou no provador), Esconder/Pôr à venda, Apagar (só rascunho sem uso, com `Confirmar`).
5. Vazio: `Vazio` com ícone `Sofa` (ou `Shirt`), "Nenhum item ainda", "Comece pelo kit otaku (24 móveis / 30 roupas e
   acessórios) ou monte o primeiro.", botões "Importar kit" e "Novo item". Filtro sem resultado: "Nada com esse filtro." + "Limpar filtros".
6. Erro de banco: `Aviso tom="erro"`.

### Tela 2: Montador `/admin/quarto/novo?tipo=movel|vestivel` e `/admin/quarto/:id`

- Computador (≥ 1100 px): `grid-cols-[260px_minmax(0,1fr)_300px] gap-4`.
- **Esquerda, "Item":** nome, endereço (slug), tipo (fixo depois de criado); móvel: categoria, colocação
  (Chão | Parede), tamanho em células com − / +, "aceita itens em cima" (nota "entrega 4"); roupa: **slot**, "esconde"
  (caixas: tronco, braços, pernas, pés), "cores livres"; coleção; imagem (pôster); preço e moeda ("vale quando a loja
  abrir"); "Kit inicial"; status; variantes (nome + 3 cores, máx. 6). Móvel: lista de **pontos de interação** (sentar,
  deitar, usar) com posição e giro, mostrados no palco como bonequinhos fantasmas translúcidos.
- **Centro, palco** (520 px, tela cheia com `Maximize2`): móvel sobre o piso das suas células (e um pedaço de parede
  se for de parede), ou a roupa **vestida num manequim** (boneco base cinza `#d9d4dc`, pose parada; botão "ver em
  andar/sentar"). Clique seleciona a parte (contorno `#ff9a90`). Sobreposição em cima à esquerda: variantes em
  bolinhas. Embaixo: aviso vermelho quando sai do tamanho.
- **Direita, "Partes":** lista (ícone da forma, nome, cor), subir/descer/duplicar/apagar; "+ Parte" com as 9 formas
  (miniaturas desenhadas em SVG simples). Propriedades da parte: forma; para `caixa`/`cilindro`, controle "arredondado"
  (slider 0 → máximo); `perfil`: editor de até 16 pontos (lista de raio/altura com prévia SVG de 120 px ao lado);
  `forma`: escolha do desenho; posição/tamanho/giro (passo 0,01 m com Shift 0,005, giro 5°); osso (roupa); cor (`input
  color` + atalhos cor1/cor2/cor3/pele/cabelo); acabamento; "sem contorno".
- **Barra de ações fixa no rodapé** (como o editor de Posts): "Salvar" (Ctrl+S), "Testar" (quarto ou provador),
  "Duplicar", "Voltar"; "Salvo às 14:32" ou selo "Alterações não salvas".
- Ao salvar: zod no navegador → foto do palco (512 × 512, fundo transparente; roupa: enquadra o slot: cabeça para
  cabelo/cabeça/rosto, corpo para o resto) → multipart para o `action` → miniatura em `/media/mundo/` e item gravado.
- < 1100 px: palco (320/420 px) → Partes → Item, empilhados; aviso "Fica melhor no computador".
- Estados: carregando (spinner `Loader2` no palco), sem WebGL (cartão no lugar do palco), erro ao salvar (`Aviso erro`).

### Tela 3: Provador `/admin/quarto/avatar`

- `Cabecalho` "Provador", desc "O boneco que representa o usuário. Aqui você testa o corpo, as roupas e as animações.";
  ações "Salvar boneco de teste" (primário), "Sortear visual" (`Shuffle`), "Tirar tudo".
- Computador: `grid-cols-[minmax(0,1fr)_380px] gap-4`.
  - **Palco** (altura `calc(100dvh-220px)`, mín. 520): boneco sobre um **pedestal redondo** (cilindro arredondado
    `#f4a6c1` com borda `#ffffff`), girando devagar até ser tocado; arrastar gira; rolar aproxima até o rosto. Embaixo,
    barra de animações: Parado · Andar (anda no lugar) · Sentar (aparece um pufe) · Deitar · Acenar. Em cima à direita:
    "Rosto" (aproxima a câmera da cabeça) e "Corpo".
  - **Lateral "Vestir":** fileira de 11 ícones redondos de 40 px (Base, Cabelo, Cabeça, Rosto, Cima, Baixo, Inteiro,
    Calçado, Pescoço, Costas, Mão), o ativo com `bg-brand text-white`; abaixo, grade de 3 colunas de miniaturas 96 px
    (primeiro quadrado "Nada" com ícone `Ban`), item vestido com borda `border-brand` 2 px e ✓; abaixo, as variantes e,
    se `cores livres`, a paleta de 24 bolinhas de 22 px + seletor livre. Aba **Base**: tons de pele (12), olhos
    (6 formatos + cor), sobrancelha, boca, bochecha, cor do cabelo, cada um como fileira de opções clicáveis.
- Celular: palco `h-[55dvh]`, a lateral vira painel embaixo com os ícones em rolagem horizontal.
- `?item=ID` veste o item ao abrir (vindo do catálogo/montador). Rascunhos aparecem com selo pequeno.

### Tela 4: Quarto de teste `/admin/quarto/teste`

- `Cabecalho` "Quarto de teste", desc "Monte um quarto e passeie com o boneco, como o usuário vai fazer. Só você vê.";
  ações "Salvar" (Ctrl+S), Desfazer/Refazer (Ctrl+Z / Ctrl+Shift+Z, 50 passos), "Esvaziar" (`Confirmar`).
- **Dois modos** em segmentado no topo do palco: **Decorar** (`Sofa`) e **Passear** (`Footprints`).
  - Decorar: grade visível; gaveta "Catálogo" de 300 px à direita (aberta por padrão ≥ 1280; busca, chips de categoria
    e coleção, grade de 3 colunas de 80 px); clicar põe o item na mão (fantasma 60%, células verde/vermelho); clique
    coloca; arrastar move; R gira; Delete tira; setas movem; Esc solta. Barra da peça selecionada embaixo: nome,
    variantes, girar, "Tirar do quarto" (`Trash2`), "Abrir no montador" (`Pencil`). O boneco fica parado num canto livre.
  - Passear: grade some; clique no chão → boneco anda (marca de destino: anel `#ff9a90` que encolhe); clique em
    móvel com ponto de interação → anda e senta/deita; botão "Acenar"; câmera pode seguir o boneco (F).
- Sobreposições: em cima à esquerda pílula "Quarto de teste · 23 peças" + "Alterações não salvas"; em cima à direita
  botões de câmera e Dia/Tarde/Noite (`Sun`/`Sunset`/`Moon`).
- Abaixo do palco, cartão "Quarto": cores do chão e das paredes (paletas acima) e tamanho (8, 10, 12).
- `?item=ID` abre no modo Decorar com o item na mão. Conflito de `version`: `Aviso` "Este quarto mudou em outra aba.
  Recarregar?". Sair sem salvar: `beforeunload` + `useBlocker`.
- Celular: palco `h-[60dvh]`, gaveta vira faixa inferior de 104 px com rolagem horizontal.

### Reuso

- `app/components/admin/ui.tsx` (`Cabecalho`, `Cartao`, `Abas`, `Botao`, `Selo`, `Vazio`, `Aviso`, `Confirmar`),
  `adminMeta`, `requireAdmin`.
- Envio de imagem: padrão de `app/routes/admin/posts-imagem.ts`, com transparência (`webp({ quality: 85, alphaQuality: 90 })`)
  e `saveOwnMedia("mundo", ...)`.
- `lazy` + `Suspense` do editor de Posts (`app/routes/admin/posts-editar.tsx`); checagem de WebGL, botões de câmera,
  caminho com desvio e animação por código do QG antigo (ler `Office3D.tsx`: `CameraRig`, `Person3D`, `PetMesh`).
- Ícones `lucide-react`.

### Critério de pronto (visual)

- Nenhum item do kit tem canto vivo visível a 1× de zoom; todos têm contorno; o boneco lê como "chibi" (cabeça grande,
  olhos de anime) a 390 px.
- 1440 px: catálogo em 4 colunas com miniaturas reais; montador em 3 colunas; provador com palco grande e lateral de
  380 px; quarto de teste com gaveta aberta.
- 390 px: nenhuma tela rola para o lado (regra de 2026-11-28).
- Tema escuro: painel troca, palco igual.
- Girar até os limites nunca mostra o lado de trás das paredes.
- Quarto de teste com 60 peças + boneco andando: liso no computador do dono; aba oculta = GPU parada.

## Passos

### Entrega 1: motor, banco, catálogo e montador de móveis

1. `npm i three @react-three/fiber @react-three/drei` e `npm i -D @types/three`; conferir `npm view @react-three/fiber peerDependencies`
   (React 19: fiber 9.x, drei 10.x). `npm run build` passa sem mudar nenhuma página.
2. Migration 023 (SQL acima); aplicar local (`npm run db:migrate`); `SHOW CREATE TABLE` das 4.
3. `app/lib/mundo/modelo.ts` (tipos, zod, `caixaDoModelo`, `corDaParte`) + testes (válido, partes demais, cor inválida,
   `perfil` com 17 pontos recusado, caixa de cápsula girada).
4. `grade.ts` (pegada, ocupação, `cabe` com camada de tapete e paredes, `primeiroLivre`, `celulaDoPonto`) + testes.
5. `categorias.ts`, `paletas.ts`, `kit-moveis.ts` (24 itens, tabela abaixo) + teste que valida o kit no zod e no tamanho.
6. `app/server/mundo/catalogo.server.ts`: listar (tipo, status, categoria/slot, coleção, busca, contagens), obter, salvar,
   duplicar, mudar status, apagar (só rascunho sem uso em `place_pieces` nem em `avatars.look`), importar kit (por slug, idempotente).
7. `saveOwnMedia` aceita `"mundo"`; rota `quarto-imagem.ts` (POST, admin, até 4 MB, WebP com transparência, 1024 + 256 px).
8. Rotas em `app/routes.ts`, dentro de `admin` e antes do `*`: `quarto`, `quarto/novo` (`quarto-novo`), `quarto/avatar`,
   `quarto/teste`, `quarto/imagem`, `quarto/:id` (`quarto-editar`). Cada loader e action chama `requireAdmin`
   (os loaders são pedidos por `routePath` com `.data` ao navegar).
9. Tela Catálogo (Tela 1), ações `importar-kit`, `duplicar`, `status`, `apagar` no formato `{ ok, msg }` de Quizzes.
10. `Palco.tsx` (moldura, WebGL, `lazy`, carregando, sem WebGL, botões em HTML ligados por `ref`, tela cheia com Esc).
11. `3d/materiais.ts` (toon com gradiente de 3 tons; contorno por casca invertida via `onBeforeCompile`, que funciona
    também em `InstancedMesh`; `luz` com `MeshBasicMaterial toneMapped={false}`; `vidro` transparente 0,35) e
    `3d/compilar.ts` (partes → geometrias → fusão por acabamento com cor por vértice; cache). Conferir à vista: uma
    caixa com `rr` 0,05 e uma cápsula com contorno sem falhas nas emendas.
12. `3d/Cena.tsx` + `3d/Lugar.tsx` (Canvas ortográfico, luzes dia/tarde/noite, câmera com limites, chão com tábuas,
    paredes arredondadas no topo, grade opcional) e `3d/Item.tsx` (um item solto, seleção de parte, textura de pôster,
    fantasmas dos pontos de interação).
13. `3d/foto.ts` (Canvas do montador com `gl={{ preserveDrawingBuffer: true, alpha: true }}`, câmera fixa, PNG 512).
14. Tela Montador (Tela 2) para **móveis**: estado local, partes, propriedades, editor de perfil, pontos, Ctrl+S, salvar com foto.
15. `admin-nav.ts`: `pronto: true`, `desc: "Mundo otaku: móveis, roupas do boneco, provador e quarto de teste."`.
16. Conferir o chunk: `npm run build`; o código do three (procure `WebGLRenderer` em `build/client/assets`) só aparece
    em `dynamicImports` das rotas `quarto*` no `build/client/.vite/manifest.json`; `/admin/posts` não baixa o three (aba Rede).
17. Commit, push, migration 023 no deploy (log do Coolify), conferir em produção: importar o kit, abrir 3 móveis, salvar um.

### Entrega 2: avatar e roupas

**Feita em 2026-12-01.** Diferenças do plano: o rosto é uma casca na frente da cabeça com UV de projeção frontal (uma
textura por visual, aberta e fechada, trocadas no piscar), não planos por olho; o cabelo é uma calota deslocada para trás
(deixa testa e rosto livres) + mechas em "folha"; as mãos nunca somem (manga comprida esconde só os braços); perfil girado
descrito de cima para baixo é invertido ao desenhar (saia e yukata). O montador de roupa enquadra itens da cabeça pela caixa
do item (chapéu alto, hashi) e usa o mesmo enquadre na miniatura.

18. `app/lib/mundo/avatar.ts`: ossos e pivôs, corpo base em JSON, partes do corpo, slots (com `inteiro` ocupando
    `cima`+`baixo`), `lookSchema`, `lookPadrao`, `sortearLook` + testes (look inválido, slot errado, inteiro limpa cima/baixo).
19. `3d/Avatar.tsx`: monta os ossos, compila por osso o corpo base + itens vestidos (respeitando `esconde`), rosto em
    `CanvasTexture` (6 olhos, 4 sobrancelhas, 5 bocas, bochecha), cores de pele/cabelo/olhos.
20. `3d/animacoes.ts`: parado, andar, sentar, deitar, acenar, com transição de 200 ms; pausa com aba oculta/palco fora da tela.
21. Montador aceita **roupas**: manequim, campo osso, slot, esconde, cores livres, foto enquadrada no slot.
22. `kit-vestiveis.ts` (30 itens, tabela abaixo) + teste; importar pelo catálogo (aba Roupas).
23. `app/server/mundo/avatares.server.ts` (obter/salvar o boneco de teste, `version`) e Tela Provador (Tela 3).
24. Commit, push, conferir em produção (390 e 1440 px, claro e escuro).

### Entrega 3: quarto de teste com o boneco

**Feita em 2026-12-01.** Diferenças do plano: o layout vai inteiro a cada salvar (apaga e grava as peças na mesma transação);
o fantasma é o item normal com contorno rosa (cabe) ou vermelho (não cabe) mais as células, sem transparência; ao colocar,
o item sai da mão e a peça nova fica escolhida; o tamanho do quarto é quadrado (8, 10 ou 12) e as peças que não cabem mais
saem (Ctrl+Z desfaz); as duas paredes usam a mesma cor (a da esquerda um tom mais escura).

25. `app/server/mundo/lugares.server.ts`: `obterLugarTeste()` (cria `places` `kind 'teste'` se não houver), `salvarLugar`
    (valida cada peça com `cabe`, confere `version`, transação; itens `hidden` não entram de novo).
26. `3d/Pecas.tsx`: `InstancedMesh` por item/variante (e por cor livre), mapa `instanceId → peça` para clique; pôsteres soltos.
27. `3d/Colocar.tsx`: planos invisíveis de chão e paredes, fantasma, células verde/vermelho, arrastar, teclado, `invalidate()`.
28. `app/lib/mundo/caminho.ts` (A* em 8 direções sem cortar quina de móvel) + testes; boneco anda, senta e deita pelos `pontos`.
29. Tela Quarto de teste (Tela 4): modos Decorar/Passear, gaveta, desfazer/refazer, cores e tamanho, dia/tarde/noite,
    seguir o boneco, `?item=`, conflito, aviso ao sair.
30. Desempenho: 60 peças + boneco andando; DevTools "Frame rendering stats"; aba oculta pausa.
31. Commit, push, conferir em produção; atualizar `docs/README.md` (status, Próximos passos, Pendências suas) e `docs/banco-de-dados.md`.

### Kit otaku de móveis (passo 5)

Medidas em células (0,5 m). `*` = kit inicial grátis. Tudo arredondado (`rr` ≥ 0,03 em toda caixa), 6 a 40 partes,
pelo menos 2 variantes. Nada de logotipo, nome ou símbolo de anime real.

| # | Item | Categoria · coleção | Tamanho | Ideia |
|---|---|---|---|---|
| 1 | Cama com edredom de onigiri* | cama · cafe | 2 × 4 | colchão fofo, edredom branco com "alga" (cor1), travesseiro; pontos deitar |
| 2 | Futon* | cama · escola | 2 × 4 | colchão baixo, cobertor xadrez em 2 cores; deitar |
| 3 | Kotatsu | mesa · festival | 2 × 2 | tampo, cobertor que cai, tangerinas (esferas laranja); 4 pontos sentar |
| 4 | Escrivaninha de estudos* | mesa · escola | 3 × 2 | tampo a 0,75 m, gaveteiro, pilha de mangás |
| 5 | Cadeira gamer de orelhinhas* | cadeira · idol | 1 × 1 | encosto com orelhas de gato (cor1/cor2); sentar |
| 6 | Mesa de centro com ramen | mesa · cafe | 2 × 1 | tigela (`perfil`), hashis, ovo cortado |
| 7 | Sofá de nuvem* | sofa · magia | 4 × 2 | assento de `forma: nuvem` extrudada; 2 pontos sentar |
| 8 | Pufe de slime | sofa · magia | 1 × 1 | esfera achatada com olhinhos e brilho; sentar |
| 9 | Zabuton | sofa · festival | 1 × 1 | almofada de chão com borla; sentar |
| 10 | Estante de mangás* | estante · escola | 3 × 1 | lombadas de cores variadas, 3 prateleiras |
| 11 | Vitrine de figures | colecao · mecha | 2 × 1 | vidro, 3 figures chibi genéricas (ninja, maga, piloto) |
| 12 | Máquina de gashapon | colecao · festival | 1 × 1 | globo de vidro com cápsulas coloridas, manivela |
| 13 | Maquete de robô gigante | colecao · mecha | 1 × 1 | robô chibi genérico em pose |
| 14 | TV de tubo retrô* | eletronico · escola | 2 × 1 | TV arredondada, tela `luz`, console embaixo |
| 15 | Setup de PC com LED | eletronico · idol | 1 × 1 | gabinete com faixa `luz` (cor2) |
| 16 | Tapete de sakura* | tapete · festival | 4 × 4 | `forma: petala` grande com pétalas menores |
| 17 | Tapete de controle de videogame | tapete · escola | 4 × 3 | contorno arredondado com botões |
| 18 | Luminária de lua* | luz · magia | 1 × 1 | `forma: lua` `luz` sobre haste |
| 19 | Lanterna chōchin | luz · festival | 1 × 1 | `perfil` vermelho `luz` com faixas pretas |
| 20 | Bonsai | planta · festival | 1 × 1 | vaso raso, tronco torto, copas em esferas |
| 21 | Árvore de sakura em vaso* | planta · festival | 1 × 1 | copa de esferas rosas, pétalas no chão |
| 22 | Maneki-neko | decoracao · cafe | 1 × 1 | gato da sorte acenando (animação vem depois) |
| 23 | Pôster de anime* | poster | parede 2 × 6 níveis | moldura arredondada + `plano` com `img` |
| 24 | Janela com noren e vista da cidade* | parede · cafe | parede 3 × 6 níveis | céu `luz` `#ffb38a`, silhuetas de prédios, cortina noren (cor1) |

Exemplo (pufe de slime):

```json
{ "v": 1, "variantes": [{ "nome": "Azul", "cor1": "#4fb3e8" }, { "nome": "Rosa", "cor1": "#f4a6c1" }, { "nome": "Verde", "cor1": "#7ac74f" }],
  "pontos": [{ "tipo": "sentar", "p": [0, 0.32, 0], "r": 0 }],
  "partes": [
    { "f": "esfera", "p": [0, 0.2, 0], "s": [0.46, 0.38, 0.46], "c": "cor1", "a": "brilho" },
    { "f": "esfera", "p": [-0.08, 0.27, 0.2], "s": [0.06, 0.08, 0.03], "c": "#3a2a3a", "sc": false },
    { "f": "esfera", "p": [0.08, 0.27, 0.2], "s": [0.06, 0.08, 0.03], "c": "#3a2a3a", "sc": false },
    { "f": "esfera", "p": [0.1, 0.33, 0.14], "s": [0.07, 0.05, 0.03], "c": "#ffffff", "a": "luz", "sc": false }
  ] }
```

### Kit de vestíveis (passo 22)

30 itens, todos com variantes ou cores livres: **cabelo** (7): curto espetado, longo liso, maria-chiquinha, coque
com hashi, franja reta (hime), rabo de cavalo alto, cacheado volumoso · **cabeça** (5): orelhas de gato, headphone
de gato, laço grande, chapéu de bruxa, faixa ninja lisa · **rosto** (3): óculos redondos, tapa-olho, máscara ·
**cima** (5): camiseta, moletom com capuz e orelhinhas, uniforme marinheiro, gakuran, haori · **baixo** (3): saia
pregueada, shorts, calça · **inteiro** (2): yukata, roupa de piloto de mecha · **calçado** (3): tênis, botas, geta ·
**pescoço** (1): cachecol longo · **costas** (1): mochila randoseru · **mão** (0 no kit; a espada de madeira, a varinha
e o microfone ficam para a loja). Kit inicial grátis (`starter`): 3 cabelos, camiseta, shorts, calça, tênis.

## Riscos e cuidados

- **three fora do lugar:** import não-`type` de `components/mundo/3d` fora do `lazy` leva ~600 KB a todo o painel ou
  quebra o SSR. Passo 16 obrigatório.
- **Contorno por casca invertida:** em formas muito finas (planos, folhas) fica feio; usar `sc: false` nelas. Em
  `InstancedMesh`, o empurrão pela normal precisa vir antes da matriz da instância (`onBeforeCompile` em `#include <begin_vertex>`).
- **Fusão de geometrias:** todas as partes precisam dos mesmos atributos (`position`, `normal`, `color`; `uv` só no plano
  com imagem, que fica fora da fusão). Converter tudo para não indexado ou tudo indexado antes do `mergeGeometries`.
- **Boneco animado gasta GPU contínua:** respeitar a pausa por aba oculta e palco fora da tela.
- **Direitos autorais (tema otaku):** nada de logotipos, nomes, símbolos (ex.: bandana de vila) ou personagens de anime
  reais nos itens e no kit; roupas e figures são "no estilo de". Pôster com imagem: só arte própria ou com licença
  (pergunta 5).
- **React 19.2 + Vite 8:** usar fiber/drei com React 19; conflito de dependência → parar e anotar, sem `--force`.
- **MariaDB:** JSON como texto, sem `CAST(? AS JSON)`.
- **Migration 023 imutável** depois de aplicada; ajustes viram 024. Aplicada no deploy e conferida no log do Coolify.
- **Miniatura transparente** exige `alpha` + `preserveDrawingBuffer` no Canvas do montador.
- **Toque:** `touch-action: none` no Canvas; celular sem rolagem lateral.
- **Testes:** Vitest a partir de `C:\` maiúsculo. `npm run build` antes do push.
- `/quarto` público continua em `ACCOUNT_PENDING` até a entrega 5.

## Como verificar

- `npm test` (C:\ maiúsculo): `modelo`, `grade`, `caminho`, `avatar` e os dois kits verdes.
- `npm run typecheck` e `npm run build`; passo 16.
- Entrega 1: catálogo vazio → "Importar kit" → 24 móveis com miniatura; de novo → "0 novos"; pufe: trocar variante,
  arredondar, salvar → miniatura nova; parte fora do tamanho → aviso e recusa do servidor.
- Entrega 2: provador: vestir cabelo, yukata (some a camiseta e o shorts), tênis; mudar pele e cor do cabelo; cada
  animação; "Sortear"; salvar e recarregar → igual.
- Entrega 3: decorar (cama, tapete de sakura sob o kotatsu, pôster, janela), sobrepor → vermelho; passear: clicar no
  chão (anda desviando), na cadeira (senta), na cama (deita); noite (luminária e TV brilham); salvar, recarregar; duas abas → aviso.
- 390 e 1440 px, claro e escuro; produção: migration no log do Coolify, `/admin/posts` sem three.

## Perguntas em aberto (para o dono)

Bloqueiam o começo:

1. **Como fazer os itens:** formas arredondadas montadas por código (o executor cria, você ajusta no montador) ou
   modelos 3D prontos `.glb` (pacotes grátis ou gerados por IA)? **Recomendado: formas arredondadas por código**, com
   `.glb` só para itens especiais depois (entrega 4). É o único caminho em que móveis, roupas e boneco ficam no mesmo
   estilo sem um modelador.
2. **Traço:** (a) **desenho animado**, com contorno escuro e sombras chapadas em 3 tons (**recomendado**: lê como anime
   em qualquer tamanho); ou (b) **brinquedo de vinil**, sem contorno, sombra suave e um leve brilho.

Bloqueia só a entrega 2 (avatar):

3. **Proporção do boneco:** (a) **chibi, 2,5 cabeças** (**recomendado**: fofo, rosto visível mesmo de longe, roupas
   simples de fazer); ou (b) "anime jovem", 4 cabeças (mais elegante, rosto pequeno de longe, roupas mais trabalhosas).

Não bloqueiam (até a fase de contas/economia):

4. Quarto de **duas paredes** com câmera só pela frente (recomendado) ou quatro paredes?
5. **Pôsteres:** só arte própria/licenciada (recomendado) ou permitir a capa do anime do catálogo (AniList), com risco de direitos?
6. **O quarto volta como jogo** (energia, plantas, produção de moedas)? Recomendado: só decoração, avatar e social.
7. **Pets:** recomendado voltarem depois como item animado, sem fome/felicidade.
8. **Quem tinha móveis no antigo:** recomendado compensar em AP Coins (valor pago, calculado do backup) quando a loja abrir.
9. Quantos quartos por usuário: recomendado 1 grátis e outros comprados (entrega 7).
