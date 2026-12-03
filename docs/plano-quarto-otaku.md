# Plano (temporário): Quarto otaku em 3D com avatar (painel `/admin/quarto` primeiro)

Planejado em 2026-12-01 (planejador) e **revisto no mesmo dia** com a visão nova do dono: tema 100% otaku, visual
arredondado (chibi/brinquedo, nada "quadradão"), **avatar personalizável como peça central** e a arquitetura pronta
para um futuro "metaverso" otaku. Tela 7 da ordem do dono (README, 3b3).

> **Visual trocado em 2026-12-01 (noite), a pedido do dono:** o traço chibi (formas arredondadas, toon, contorno, boneco de 1,10 m) dá
> lugar ao **formato do QG** (blocos, luz e sombra, sem contorno, boneco de ~1,80 m). Veja [plano-quarto-visual-qg.md](plano-quarto-visual-qg.md):
> ele substitui as partes visuais deste plano ("Formato dos itens", corpo do avatar, "Design › Direção visual/Tokens", critério visual).
> Regras, banco, telas e entregas continuam valendo daqui. A entrega 6 (fatias B a G) espera o visual novo.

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
  de 0,25 m. **Em cima de tampo** (entrega 4): `surface_h` e `small` (já na 023) + `surface_cells` (024); peça com `surface = 'sobre'`.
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
| **4** | Itens em cima de tampos, `.glb` para itens especiais, quartos-modelo (vitrine do painel) | 3 | **agora** (pedido do dono em 2026-12-01; 3 fatias: tampos → quartos-modelo → `.glb`) |
| 5 | `/quarto` e "Meu avatar" do usuário, inventário, kit inicial grátis, avatar no perfil (foto do rosto gerada) | contas **importadas** (já estão); o login só para abrir ao público | **agora, com prévia no painel** (decisão do dono em 2026-12-01: tudo pronto atrás do login fechado + "ver como" no `/admin`; 5 fatias, passos 63 a 91) |
| 6 | Visitar quartos (`/u/:username/quarto`), curtidas, vitrine dos melhores (`/quartos`), privacidade, moderação e denúncias | 5; o login só para abrir ao público | **planejada em 2026-12-01**: pronta atrás do login fechado (`VISITAS_ABERTAS = false`) + prévia no painel com `?como`; migration 026; 7 fatias, passos 92 a 124 |
| 7 | Loja (AP Coins/Rubis), coleções por temporada, compensação aos antigos | **economia** | fase da economia |
| 8 | "Metaverso": praça, eventos, lojas, outros jogadores | tudo acima | futuro, plano próprio |

Este plano detalha as entregas **1 a 6** (a 4 na seção "Entrega 4: tampos, .glb e quartos-modelo", passos 32 a 62; a 5 na
seção "Entrega 5: quarto e boneco do usuário (com prévia no painel)", passos 63 a 91; a 6 na seção "Entrega 6: visitar quartos,
curtidas e vitrine dos melhores", passos 92 a 124).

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

### Entrega 4: tampos, .glb e quartos-modelo

Planejada em 2026-12-01 (planejador), depois das entregas 1 a 3 no ar. **Três fatias que vão ao ar uma de cada vez**, na
ordem: **A. tampos** (o que mais muda o quarto, só com código que já existe) → **B. quartos-modelo** (reaproveita o quarto de
teste) → **C. `.glb`** (a mais arriscada; se apertar, para no recorte mínimo descrito nela). Cada fatia termina com build,
commit, push e conferência em produção. Uma migration só (**024**), aplicada na fatia A.

#### Decisões desta entrega (recomendadas; o dono costuma aceitar)

**Tampos (fatia A)**

- **Quem tem tampo:** móvel de chão (não tapete, não "pequeno") com `world_items.surface_h` preenchido = altura do tampo em
  metros (0,10 a 2,40, e no máximo `h × 0,5 + 0,05`). `NULL` = não aceita nada em cima.
- **Quais células do tampo valem:** coluna nova **`world_items.surface_cells`** (migration 024), texto `"i,j;i,j"` com as
  células **locais, sem giro** (i ao longo de x a partir do lado esquerdo, j ao longo de z a partir do fundo, como no modelo).
  `NULL` = todas as células da pegada. Por que coluna e não dentro do JSON do modelo: a migration consegue preencher o kit que
  já está no banco (o JSON não dá para editar com segurança por SQL no MariaDB) e o servidor lê sem abrir o modelo.
- **Item pequeno:** `world_items.small = 1`. Só móvel de chão, `w = d = 1`, `h ≤ 2` (até 1 m), não tapete e **sem tampo**
  (nada de torre). Item pequeno vai no chão como qualquer móvel **ou** em cima de um tampo.
- **Peça "sobre" no banco:** `place_pieces.surface = 'sobre'`, com `x, y` = **célula do chão** (do quarto) onde ela está, `rot`
  0..3. **Sem coluna de peça-mãe:** a base é a única peça de chão não-tapete que ocupa aquela célula (peças de chão não se
  sobrepõem, então nunca há dúvida) e cuja célula local está no tampo. O layout já vai inteiro a cada salvar, então não há
  referência para ficar órfã. A altura vem do `surface_h` da base.
- **Regras:** uma peça pequena por célula de tampo; tampo só aceita item pequeno; peças "sobre" só colidem entre si (camada
  própria, como os tapetes); o boneco não liga para elas (o caminho não muda). **Mover ou girar a base leva os de cima junto**
  (cada um mantém a sua célula local do tampo e gira junto). **Tirar a base tira os de cima junto**, com aviso e Ctrl+Z.
  Diminuir o quarto: base que sai leva os de cima.
- **Desenho:** a peça "sobre" fica em `[(x + 0,5) × 0,5, surface_h da base, (y + 0,5) × 0,5]`, girada `rot × 90°`; instâncias
  como as outras.

**`.glb` (fatia C)**

- **Recorte:** só **móveis** (chão ou parede; nunca roupa, porque não há esqueleto), **1 variante** ("Original", com as cores
  do arquivo), sem cores livres. Pode ter tampo e pontos de interação como qualquer móvel.
- **Limites:** até **300 KB** e **6.000 triângulos**; sem esqueleto (`skins`), sem animação, sem morph targets, sem arquivo
  externo (tudo dentro do `.glb`); texturas só PNG, JPEG ou WebP embutidas. Aceita `EXT_meshopt_compression`,
  `KHR_mesh_quantization`, `KHR_texture_transform` e `EXT_texture_webp`; recusa Draco (`KHR_draco_mesh_compression`) e KTX2
  (`KHR_texture_basisu`) com a mensagem "use compressão meshopt e texturas WebP".
- **Compressão: o arquivo já chega pronto.** Nenhuma dependência nova no servidor (nada de gltf-transform nem meshoptimizer
  no Node). O montador mostra como preparar: abrir em **gltf.report** (site, grátis) ou rodar
  `npx @gltf-transform/cli optimize entrada.glb saida.glb --compress meshopt --texture-compress webp --texture-size 512`
  (conferir os nomes das opções com `--help` na hora de escrever o texto).
- **Validação no servidor sem three:** leitor puro de GLB (`app/lib/mundo/glb.ts`) que lê o cabeçalho e o bloco JSON e conta
  os triângulos pelos `accessors` (o `count` continua no JSON mesmo com meshopt). O navegador também conta (para mostrar), mas
  quem decide é o servidor. Ao salvar o item, o servidor **relê o arquivo** e recalcula triângulos e tamanho (não confia no
  que veio do formulário).
- **Onde fica:** `/media/mundo/<sha1 de 24>.glb` (nome pelo conteúdo, cache de 1 ano como as imagens). O `express.static` já
  manda `model/gltf-binary`.
- **Traço do site:** ao carregar, cada malha vira o material toon do site (cor do material do arquivo; textura de cor, se houver,
  como `map` do `MeshToonMaterial` com o mesmo gradiente de 3 tons), malha com `emissive` vira acabamento `luz`, e ganha o
  **contorno por casca** como as partes (casca com vértices soldados por posição). Malhas sem textura são fundidas numa
  geometria só com cor por vértice (vão para as instâncias como qualquer item); malhas com textura saem uma a uma (como o pôster).
- **Encaixe:** o modelo guarda `glb: { tris, bytes, caixa, escala, desloc, giro, contorno }`. "Ajustar ao tamanho" no montador
  calcula escala uniforme e deslocamento para a caixa do arquivo caber nas células (base em y = 0, centro na pegada; parede: costas
  em z = 0). `caixaDoModelo` passa a entender o `.glb`, então `foraDoTamanho` e o aviso vermelho valem igual.
- **Carregamento sob demanda:** `GLTFLoader` e o `MeshoptDecoder` (`three/examples/jsm/...`) só entram por `import()` dentro de
  `3d/glb.ts`, na primeira vez que um `.glb` aparece. Quarto sem `.glb` não baixa nada a mais.

**Quartos-modelo (fatia B)**

- `places.kind = 'modelo'`, `user_id NULL`, vários. A migration 024 dá a eles **descrição**, **status** (`draft` = Rascunho,
  `active` = Pronto para a vitrine), **foto** (`thumb_url`) e **ordem**. A foto é tirada do palco ao salvar (como a miniatura do montador).
- O editor é o **mesmo do quarto de teste**, extraído para um componente (`EditorLugar`) que as duas rotas usam.
- Ações: novo (vazio, 10 × 10), salvar o quarto de teste como modelo, duplicar, apagar, **copiar para o quarto de teste**
  (substitui o teste inteiro, com confirmação). "Quarto pronto para o usuário" fica para a entrega 5, mas a função de copiar um
  lugar para outro já nasce genérica (`copiarLugar(origem, destino)`).
- **Segurança (achado ao planejar):** hoje o `action` do quarto de teste grava em `Number(f.get("lugar"))`, qualquer id. Com
  quartos de usuário (entrega 5) isso vira um buraco. A rota passa a conferir que o lugar é do painel (`user_id IS NULL` e
  `kind` certo) e a rota de modelo usa o `:id` da URL, nunca o do formulário.

#### Migration 024 (`db/migrations/024_mundo_tampos_modelos.sql`)

```sql
-- 024: quarto otaku, entrega 4 (docs/plano-quarto-otaku.md): células do tampo e quartos-modelo com foto.
ALTER TABLE world_items
  ADD COLUMN surface_cells VARCHAR(255) NULL AFTER surface_h;      -- células do tampo "i,j;i,j" (locais, sem giro); NULL = todas

ALTER TABLE places
  ADD COLUMN description VARCHAR(200) NULL AFTER name,
  ADD COLUMN status VARCHAR(8) NOT NULL DEFAULT 'draft' AFTER description,   -- modelo: draft | active
  ADD COLUMN thumb_url VARCHAR(500) NULL AFTER style,
  ADD COLUMN sort_order INT NOT NULL DEFAULT 0 AFTER thumb_url,
  ADD KEY idx_places_painel (kind, user_id, sort_order);

-- Kit que já está no banco: tampos e itens pequenos (só onde o dono ainda não mexeu).
UPDATE world_items SET surface_h = 0.42 WHERE slug = 'kotatsu' AND surface_h IS NULL;
UPDATE world_items SET surface_h = 0.76, surface_cells = '0,1;1,1;2,0;2,1' WHERE slug = 'escrivaninha-estudos' AND surface_h IS NULL;
UPDATE world_items SET surface_h = 0.33, surface_cells = '1,0' WHERE slug = 'mesa-centro-ramen' AND surface_h IS NULL;
UPDATE world_items SET surface_h = 1.60 WHERE slug = 'estante-mangas' AND surface_h IS NULL;
UPDATE world_items SET small = 1 WHERE slug IN ('maneki-neko', 'bonsai') AND small = 0;
```

- Medidas tiradas de `kit-moveis.ts`: kotatsu (tampo em 0,415; as tangerinas ficam no centro e não encostam nos centros das
  4 células), escrivaninha (tampo em 0,755; livros na célula `0,0` e porta-lápis na `1,0`), mesa de centro (tampo em 0,33;
  copo na célula `0,0`), estante (topo em 1,60). Na escrivaninha a fileira da frente passa ~2 cm do tampo: aceitável.
- `places.status` vale só para `kind = 'modelo'` (teste e quarto de usuário ignoram). Sem `IF NOT EXISTS` (estilo da 015).
- Atualizar `docs/banco-de-dados.md` com as 5 colunas novas.

#### Fatia A: itens em cima de tampos (passos 32 a 42)

32. **Migration 024** (SQL acima); aplicar local (`npm run db:migrate`), `SHOW CREATE TABLE world_items` e `places`, conferir
    os 5 `UPDATE` com `SELECT slug, surface_h, surface_cells, small FROM world_items WHERE surface_h IS NOT NULL OR small = 1`.

33. **`app/lib/mundo/tampo.ts`** (novo, puro) com:
    - `lerCelulasTampo(s: string | null, w, d): [number, number][]` (NULL ou vazio = todas; ignora célula fora da pegada) e
      `escreverCelulasTampo(lista, w, d): string | null` (todas = `null`).
    - `problemaDoTampo(i: { kind, placement, category, w, d, h, surfaceH, surfaceCells, small }): string | null` com as regras
      da seção de decisões (mensagens: "Só móvel de chão tem tampo.", "Tapete não tem tampo.", "Altura do tampo entre 0,10 m e a
      altura do item.", "Marque pelo menos uma célula do tampo.", "Item pequeno ocupa 1 × 1 e tem até 2 de altura.", "Item pequeno
      não tem tampo."). Usada pelo `itemSchema` (servidor) e pelo montador (aviso).
    - Giro das células (mesma convenção de `celulaDoPonto` e `posicaoDaPeca`: giro de `rot × 90°` em Y). Local `(i, j)` →
      deslocamento na pegada `(dx, dy)`: rot 0 → `(i, j)`; rot 1 → `(j, w−1−i)`; rot 2 → `(w−1−i, d−1−j)`; rot 3 → `(d−1−j, i)`.
      Inverso: rot 0 → `i = dx, j = dy`; rot 1 → `i = w−1−dy, j = dx`; rot 2 → `i = w−1−dx, j = d−1−dy`; rot 3 → `i = dy, j = d−1−dx`.
      Funções `celulaLocalDoTampo(base, item, x, y)` e `celulaDoMundoNoTampo(base, item, i, j)`.
    - `baseEm(pecas, itens, x, y, ignorar?: Set<number>): number | null` (índice da peça de chão não-tapete que cobre a célula,
      se tiver `surfaceH` e a célula local estiver no tampo).
    - `deCima(pecas, itens, iBase): number[]` (índices das peças "sobre" daquela base).
    - `levarOsDeCima(pecas, itens, iBase, novaBase): PecaLugar[]` (troca a base e recalcula `x, y` e `rot` de cada peça de cima:
      célula local pelo giro antigo → célula do mundo pelo giro novo; `rot` de cima soma a diferença de giro). Se alguma não
      couber (não deveria), sai.
    - `tirarComOsDeCima(pecas, itens, i): { pecas, junto: number }`.
    - `alturasSobre(pecas, itens): Map<number, number>` (índice da peça "sobre" → `surfaceH` da base).

34. **`grade.ts` e `lugar.ts`:**
    - `Superficie` ganha `"sobre"`. `ItemGrade` ganha `surfaceH?: number | null`, `tampo?: [number, number][] | null` (já lido
      de `surface_cells`) e `small?: boolean`.
    - `celulas`: peça "sobre" devolve `["sobre:x,y"]`.
    - `cabe`: se `nova.surface === "sobre"`: item precisa ser `small`; célula dentro do quarto; `baseEm(...)` não nulo
      (ignorando `ignorar` e as peças "sobre"); nenhuma outra peça "sobre" na mesma célula. Peças "sobre" não colidem com nada de
      chão nem de parede (pular `oi.placement` quando uma das duas é "sobre"). Item `small` no chão segue a regra de chão de sempre.
    - `bloqueadas`: **pular `p.surface === "sobre"`** (hoje só olha `placement === "chao"`; sem isso o item em cima viraria
      obstáculo no chão).
    - `lugar.ts`: `pecaLugarSchema.surface` aceita `"sobre"`; `posicaoDaPeca(peca, item, alturaTampo = 0)` (para "sobre":
      `pos = [(x + 0,5) × CELULA, alturaTampo, (y + 0,5) × CELULA]`, `rotY = rot × π/2`); `conferirLayout` em **duas passadas**
      (primeiro tudo que não é "sobre", depois as "sobre" contra todas as de chão + as "sobre" anteriores), porque a base pode vir
      depois no array; nova `filtrarQueCabem(lugar, pecas, itens): { ficam, fora }` com as mesmas duas passadas (usada ao mudar o
      tamanho do quarto).
    - **Testes** (`tests/mundo-tampo.test.ts`, rodar de `C:\` maiúsculo): ida e volta das células nos 4 giros com a escrivaninha
      3 × 2; `baseEm` com e sem célula no tampo; `cabe` "sobre" (pequeno em célula livre: sim; item grande: não; célula fora da
      lista: não; duas na mesma célula: não; célula do chão sem base: não; base tapete: não); pequeno no chão: sim; `bloqueadas`
      ignora "sobre"; `levarOsDeCima` movendo e girando (rot 0 → 1) a escrivaninha com 2 itens; `tirarComOsDeCima`;
      `conferirLayout` com a peça "sobre" antes da base no array; `filtrarQueCabem` ao encolher de 12 para 8 com a base fora.

35. **Catálogo no servidor** (`catalogo.server.ts`): `Linha`/`COLUNAS`/`ItemMundo` ganham `surface_h` (`surfaceH: number | null`,
    converter de DECIMAL/string com `Number`), `surface_cells` (`surfaceCells: string | null`) e `small`; `itemSchema` ganha
    `surfaceH: z.number().min(0.1).max(2.4).nullable()`, `surfaceCells: z.string().regex(/^\d,\d(;\d,\d)*$/).max(255).nullable()`,
    `small: z.boolean()`, e o `superRefine` chama `problemaDoTampo`; `salvarItem` (UPDATE e INSERT), `duplicarItem` e
    `importarKitMoveis` gravam as 3 colunas (arredondar `surfaceH` a 2 casas). Roupa grava sempre `NULL, NULL, 0`.

36. **Kit** (`kit-moveis.ts`): `ItemDoKit` ganha `surfaceH?`, `surfaceCells?`, `small?` com os mesmos valores da migration
    (kotatsu, escrivaninha, mesa de centro, estante; maneki-neko e bonsai pequenos) e **4 itens pequenos novos** (entram pelo
    "Importar kit", que só insere slugs novos; as miniaturas saem pelo fotógrafo em lote que já existe):

    | Slug | Nome | Categoria · coleção | Tamanho | Ideia (6 a 15 partes, tudo arredondado, 2 ou 3 variantes) |
    |---|---|---|---|---|
    | `pilha-mangas`* | Pilha de mangás | decoracao · escola | 1 × 1 × 1 | 5 caixas 0,18 × 0,035 × 0,26 (`rr` 0,006) empilhadas, cada uma girada ±6° em Y, cores cor1/cor2/`#ffffff`/`#ffd166`/`#3a2a3a`; ~0,2 m |
    | `luminaria-cogumelo` | Luminária de cogumelo | luz · magia | 1 × 1 × 1 | pé em `perfil` branco, chapéu esfera achatada cor1 com `a: "luz"`, 4 bolinhas brancas `sc: false`; ~0,35 m |
    | `figure-maga` | Figure chibi de maga | colecao · magia | 1 × 1 × 1 | mesmo desenho do `figura()` da vitrine em escala ~1,6 (base, corpo cor1, cabeça, cabelo cor2), chapéu `cone` cor1, varinha `capsula` + `forma: estrela` `luz`; ~0,42 m |
    | `despertador-gato` | Despertador de gato | decoracao · escola | 1 × 1 × 1 | corpo `cilindro` deitado (`r: [90, 0, 0]`) cor1, frente branca, ponteiros caixas finas `sc: false`, 2 orelhas `cone`, 2 sinos `esfera` `metal`, pezinhos; ~0,26 m |

    `*` = kit inicial. Preços: 0, 150, 300, 90. O teste do kit (`tests/mundo*.test.ts`) passa a conferir: `problemaDoTampo` nulo em
    todos; pequenos cabem em 1 × 1 com altura ≤ 0,6 m pela `caixaDoModelo`; células do tampo dentro da pegada. Conferir à vista
    que o maneki-neko na célula `1,0` da mesa de centro não encosta nos hashis; se encostar, encurtar os hashis no kit (0,28 → 0,2).

37. **Montador** (`quarto-editar.tsx` + `Montador3D.tsx`), só para móvel de chão, no bloco "Item", logo abaixo do tamanho:
    - Caixa **"Aceita itens em cima (tampo)"**. Marcada: campo "Altura do tampo" (`Num`, metros, passo 0,01, 0,10 a 2,40) com o
      botão pequeno "Usar o topo do item" (preenche com o `max[1]` da `caixaDoModelo`, arredondado a 2 casas) e a grade
      **"Células do tampo"**: botões quadrados de 28 px em `w × d` (grid com `grid-template-columns: repeat(w, 28px)`, fundo do
      lado da parede no alto), ligado `bg-[#4cc98f] border-[#2f9e6c]`, desligado `bg-sunken border-line`, `rounded-md`, `aria-pressed`;
      legenda `text-[0.72rem] text-ink-soft` "Fundo em cima. Desligue as células onde já há algo no tampo."
    - Caixa **"Item pequeno (vai em cima de mesas e estantes)"**, desabilitada com dica quando `w ≠ 1`, `d ≠ 1`, `h > 2`,
      tapete ou com tampo marcado.
    - No palco: com tampo marcado, planos verdes `#4cc98f` com opacidade 0,35 a `surfaceH + 0,004` sobre as células ligadas
      (prop nova `tampo?: { h: number; celulas: [number, number][] }` no `Montador3D`), para alinhar a altura com o desenho.
    - `problemaDoTampo` entra no `problema` (aviso vermelho do palco e Salvar bloqueado), como o `foraDoTamanho`.

38. **Servidor do lugar** (`lugares.server.ts` `salvarLugar`): o `SELECT` dos itens passa a trazer `surface_h, surface_cells,
    small`; o `ItemGrade` montado ganha `surfaceH`, `tampo` (`lerCelulasTampo`) e `small`. O resto (zod com "sobre",
    `conferirLayout` em duas passadas) já cobre a validação. `obterLugar*` lê `surface` "sobre" sem mudança.

39. **3D do quarto** (`Quarto3D.tsx`, `Pecas.tsx`):
    - `ItemQuarto` ganha `surfaceH`, `tampo` e `small` (a rota manda). `Pecas` calcula `alturasSobre` uma vez (`useMemo`) e passa
      a altura para `matrizDe` e para o caminho do pôster (`posicaoDaPeca(p, item, altura)`).
    - **Planos de tampo:** só quando o item na mão é `small`, um plano invisível por base com tampo, deitado a `surfaceH + 0,002`,
      do tamanho da pegada, com `onPointerMove={mover("sobre")}` e `onClick` que coloca. Como ficam acima do chão, o raio do r3f
      acerta neles primeiro; o `stopPropagation` já existente segura o chão. Sem item pequeno na mão, não são desenhados (não
      atrapalham clique em peça nem no chão).
    - `candidato("sobre", ponto)`: célula = `celulaDoMundo(ponto.x, ponto.z)`; devolve `{ surface: "sobre", x, y, rot: mão.rot }`.
      Item pequeno sobre o chão continua usando `candidato("chao")`.
    - Fantasma e células: para "sobre", o `ItemSolto` fica na altura do tampo e o quadrado verde/vermelho de 0,48 m vai a
      `surfaceH + 0,006`. Com item pequeno na mão, as **células livres de todos os tampos** aparecem em verde fraco (`#4cc98f`,
      opacidade 0,18), para mostrar onde dá para pôr.
    - `Destaque` da peça "sobre" na altura certa. **Arrastar uma base:** as peças de cima entram no `pular` enquanto arrasta (somem)
      e reaparecem no lugar novo ao soltar (o `onMover` leva junto). Arrastar uma peça "sobre": mesmo fluxo do item na mão
      (pode ir para outro tampo ou para o chão).
    - Passear: clique numa peça "sobre" anda até perto da base (mesmo caminho do clique em móvel sem ponto).

40. **Tela do quarto de teste** (`quarto-teste.tsx`): `moverPeca` e `tentar` (setas, girar) usam `levarOsDeCima` quando a peça
    tem algo em cima; `tirar` usa `tirarComOsDeCima` e, se `junto > 0`, `setAviso("Saíram também N itens que estavam em cima (Ctrl+Z
    desfaz).")`; `mudarTamanho` usa `filtrarQueCabem`; "Girar" aparece também para peça "sobre" (`surface !== parede_*`); na barra da
    peça escolhida, para "sobre", um texto `text-[0.8rem] text-ink-soft` "Em cima de: <nome da base>". Setas numa peça "sobre"
    movem de célula em célula (só aceita se continuar num tampo). Índices mudam ao tirar: `setSel(null)` como hoje.

41. **Catálogo** (`quarto.tsx`): na linha do cartão, `· tampo` quando `surfaceH` e `· pequeno` quando `small`; chip de filtro
    "Pequenos" ao lado das categorias (`?pequenos=1`), útil para achar o que vai em cima. Gaveta do quarto de teste: chip "Pequenos".

42. `npm test`, `npm run typecheck`, `npm run build`; commit e push; migration 024 no log do Coolify; em produção: "Importar
    kit" (4 novos com miniatura), maneki-neko no kotatsu, pilha de mangás na escrivaninha, mover e girar a escrivaninha (os de cima
    vão junto), tirar (saem junto, Ctrl+Z volta), salvar e recarregar.

#### Fatia B: quartos-modelo (passos 43 a 51)

43. **`lugares.server.ts` generalizado** (sem regra de admin dentro, como hoje):
    - `LugarSalvo` ganha `kind`, `name`, `description`, `status`, `thumbUrl`.
    - `obterLugarPainel(id, kind: "teste" | "modelo"): Promise<LugarSalvo | null>` (`WHERE id = ? AND user_id IS NULL AND kind = ?`);
      `obterLugarTeste()` passa a usá-la por dentro (continua criando o teste na primeira vez).
    - `listarModelos(): Promise<{ id, name, description, status, w, d, thumbUrl, pecas: number, updatedAt }[]>` (um `SELECT`
      com `LEFT JOIN` contando `place_pieces`, `ORDER BY sort_order, id`).
    - `criarModelo(): Promise<number>` (nome "Quarto-modelo N", 10 × 10, `fundo,esq`, `ESTILO_PADRAO`, `status 'draft'`,
      `sort_order` = máximo + 1).
    - `copiarLugar(origem, destino: number | { kind: "modelo"; name: string }): Promise<number>` em transação: copia `w, d, walls,
      style` e todas as peças (`INSERT ... SELECT` de `place_pieces`), soma 1 na `version` do destino; destino novo é criado.
      Serve a "duplicar", "salvar o teste como modelo" e "copiar para o teste" (e, na entrega 5, "começar com um quarto pronto").
      Cópia direta no banco: não passa pela regra "item escondido só fica se já estava" (o modelo já era válido).
    - `apagarModelo(id)` (`DELETE ... WHERE id = ? AND kind = 'modelo' AND user_id IS NULL`; as peças vão pelo `ON DELETE CASCADE`).
    - `salvarLugar(lugarId, layout, version, meta?: { name, description, status })`: com `meta`, valida (nome 2 a 60, descrição
      até 200, status `draft|active`) e grava na mesma transação.
    - `salvarFotoLugar(id, url)` (só `kind = 'modelo'`, `url` começando com `/media/`).

44. **Segurança do quarto de teste** (`quarto-teste.tsx` `action`): antes de `salvarLugar`, conferir com
    `obterLugarPainel(id, "teste")` que o id do formulário é o quarto de teste; senão `{ ok: false, msg: "Quarto não encontrado." }`.

45. **Extrair o editor** para `app/components/mundo/EditorLugar.tsx` (sem three no topo; o `lazy(() => import(".../Quarto3D"))`
    vai junto). É o `Tela` de hoje com props: `titulo`, `desc`, `pilula` (texto da pílula do palco), `dados` (lugar, móveis,
    escondidos, vestíveis, boneco), `acoesExtras?: ReactNode` (botões no `Cabecalho`), `cartaoExtra?: ReactNode` (campos do modelo
    no cartão "Quarto"), `meta?` (nome/descrição/status, enviados junto no salvar) e `fotografar?: boolean`. `quarto-teste.tsx` fica
    só com loader, action e `<EditorLugar ... />`, **sem mudar nada visível** (conferir lado a lado antes de seguir).

46. **Foto do quarto:** `Quarto3D` ganha `foto?: boolean` (passa `foto` ao `Cena`, que liga `preserveDrawingBuffer`; o Canvas
    nasce assim, então o editor de modelo sempre passa `true`) e `limpo?: boolean` (esconde grade, fantasma, destaque, marca e o
    boneco). Depois de salvar com sucesso, se `fotografar`: `limpo = true` → `controle.centralizar()` → 2 `requestAnimationFrame`
    → `controle.foto()` → `limpo = false` → envia para `/admin/quarto/imagem` com `tipo=lugar` e `id`. `quarto-imagem.ts` ganha o
    tipo `"lugar"`: WebP 960 px de largura (`fit: "inside"`, sem aumentar, `quality 82, alphaQuality 85`) + 640 px, `saveOwnMedia("mundo", ...)`,
    e `salvarFotoLugar`. Falhou a foto: o mesmo aviso do montador ("Salvo, mas a foto não foi enviada...").

47. **Rotas** em `app/routes.ts`, dentro de `admin`, **antes de `quarto/:id`** (o React Router já prefere o segmento fixo, mas fica
    explícito): `route("quarto/modelos", "routes/admin/quarto-modelos.tsx")` e `route("quarto/modelos/:id", "routes/admin/quarto-modelo.tsx")`.
    Loaders e actions com `requireAdmin` (pedidos por `routePath` com `.data` ao navegar).

48. **Tela "Quartos-modelo"** (`quarto-modelos.tsx`), desenho abaixo. Action com `intent`: `criar` (→ `redirect` para o editor),
    `do-teste` (copia o quarto de teste para um modelo novo "Modelo de dd/mm" → `redirect`), `duplicar`, `status`, `apagar`,
    `para-teste` (→ `redirect("/admin/quarto/teste")`), no formato `{ ok, msg }` do catálogo.

49. **Editor do modelo** (`quarto-modelo.tsx`): loader `obterLugarPainel(Number(params.id), "modelo")` (404 se não achar) + os
    mesmos dados do teste (móveis, escondidos daquele lugar, vestíveis, boneco). Action `salvar` usa **`params.id`** e manda `meta`.
    `EditorLugar` com `titulo` = nome do modelo, `desc` "Quarto de exemplo para a vitrine. Mesmo editor do quarto de teste.",
    `fotografar`, `acoesExtras` (abaixo) e `cartaoExtra` (abaixo).

50. **Ligações:** no `Cabecalho` do catálogo, botão "Quartos-modelo" (`LayoutGrid`) ao lado de "Quarto de teste"; no quarto de teste,
    botão secundário "Salvar como modelo" (`CopyPlus`, faz o `do-teste` pela rota de modelos; com alterações não salvas, primeiro
    pede para salvar: `Aviso` "Salve o quarto antes de virar modelo."); `admin-nav.ts` `desc`: "Mundo otaku: móveis, roupas do
    boneco, provador, quarto de teste e quartos-modelo."

51. Build, commit, push; em produção: criar 2 modelos, decorar um, salvar (foto aparece na lista), duplicar, marcar como pronto,
    copiar para o teste, apagar a cópia; 390 e 1440 px, claro e escuro.

#### Fatia C: `.glb` para itens especiais (passos 52 a 62)

**Feita em 2026-12-01.** Primeiro no recorte mínimo (sem textura) e, no mesmo dia, com textura: PNG/JPEG/WebP embutidos,
`Compilado.texturizados` (uma malha por vez, com uv) e `materialToonComMapa`. "Ajustar ao tamanho" e emissivo → "luz" também entraram.

52. **`app/lib/mundo/glb.ts`** (puro, sem three, roda no servidor e nos testes): `lerGlb(bytes: Uint8Array): { ok: true; info:
    { tris: number; bytes: number; texturas: number; malhas: number } } | { ok: false; erro: string }`.
    - Cabeçalho: mágica `0x46546C67` ("glTF"), versão 2, comprimento = tamanho do arquivo; 1º bloco JSON (`0x4E4F534A`), 2º BIN
      (`0x004E4942`) opcional. Tamanho > 300 × 1024 → "Arquivo maior que 300 KB."
    - Recusas com mensagem clara: `skins` ("Tem esqueleto: este formato não anima ossos."), `animations` ("Tire as animações
      antes de enviar."), `targets` em alguma primitiva, `buffers[].uri` ou `images[].uri` ("O .glb precisa trazer tudo dentro
      dele."), `images[].mimeType` fora de png/jpeg/webp, `extensionsRequired` fora da lista aceita (Draco e KTX2 com a mensagem
      do meshopt).
    - Triângulos: percorrer os nós da cena 0 (`scenes[scene ?? 0].nodes`, recursivo em `children`) e, para cada nó com `mesh`,
      somar as primitivas: modo 4 (padrão) = `count / 3` do `indices` (ou do `POSITION` sem índice); modos 5 e 6 = `count − 2`;
      modos 0 a 3 (pontos e linhas) = 0. Malha usada por 2 nós conta 2 vezes. Mais de 6.000 → "Tem N triângulos; o limite é 6.000."
    - **Testes** (`tests/mundo-glb.test.ts`): montar no próprio teste um GLB mínimo (um triângulo: JSON + BIN alinhados a 4 bytes)
      e variações: certo (1 triângulo), mágica errada, com `skins`, com `animations`, com `uri` externa, com Draco exigido, malha
      reaproveitada por 2 nós (conta 2), acima de 300 KB (encher o BIN).

53. **`modelo.ts`:** `glbSchema = z.object({ tris: z.number().int().min(1).max(6000), bytes: z.number().int().max(307200), caixa:
    z.object({ min: vec3, max: vec3 }), escala: z.number().min(0.01).max(20), desloc: vec3, giro: z.number().int().min(0).max(3),
    contorno: z.boolean() })`; `modeloSchema` ganha `glb: glbSchema.optional()` e `partes` passa a `min(0)` com `superRefine`: sem
    `glb`, pelo menos 1 parte; com `glb`, `partes` vazio e só 1 variante. `caixaDoModelo`: com `glb`, devolve a `caixa` do arquivo
    girada `giro × 90°` em Y, multiplicada pela `escala` e somada ao `desloc`. Testes no `modelo.test.ts`: modelo `.glb` válido,
    `.glb` com partes recusado, caixa com giro 1 e escala 2.

54. **Envio do arquivo:** em `media-import.server.ts`, `saveOwnModel(key, bytes): Promise<string>` (confere a mágica "glTF",
    grava `/media/mundo/<key>.glb` com o mesmo `tmp` + `rename` do `saveOwnMedia`, devolve o endereço). Rota nova
    `app/routes/admin/quarto-arquivo.ts` (`POST /admin/quarto/arquivo`, `requireAdmin`, `formData`, arquivo até 300 KB,
    `lerGlb`, chave = sha1 do conteúdo em 24 hex) → `{ url, info }` ou `{ erro }` com 400/413/422, `Cache-Control: no-store`. Em
    `routes.ts`, junto de `quarto/imagem`.

55. **Catálogo no servidor:** `Linha`/`COLUNAS`/`ItemMundo` ganham `format` (`"partes" | "glb"`) e `model_url` (`modelUrl`);
    `itemSchema` ganha `format` e `modelUrl` (`/^\/media\/mundo\/[a-f0-9]{24}\.glb$/` ou `null`); regras: `glb` só para `movel`,
    exige `modelUrl` e `model.glb`; `partes` exige `modelUrl = null`. `salvarItem` com `glb`: lê o arquivo do disco
    (`join(mediaDir(), "mundo", nome)`), roda `lerGlb` e **troca** `tris` e `bytes` do modelo pelos do servidor; arquivo sumido →
    "Envie o arquivo 3D de novo.". `duplicarItem` copia `format` e `model_url`. Os `.glb` enviados e não usados ficam no disco
    (poucos KB; anotar para a limpeza de mídias do painel, sem fazer agora).

56. **`app/components/mundo/3d/glb.ts`:** `carregarGlb(url): Promise<Compilado>` com cache por `url`. Dentro: `import()` de
    `three/examples/jsm/loaders/GLTFLoader.js` e `three/examples/jsm/libs/meshopt_decoder.module.js` (`loader.setMeshoptDecoder`),
    `parseAsync` do `ArrayBuffer`. Para cada `Mesh` da cena (com `updateMatrixWorld`): geometria clonada com a matriz do mundo
    aplicada; **sem textura** → `pintar` com a cor do material (e multiplica pelo `COLOR_0`, se houver), `normalizar`, vai para o
    grupo `toon` (ou `luz`, se o material tiver `emissive` diferente de preto); **com textura** → guarda `{ geo (com uv), mapa }` numa
    lista nova `texturizados` do `Compilado`. Contorno: `casca` de cada malha (função já existente em `compilar.ts`, exportar) se
    `glb.contorno`. Por fim aplica `escala`, `giro` e `desloc` do modelo em todas as geometrias. Exportar `useCompilado(item,
    variante, cores)`: `partes` → `compilar` de sempre (síncrono); `glb` → estado que começa `null`, preenche quando carrega e chama
    `invalidate()`.

57. **Desenho com `.glb`:** `ItemSolto` ganha `url?: string | null` e `onPronto?: () => void` e passa a usar `useCompilado`;
    `texturizados` viram `<mesh>` com `MeshToonMaterial({ map, gradientMap: gradienteToon() })` (função nova `materialToonComMapa(mapa)`
    em `materiais.ts`, cache por textura). `Pecas` (`Grupo`): usa `useCompilado`; com `texturizados` vai pelo caminho um a um (como
    `planos`); sem, instâncias de sempre. `Destaque`, fantasma, `Fotografo3D` (`ItemParaFoto.url`; o `Pronto` só conta quadros
    depois do `onPronto` do item) e a foto do montador passam a URL. `ItemQuarto` ganha `format` e `modelUrl`.

58. **Montador, modo "Arquivo 3D"** (desenho abaixo): no bloco "Item" de móvel novo, segmentado **Formato: Formas | Arquivo 3D
    (.glb)** (depois de salvo, fixo, como o tipo). Em "Arquivo 3D", a coluna da direita troca "Partes" pelo bloco "Arquivo 3D"; o
    bloco "Variantes" some (variante única "Original" criada sozinha); "Cores livres" some; tamanho, tampo, pequeno e pontos ficam.
    O palco mostra o `ItemSolto` com a URL (sem clique por parte), o piso das células e o aviso vermelho de `foraDoTamanho`.
    Fluxo: escolher o arquivo → `POST /admin/quarto/arquivo` → com a `url`, o navegador carrega (`carregarGlb` sem escala), mede a
    caixa com `Box3().setFromObject` (já com as matrizes dos nós) e grava `model.glb = { ...info, caixa, escala: 1, desloc: [0,0,0],
    giro: 0, contorno: true }` e `modelUrl`; "Ajustar ao tamanho" recalcula `escala` e `desloc` a partir dessa caixa.

59. **Catálogo e gaveta:** `Selo tom="info"` "3D" no cartão de item `.glb`; a linha do cartão mostra `· 4.210 triângulos`.

60. **Conferir o carregamento sob demanda:** `npm run build`; no `build/client/.vite/manifest.json`, o `GLTFLoader` e o
    `meshopt_decoder` só aparecem como `dynamicImports` do chunk do 3D; na aba Rede, o quarto de teste sem `.glb` não baixa esses
    arquivos e, ao pôr um item `.glb`, baixa uma vez.

61. **Arquivo de teste:** usar um modelo **CC0** pequeno (Kenney ou Quaternius; guardar a origem e a licença no nome do item ou no
    commit) passado no gltf.report com meshopt; conferir que chega abaixo de 300 KB e 6.000 triângulos. Não pôr o `.glb` no git
    (vai pelo envio do montador).

62. `npm test`, `npm run typecheck`, `npm run build`; commit e push; em produção: enviar o `.glb`, ajustar ao tamanho, salvar
    (miniatura sai), colocar 3 cópias no quarto de teste (instâncias), girar, noite (partes `emissive` brilham); enviar um arquivo
    com animação e um de 500 KB e ver as mensagens; atualizar `docs/README.md` e `docs/banco-de-dados.md`.

**Recorte mínimo da fatia C, se apertar:** sem textura (arquivo com textura recusado: "Por enquanto, só .glb sem textura: as cores
vêm dos materiais."), sem `emissive` → `luz`, sem "Ajustar ao tamanho" (escala e deslocamento à mão). Continua valendo: limites,
validação no servidor, traço toon + contorno, instâncias e carregamento sob demanda.

#### Design da entrega 4

**Direção visual:** nada de identidade nova: tudo segue o kit do painel (`app/components/admin/ui.tsx`) e o palco de anoitecer já
aprovado. O que é novo precisa parecer "da casa": o tampo usa o mesmo verde/vermelho da colocação; a lista de quartos-modelo é uma
**vitrine de fotos de quartos** sobre o gradiente do palco (o quarto "acende" no cartão como no editor). Hierarquia na lista: (1) a
foto do quarto, (2) o nome e o estado (Pronto/Rascunho), (3) números e ações.

**Tokens reaproveitados:** palco `linear-gradient(180deg, #2b2147 0%, #4a2f5e 55%, #c9798a 100%)`; células livre `#4cc98f`, ocupada
`#ff5a4f`, seleção `#ff9a90`; cartão `rounded-[14px] border border-line bg-surface`, hover `border-brand/40` +
`shadow-[0_6px_18px_rgba(28,20,20,.10)]`, foto sobe 2 px (`group-hover:-translate-y-0.5`, 150 ms); `Selo` ok/neutro/info;
`prefers-reduced-motion`: sem o deslocamento.

**Tela "Quartos-modelo" `/admin/quarto/modelos`:**

1. `Link` "← Catálogo" (`ArrowLeft`, `text-[0.85rem] font-semibold text-ink-soft hover:text-ink`, como no montador) acima do
   `Cabecalho` "Quartos-modelo", desc "Quartos de exemplo montados por você: vitrine e inspiração. Um dia, viram quartos prontos
   para o usuário."; ações: **"Novo quarto-modelo"** (primário, `Plus`), "Do quarto de teste" (`CopyPlus`, cria um modelo com o que
   está salvo no teste), "Quarto de teste" (`Home`, link).
2. Segmentado de status (o mesmo componente/estilo do catálogo): Todos · Prontos · Rascunhos, com contagem (`?status=`). Só aparece
   com 1 modelo ou mais.
3. Grade `grid gap-4 sm:grid-cols-2 lg:grid-cols-3` (1 coluna abaixo de 640 px). **Cartão** (`<li>` `group relative flex flex-col`,
   mesmo acabamento do `CartaoItem`):
   - Foto: `Link` para o editor com `aspect-[16/10] overflow-hidden rounded-t-[14px]` e o gradiente do palco no fundo; `<img
     object-contain>` (a foto é transparente em volta do quarto). Sem foto: ícone `Home` `size-10 text-white/60` centrado + "Sem
     foto ainda" `text-[0.75rem] text-white/70` (a foto sai ao salvar o quarto). No canto de cima à esquerda, sobre a foto, o `Selo`
     "Pronto" (`ok`) ou "Rascunho" (`neutro`).
   - Corpo `p-3 flex flex-col gap-1.5`: nome `text-[0.95rem] font-bold leading-snug` (link, `hover:underline`, quebra em vez de
     cortar); linha `text-[0.75rem] text-ink-soft tabular-nums` "10 × 10 · 23 peças · editado em 01/12"; descrição
     `text-[0.8rem] text-ink-soft line-clamp-2` (se houver).
   - Rodapé `mt-auto flex items-center gap-2 pt-1`: `Botao` "Editar" (`Pencil`, `!h-9`, href) e, à direita, o botão de 3 pontos
     (`MoreVertical`, `size-8 rounded-full`, `Loader2` girando enquanto a ação roda). Menu (`w-56`, mesmo estilo do catálogo):
     Duplicar (`Copy`), Copiar para o quarto de teste (`Home`), Marcar como pronto (`CheckCircle2`) / Voltar para rascunho
     (`CircleDashed`), Apagar (`Trash2`, cor `text-brand`).
   - Erro de ação: `text-[0.75rem] text-brand dark:text-glow` dentro do cartão (como no catálogo).
   - Foco do teclado: `focus-visible:ring-2 ring-brand/50` no link da foto e no nome.
4. **Vazio:** `Vazio` com ícone `LayoutGrid`, título "Nenhum quarto-modelo ainda", texto "Monte quartos de exemplo para mostrar o
   que dá para fazer. Comece do zero ou a partir do quarto de teste.", ações "Novo quarto-modelo" (primário) e "Do quarto de teste".
   Filtro sem resultado: "Nenhum modelo com esse estado." + "Ver todos".
5. **Erro de banco:** `Aviso tom="erro"` "Não consegui carregar os quartos-modelo agora. Tente recarregar."
6. **Confirmações** (`Confirmar`): apagar ("Apagar “<nome>”?", "O quarto e as peças dele saem de vez. Os móveis continuam no
   catálogo.", tom perigo); copiar para o teste ("Trocar o quarto de teste?", "O quarto de teste atual é substituído por
   “<nome>”. Se ele tiver algo que você quer guardar, salve-o como modelo antes.", botão "Trocar", tom primário).
7. **390 px:** 1 coluna, foto inteira, ações do `Cabecalho` quebram em linhas (o `Cabecalho` já faz), menu abre dentro da largura
   (`right-2`), nada rola para o lado.

**Editor do modelo `/admin/quarto/modelos/:id`:** o editor do quarto de teste com: pílula do palco "<nome> · 23 peças"; ações extras
no `Cabecalho` (depois de Salvar/Desfazer/Refazer): "Copiar para o teste" (`Home`, com a mesma confirmação) e menu "Mais" com
Duplicar e Apagar; no cartão "Quarto", antes de Chão/Paredes/Tamanho, um grupo "Modelo" com Nome (`input` `h-9`, máx. 60), Descrição
(`input`, máx. 200, placeholder "Ex.: quarto de estudante com kotatsu") e o segmentado Rascunho | Pronto. Mudar esses campos marca
"não salvo" e entra no desfazer como o resto. Depois de salvar, a pílula mostra "Salvo às 14:32" e a foto vai sozinha. "← Quartos-modelo"
acima do título.

**Montador, tampo (passo 37):** descrito no passo; a grade de células fica num `fieldset` com `legend` "Células do tampo".

**Montador, bloco "Arquivo 3D" (passo 58)**, na coluna da direita (300 px):

- **Sem arquivo:** zona de soltar `rounded-xl border-2 border-dashed border-line bg-sunken p-5 text-center`, ícone `Box` `size-8
  text-ink-soft`, "Solte o .glb aqui ou **escolha um arquivo**" (o trecho em negrito é o `<label>` do `input type=file accept=".glb,model/gltf-binary"`),
  e abaixo `text-[0.72rem] text-ink-soft` "Até 300 KB e 6.000 triângulos, sem animação. Prepare no gltf.report com compressão meshopt."
  Arrastando por cima: `border-brand/60 bg-brand-soft`. Enviando: `Loader2` girando + "Conferindo o arquivo…". Erro: `Aviso tom="erro"`
  com a mensagem do servidor e a zona continua.
- **Com arquivo:** linha com nome do arquivo (truncado) e "Trocar" (`RefreshCw`); dois medidores (rótulo `text-[0.75rem]`, valor
  `tabular-nums` à direita, barra `h-1.5 rounded-full bg-sunken` com preenchimento `bg-ok` até 80% e `bg-warn` de 80% a 100%):
  "Tamanho 182 / 300 KB" e "Triângulos 4.210 / 6.000"; linha "Texturas: 1" ou "Sem textura".
- **Encaixe:** botão "Ajustar ao tamanho" (`Maximize2`, largura toda), `Num` Escala (0,01 a 20, passo 0,01), `Trio` Deslocamento (m),
  botões "Girar 90°" (`RotateCw`), caixa "Contorno de desenho" (ligada por padrão; desligar em modelos muito finos). Embaixo, a caixa
  do arquivo em metros `text-[0.72rem] text-ink-soft` "0,62 × 0,48 × 0,40 m".
- **Carregando no palco:** `Loader2` no centro do palco (o mesmo estado de carregando do `Palco`); falha ao carregar no navegador:
  `Aviso tom="erro"` "Não consegui abrir este .glb no navegador." e Salvar bloqueado.

**Critério de pronto (visual):**

- 1440 px: maneki-neko e pilha de mangás em cima da escrivaninha, apoiados (nem flutuando nem afundando mais que 5 mm), com contorno;
  com item pequeno na mão, as células livres dos tampos aparecem em verde fraco e a célula sob o mouse em verde forte (ou vermelho).
- Girar a escrivaninha com 2 itens em cima: os itens continuam nas mesmas células do tampo (o lado das gavetas segue vazio).
- Lista de quartos-modelo em 3 colunas com fotos reais do quarto sobre o gradiente; 390 px em 1 coluna sem rolagem lateral.
- Item `.glb` no quarto com o mesmo traço (toon de 3 tons + contorno escuro) dos itens de partes, lado a lado, de dia e de noite.
- Tema escuro: painel troca, palco e fotos iguais.

#### Arquivos afetados (entrega 4)

Novos: `db/migrations/024_mundo_tampos_modelos.sql`; `app/lib/mundo/tampo.ts`, `app/lib/mundo/glb.ts`; `tests/mundo-tampo.test.ts`,
`tests/mundo-glb.test.ts`; `app/components/mundo/EditorLugar.tsx`, `app/components/mundo/3d/glb.ts`; `app/routes/admin/quarto-modelos.tsx`,
`quarto-modelo.tsx`, `quarto-arquivo.ts`.

Alterados: `app/lib/mundo/grade.ts`, `lugar.ts`, `modelo.ts`, `kit-moveis.ts`; `app/server/mundo/catalogo.server.ts`, `lugares.server.ts`;
`app/server/content/media-import.server.ts` (`saveOwnModel`); `app/components/mundo/3d/Quarto3D.tsx`, `Pecas.tsx`, `Item.tsx`,
`Montador3D.tsx`, `Fotografo3D.tsx`, `compilar.ts` (exportar `casca`, `pintar`, `normalizar`; `Compilado.texturizados`), `materiais.ts`;
`app/routes/admin/quarto.tsx`, `quarto-editar.tsx`, `quarto-teste.tsx`, `quarto-imagem.ts`; `app/routes.ts`; `app/lib/admin-nav.ts`;
os testes do kit e do modelo; `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md`.

#### Riscos e cuidados (entrega 4)

- **`bloqueadas` e "sobre":** esquecer de pular as peças "sobre" faz o boneco desviar de um maneki-neko que está em cima da mesa.
  Teste do passo 34 obrigatório.
- **Ordem no array:** a peça "sobre" pode vir antes da base no array (por exemplo, a mesa foi tirada e posta de novo, ou o item
  pequeno foi arrastado de um tampo para outro mais antigo). Por isso `conferirLayout` e `filtrarQueCabem` em duas passadas; sem
  isso o servidor recusaria layouts válidos.
- **Giro das células:** a convenção tem que ser a mesma de `posicaoDaPeca` (giro em Y de `rot × 90°`). Testar os 4 giros e conferir
  à vista com a escrivaninha, que é assimétrica.
- **Planos de tampo e clique:** só desenhar com item pequeno na mão; senão eles roubam o clique das peças (seleção e arraste).
- **Migration 024 imutável depois de aplicada** (a 023 também segue intocada); ajustes viram 025. Aplicada no deploy, conferir no
  log do Coolify. `DECIMAL` chega como texto no `mysql2`: converter com `Number()`.
- **Kit no banco x kit no código:** a 024 preenche o que já está no banco; o `kit-moveis.ts` cobre instalações novas. Os 4 itens novos
  só entram com "Importar kit" (pendência do dono depois do deploy).
- **`.glb` e direitos:** só modelos **CC0** ou feitos pelo dono/IA com direito de uso; nada de personagem, logotipo ou símbolo de
  anime real (mesma regra do kit). Guardar a origem.
- **`.glb` grande no navegador:** mesmo com 300 KB, textura de 2048 px pesa na GPU; o texto de preparo pede `--texture-size 512`.
- **Contorno em `.glb`:** malhas finas (folhas, cabelo em planos) ficam com casca feia; daí a caixa "Contorno de desenho".
- **Quantização:** com `KHR_mesh_quantization` a escala costuma ir para o nó; a caixa usada no encaixe vem do `Box3` do navegador
  depois de carregar (já com as matrizes), não do JSON.
- **Rota `quarto/modelos` x `quarto/:id`:** conferir que `/admin/quarto/modelos` abre a lista e não o montador (o loader do
  montador daria 404 com id `NaN`).
- **`preserveDrawingBuffer` só no editor de modelo** (custa um pouco de GPU; o quarto de teste segue sem).
- **Loaders com `routePath` (`.data`) e `npm run build` antes do push**, como sempre. Vitest a partir de `C:\` maiúsculo.

#### Como verificar (entrega 4)

- `npm test` (`C:\` maiúsculo): `mundo-tampo`, `mundo-glb`, modelo e kits verdes; `npm run typecheck`; `npm run build`; passo 60.
- Fatia A: passos 32 e 42; tentar pôr a cadeira gamer (não pequena) no tampo → vermelho; dois itens na mesma célula → vermelho;
  passear: o boneco passa ao lado da escrivaninha sem desviar de nada a mais; salvar, recarregar, tudo no mesmo lugar e altura;
  enviar à mão um layout com "sobre" sem base (DevTools, `fetch` do formulário) → o servidor recusa.
- Fatia B: passo 51; trocar o `lugar` do formulário do quarto de teste para o id de um modelo (DevTools) → "Quarto não encontrado.";
  `/admin/quarto/modelos/999` → 404.
- Fatia C: passo 62; aba Rede (passo 60); um `.glb` com Draco → mensagem do meshopt.
- 390 e 1440 px, claro e escuro, em todas as telas tocadas.

#### Perguntas em aberto (entrega 4)

Nenhuma bloqueia; sem resposta, o executor segue com a recomendada.

1. **Tirar a base:** os itens de cima (a) **saem junto** (**recomendado**: simples, e Ctrl+Z desfaz) ou (b) caem no chão ao lado?
2. **Quem faz os `.glb`:** (a) **você escolhe/gera o arquivo (CC0 ou IA) e prepara no gltf.report; o servidor só confere**
   (**recomendado**: nada de dependência nova no servidor) ou (b) o servidor comprime sozinho (mais uma dependência e mais CPU na VPS)?
3. **Quartos-modelo "Prontos":** servem só de vitrine no painel por enquanto (**recomendado**); na entrega 5 decidimos se o usuário
   pode "começar com um quarto pronto" a partir deles.

### Entrega 5: quarto e boneco do usuário (com prévia no painel)

**Feita em 2026-12-01.** Diferenças do plano: a fatia B virou a prop `usuario` no `EditorLugar` e um `Provador` extraído
(`app/components/mundo/Provador.tsx`) com modo usuário, em vez de quebrar em várias peças; o retrato vai por rotas só de
recurso (`/admin/users/:id/avatar/rosto` e `/quarto/avatar/rosto`), porque um `fetch` comum para a página não devolve JSON.

Planejada em 2026-12-01 (planejador). **Decisão do dono (2026-12-01): "Fazer agora, com prévia".** O login de usuários
continua fechado (decisão de 2026-11-29, Parte B do [plano-contas-fase2.md](plano-contas-fase2.md)); esta entrega deixa o
quarto e o boneco de cada usuário **prontos atrás do login fechado** e dá ao administrador uma **prévia "ver como"** no painel,
que grava de verdade no quarto e no boneco do usuário escolhido. Quando a Parte B abrir o login, as rotas públicas já funcionam.

#### Objetivo

Cada um dos 171 usuários importados passa a ter (sob demanda) um quarto otaku, um boneco e um inventário. O admin abre a ficha
de qualquer usuário em `/admin/users/:id`, entra em "Ver quarto como ele" / "Ver avatar como ele" e usa **as mesmas telas que o
usuário vai usar**, com as mesmas regras do servidor (só itens que ele tem).

#### Contexto (o que existe e o que muda)

- **Contas:** `users` (016), `profiles` (017, `avatar_url` = foto importada), `wallets` (019) estão no banco. O administrador
  entra pelas variáveis `ADMIN_*` e **não tem linha em `users`**: `getViewer` devolve `{ id: "admin" }`
  (`app/server/auth/viewer.server.ts`). Nenhum usuário consegue entrar hoje.
- **Mundo:** `places` (`user_id` nulo = painel; `kind` `teste|modelo`), `place_pieces`, `avatars` (`UNIQUE user_id`, o de teste
  tem `user_id NULL`), `world_items.starter` (kit inicial: 12 móveis e 7 roupas). Servidor sem regra de admin dentro
  (`app/server/mundo/*.server.ts`); editor de lugar em `app/components/mundo/EditorLugar.tsx`; provador em
  `app/routes/admin/quarto-avatar.tsx`.
- **Quarto do site antigo: não existe no banco novo.** A importação enxuta (decisão de 2026-11-29 em [decisoes.md](decisoes.md))
  deixou de fora `otaku_rooms`, `room_*` e pets; `legacy_rows` ficou sem uso. Os dados só estão no `.backup` do PC do dono.
  Consequência: nesta entrega **não há nada a converter nem a mostrar** do quarto antigo; a compensação em AP Coins (entrega 7)
  terá de ler o `.backup` (anotado nos riscos).
- **Rotas públicas:** `/quarto` está em `ACCOUNT_PENDING` (`app/routes.ts`) → "volta em breve" (200, `noindex`, cache de 60 s
  da CDN). `/u/:username` e `/perfil` também (o perfil público é a entrega B4 da Parte B).
- **Cache:** `server-app.js` põe `no-store` + `noindex` só em `/admin`, `/api`, `/login`, `/sair` (com `.data`). Regra da Parte B:
  rota que lê sessão entra nessa regex **antes** de ganhar loader com sessão.

#### Decisões desta entrega (recomendadas; o dono costuma aceitar)

**Dados por usuário**

- **Quarto:** `places` com `user_id = <id>`, `kind = 'quarto'`, nome "Meu quarto". **Um por usuário nesta entrega** (os extras
  são da entrega 7), garantido no servidor (transação com `SELECT ... FROM users WHERE id = ? FOR UPDATE` antes de criar), sem
  `UNIQUE` no banco (a 7 vai permitir vários).
- **Criado na primeira visita, com escolha:** se ainda não há quarto, a tela mostra "Escolha como começar": até 3
  **quartos-modelo "Prontos" que só usam itens do kit inicial ativos** (calculado no servidor; um modelo com item comprável não
  aparece) + "Começar do zero". Se nenhum modelo serve, o quarto vazio é criado direto, sem a tela. Resolve a pergunta 3 da
  entrega 4 ("começar com um quarto pronto").
- **Tamanho do quarto do usuário:** só 8, 10 ou 12 (quadrado), paredes `fundo,esq` fixas. Os três grátis (pergunta 2).
- **Boneco:** `avatars.user_id = <id>`; sem linha = visual padrão na versão 0; o primeiro salvar cria a linha (corrida entre
  abas → erro de chave única vira "mudou em outra aba").
- **Inventário: tabela nova agora (migration 025, `world_inventory`)**, mesmo sem loja. Por quê: a regra de posse precisa
  existir desde o primeiro salvar do usuário (senão a entrega 7 teria de reabrir tudo), e o admin precisa testar a posse com
  itens que não são do kit. Uma linha por usuário e item, com `qty` (móveis podem ter várias cópias; roupa usa 1). O kit inicial
  **não** entra na tabela: é sempre disponível, sem limite de cópias.
- **Regra de posse (servidor, função pura em `app/lib/mundo/posse.ts`):** para cada item usado, conta as cópias `n` e exige
  `n ≤ limite`, onde `limite = ∞` se o item é `starter` e `active`; senão `limite = max(qty no inventário, cópias que já estavam
  salvas neste quarto)`. Item `draft` nunca entra (só fica se já estava, até `antes`). Assim: tirar um item do kit inicial ou do
  inventário **não arranca** o que o usuário já tinha posto; só impede pôr mais. Boneco: a mesma regra com `n = 1` por slot e
  `antes` = o item que já estava vestido naquele slot.
- **Dar e tirar itens pelo painel:** a ficha do usuário ganha "Dar item" (origem `painel`) e "Tirar 1". Serve para testar agora,
  para suporte e, na entrega 7, para a compensação. Tirar não mexe no quarto (regra acima).
- **Foto do rosto:** ao salvar o boneco, o navegador tira um **retrato** (Canvas escondido de 512 px, rosto de frente, fundo
  transparente) e envia; o servidor grava WebP 256 px + 96 px em `/media/mundo/` e guarda em `avatars.face_url` (coluna nova da
  025). Uso agora: ficha do usuário no painel e a tela "Meu avatar". Uso na B4: o perfil público mostra a foto importada
  (`profiles.avatar_url`) e, **quem não tem foto, o rosto do boneco**; a escolha "usar meu boneco como foto" vai para
  `/configuracoes` (pergunta 3).
- **Sem foto do quarto do usuário nesta entrega** (`preserveDrawingBuffer` custa GPU e só a vitrine da entrega 6 precisa).

**Rotas do usuário (atrás do login fechado)**

- `/quarto` = **Meu quarto** (decorar e passear, gaveta "Meus itens" só com o que ele tem) e `/quarto/avatar` = **Meu avatar**
  (provador só com o que ele tem). Mesmo prefixo para uma regra só de cache.
- **Visitar o quarto de outro usuário fica para a entrega 6** (junto com curtidas e vitrine; precisa decidir privacidade,
  denúncia e endereço). Nada de `/u/:username/quarto` agora.
- **Comportamento hoje:** as duas rotas saem de `ACCOUNT_PENDING` e ganham módulos próprios. O loader chama
  `obterUsuarioLogado(request)` (arquivo novo `app/server/auth/usuario.server.ts`), que **hoje devolve sempre `null`** (o comentário
  diz que a B2 passa a ler a sessão). Sem usuário: a página mostra o mesmo conteúdo do "volta em breve" de hoje (status 200,
  `noindex`), e, se quem abriu é o admin das variáveis, um aviso a mais com link para `/admin/users`. Action sem usuário: 403.
- **Cache:** `quarto` entra na regex de `no-store` + `noindex` do `server-app.js` no mesmo commit em que o loader passa a chamar
  `getViewer` (`/quarto`, `/quarto.data`, `/quarto/avatar`, `/quarto/avatar.data`). Perde-se o cache de 60 s da CDN numa página
  `noindex`: sem custo de SEO.
- **Menus:** nada muda agora (o item "Quarto Otaku" continua `soon` + `auth`; o teste `tests/nav.test.ts` continua passando).
  Na B5 (abertura): tirar o `soon` e pôr "Meu avatar" no `USER_MENU` (anotado no plano das contas).

**Prévia do admin ("ver como")**

- Rotas dentro de `admin`: `/admin/users/:id/quarto` e `/admin/users/:id/avatar`. Cada loader e action: `requireAdmin` primeiro;
  depois `usuarioParaPrevia(params.id)` (id no formato `^[0-9a-f-]{36}$` e existente em `users`; senão 404; conta `excluido` → 404
  "Conta excluída: sem prévia"). **O id do usuário vem só da URL**; o formulário nunca diz de quem é o quarto, e o id do lugar
  vindo do formulário é ignorado (o servidor acha o quarto pelo `user_id`).
- Sem sessão de usuário, sem cookie novo, sem tocar no login. O admin continua sendo `{ id: "admin" }`.
- As telas da prévia renderizam **os mesmos componentes da página pública** (`QuartoDoUsuario`, `AvatarDoUsuario`), dentro do
  painel, com uma faixa de aviso "Prévia: você está vendo como <nome>" acima. O que se testa é o que o usuário vai ver.
- Cada gravação pela prévia escreve uma linha no log do servidor (`[mundo] admin salvou o quarto de <id>`); o registro em tabela
  (`admin_log`) vem com a B1.

**Reuso**

- `EditorLugar` é quebrado em 3 peças reutilizáveis **sem mudar nada visível no painel**: `useEditorLugar` (estado, desfazer,
  colocar/mover/tirar/girar, tamanho, teclado, salvar, aviso ao sair), `PalcoLugar` (palco + sobreposições + `Quarto3D` + barra
  "Colocando") e `GavetaItens` (gaveta com posse opcional). O painel continua com `EditorLugar`; o usuário ganha `QuartoDoUsuario`.
- O provador é quebrado em `Vestir.tsx` (abas, grade, Base, Ajustes) usado pelo provador do painel e por `AvatarDoUsuario`.
- Servidor: núcleo de gravação de layout extraído de `salvarLugar` (`gravarLayout`); funções de usuário num arquivo novo
  `app/server/mundo/usuario.server.ts` (sem regra de quem pode: as rotas conferem, como no resto do mundo).

#### Migration 025 (`db/migrations/025_mundo_inventario.sql`)

```sql
-- 025: quarto otaku, entrega 5 (docs/plano-quarto-otaku.md): inventário do mundo e retrato do boneco.
-- O kit inicial (world_items.starter = 1) não entra aqui: é sempre disponível, sem limite de cópias.
CREATE TABLE IF NOT EXISTS world_inventory (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  qty SMALLINT UNSIGNED NOT NULL DEFAULT 1,           -- cópias que o usuário tem (roupa: 1)
  source VARCHAR(12) NOT NULL DEFAULT 'painel',       -- última origem: painel | loja | evento | compensacao
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, item_id),
  KEY idx_world_inventory_item (item_id),
  CONSTRAINT fk_world_inventory_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_world_inventory_item FOREIGN KEY (item_id) REFERENCES world_items(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE avatars
  ADD COLUMN face_url VARCHAR(500) NULL AFTER look;   -- retrato do rosto (/media/mundo/...), tirado ao salvar o boneco
```

- `user_id` com `CHARACTER SET ascii`, igual a `users.id` e a `places.user_id` (FK exige o mesmo conjunto de caracteres).
- Linha com `qty = 0` não deve existir: "Tirar 1" na última cópia apaga a linha.
- O extrato de compras (quem deu/comprou, quando, por quanto) vem com a economia (entrega 7); `source` guarda só a última origem.
- 023 e 024 continuam intocadas. Atualizar `docs/banco-de-dados.md` (tabela nova + coluna).

#### Fatia A: dados e regras do usuário, sem tela (passos 63 a 68)

63. **Migration 025** (SQL acima); `npm run db:migrate` local; `SHOW CREATE TABLE world_inventory` e `avatars`.

64. **`app/lib/mundo/posse.ts`** (novo, puro):
    - `type InfoPosse = { nome: string; starter: boolean; status: "draft" | "active" | "hidden" }`.
    - `limiteDe(info, qty, antes): number` com a regra da seção de decisões (`Infinity` para kit inicial ativo).
    - `contar(itens: number[]): Map<number, number>`.
    - `conferirPosseLayout(pecas: { item: number }[], info: Map<number, InfoPosse>, posse: Map<number, number>, antes: Map<number, number>): string | null`.
      Mensagens: item sem info → "Um item do quarto não existe mais."; `limite = 0` → "Você não tem “<nome>”."; acima do
      limite → "Você tem <qty> de “<nome>” e o quarto usa <n>.".
    - `conferirPosseLook(look: Look, info, posse, antes: Look | null): string | null` (cada slot conta 1; `antes` conta o item do
      mesmo slot no visual salvo). Mensagem: "Você não tem “<nome>”."
    - `problemaDoTamanhoUsuario(w, d): string | null` (`w === d` e em `TAMANHOS_QUARTO`; senão "Tamanho de quarto inválido.").
    - **Testes** `tests/mundo-posse.test.ts` (rodar de `C:\` maiúsculo): kit inicial ativo com 30 cópias passa; kit inicial
      `hidden` só até `antes`; item com `qty 2` e 3 cópias recusa com a mensagem certa; item sem posse e sem `antes` recusa; item
      sem posse com `antes = 1` e 1 cópia passa (regra "não arranca"); `draft` novo recusa; `draft` com `antes` passa; look com
      roupa do kit passa; look com roupa sem posse recusa; look com roupa sem posse que já estava vestida no mesmo slot passa;
      tamanho 10×10 passa, 10×8 e 14×14 recusam.

65. **`catalogo.server.ts`:**
    - `itensParaUsuario(tipo, userId): Promise<(ItemMundo & { qtd: number | null })[]>`: `status = 'active' AND (starter = 1 OR id IN
      (SELECT item_id FROM world_inventory WHERE user_id = ?))`, `LEFT JOIN world_inventory` para a `qty`; `qtd = null` quando
      `starter = 1` (sem limite), senão a `qty`. Ordem `sort_order, id`.
    - `infoPosse(ids: number[]): Promise<Map<number, InfoPosse>>` (um `SELECT id, name, starter, status ... WHERE id IN (...)`).
    - `itensParaDar(): Promise<{ id; name; kind; thumbUrl }[]>` (`status = 'active' AND starter = 0`).
    - `apagarItem` também recusa item que está em algum `world_inventory` (antes do `DELETE`; a FK `RESTRICT` daria erro feio).

66. **`lugares.server.ts`:** extrair o miolo de `salvarLugar` para `gravarLayout(conn, linhaLugar, layout, opcoes: { meta?: MetaLugar;
    posse?: { info; posse; antes } })` (valida itens, cores livres, `conferirLayout`, e, se `posse`, `conferirPosseLayout`; grava). `salvarLugar`
    do painel passa a chamar `gravarLayout` **sem mudar o comportamento** (os testes e o quarto de teste continuam iguais). Exportar
    também `copiarPecas(conn, origem, alvo)` (o `INSERT ... SELECT` que hoje está dentro de `copiarLugar`) e `montarLugar` (o `montar`
    de hoje), e aceitar `kind: "quarto"` no tipo `LugarSalvo`.

67. **`app/server/mundo/usuario.server.ts`** (novo; sem regra de quem pode, as rotas conferem):
    - `usuarioParaPrevia(id: string): Promise<{ id; nome; username; avatarUrl; status } | null>` (`users` + `profiles`; `nome` =
      `display_name || username || "Usuário"`; nunca devolve e-mail para as telas do mundo).
    - `obterQuartoDoUsuario(userId): Promise<LugarSalvo | null>` (`WHERE user_id = ? AND kind = 'quarto' ORDER BY id LIMIT 1`).
    - `opcoesIniciais(): Promise<ModeloResumo[]>`: modelos `active` cujas peças são **todas** de itens `starter = 1 AND status =
      'active'` (`NOT EXISTS (SELECT 1 FROM place_pieces pp JOIN world_items wi ON wi.id = pp.item_id WHERE pp.place_id = p.id AND
      (wi.starter = 0 OR wi.status <> 'active'))`), no máximo 3, `ORDER BY sort_order, id`, e só com `w = d` em 8/10/12.
    - `criarQuartoDoUsuario(userId, modeloId: number | null): Promise<number>` em transação: trava a linha do usuário
      (`SELECT id FROM users WHERE id = ? FOR UPDATE`); se já tem quarto, devolve o id dele (duas abas não criam dois); se
      `modeloId`, confere que está em `opcoesIniciais()` (senão erro "Esse quarto pronto não está disponível."), cria o lugar com
      `w, d, walls, style` do modelo e chama `copiarPecas`; senão cria vazio 10 × 10 com `ESTILO_PADRAO`.
    - `salvarQuartoDoUsuario(userId, layout, version)`: em transação, `SELECT ... FROM places WHERE user_id = ? AND kind = 'quarto'
      ORDER BY id LIMIT 1 FOR UPDATE` (o id do formulário não é usado), `problemaDoTamanhoUsuario`, monta `posse` (`world_inventory`
      do usuário), `antes` (contagem das peças salvas deste lugar) e `info` (`infoPosse`), e chama `gravarLayout` com `posse`.
    - `inventarioDoUsuario(userId)` (itens com nome, tipo, miniatura, `qty`, `source`, `updated_at`), `darItem(userId, itemId, qty)`
      (`INSERT ... ON DUPLICATE KEY UPDATE qty = LEAST(qty + VALUES(qty), 999), source = 'painel'`; recusa item `starter` ou não
      `active`: "Esse item já é do kit inicial." / "Item indisponível."), `tirarItem(userId, itemId)` (`qty - 1`; chegando a 0, `DELETE`).
    - `resumoMundo(userId)`: `{ quarto: { w, d, pecas, updatedAt } | null; boneco: { faceUrl, updatedAt } | null; inventario; kit: { moveis, roupas } }`.

68. **`avatares.server.ts`:** `obterBonecoDoUsuario(userId): Promise<Boneco & { faceUrl: string | null }>` e
    `salvarBonecoDoUsuario(userId, look, version)` (lê o visual salvo para o `antes`, `conferirLook` com os itens do usuário +
    os já vestidos, `conferirPosseLook`, `version` como no de teste; `INSERT` na primeira vez com `user_id`; erro `ER_DUP_ENTRY` →
    conflito), `salvarRostoDoUsuario(userId, url)` (`UPDATE avatars SET face_url = ? WHERE user_id = ?`, só `/media/mundo/`).
    `editor-lugar.server.ts`: `dadosDoQuartoUsuario(userId, lugar)` = móveis de `itensParaUsuario("movel")` (com `qtd`) + os que já
    estão no quarto e saíram da lista (como `escondidos`), roupas de `itensParaUsuario("vestivel")` + as vestidas, boneco do usuário.
    `npm test`, `npm run typecheck`, `npm run build`; commit e push; migration 025 no log do Coolify. Nada visível muda.

#### Fatia B: peças compartilhadas, sem mudança visível (passos 69 a 71)

**Feita em 2026-12-01 de outro jeito:** em vez de quebrar o `EditorLugar` em três peças, ele ganhou a prop `usuario` (gaveta
"Meus itens" com cópias livres, pílula de salvar no palco, "Guardar", sem botões de painel, salvar em `acao` sem id de lugar,
abre em Passear). O painel continua igual; menos arquivos e menos risco. O provador segue o mesmo caminho na fatia D.

69. **Quebrar `EditorLugar.tsx`** em `app/components/mundo/useEditorLugar.ts` (hook com tudo que hoje é estado e ação: `estado`,
    `mudar`, `desfazer`, `refazer`, `colocar`, `moverPeca`, `tirar`, `girar`, `mudarTamanho`, `enviar`, teclado, `beforeunload`,
    `useBlocker`, `?item=`), `PalcoLugar.tsx` (o `Palco` com as sobreposições, o `Quarto3D` lazy e a barra "Colocando"; props para
    esconder botões: `botoesCamera: "todos" | "basicos"`, `pilula`, `extraSobre?: ReactNode`) e `GavetaItens.tsx` (a `Gaveta` de hoje
    com `titulo` ("Catálogo" | "Meus itens"), `posse?: Map<number, { qtd: number | null; usados: number }>` e `rodape?: ReactNode`).
    O hook aceita `podeColocar?: (item) => boolean` (no usuário: ainda há cópia livre). `EditorLugar` fica só montando as três peças.
70. **Quebrar o provador:** `app/components/mundo/Vestir.tsx` com `Vestir({ roupas, look, onChange, mostrarRascunho, vazio })`
    (abas, grade, "Nada", Base, Ajustes, Bolinha, Chip, CorLivre, ícones) e `quarto-avatar.tsx` passa a usá-lo.
    `Palco.tsx` ganha `semWebGL?: ReactNode` (texto do cartão sem WebGL; padrão o de hoje).
71. Conferir lado a lado, antes e depois, `/admin/quarto/teste`, um modelo e `/admin/quarto/avatar` a 1440 e 390 px (decorar, passear,
    gaveta, desfazer, salvar, provador). `npm test`, typecheck, build; commit e push.

#### Fatia C: prévia do quarto do usuário no painel (passos 72 a 78)

72. **Componentes do usuário** em `app/components/mundo/usuario/` (sem three no topo): `CabecalhoMundo.tsx`, `QuartoDoUsuario.tsx`,
    `PrimeiraVisita.tsx`, `PilulaSalvar.tsx` (desenho abaixo). `QuartoDoUsuario({ dados, acao, linkAvatar, emPainel })`: usa
    `useEditorLugar` + `PalcoLugar` + `GavetaItens` (título "Meus itens", `posse` calculada de `qtd` e das peças do estado), **sem**
    "Abrir no montador", "Esvaziar", rascunhos e `?item=`. "Tirar do quarto" vira **"Guardar"** (`PackageOpen`). Salvar manda
    `{ intent: "salvar", version, layout }` para `acao` (sem id de lugar).
73. **Rota `app/routes/admin/usuario-quarto.tsx`** (`/admin/users/:id/quarto`): loader `requireAdmin` → `usuarioParaPrevia` (404) →
    `obterQuartoDoUsuario`; sem quarto: `opcoesIniciais()`; se vazia, `criarQuartoDoUsuario(id, null)` e segue; devolve
    `{ alvo, dados | null, opcoes }`. Action (`requireAdmin` + `usuarioParaPrevia` de novo): `criar` (`modelo` = número ou vazio) →
    `redirect` para a mesma página; `salvar` → `salvarQuartoDoUsuario(params.id, ...)` no formato `{ ok, msg, version?, conflito? }`.
    `meta`: `adminMeta("Quarto de <nome> · prévia")`.
74. **Faixa da prévia** `app/components/admin/FaixaPrevia.tsx` (desenho abaixo), no topo das duas rotas da prévia.
75. **Ficha do usuário** (`usuario.tsx`): loader soma `resumoMundo(id)` e `itensParaDar()` (em `try`; falha não derruba a ficha);
    cartão **"Mundo otaku"** (desenho abaixo) na coluna da direita, logo acima de "Atividade"; `action` nova com `requireAdmin`,
    id da URL, intents `dar-item` (`item`, `qtd` 1 a 20) e `tirar-item` (`item`), formato `{ ok, msg }`.
76. **Rotas** em `app/routes.ts`, dentro de `admin`, **antes de `users/:id`**: `route("users/:id/quarto", "routes/admin/usuario-quarto.tsx")`,
    `route("users/:id/avatar", "routes/admin/usuario-avatar.tsx")` (a da fatia D; criar o arquivo com um loader 404 provisório ou
    adicionar a rota só na fatia D).
77. **Segurança, à mão (DevTools):** no `fetch` do salvar da prévia, mandar um `lugar` de outro quarto (é ignorado); trocar o
    `:id` da URL por um id inexistente → 404; pôr no layout um item não-kit sem dar → "Você não tem “…”."; dar 1 cópia → passa
    com 1, recusa com 2; tirar a cópia → o quarto salvo continua com 1 (não arranca), mas não aceita pôr de novo depois de guardar.
78. `npm test`, typecheck, build; conferir no `build/client/.vite/manifest.json` que o chunk de `routes/admin/usuario` (a ficha) não
    importa o three (só `usuario-quarto` por `dynamicImports`); commit, push; em produção: abrir 2 usuários, escolher um quarto pronto
    num e "do zero" no outro, decorar, salvar, recarregar.

#### Fatia D: avatar do usuário e retrato (passos 79 a 84)

79. **`app/components/mundo/3d/Retrato3D.tsx`** (no molde do `Fotografo3D`): `div` fixa escondida de 512 × 512, `Cena` com `foto`,
    `sempre`, `giroLivre`, `alvo = [0, 0.86, 0]`, `extensao = 0.62`, `inicio = [0.9, 1.0, 7.6]` (de frente, um pouco à direita),
    `Avatar` com o `look`, `congelado` (parado, olhos abertos), espera 4 quadros (`Pronto`) → `controle.foto()` → `onFoto(png)`.
80. **`app/components/mundo/usuario/AvatarDoUsuario.tsx`** (`{ dados, acao, linkQuarto, emPainel }`): `CabecalhoMundo` + palco do
    `Provador3D` + `Vestir` (só roupas do usuário, `mostrarRascunho = false`, texto de slot vazio) + `PilulaSalvar` + cartão "Seu
    retrato". Depois de salvar com sucesso: monta `Retrato3D` (lazy) → envia `FormData { intent: "rosto", arquivo }` para `acao`
    → mostra o rosto novo. "Sortear" sorteia **só entre o que ele tem** (`sortearLook(roupasDoUsuario, ...)`).
81. **`app/server/mundo/rosto.server.ts`:** `processarRosto(bytes: Buffer): Promise<string>`: até 1 MB, `isImageBytes`, sem animação,
    `sharp` → 256 × 256 `fit: "contain"` fundo transparente, WebP `quality 85, alphaQuality 90` + mini 96 px, chave sha1 de 24,
    `saveOwnMedia("mundo", chave, principal, mini)`. Erros com `MediaError` como em `quarto-imagem.ts`.
82. **Rota `app/routes/admin/usuario-avatar.tsx`** (`/admin/users/:id/avatar`): loader `requireAdmin` → `usuarioParaPrevia` →
    roupas do usuário + boneco; action com intents `salvar` (`salvarBonecoDoUsuario(params.id, ...)`) e `rosto` (multipart: arquivo →
    `processarRosto` → `salvarRostoDoUsuario(params.id, url)` → `{ ok, faceUrl }`; sem boneco salvo → "Salve o avatar primeiro.").
83. Cartão "Mundo otaku" da ficha mostra o retrato (`face_url`) ou o marcador vazio.
84. `npm test`, typecheck, build; commit, push; em produção: vestir um usuário com o kit, salvar, ver o retrato na tela e na ficha;
    tentar vestir (DevTools) uma roupa fora do kit sem dar → recusa; dar a roupa → aparece na aba e salva.

#### Fatia E: rotas públicas atrás do login fechado (passos 85 a 90)

85. **`app/server/auth/usuario.server.ts`** (novo): `type UsuarioLogado = { userId: string; nome: string; username: string | null }`;
    `obterUsuarioLogado(request): Promise<UsuarioLogado | null>` → **`return null`** com o comentário "Parte B (B2): ler a sessão do
    banco. Até lá ninguém entra como usuário; o admin das variáveis não é usuário."; `exigirUsuario(request)`: se `null`, `throw
    data("Login fechado", { status: 403 })`; em POST confere `sameOrigin` (como `requireAdmin`).
86. **`server-app.js`:** a regex da linha 54 vira `/^\/(admin|api|login|sair|quarto)(\.data)?(\/|$)/` (mesmo commit do passo 87).
87. **Rotas públicas:** extrair o corpo de `contas-em-breve.tsx` para `app/components/ContasEmBreveConteudo.tsx` (`{ label, invite }`),
    sem mudar o visual. `app/routes/quarto.tsx` e `app/routes/quarto-avatar.tsx`: loader → `obterUsuarioLogado`; `null` →
    `{ fechado: true, label: "Quarto Otaku" | "Meu avatar", admin: hasRole(await getViewer(request), "admin") }`; com usuário →
    os mesmos dados da prévia (fatias C e D) com `userId` da sessão. Component: fechado → `ContasEmBreveConteudo` + (admin) `Notice
    tone="ok"` "Você entrou como administrador, que não é uma conta de usuário. Para ver o quarto de alguém, abra a ficha em Usuários." com
    link `/admin/users`; aberto → `QuartoDoUsuario` / `AvatarDoUsuario` com `acao` = `/quarto` / `/quarto/avatar`. Actions:
    `exigirUsuario` e as mesmas funções da prévia com `u.userId`. `meta`: título + `robots noindex` sempre.
88. `app/routes.ts`: tirar `"quarto"` de `ACCOUNT_PENDING`; `route("quarto", "routes/quarto.tsx")` e `route("quarto/avatar",
    "routes/quarto-avatar.tsx")` antes do `...ACCOUNT_PENDING.map`. Conferir que nenhum sitemap lista `/quarto`.
89. Conferir: `curl -sI https://animeprofile.com.br/quarto` e `/quarto.data` e `/quarto/avatar` → 200, `Cache-Control: no-store`,
    `X-Robots-Tag: noindex, nofollow`; janela anônima mostra o "volta em breve" igual ao de hoje; logado como admin aparece o aviso;
    `POST /quarto` (DevTools) → 403. No manifesto, o chunk de `routes/quarto` não contém `WebGLRenderer`.
90. `npm test`, typecheck, build; commit, push.

#### Fatia F: fechamento (passo 91)

91. `docs/README.md` (status, Próximos passos, Pendências suas), `docs/banco-de-dados.md` (025), `docs/decisoes.md` (diferenças do
    plano, se houver) e, no [plano-contas-fase2.md](plano-contas-fase2.md), conferir a nota da Parte B (B2 troca o `return null` de
    `obterUsuarioLogado`; B4 usa `face_url`; B5 tira o `soon` do Quarto Otaku e põe "Meu avatar" no menu do usuário).

#### Design da entrega 5

**Direção visual:** as telas do usuário são **do site público**, não do painel: faixa escura do topo (`bg-night`, como o
`PageHeader`) que "abraça" o palco de anoitecer, cartões claros `rounded-2xl` e botões do site (`rounded-[9px]`). O clima é "entrar no
seu cantinho": o palco é grande e vem primeiro; tudo o mais é discreto. Evitar: cara de painel (selos, tabelas, cabeçalho branco com
muitos botões), texto técnico ("layout", "versão", "slot"). Hierarquia: (1) o quarto/boneco no palco, (2) o "Salvar" quando há
mudança e o seletor Decorar/Passear, (3) gaveta, estilo e retrato.

**Tokens** (de `app/app.css`, claro/escuro automáticos; nada de cor nova fora do palco):

- Página: `bg-paper`; container `mx-auto max-w-[1328px] px-4 sm:px-8 lg:px-14`.
- Faixa: `bg-night text-night-ink`, brilho `bg-[radial-gradient(620px_320px_at_85%_0%,rgba(194,53,43,.38),rgba(13,13,16,0)_70%)]`,
  `rounded-b-[28px]` (no painel, `emPainel`: `rounded-[18px]`), sombra `shadow-[0_24px_50px_rgba(60,20,20,.16)]`.
- Palco: `CEU` (`#2b2147 → #4a2f5e → #c9798a`), igual nos dois temas, sobreposições do kit do palco (`bg-[#1c1528]/80`, foco `ring-[#ff9a90]`).
- Cartões: `rounded-2xl border border-line bg-surface p-4`; títulos de cartão `text-[0.8rem] font-bold tracking-[0.08em] uppercase text-ink-soft`.
- Botões: primário `h-11 rounded-[9px] bg-brand px-5 font-bold text-brand-ink hover:brightness-110`; secundário `h-11 rounded-[9px]
  border border-line bg-surface px-5 font-semibold hover:bg-sunken`; pequeno `h-9 px-3 text-[0.85rem]`. Foco `focus-visible:ring-2 ring-brand/50`.
- Destaques do mundo (já usados): livre `#4cc98f`, seleção `#ff9a90`. Retrato: círculo com `background: CEU` e `ring-4 ring-paper`.
- Fonte: Sora (a do site). Microanimações: cartões `transition 150ms`, pílula de salvar entra de baixo (`translate-y-2 → 0`,
  `opacity 0 → 1`, 180 ms); `prefers-reduced-motion`: sem deslocamento.

**`CabecalhoMundo`** (`{ aba: "quarto" | "avatar", titulo, texto, linkQuarto, linkAvatar, emPainel }`):

- Faixa com `pt-6 pb-16 sm:pt-8 sm:pb-20` (o palco sobe `-mt-12` sobre ela, `relative z-[1]`).
- Esquerda: rótulo `text-[0.85rem] font-bold text-glow` "Quarto Otaku"; `h1` `text-[1.9rem] sm:text-[2.4rem] font-extrabold
  tracking-[-0.03em] leading-[1.05]` "Meu quarto" / "Meu avatar"; texto `mt-2 text-[0.95rem] text-white/75 max-w-[52ch]`: quarto
  "Decore do seu jeito e passeie com o seu boneco."; avatar "Monte o boneco que representa você no Anime Profile."
- Direita (abaixo no celular, `mt-4`): abas em pílula `inline-flex rounded-full bg-white/10 p-1`, dois links `h-9 rounded-full px-4
  text-[0.85rem] font-semibold` com ícone (`Home` "Meu quarto", `Shirt` "Meu avatar"); ativo `bg-white text-[#1c1414]`, inativo
  `text-white/80 hover:bg-white/10`; `aria-current="page"` no ativo.

**Tela "Meu quarto"** (`/quarto` e `/admin/users/:id/quarto`):

1. `CabecalhoMundo` (aba quarto).
2. **Palco** `-mt-12`, `h-[64dvh] min-h-[380px] lg:h-[calc(100dvh-260px)] lg:min-h-[560px]`. Ao abrir: modo **Passear** e o boneco
   acena (pergunta 1). Sobreposições:
   - em cima à esquerda: pílula "Meu quarto · 12 peças";
   - em cima ao centro (≥ 640 px; abaixo, embaixo da pílula): Decorar (`Sofa`) | Passear (`Footprints`);
   - em cima à direita: Dia/Tarde/Noite;
   - embaixo à esquerda: ≥ 640 px todos os botões de câmera do painel; < 640 px só Centralizar e Seguir (girar e aproximar são com os dedos);
     em Passear, "Acenar" (`Hand`);
   - embaixo à direita: tela cheia (já do `Palco`);
   - embaixo ao centro: **`PilulaSalvar`** (abaixo);
   - boneco ainda no visual padrão (nunca salvo): faixa `Sobreposicao` em cima ao centro, abaixo do seletor, "Seu boneco está com o
     visual padrão." + link `font-semibold underline` "Montar meu avatar"; botão `X` fecha (só nesta visita).
   - sem WebGL: "Seu navegador não mostra 3D. Tente outro navegador ou ative a aceleração de hardware."
3. **`PilulaSalvar`** (mesma no avatar): `Sobreposicao` `bottom-3 left-1/2 -translate-x-1/2` (< 640 px: `bottom-14`), aparece em Decorar
   sempre e em Passear só com mudança. Conteúdo: Desfazer (`Undo2`) e Refazer (`Redo2`) como `BotaoPalco`; texto `text-[0.78rem]`
   "Mudanças não salvas" (quando há); botão "Salvar" `h-8 rounded-full bg-brand px-4 text-[0.8rem] font-bold text-white`
   (`Loader2` girando enquanto salva; desabilitado sem mudança). Depois de salvar: "Salvo" com `Check` por 2 s e a pílula volta ao
   estado sem mudança (em Passear, some). Ctrl+S salva. Erro: `Notice tone="erro"` (`app/components/form.tsx`) acima do palco com a mensagem; conflito com o
   botão "Recarregar".
4. **Barra da peça escolhida** (Decorar), cartão `rounded-2xl ... px-4 py-2.5 flex flex-wrap items-center gap-2`: nome `font-bold`
   (+ "Em cima de: …"), bolinhas das variantes (28 px), botões pequenos secundários "Girar" (`RotateCw`) e "Guardar" (`PackageOpen`).
5. **Gaveta "Meus itens"** (Decorar): ≥ 1280 px coluna de 300 px à direita do palco (mesma altura); < 1280 px faixa abaixo do palco com
   rolagem horizontal própria (cards de 80 px). Cabeçalho "Meus itens" + contagem; busca; chips (Tudo, Pequenos, categorias que ele
   tem). Card: miniatura sobre `bg-sunken` com o brilho radial branco, borda `border-line`, hover `border-brand/40`, na mão
   `border-brand`. Selo no canto (`rounded-full bg-ink/75 px-1.5 text-[0.65rem] font-bold text-surface`): itens com limite mostram
   as cópias livres ("×2"); kit inicial não mostra nada. Sem cópia livre: `opacity-45`, `cursor-not-allowed`, selo "no quarto",
   `title` "Todas as suas cópias já estão no quarto. Guarde uma para mover." Rodapé `text-[0.75rem] text-ink-soft` "Itens novos
   chegam com a loja, em breve." Vazio (não deveria acontecer, o kit existe): "Seus itens aparecem aqui."
6. **Cartão "Estilo do quarto"** abaixo: Chão, Paredes (as paletas do painel, bolinhas de 32 px) e Tamanho (8 × 8, 10 × 10,
   12 × 12, pílulas `h-9`; ativa `bg-brand text-brand-ink`). Mudar tamanho que tira peças: aviso `rounded-xl border border-line bg-sunken px-3 py-2 text-[0.85rem]` com `X` para fechar, "N peças foram guardadas por falta
   de espaço (Ctrl+Z desfaz)."
7. Sair com mudança: confirmação no estilo do site (`role="dialog"`, cartão `rounded-2xl bg-surface p-5 max-w-sm`, "Sair sem salvar?",
   "As mudanças do quarto se perdem.", botões "Continuar aqui" (secundário) e "Sair" (primário)).
8. Carregando: o `Loader2` do palco. Erro ao carregar (loader): cartão `rounded-2xl` com `Notice tone="erro"` "Não consegui abrir o seu
   quarto agora. Tente recarregar." no lugar do palco.

**`PrimeiraVisita`** (sem quarto e com modelos que servem): no lugar do palco, a mesma moldura `CEU` `rounded-[14px] -mt-12 p-5 sm:p-8`,
texto branco centrado: ícone `Sparkles` `size-8 text-[#ffd166]`, `h2` `text-[1.5rem] font-extrabold` "Seu quarto otaku está te
esperando", `p text-white/75` "Escolha um começo. Depois você muda tudo do seu jeito." Grade `mt-6 grid gap-4 sm:grid-cols-2
lg:grid-cols-4` (até 3 modelos + "do zero"). Card de modelo: `button` `rounded-2xl border border-white/15 bg-white/10 p-3 text-left
transition hover:bg-white/15 hover:-translate-y-0.5 focus-visible:ring-2 ring-[#ff9a90]`, foto `aspect-[16/10] object-contain`, nome
`font-bold`, descrição `text-[0.85rem] text-white/70 line-clamp-2`, rodapé "Começar com este →" `text-[0.85rem] font-semibold
text-[#ffd0cb]`. Card "Começar do zero": `border-dashed border-white/30 bg-transparent`, ícone `Plus` `size-8` no lugar da foto, texto
"Um quarto vazio de 10 × 10 para montar peça por peça." Escolhido: o card mostra `Loader2` e os outros ficam `opacity-50
pointer-events-none`. Erro: `Notice tone="erro"` abaixo da grade. 390 px: 1 coluna.

**Tela "Meu avatar"** (`/quarto/avatar` e `/admin/users/:id/avatar`):

1. `CabecalhoMundo` (aba avatar).
2. `-mt-12 grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]`: palco do provador (`h-[55dvh] min-h-[340px] lg:h-[calc(100dvh-260px)]
   lg:min-h-[560px]`, pedestal, Corpo/Rosto em cima à direita, animações embaixo à esquerda, `PilulaSalvar` embaixo ao centro).
3. Cartão "Vestir" (`rounded-2xl`, `lg:max-h-[calc(100dvh-260px)] lg:overflow-y-auto`):
   - no topo, bloco **"Seu retrato"**: círculo de 56 px (`CEU` de fundo, `ring-4 ring-paper`, imagem `object-cover`), título
     `font-bold` "Seu retrato", texto `text-[0.8rem] text-ink-soft` "Aparece no seu perfil. Muda quando você salva o avatar."
     Sem retrato: ícone `UserRound` branco no círculo e "Salve o avatar para gerar o seu retrato." Gerando: `Loader2` sobre o
     círculo. Falhou: texto `text-brand dark:text-glow` "O retrato não foi atualizado. Salve de novo para tentar."
   - ações pequenas à direita do título "Vestir": "Sortear" (`Shuffle`) e "Tirar tudo" (`Eraser`), botões pequenos secundários;
   - `Vestir` com as 11 abas (as vazias continuam clicáveis) e a grade de 3 colunas; aba sem item: "Você ainda não tem itens de
     <rótulo>. Novos itens chegam com a loja." Nenhum selo "Rascunho".
4. Celular: palco em cima, cartão embaixo, abas em rolagem horizontal; nada rola para o lado da página.

**`FaixaPrevia`** (só no painel, acima do `CabecalhoMundo`): `flex flex-wrap items-center gap-3 rounded-[14px] border border-warn/40
bg-warn/10 px-4 py-3 text-[0.9rem]`; ícone `Eye` `text-warn`; retrato ou foto de 28 px (`Avatar` de `usuario-ui`); texto "**Prévia:**
você está vendo como **<nome>** (@user). O que salvar aqui vale para a conta dele, que ainda não consegue entrar."; à direita links
`font-semibold` "Quarto" · "Avatar" (o atual sem link) e "← Voltar à ficha". Em 390 px quebra em linhas.

**Cartão "Mundo otaku" da ficha** (kit do painel: `Cartao titulo="Mundo otaku" icone={Sofa}`):

- Linha de cima: retrato 64 px (círculo `CEU`; sem retrato, `UserRound` branco) + `dl` curta: "Quarto" → "10 × 10 · 12 peças · salvo em
  01/12" ou "Ainda não criado"; "Avatar" → "salvo em 01/12" ou "visual padrão".
- Botões: `Botao icone={Home} href=".../quarto"` "Ver quarto como <primeiro nome>" e `Botao icone={Shirt}` "Ver avatar como <primeiro nome>".
- **Inventário**: subtítulo `text-[0.7rem] font-bold tracking-[0.08em] uppercase text-ink-soft`; texto fixo `text-[0.8rem] text-ink-soft`
  "Kit inicial: 12 móveis e 7 roupas, sempre disponíveis."; lista `divide-y divide-line` de linhas `flex items-center gap-2 py-1.5`:
  miniatura 36 px `rounded-lg bg-sunken`, nome (`[overflow-wrap:anywhere]`), "× 2" `tabular-nums`, `Selo` com a origem (Painel `neutro`,
  Loja `info`, Evento `ok`, Compensação `aviso`), botão "Tirar 1" (`Minus`, `!h-8`). Vazio: "Nenhum item além do kit inicial."
- **Dar item**: `form` em linha (`flex flex-wrap gap-2`): `select` nativo `h-9 rounded-lg border border-line bg-surface` com `optgroup`
  Móveis/Roupas (só ativos fora do kit), número `w-20` (1 a 20), `Botao variante="primario" icone={Gift}` "Dar". Resposta em `Aviso`
  `ok`/`erro` curto abaixo. Nota `text-[0.75rem] text-ink-soft`: "Tirar do inventário não tira do quarto: o item fica até a pessoa guardá-lo."

**Critério de pronto (visual)**

- 1440 px, tema claro e escuro: faixa escura com o título e as abas, o palco subindo sobre ela, gaveta "Meus itens" de 300 px à direita
  em Decorar; no avatar, palco + cartão de 380 px com o retrato no topo.
- 390 px: faixa, palco de ~64% da altura, pílula de salvar acima dos botões de baixo sem encostar, gaveta como faixa horizontal; nenhuma
  rolagem lateral da página.
- A gaveta do usuário nunca mostra rascunho nem item que ele não tem; item com limite mostra "×N" e apaga quando acaba.
- A prévia no painel mostra a faixa amarela em cima e, abaixo, exatamente a tela pública.
- Retrato: rosto inteiro dentro do círculo, de frente, olhos abertos, sem cortar o cabelo de cima nos 7 cabelos do kit.

#### Arquivos afetados (entrega 5)

Novos: `db/migrations/025_mundo_inventario.sql`; `app/lib/mundo/posse.ts`; `tests/mundo-posse.test.ts`; `app/server/mundo/usuario.server.ts`,
`rosto.server.ts`; `app/server/auth/usuario.server.ts`; `app/components/mundo/useEditorLugar.ts`, `PalcoLugar.tsx`, `GavetaItens.tsx`,
`Vestir.tsx`; `app/components/mundo/usuario/CabecalhoMundo.tsx`, `QuartoDoUsuario.tsx`, `AvatarDoUsuario.tsx`, `PrimeiraVisita.tsx`,
`PilulaSalvar.tsx`; `app/components/mundo/3d/Retrato3D.tsx`; `app/components/admin/FaixaPrevia.tsx`; `app/components/ContasEmBreveConteudo.tsx`;
`app/routes/admin/usuario-quarto.tsx`, `usuario-avatar.tsx`; `app/routes/quarto.tsx`, `quarto-avatar.tsx`.

Alterados: `app/server/mundo/catalogo.server.ts`, `lugares.server.ts`, `avatares.server.ts`, `editor-lugar.server.ts`;
`app/components/mundo/EditorLugar.tsx`, `Palco.tsx`; `app/routes/admin/quarto-avatar.tsx`, `usuario.tsx`; `app/routes/contas-em-breve.tsx`;
`app/routes.ts`; `server-app.js`; `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md`, `docs/plano-contas-fase2.md`.

#### Riscos e cuidados (entrega 5)

- **Vazar edição de usuário para fora do admin:** as rotas da prévia chamam `requireAdmin` **no loader e no action** (os loaders são
  pedidos por `routePath` com `.data` ao navegar); o id do usuário vem só de `params.id`; `salvarQuartoDoUsuario` acha o lugar pelo
  `user_id` e nunca usa id de lugar do formulário; as rotas públicas só gravam com `exigirUsuario` (hoje sempre 403). Os componentes do
  usuário não podem ter link para o montador nem mostrar rascunhos: os dados já chegam filtrados do servidor.
- **`salvarLugar` do painel não pode gravar quarto de usuário:** o quarto de teste confere `obterLugarPainel(id, "teste")` (passo 44)
  e o modelo usa `params.id` com `user_id IS NULL`. Não mudar isso ao extrair `gravarLayout`.
- **Cache/CDN:** o commit que faz o loader de `/quarto` chamar `getViewer` tem que trazer junto a regex do `server-app.js` (passo 86).
  Sem isso, a CDN guardaria por 60 s a página com o aviso do admin e a serviria a visitantes. Conferir com `curl -sI` (passo 89),
  inclusive `/quarto.data`.
- **three no público:** `QuartoDoUsuario` e `AvatarDoUsuario` só importam o 3D por `lazy`; `Retrato3D` também. Conferir no manifesto.
- **Regra "não arranca":** tirar um item do kit inicial ou do inventário deixa o que já estava posto/vestido. É de propósito (ninguém
  perde o quarto por mudança no catálogo), mas significa que a contagem `antes` vem **do banco**, nunca do navegador.
- **Dois quartos por corrida:** criação sempre com a linha do usuário travada (`FOR UPDATE`) e conferência dentro da transação.
- **Retrato:** um segundo contexto WebGL durante a foto (o palco continua aberto); celulares fracos podem perder contexto: se a foto
  falhar, o boneco já foi salvo e só o retrato fica para depois (mensagem do cartão). Retratos antigos ficam em `/media/mundo`
  (anotar para a limpeza de mídias).
- **Quarto antigo:** não está no banco (importação enxuta de 2026-11-29). A compensação da entrega 7 lê o `.backup` do PC do dono;
  não apagar esse arquivo.
- **Usuário suspenso:** a prévia funciona (é o admin); o que o usuário suspenso pode fazer é regra da B2.
- **Migration 025 imutável depois de aplicada**; ajustes viram 026. Aplicada no deploy, conferida no log do Coolify.
- **`npm run build` antes do push**; Vitest a partir de `C:\` maiúsculo.

#### Como verificar (entrega 5)

- `npm test` (`C:\` maiúsculo): `mundo-posse` e os testes antigos do mundo verdes; `npm run typecheck`; `npm run build`.
- Fatia A: `SHOW CREATE TABLE`; o quarto de teste e um modelo continuam salvando igual.
- Fatia B: comparação lado a lado do painel (passo 71).
- Fatia C: passos 77 e 78; `/admin/users/<id inexistente>/quarto` → 404; abrir a mesma prévia em 2 abas, salvar nas duas → "mudou em
  outra aba"; primeira visita em 2 abas → um quarto só (`SELECT COUNT(*) FROM places WHERE user_id = ? AND kind = 'quarto'` = 1).
- Fatia D: passo 84; o arquivo do retrato abre em `/media/mundo/...webp` e tem 256 × 256.
- Fatia E: passo 89.
- 390 e 1440 px, claro e escuro, em todas as telas novas e na ficha.

#### Perguntas em aberto (entrega 5)

Nenhuma bloqueia; sem resposta, o executor segue com a recomendada.

1. **Ao abrir o quarto:** (a) **modo Passear, com o boneco acenando** (**recomendado**: o usuário "chega em casa"; decorar é um clique)
   ou (b) modo Decorar, como no painel?
2. **Tamanho do quarto:** (a) **8, 10 e 12 grátis para todos** (**recomendado**: simples; a loja vende quartos extras e itens, não
   metros) ou (b) 12 × 12 só pela loja (entrega 7)?
3. **Rosto do boneco no perfil (B4):** (a) **a foto do perfil continua a principal; quem não tem foto mostra o rosto do boneco; em
   `/configuracoes`, a opção "usar meu boneco como foto"** (**recomendado**) ou (b) o rosto do boneco sempre substitui a foto?
4. **Quarto inicial:** (a) **escolher entre até 3 quartos-modelo "Prontos" feitos só com o kit inicial, ou começar do zero**
   (**recomendado**; você controla quais aparecem marcando os modelos como Prontos) ou (b) sempre começar vazio?
5. **Visitar o quarto dos outros:** fica para a entrega 6 (**recomendado**), junto com curtidas e a vitrine?

### Entrega 6: visitar quartos, curtidas e vitrine dos melhores

Planejada em 2026-12-01 (planejador). **Mesma linha da entrega 5:** tudo pronto **atrás do login fechado**, testável agora pelo
painel ("ver como"), e aberto ao público junto com o login (B5 da Parte B do [plano-contas-fase2.md](plano-contas-fase2.md)).
Multijogador fica fora (entrega 8). AP Coins por curtida ficam fora (entrega 7; só um comentário de gancho).

#### Objetivo

Qualquer pessoa pode visitar o quarto otaku de um usuário em `/u/:username/quarto` e ver a vitrine `/quartos` com os quartos em
alta, os mais curtidos e os novos; quem tem conta curte (uma vez por quarto) e denuncia; o dono escolhe se o quarto é público ou só
dele; a equipe destaca e esconde quartos e trata as denúncias em `/admin/denuncias`.

#### Contexto (o que existe e o que muda)

- **Quarto e boneco do usuário** (entrega 5): `places` com `kind = 'quarto'` e `user_id`, `avatars` com `face_url`, telas
  `QuartoDoUsuario`/`AvatarDoUsuario` em `app/components/mundo/usuario/`, prévia `/admin/users/:id/quarto` e `/avatar`
  (`FaixaPrevia`), rotas públicas `/quarto` e `/quarto/avatar` que hoje mostram `Fechado` (porque `obterUsuarioLogado` devolve `null`).
- **Perfil público** `/u/:username` ainda está em `ACCOUNT_PENDING` (`app/routes.ts`); é a B4 das contas (cacheável, `noindex` no começo).
  `user_follows` foi importado (seguidores), mas não há tela para seguir: "só amigos" fica para depois.
- **Foto:** os quartos-modelo tiram foto do palco ao salvar (`EditorLugar` com `fotografar`, `controle.foto()`, `POST /admin/quarto/imagem`
  `tipo=lugar` → `salvarFotoLugar`, só `kind = 'modelo'`). O quarto do usuário **não tem foto** (decisão da entrega 5). A vitrine precisa.
- **Retrato do boneco** já usa um palco escondido só para a foto (`3d/Retrato3D.tsx`); a foto do quarto segue o mesmo molde.
- **Cache:** `server-app.js` linha 54 põe `no-store` + `noindex` em `/(admin|api|login|sair|quarto)`; `/quartos` **não** casa com essa
  regex (depois de `quarto` vem `s`), nem `/u/x/quarto`. Na VPS não há CDN, então `no-store` não custa nada de desempenho real.
- **Painel:** a barra já tem "Denúncias" (`/admin/denuncias`, `app/lib/admin-nav.ts` linha 67, papéis admin e moderator), ainda sem tela.
  `admin_log` existe (016) e recebe as ações de moderação.
- **`places.updated_at` tem `ON UPDATE CURRENT_TIMESTAMP`:** qualquer `UPDATE` na linha (destacar, esconder, foto) mexe no "salvo em"
  do cartão da ficha. Por isso as gravações desta entrega que não são do dono usam `updated_at = updated_at` (ver riscos).

#### Decisões desta entrega (recomendadas; o dono costuma aceitar)

**Endereços**

- **Visita:** `/u/:username/quarto` (o quarto mora "dentro" do perfil da B4; quando o perfil abrir, ganha o botão "Visitar quarto").
  Busca do `username` sem diferenciar maiúsculas (a colação de `profiles.username` já é `_ci`). Quem não tem `@` não pode receber visitas.
- **Vitrine:** `/quartos` (`?aba=em-alta|mais-curtidos|novos`, `?pagina=N`, 24 por página).
- **Por que não `/quarto/:username`:** colide com `/quarto/avatar` e `/quarto/foto` e obrigaria a reservar nomes.

**Abertura e cache**

- **Interruptor único:** `VISITAS_ABERTAS = false` em `app/server/mundo/social.server.ts` (comentário: "B5: virar `true` na abertura").
  Fechado: `/quartos` e `/u/:username/quarto` mostram `Fechado` (o "volta em breve" de hoje; o admin vê o aviso com o caminho para o painel).
  Por quê: hoje os únicos quartos que existem são os que o admin montou na prévia, não quartos de verdade.
- **Depois de aberto, visitante sem conta vê** a vitrine e os quartos públicos (bom para divulgar); curtir e denunciar pedem login.
- **`no-store` + `noindex` nas duas rotas** (`quartos` e `u/<x>/quarto`, com `.data`) no `server-app.js`, no mesmo commit em que os
  loaders passam a chamar `getViewer`/`obterUsuarioLogado`. Assim o loader pode dizer "você curtiu" sem risco de cache servir a outro.
- **SEO:** `meta robots noindex` nas duas, fora dos sitemaps. Conteúdo gerado por usuário, fino e com nome de pessoa. Mas **com Open Graph**
  (`og:title` "Quarto de <nome> | Anime Profile", `og:image` = foto do quarto em URL absoluta com `site.url`) para o link ficar bonito
  no WhatsApp. Reavaliar indexar a vitrine depois que tiver volume (pergunta 4).

**Privacidade**

- **Duas opções agora:** "Todos podem visitar" (`publico`, **padrão**) e "Só eu" (`privado`). "Só amigos" depende de uma tela de seguir que
  não existe: fica para depois (a coluna aceita um terceiro valor sem migration).
- **Privado ou escondido = não existe para os outros:** mesma página "Este quarto não está aberto para visitas" (404) para quarto privado,
  escondido, de conta suspensa/desativada/excluída ou `@` inexistente. Não dá para descobrir se o quarto existe.
- **O dono sempre vê o próprio quarto** em `/u/<ele>/quarto` (com aviso quando está privado ou escondido).
- Curtidas de um quarto que ficou privado continuam guardadas, só não aparecem.

**Curtidas**

- **Uma por usuário e quarto** (chave primária `place_id, user_id`), pode descurtir. Não pode curtir o próprio quarto. Só quarto visitável.
- **Contagem sem coluna de contador:** `COUNT(*)` em `place_likes` (índice por `place_id, created_at`). Com centenas de quartos é barato
  e evita mexer no `updated_at` do lugar a cada curtida.
- **Anti-abuso:** só conta `ativo`; no máximo **60 curtidas por hora** por usuário (conta as linhas dele com `created_at` na última hora;
  acima: "Calma! Você curtiu muitos quartos agora. Tente daqui a pouco."). Curtir/descurtir o mesmo quarto não infla nada (é uma linha só).
  Contas novas sem confirmação são regra da B6 (cadastro), não daqui.
- **Gancho da economia:** comentário em `curtir()`: "Entrega 7: recompensa ao dono por curtida recebida (teto diário), registrada no extrato."
  Nenhuma moeda agora. Sem notificação ao dono (o sino é de outra entrega).

**Vitrine (critério)**

- **Entra na vitrine:** `kind = 'quarto'`, `visibility = 'publico'`, `hidden_at IS NULL`, dono `ativo` e com `@`, **com foto** (`thumb_url`) e
  com **pelo menos 5 peças**. (Visitável não exige foto nem 5 peças: só a vitrine.)
- **Ambos os critérios:** faixa **"Escolhidos pela equipe"** (até 4, `featured_at` mais recente primeiro, escolhidos no painel) + três abas:
  - **Em alta** (padrão): curtidas dos **últimos 7 dias**; desempate por total de curtidas e depois `thumb_at`. Só quartos com ≥ 1 curtida
    na semana; se a aba ficar vazia, mostra o estado vazio com atalho para "Novos".
  - **Mais curtidos:** total de curtidas (≥ 1), desempate `thumb_at`.
  - **Novos:** `thumb_at` mais recente (foto nova = quarto que acabou de mudar).
- Os destaques também aparecem nas abas (sem duplicar dentro da mesma aba).

**Foto do quarto**

- **Quando:** depois de **cada salvar com sucesso** do "Meu quarto" (público e prévia), com espera de **5 s** sem novo salvar (debounce) e
  no máximo **uma foto a cada 20 s** por aba; o servidor recusa outra foto do mesmo quarto em menos de 10 s (`thumb_at`).
- **Como:** palco escondido só para a foto (`3d/FotoQuarto3D.tsx`, no molde do `Retrato3D`), 1200 × 900, `Quarto3D` com `foto` e `limpo`
  (sem boneco, grade nem destaques), câmera centralizada, luz do estilo salvo. Não mexe na câmera nem no boneco que o usuário está vendo.
  O palco principal continua **sem** `preserveDrawingBuffer`.
- **Processamento:** o mesmo do quarto-modelo (WebP 960 + 640, transparente), extraído para uma função compartilhada.
- Quartos que já existem (criados na prévia) ficam sem foto até o próximo salvar; a tela de moderação filtra "Sem foto".

**O que o visitante faz**

- **Só olhar, com o boneco do dono recebendo:** o boneco do dono fica de pé no quarto e **acena ao abrir**; botão "Dar oi" faz acenar de
  novo. Câmera livre (girar, aproximar, centralizar, de cima), dia/tarde/noite (só para ele, não grava), tela cheia.
- **Tocar num móvel** mostra uma etiqueta com o nome e a coleção ("Kit inicial" para os grátis). Sem andar, sem decorar.
- Passear com o **próprio** boneco no quarto de outro = entrega 8 ("metaverso").
- Sem nome/descrição livre do quarto agora: o título é "Quarto de <nome>" (menos coisa para moderar).

**Moderação**

- **Admin esconde e destaca** em `/admin/quarto/vitrine` (lista de todos os quartos de usuário). Esconder exige motivo (5 a 200 caracteres)
  que o **dono vê** no "Meu quarto"; esconder tira das visitas e da vitrine; só o admin desfaz. Cada ação grava em `admin_log`
  (`action` `quarto_esconder`, `quarto_mostrar`, `quarto_destacar`, `quarto_tirar_destaque`, `denuncia_resolver`, `denuncia_descartar`).
- **Denúncia:** tabela genérica `reports` (tipo `quarto` agora; comentários, blog e perfil depois usam a mesma). Uma por usuário e alvo;
  até **10 por dia** por usuário; motivos fixos. Tela `/admin/denuncias` (lista simples, por enquanto só quartos), item da barra vira `pronto`.
- Nada automático (sem esconder por número de denúncias): poucos usuários, a equipe olha.

**Prévia do admin (o login segue fechado)**

- `/admin/quarto/vitrine/ver` = a vitrine pública dentro do painel; `/admin/quarto/vitrine/ver/:username` = a visita. **Sem `?como`**: como
  visitante sem conta (botão Curtir leva ao login). **Com `?como=<id do usuário>`**: como aquele usuário (curtir e denunciar **gravam de
  verdade** na conta dele). Os links internos das telas mantêm o `?como`.
- A ficha do usuário (cartão "Mundo otaku") ganha "Ver a vitrine como <primeiro nome>" e o "Meu quarto" da prévia ganha o cartão "Visitas".
- O usuário do `?como` vem só da URL (`usuarioParaPrevia`); o quarto curtido vem só do `:username` da URL; nenhum id do formulário é usado.

#### Migration 026 (`db/migrations/026_mundo_vitrine.sql`)

```sql
-- 026: quarto otaku, entrega 6 (docs/plano-quarto-otaku.md): visitas, curtidas, vitrine e denúncias.
ALTER TABLE places
  ADD COLUMN visibility VARCHAR(8) NOT NULL DEFAULT 'publico' AFTER status,   -- quarto do usuário: publico | privado (amigos: depois)
  ADD COLUMN thumb_at DATETIME(3) NULL AFTER thumb_url,                       -- quando a foto foi tirada (aba "Novos")
  ADD COLUMN featured_at DATETIME(3) NULL AFTER sort_order,                   -- escolhido pela equipe (vitrine)
  ADD COLUMN hidden_at DATETIME(3) NULL AFTER featured_at,                    -- escondido pela equipe: sem visitas nem vitrine
  ADD COLUMN hidden_reason VARCHAR(200) NULL AFTER hidden_at,                 -- o dono vê este texto
  ADD KEY idx_places_vitrine (kind, visibility, hidden_at, thumb_at);

CREATE TABLE IF NOT EXISTS place_likes (
  place_id BIGINT UNSIGNED NOT NULL,
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (place_id, user_id),
  KEY idx_place_likes_recentes (place_id, created_at),
  KEY idx_place_likes_user (user_id, created_at),
  CONSTRAINT fk_place_likes_place FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
  CONSTRAINT fk_place_likes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Denúncias da comunidade (genérica: quarto agora; comentario, blog_post, perfil depois).
CREATE TABLE IF NOT EXISTS reports (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  target_type VARCHAR(16) NOT NULL,                   -- quarto
  target_id VARCHAR(40) NOT NULL,                     -- quarto: places.id
  reporter_id CHAR(36) CHARACTER SET ascii NOT NULL,
  reason VARCHAR(16) NOT NULL,                        -- ofensivo | curtidas | outro
  note VARCHAR(300) NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'aberta',       -- aberta | resolvida | descartada
  resolved_by VARCHAR(40) NULL,                       -- 'admin' (variáveis) ou id do usuário da equipe (Parte B)
  resolved_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_reports_um (target_type, target_id, reporter_id),
  KEY idx_reports_fila (status, created_at),
  KEY idx_reports_alvo (target_type, target_id, status),
  CONSTRAINT fk_reports_user FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- `user_id`/`reporter_id` com `CHARACTER SET ascii`, igual a `users.id` (FK exige). 023, 024 e 025 continuam intocadas.
- Atualizar `docs/banco-de-dados.md` (colunas novas de `places`, `place_likes`, `reports`).

#### Fatia A: dados e regras, sem tela (passos 92 a 97)

92. **Migration 026** (SQL acima); `npm run db:migrate` local; `SHOW CREATE TABLE places`, `place_likes`, `reports`.

93. **`app/lib/mundo/vitrine.ts`** (novo, puro):
    - `type Visibilidade = "publico" | "privado"`; `VISIBILIDADES`; `lerVisibilidade(v: unknown): Visibilidade` (qualquer outra coisa → `publico`).
    - `type AbaVitrine = "em-alta" | "mais-curtidos" | "novos"`; `lerAba(v: string | null): AbaVitrine` (padrão `em-alta`); `ABAS_VITRINE` com
      rótulo e texto (os da seção Design).
    - `MIN_PECAS_VITRINE = 5`, `POR_PAGINA = 24`, `LIMITE_CURTIDAS_HORA = 60`, `LIMITE_DENUNCIAS_DIA = 10`, `DIAS_EM_ALTA = 7`.
    - `type EstadoQuarto = { visibility; hidden: boolean; donoAtivo: boolean; temUsername: boolean; temFoto: boolean; pecas: number }`.
    - `podeVisitar(q, ehDono): boolean` (dono: sempre; outros: público, não escondido, dono ativo, com `@`).
    - `entraNaVitrine(q): boolean` (`podeVisitar(q, false)` + foto + `pecas >= MIN_PECAS_VITRINE`).
    - `MOTIVOS_DENUNCIA = [{ id: "ofensivo", rotulo: "Algo ofensivo montado com os móveis" }, { id: "curtidas", rotulo: "Abuso de curtidas ou
      contas falsas" }, { id: "outro", rotulo: "Outro motivo" }]`; `conferirDenuncia(motivo, nota): string | null` ("Escolha um motivo.";
      "Conte em poucas palavras o que aconteceu." quando `outro` sem nota; nota com mais de 300 → "Até 300 caracteres.").
    - `paginaValida(v: string | null): number` (inteiro ≥ 1, máximo 50).
    - **Testes** `tests/mundo-vitrine.test.ts` (rodar de `C:\` maiúsculo): cada regra de `podeVisitar` (dono privado passa; visitante privado,
      escondido, suspenso, sem `@` recusam); `entraNaVitrine` com 4 e 5 peças, sem foto; `lerAba` com lixo; `conferirDenuncia` nos 4 casos;
      `paginaValida("0")`, `("abc")`, `("999")`.

94. **`app/server/mundo/foto-lugar.server.ts`** (novo): `processarFotoLugar(bytes: Buffer): Promise<string>` com o miolo do ramo `tipo === "lugar"`
    de `app/routes/admin/quarto-imagem.ts` (até 4 MB, `isImageBytes`, sem animação, WebP 960 + 640, `saveOwnMedia("mundo", ...)`; erros com
    `MediaError`). `quarto-imagem.ts` passa a chamá-la **sem mudar o comportamento** dos quartos-modelo.

95. **`app/server/mundo/social.server.ts`** (novo; sem regra de quem pode, as rotas conferem):
    - `export const VISITAS_ABERTAS = false; // B5 (plano-contas-fase2.md): virar true na abertura do login`.
    - `quartoPorUsername(username): Promise<{ lugar: LugarSalvo; dono: DonoQuarto; estado: EstadoQuarto; thumbAt; hidden: { em; motivo } | null;
      featured: boolean } | null>`: `profiles.username = ?` → `users` (status) → `places WHERE user_id = ? AND kind = 'quarto' ORDER BY id LIMIT 1`.
      `DonoQuarto = { id; nome; username; retrato }` com `retrato = avatars.face_url ?? profiles.avatar_url ?? null`. **O `id` do dono nunca vai
      para o navegador** (as rotas tiram antes de devolver).
    - `dadosDaVisita(username, viewerId: string | null)`: usa `quartoPorUsername`; `ehDono = viewerId === dono.id`; se `!podeVisitar` → `null`.
      Devolve `{ lugar: { w, d, walls, estilo, pecas }, itens (só os usados no quarto, qualquer status; ver passo 96), boneco: { look, vestiveis
      (só os vestidos) }, dono (sem id), curtidas, curtiu, ehDono, visibility, escondido: { motivo } | null (só para o dono), pecas, atualizadoEm
      (thumb_at ?? updated_at), fotoUrl }`.
    - `contarCurtidas(placeIds): Map<number, { total; semana }>` (um `SELECT place_id, COUNT(*), SUM(created_at >= NOW(3) - INTERVAL 7 DAY)
      ... GROUP BY place_id`).
    - `curtir(username, userId)` / `descurtir(username, userId)`: em transação, `quartoPorUsername`; recusa dono ("Esse é o seu quarto."), não
      visitável ("Este quarto não está aberto para visitas."), usuário não `ativo` ("Sua conta não pode curtir agora."), limite da hora (mensagem
      das decisões; só no `curtir`); `INSERT IGNORE` / `DELETE`; devolve `{ ok: true, curtidas, curtiu }`. Comentário do gancho da entrega 7.
    - `denunciar(username, userId, motivo, nota)`: `conferirDenuncia`; não deixa denunciar o próprio; limite do dia; `INSERT`; `ER_DUP_ENTRY` →
      "Você já denunciou este quarto. A equipe vai olhar."; ok → "Obrigado! A equipe vai olhar."
    - `mudarVisibilidade(userId, v)`: `UPDATE places SET visibility = ? WHERE user_id = ? AND kind = 'quarto'`.
    - `salvarFotoDoQuarto(userId, url)`: só `/media/mundo/`; `UPDATE places SET thumb_url = ?, thumb_at = NOW(3), updated_at = updated_at WHERE
      user_id = ? AND kind = 'quarto' AND (thumb_at IS NULL OR thumb_at < NOW(3) - INTERVAL 10 SECOND)`; 0 linhas → `false` (a rota responde 429).
    - `listarVitrine({ aba, pagina })`: `{ destaques: CartaoQuarto[]; itens: CartaoQuarto[]; temMais: boolean }`. Um SQL por aba com os filtros de
      `entraNaVitrine` no `WHERE` (inclusive `(SELECT COUNT(*) FROM place_pieces ...) >= 5`, `u.status = 'ativo'`, `p.username IS NOT NULL`,
      `thumb_url IS NOT NULL`), `LEFT JOIN` de uma subconsulta de curtidas agregadas, ordem das decisões, `LIMIT 25 OFFSET (pagina-1)*24`
      (o 25º só diz `temMais`). `CartaoQuarto = { username; nome; retrato; fotoUrl; w; d; pecas; curtidas; semana; destaque: boolean }`.
    - `maisQuartos(excetoUsername, n = 4)`: em alta sem o atual; completa com novos.
    - `resumoSocial(userId)` (para o cartão "Visitas" e a ficha): `{ visibility; curtidas; semana; escondido: { motivo } | null; temFoto; naVitrine:
      boolean; username }`.
    - **Painel:** `listarQuartosAdmin({ filtro: "todos" | "vitrine" | "destaques" | "privados" | "escondidos" | "sem-foto" | "denunciados"; busca })`
      (busca por `@` ou nome, 50 por página, com contagens por filtro e `denunciasAbertas`); `destacar(placeId, sim)`, `esconder(placeId, motivo)`,
      `mostrar(placeId)` (todas com `updated_at = updated_at`, só `kind = 'quarto'`, e `INSERT INTO admin_log (admin_id, target_user_id, action,
      reason)` com `admin_id NULL`); `listarDenuncias(status)` (com foto, dono e quem denunciou); `resolverDenuncias(placeId, "resolvida" |
      "descartada")` (todas as abertas do alvo, `resolved_by = 'admin'`, `resolved_at = NOW(3)`, `admin_log`).

96. **`editor-lugar.server.ts`:** `itensDoLugar(ids: number[]): Promise<Movel[]>` com o mesmo mapeamento dos móveis do editor, sem filtrar status
    (é só para desenhar), e `vestiveisDoLook(look)` (roupas vestidas). Reusar o que `dadosDoQuartoUsuario` já faz; não duplicar o mapeamento.

97. `npm test`, `npm run typecheck`, `npm run build`; commit e push; migration 026 no log do Coolify. Nada visível muda (os modelos continuam
    tirando foto igual).

#### Fatia B: foto do quarto do usuário (passos 98 a 101)

98. **`app/components/mundo/3d/FotoQuarto3D.tsx`** (novo, `default export`, só por `lazy`): `div` fixa escondida (`position: fixed; left: -9999px;
    width: 1200px; height: 900px; pointer-events: none`), `Cena` com `foto`, `sempre`, `luz` do estilo, `Quarto3D` com `modo="passear"`, `limpo`,
    `foto` e o layout recebido; espera 4 quadros (o `Pronto` do `Retrato3D`), `controle.centralizar()`, mais 2 quadros, `controle.foto()` →
    `onFoto(png)`; erro ou contexto perdido → `onFim()` sem foto.
99. **`EditorLugar` (modo usuário):** nova prop em `usuario`: `fotoAcao?: string`. Depois de um salvar com sucesso, agenda a foto (debounce 5 s,
    no máximo uma a cada 20 s, guardando o último instante numa `ref`); monta `FotoQuarto3D` com o estado **salvo**; envia `FormData { arquivo }`
    para `fotoAcao`; desmonta. Falha é silenciosa (só `console.warn`); nada aparece para o usuário. Não usar o fluxo `fotografar` dos modelos
    (ele mexe na câmera e esconde o boneco na tela do usuário).
100. **Rotas só de recurso:** `app/routes/quarto-foto.ts` (`POST /quarto/foto`: `exigirUsuario` → `processarFotoLugar` → `salvarFotoDoQuarto(u.userId)`)
     e `app/routes/admin/usuario-quarto-foto.ts` (`POST /admin/users/:id/quarto/foto`: `requireAdmin` → `usuarioParaPrevia(params.id)` → o mesmo).
     Respostas JSON `no-store` no molde de `quarto-rosto.ts` (`{ url }`; 400 sem arquivo; 422 `MediaError`; 429 "Foto recente demais.").
     `app/routes.ts`: `route("quarto/foto", "routes/quarto-foto.ts")` junto das outras de `quarto`; `route("users/:id/quarto/foto", ...)` dentro de
     `admin`, antes de `users/:id`. `QuartoDoUsuario` recebe `fotoAcao` e repassa (`/quarto/foto` e `${base}/quarto/foto`).
101. Conferir na prévia: salvar, esperar 5 s, `SELECT thumb_url, thumb_at FROM places WHERE user_id = ?` preenchidos; abrir a imagem (`.webp`,
     960 px, fundo transparente, sem boneco nem grade); salvar 3 vezes seguidas → uma foto só. `POST /quarto/foto` → 403. Manifesto: o chunk de
     `routes/quarto` não contém `WebGLRenderer`. Testes, typecheck, build; commit e push.

> **Fatia B feita em 2026-12-03** (o passo 98, `FotoQuarto3D`, já existia da fatia F do visual do QG): `EditorLugar` (modo usuário) tira a foto 5 s depois de
> salvar (no máximo uma a cada 20 s, com o layout **salvo**, em palco escondido; falha silenciosa), `POST /quarto/foto` e `POST /admin/users/:id/quarto/foto` com o miolo em
> `app/server/mundo/foto-quarto.server.ts` (400, 422, 429), `tests/quarto-foto.test.ts`. Manifesto conferido: nenhum chunk de `quarto*`/`EditorLugar` contém `WebGLRenderer`.
> **Falta conferir no navegador:** salvar na prévia, esperar 5 s e ver `places.thumb_url` preenchida.

#### Fatia C: página de visita e curtidas (passos 102 a 109)

102. **`Quarto3D`:** prop nova `somenteVer?: boolean`. Com ela: clique no chão **não** anda; clique numa peça chama `onSelecionar(i)` sem destaque
     de edição (sem contorno rosa); arrastar não move; o boneco nasce na mesma posição de hoje do modo passear, virado para a câmera, e acena
     quando `acenar` muda. O resto (câmera, luz) igual. Nada muda sem a prop.
103. **Componentes** em `app/components/mundo/visita/` (sem three no topo; o palco por `lazy`): `CabecalhoVisita.tsx`, `VisitaQuarto.tsx`,
     `BotaoCurtir.tsx`, `Compartilhar.tsx`, `DenunciarQuarto.tsx`, `QuartoIndisponivel.tsx`, `CartaoQuarto.tsx` (também da vitrine). Props de
     `VisitaQuarto`: `{ dados; acao: string; linkVitrine: string; linkMeuQuarto: string; linkLogin: string | null; hrefQuarto: (username) => string;
     mais: CartaoQuarto[]; emPainel?: boolean }`. Curtir e denunciar vão por `useFetcher` para `acao` com `intent` `curtir` | `descurtir` |
     `denunciar` (`motivo`, `nota`); a resposta traz `{ ok, msg, curtidas?, curtiu? }`.
104. **`app/routes/quarto-visita.tsx`** (`/u/:username/quarto`): loader → se `!VISITAS_ABERTAS`: `{ fechado: true, admin: hasRole(viewer, "admin") }`;
     senão `u = await obterUsuarioLogado(request)`, `dadosDaVisita(params.username, u?.userId ?? null)`; `null` → `data({ indisponivel: true }, { status: 404 })`;
     senão os dados + `mais`. Action: `exigirUsuario` + `VISITAS_ABERTAS` (senão 403) → `curtir`/`descurtir`/`denunciar` com `params.username`.
     `meta`: título "Quarto de <nome> | Anime Profile", `robots noindex`, `og:title`, `og:description` "Visite o quarto otaku de @<user> no Anime
     Profile.", `og:image` absoluta (`site.url` + `fotoUrl`) quando houver.
105. **`app/routes/quartos.tsx`** neste commit só como esqueleto fechado (`Fechado` com label "Quartos da comunidade") para o link "Ver a vitrine"
     não dar 404; a vitrine de verdade é a fatia D.
106. **`Fechado`** ganha `linkAdmin?: { href: string; rotulo: string }`: o aviso do admin vira "Você entrou como administrador... Para ver isto agora,
     abra <rotulo> no painel." Visita e vitrine passam `{ href: "/admin/quarto/vitrine", rotulo: "Quarto otaku › Vitrine" }`.
107. **`server-app.js`** (mesmo commit do passo 104): a regex da linha 54 vira `/^\/(admin|api|login|sair|quarto|quartos)(\.data)?(\/|$)/.test(req.path)
     || /^\/u\/[^/]+\/quarto(\.data)?\/?$/.test(req.path)`. `app/routes.ts`: `route("u/:username/quarto", "routes/quarto-visita.tsx")` e
     `route("quartos", "routes/quartos.tsx")` antes do `...ACCOUNT_PENDING.map`.
108. **Prévia no painel:** `app/routes/admin/vitrine-visita.tsx` (`/admin/quarto/vitrine/ver/:username`): `requireAdmin`; `como = url.searchParams.get("como")`
     → `usuarioParaPrevia(como)` (inválido → 404); `dadosDaVisita(params.username, alvo?.id ?? null)` **ignorando `VISITAS_ABERTAS`**. Action:
     `requireAdmin`, sem `como` → `{ ok: false, msg: "Escolha um usuário (ver como) para curtir na prévia." }`; com `como` → as mesmas funções com
     `alvo.id`, e `console.log("[mundo] admin curtiu como <id> o quarto de @<user>")`. Tela: `FaixaPreviaVitrine` + `VisitaQuarto` com `emPainel`,
     `acao` = a própria URL com `?como`, `hrefQuarto` = `/admin/quarto/vitrine/ver/<u>?como=<id>`, `linkVitrine` = `/admin/quarto/vitrine/ver?como=<id>`.
     **`app/components/admin/FaixaPreviaVitrine.tsx`**: mesmo visual da `FaixaPrevia`; com usuário: "**Prévia:** você está vendo a vitrine como
     **<nome>** (@user). Curtidas e denúncias feitas aqui valem para a conta dele."; sem: "**Prévia:** você está vendo como um visitante sem conta.";
     à direita: "Moderação" (→ `/admin/quarto/vitrine`) · "← Voltar à ficha" (só com usuário). Rotas em `app/routes.ts` dentro de `admin`, antes de
     `quarto/:id`: `quarto/vitrine`, `quarto/vitrine/ver`, `quarto/vitrine/ver/:username` (as duas primeiras da fatia D/E: criar só quando existirem).
109. Conferir na prévia com 2 usuários de teste (A e B, ambos com quarto salvo): visitar A como B, curtir (contador +1, coração cheio), recarregar
     (continua curtido), descurtir; visitar A como A (sem Curtir, com "Decorar"); deixar A privado (pelo SQL nesta fatia) e visitar como B → 404 da
     página indisponível; `@` inexistente → o mesmo 404. DevTools: `POST` com `intent=curtir` sem `como` → recusa; `curl -sI .../u/x/quarto` e
     `.../u/x/quarto.data` → `no-store` + `X-Robots-Tag`; anônimo vê o `Fechado`. Testes, typecheck, build; commit e push.

#### Fatia D: vitrine (passos 110 a 113)

110. **`app/components/mundo/visita/VitrineQuartos.tsx`** (`{ dados: { destaques; itens; temMais }; aba; pagina; hrefQuarto; hrefAba: (aba, pagina?) =>
     string; linkMeuQuarto; linkAvatar; emPainel? }`) com o desenho da seção Design. `CabecalhoMundo` ganha `aba: "vitrine"` e o terceiro link
     "Vitrine" (`linkVitrine`), com título e texto próprios; as duas telas da entrega 5 passam a mostrar as 3 abas.
111. **`app/routes/quartos.tsx`** de verdade: loader → `!VISITAS_ABERTAS` → `Fechado`; senão `listarVitrine({ aba: lerAba(...), pagina: paginaValida(...) })`.
     `meta`: "Quartos da comunidade | Anime Profile", `noindex`, `og:image` = a foto do primeiro destaque (se houver).
112. **`app/routes/admin/vitrine-ver.tsx`** (`/admin/quarto/vitrine/ver`): `requireAdmin`, `?como` opcional (como no passo 108), mesma lista ignorando o
     interruptor, `FaixaPreviaVitrine` + `VitrineQuartos` com `emPainel` e links que mantêm `?como`.
113. Conferir: com 6 quartos de teste (5 com foto e ≥ 5 peças, 1 com 3 peças): o de 3 peças não aparece; as 3 abas ordenam certo; página 2 com
     `?pagina=2` (forçar com `POR_PAGINA` baixo só localmente); 390 px em 2 colunas sem rolagem lateral. Testes, typecheck, build; commit e push.

#### Fatia E: "Visitas" no Meu quarto e moderação da vitrine (passos 114 a 119)

114. **Cartão "Visitas"** (`app/components/mundo/usuario/CartaoVisitas.tsx`) no `QuartoDoUsuario`, abaixo do editor (desenho na seção Design). Dados do
     `resumoSocial` vindos dos loaders de `/quarto` e `/admin/users/:id/quarto`; intent novo `visibilidade` (`valor` = `publico` | `privado`) nas duas
     actions → `mudarVisibilidade` (lido por `lerVisibilidade`). Link "Ver como os visitantes veem": público `/u/<user>/quarto`; prévia
     `/admin/quarto/vitrine/ver/<user>` (sem `como`, que é como os outros veem).
115. **Quarto escondido:** o loader manda `escondido.motivo`; `QuartoDoUsuario` mostra o aviso (desenho) acima do palco.
116. **`app/routes/admin/quarto-vitrine.tsx`** (`/admin/quarto/vitrine`, moderação, desenho na seção Design): loader `requireAdmin` +
     `listarQuartosAdmin`; action com intents `destacar`, `tirar-destaque`, `esconder` (`motivo` 5 a 200), `mostrar`, sempre com `lugar` = id de um
     `places` com `kind = 'quarto'` (conferido no SQL). No catálogo `/admin/quarto` (`app/routes/admin/quarto.tsx`, linha ~147), botão novo
     `Botao icone={Sparkles} href="/admin/quarto/vitrine"` "Vitrine" ao lado de "Quartos-modelo".
117. **Ficha do usuário** (`app/routes/admin/usuario.tsx`, cartão "Mundo otaku"): linha "Visitas" → "Público · 12 curtidas (3 na semana) · na vitrine" /
     "Só ele" / "Escondido: <motivo>"; botão "Ver a vitrine como <primeiro nome>" (`/admin/quarto/vitrine/ver?como=<id>`). `FaixaPrevia` ganha o
     terceiro link "Vitrine" (`/admin/quarto/vitrine/ver?como=<id>`).
118. Conferir: esconder A com motivo → A some da vitrine, visita de B dá 404, A vê o aviso com o motivo no Meu quarto e na própria visita; `admin_log`
     com a linha; mostrar de novo → volta. Destacar 2 → aparecem em "Escolhidos pela equipe". Mudar para "Só eu" no cartão → some da vitrine.
     Testes, typecheck, build; commit e push.
119. Conferir a ficha (`resumoSocial` em `try`, uma falha não derruba a ficha) a 390 e 1440 px.

#### Fatia F: denúncias (passos 120 a 123)

120. **`DenunciarQuarto`** (diálogo do menu "⋯" da visita, desenho na seção Design) ligado ao intent `denunciar` (fatia C já envia; aqui entra o
     diálogo completo e as mensagens).
121. **`app/routes/admin/denuncias.tsx`** (`/admin/denuncias`): `requireAdmin` (papéis admin; moderador quando a B1 existir), abas Abertas (n) ·
     Resolvidas · Descartadas, agrupadas por alvo (um quarto com 3 denúncias = 1 linha com as 3 dentro); ações por alvo: "Esconder o quarto" (abre
     o mesmo diálogo de motivo da moderação, depois `esconder` + `resolverDenuncias(..., "resolvida")`) e "Descartar" (`resolverDenuncias(...,
     "descartada")`). Rota `route("denuncias", "routes/admin/denuncias.tsx")` dentro de `admin`, antes do `*`. `app/lib/admin-nav.ts`: Denúncias
     com `pronto: true` e `desc` "Conteúdos denunciados pela comunidade (hoje: quartos otaku)." (atualizar `tests/nav.test.ts` se ele contar `pronto`).
122. Conferir: B denuncia A ("outro" sem nota → erro; com nota → ok); de novo → "Você já denunciou"; 11ª no dia → recusa; a denúncia aparece com
     o selo na moderação ("Com denúncia") e em `/admin/denuncias`; esconder pela denúncia resolve todas daquele quarto.
123. Testes, typecheck, build; commit e push.

#### Fatia G: fechamento (passo 124)

124. `docs/README.md` (status, Próximos passos, Pendências suas), `docs/banco-de-dados.md` (026), `docs/decisoes.md` (diferenças do plano, se
     houver), `docs/enderecos.md` (`/quartos` e `/u/:username/quarto`, `noindex`) e, no [plano-contas-fase2.md](plano-contas-fase2.md), a nota
     da Parte B: **B4** põe "Visitar quarto" no perfil `/u/:username` (só se `podeVisitar`); **B5** vira `VISITAS_ABERTAS = true`, põe "Vitrine"
     no menu do Quarto Otaku e confere `curl -sI` de `/quartos` e de um `/u/x/quarto`.

#### Design da entrega 6

**Direção visual:** continuação direta de "Meu quarto": faixa escura `bg-night` com o brilho vermelho, palco de anoitecer subindo sobre ela,
cartões claros. A visita é "entrar na casa de alguém": o dono aparece primeiro (retrato e nome), o quarto ocupa a tela, e as ações são poucas e
grandes (Curtir em destaque). A vitrine é uma **galeria**: fotos dos quartos no fundo do céu do palco, como janelas iluminadas; o texto é mínimo.
Evitar: ranking com números/posições (#1, #2), cara de painel, contadores piscando, muitos botões no cartão. Hierarquia da visita: (1) o quarto,
(2) quem é o dono + Curtir, (3) compartilhar/denunciar e "mais quartos". Da vitrine: (1) as fotos, (2) curtidas e dono, (3) abas.

**Tokens** (os mesmos da entrega 5, de `app/app.css`; claro e escuro automáticos):

- Página `bg-paper`; container `mx-auto max-w-[1328px] px-4 sm:px-8 lg:px-14`; faixa `bg-night text-night-ink` + brilho
  `radial-gradient(620px 320px at 85% 0%, rgba(194,53,43,.38), rgba(13,13,16,0) 70%)`, `rounded-b-[28px]` (painel: `rounded-[18px]`).
- Céu do palco/fotos: `CEU` (`#2b2147 → #4a2f5e → #c9798a`), igual nos dois temas. Destaque da equipe: `#ffd166` (fundo) / `#3a2a00` (texto).
- Curtido: `bg-brand text-brand-ink`, coração `fill-current`. Não curtido na faixa: `border border-white/20 bg-white/10 text-white hover:bg-white/15`.
- Cartões `rounded-2xl border border-line bg-surface`; títulos de seção `text-[1.15rem] font-extrabold tracking-[-0.02em]`; texto auxiliar
  `text-[0.8rem] text-ink-soft`; números `tabular-nums`.
- Botões do site: primário `h-11 rounded-[9px] bg-brand px-5 font-bold text-brand-ink hover:brightness-110`; na faixa, pílulas `h-11 rounded-full`.
  Foco `focus-visible:ring-2 focus-visible:ring-brand/50` (no palco `ring-[#ff9a90]`).
- Microanimações: coração "pula" ao curtir (`scale 1 → 1.25 → 1`, 220 ms) e o número troca com `opacity` 150 ms; cartões `hover:-translate-y-0.5`
  + sombra `0_14px_30px_rgba(60,20,20,.12)` em 150 ms. `prefers-reduced-motion`: sem pulo nem deslocamento.
- Ícones `lucide-react`: `Heart`, `Share2`, `MoreHorizontal`, `Flag`, `Hand`, `Sparkles`, `Flame`, `Clock`, `DoorClosed`, `Pencil`, `Lock`, `Globe`, `EyeOff`, `Star`.

**`CabecalhoMundo` com a aba "Vitrine"** (as 3 telas do dono): abas "Meu quarto" (`Home`), "Meu avatar" (`Shirt`), "Vitrine" (`Sparkles`). Na aba
vitrine: `h1` "Quartos da comunidade"; texto "Visite os quartos otaku da galera, curta os seus favoritos e pegue ideias para o seu."; a faixa usa
`pb-10 sm:pb-12` (não há palco subindo). No celular as 3 pílulas cabem em 390 px (`px-3` em vez de `px-4` abaixo de 400 px).

**Tela "Visita"** (`/u/:username/quarto` e `/admin/quarto/vitrine/ver/:username`):

1. **`CabecalhoVisita`** (faixa, `pt-6 pb-16 sm:pt-8 sm:pb-20`):
   - topo: link `text-[0.85rem] text-white/70 hover:text-white` "← Vitrine" (`linkVitrine`).
   - esquerda: retrato 72 px (`sm:` 80 px) em círculo com fundo `CEU`, `ring-4 ring-white/15`, `object-cover`; sem retrato: inicial do nome em
     `text-[1.6rem] font-extrabold text-white`. Ao lado: rótulo `text-[0.85rem] font-bold text-glow` "Quarto Otaku"; `h1` `text-[1.7rem]
     sm:text-[2.2rem] font-extrabold tracking-[-0.03em] leading-[1.05] [overflow-wrap:anywhere]` "Quarto de <nome>"; linha `mt-1 text-[0.9rem]
     text-white/75` "@user · 10 × 10 · 24 peças · atualizado em 01/12".
   - direita (abaixo no celular, `mt-4`, `flex flex-wrap gap-2`):
     - **Visitante com conta:** `BotaoCurtir` pílula `h-11 px-5 font-bold` com `Heart` 18 px: "Curtir" + número (`ml-1 rounded-full bg-black/20
       px-2 text-[0.85rem]`), curtido: "Curtido" com fundo `bg-brand`; `aria-pressed`; otimista (troca na hora e volta se o servidor recusar,
       com a mensagem num `Notice tone="erro"` pequeno abaixo da faixa). Carregando: `opacity-70`, sem bloquear o clique seguinte depois da resposta.
     - **Visitante sem conta:** a mesma pílula como link para `linkLogin` (`/login?voltar=/u/<user>/quarto`), `title` "Entre para curtir".
       Na prévia sem `?como`: botão desabilitado com `title` "Escolha um usuário para curtir na prévia".
     - **Dono:** pílula só de leitura `bg-white/10` "♥ 12 curtidas" e botão primário "Decorar" (`Pencil`) para `linkMeuQuarto`.
     - **Compartilhar** (`Share2`), pílula `bg-white/10`; abaixo de 640 px só o ícone (`aria-label="Compartilhar"`). `navigator.share({ title, url })`;
       sem ele, copia o link e mostra "Link copiado" por 2 s no lugar do rótulo.
     - **"⋯"** (`MoreHorizontal`, 44 × 44, `aria-label="Mais opções"`): menu `rounded-xl bg-surface text-ink shadow-lg border border-line p-1`
       com "Denunciar quarto" (`Flag`). Não aparece para o dono.
2. **Avisos do dono** (só ele vê), entre a faixa e o palco, `-mt-12 relative z-[2] mb-3`: privado → cartão `rounded-xl border border-line bg-surface
   px-4 py-3 text-[0.9rem]` com `Lock` "Só você vê este quarto. Para receber visitas, mude em Meu quarto › Visitas."; escondido → mesmo cartão com
   `border-warn/40 bg-warn/10` e `EyeOff`: "A equipe tirou seu quarto das visitas e da vitrine: <motivo>. Ajuste o que for preciso e fale com a gente
   em Contato." (link `/contato`). Com aviso, o palco perde o `-mt-12`.
3. **Palco** `-mt-12 relative z-[1]`, `h-[64dvh] min-h-[380px] lg:h-[calc(100dvh-260px)] lg:min-h-[560px]`, `Quarto3D` com `somenteVer`, boneco do
   dono acenando ao abrir. Sobreposições (kit do palco, `Sobreposicao`/`BotaoPalco`):
   - em cima à esquerda: pílula "Quarto de <primeiro nome> · 24 peças";
   - em cima à direita: Dia/Tarde/Noite (começa na luz salva pelo dono);
   - embaixo à esquerda: ≥ 640 px os botões de câmera do "Meu quarto"; < 640 px só Centralizar; mais **"Dar oi"** (`Hand`, com texto ≥ 640 px);
   - embaixo à direita: tela cheia;
   - embaixo ao centro, ao tocar num móvel: etiqueta `Sobreposicao` com miniatura 36 px `rounded-lg bg-white/10`, nome `font-bold text-[0.85rem]`,
     linha `text-[0.75rem] text-white/70` com a coleção ou "Kit inicial", e `X`; toque fora fecha. Entra de baixo (180 ms).
   - Carregando: o `Loader2` do palco. Sem WebGL: "Seu navegador não mostra 3D. Tente outro navegador ou ative a aceleração de hardware." e, se houver
     foto, a foto do quarto `object-contain` no fundo `CEU` no lugar do palco.
4. **"Mais quartos para visitar"** (`mt-8`): título de seção + link à direita "Ver a vitrine →" (`font-semibold text-brand dark:text-glow`); grade
   `grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4` com até 4 `CartaoQuarto`. Sem nenhum: a seção não aparece.
5. **`DenunciarQuarto`** (diálogo `role="dialog" aria-modal`, fundo `bg-black/50`, cartão `rounded-2xl bg-surface p-5 w-[min(92vw,420px)]`): título
   `font-extrabold text-[1.1rem]` "Denunciar este quarto"; texto `text-[0.85rem] text-ink-soft` "A equipe vai olhar. Quem fez o quarto não fica
   sabendo quem denunciou."; 3 rádios (cartões `rounded-xl border border-line px-3 py-2.5`, marcado `border-brand bg-brand/5`) com os rótulos de
   `MOTIVOS_DENUNCIA`; `textarea` 3 linhas "Conte o que viu (opcional)" (obrigatório no "Outro"; contador "0/300"); botões "Cancelar" (secundário) e
   "Enviar denúncia" (primário, `Loader2` enviando). Sucesso: o conteúdo vira `Check` verde `#4cc98f` + a mensagem e botão "Fechar". Erro: `Notice
   tone="erro"` dentro do diálogo. Esc fecha; foco preso no diálogo e devolvido ao "⋯".
6. **`QuartoIndisponivel`** (404): faixa curta (`pb-10`, rótulo "Quarto Otaku", sem `h1` de nome) e, abaixo, cartão centralizado `max-w-md mx-auto
   mt-8 rounded-2xl border border-line bg-surface p-8 text-center`: `DoorClosed` `size-10 text-ink-soft`, `h1` `text-[1.4rem] font-extrabold` "Este
   quarto não está aberto para visitas", texto "Ele pode ser privado, ter saído do ar ou o endereço mudou.", botão primário "Ver a vitrine".
7. 390 px: faixa com retrato 72 px e título quebrando, botões em linha (Curtir largo, Compartilhar e ⋯ só ícone), palco ~64% da altura, "Mais quartos"
   em 2 colunas; nada rola para o lado.

**`CartaoQuarto`** (vitrine e "mais quartos"): `Link` inteiro clicável, `group overflow-hidden rounded-2xl border border-line bg-surface transition
hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_14px_30px_rgba(60,20,20,.12)] focus-visible:ring-2 focus-visible:ring-brand/50`.

- Foto: `relative aspect-[4/3]` com fundo `CEU` (gradiente de cima para baixo) e `img` `object-contain p-2 transition group-hover:scale-[1.03]`
  (`loading="lazy"`, `alt` "Quarto de <nome>"). Sem foto (só em "mais quartos", nunca na vitrine): `Home` branco `size-10 opacity-60` no centro.
- Sobre a foto: em cima à esquerda, se destaque, selo `rounded-full bg-[#ffd166] px-2 py-0.5 text-[0.7rem] font-bold text-[#3a2a00]` com `Star`
  12 px "Escolha da equipe"; embaixo à direita, pílula `rounded-full bg-[#1c1528]/80 px-2 py-0.5 text-[0.75rem] font-bold text-white` com `Heart`
  12 px preenchido e o número (na aba Em alta: o número da semana com `title` "curtidas nos últimos 7 dias").
- Corpo `flex items-center gap-2.5 p-3`: retrato 36 px `rounded-full ring-2 ring-surface -mt-6 relative` (fundo `CEU`; sem retrato, inicial);
  nome `font-bold text-[0.92rem] truncate`; abaixo `text-[0.78rem] text-ink-soft truncate` "@user · 24 peças".

**Tela "Vitrine"** (`/quartos` e `/admin/quarto/vitrine/ver`):

1. `CabecalhoMundo` (aba vitrine).
2. **"Escolhidos pela equipe"** (só se houver; `mt-6`): título com `Sparkles` `text-[#e0a400]` + texto `text-[0.85rem] text-ink-soft` "Quartos que
   a equipe adorou."; ≥ 1024 px `grid grid-cols-2 gap-4` (até 4) com cartões grandes (`aspect-[16/9]`, nome `text-[1.05rem]`); < 1024 px
   faixa `flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2` com cartões `w-[78%] sm:w-[46%] shrink-0 snap-start`.
3. **Abas** (`mt-8`, `flex flex-wrap items-end justify-between gap-3`): à esquerda `nav` `inline-flex rounded-full border border-line bg-surface p-1`
   com 3 `Link` `h-9 rounded-full px-4 text-[0.85rem] font-semibold` ("Em alta" `Flame`, "Mais curtidos" `Heart`, "Novos" `Clock`), ativa
   `bg-ink text-surface`, `aria-current="page"`; abaixo, o texto da aba `text-[0.85rem] text-ink-soft`: "Os mais curtidos dos últimos 7 dias." /
   "Os favoritos de todos os tempos." / "Quartos que acabaram de ganhar cara nova.". À direita (≥ 640 px), botão secundário "Decorar o meu"
   (`Pencil`) para `linkMeuQuarto`.
4. **Grade** `mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4` de `CartaoQuarto`. Trocando de aba/página: `useNavigation`
   em `loading` deixa a grade `opacity-60 transition-opacity` (sem esqueleto: é rápido).
5. **Paginação** (`mt-8 flex justify-center gap-2`): "← Anteriores" e "Mais quartos →" (secundários), só os que fazem sentido.
6. **Vazios:** aba sem quartos: cartão `rounded-2xl border border-dashed border-line p-8 text-center` com `Sparkles` `size-8 text-ink-soft`;
   Em alta: "Nenhum quarto foi curtido nesta semana ainda." + botões "Ver os novos" e "Decorar o meu"; Mais curtidos: "Ainda não há curtidas por
   aqui."; Novos e vitrine toda vazia: "A vitrine abre com os primeiros quartos. Que tal ser o primeiro?" + "Decorar meu quarto".
7. **Erro do loader:** `Notice tone="erro"` "Não consegui abrir a vitrine agora. Tente recarregar." no lugar da grade (o `ErrorBoundary` da rota).

**Cartão "Visitas"** (no "Meu quarto", abaixo do cartão de estilo; `rounded-2xl border border-line bg-surface p-4`): título de cartão "VISITAS"
(`text-[0.8rem] font-bold tracking-[0.08em] uppercase text-ink-soft`); controle segmentado `inline-flex rounded-full border border-line p-1` com
"Todos podem visitar" (`Globe`) e "Só eu" (`Lock`), ativo `bg-ink text-surface`, troca na hora (`useFetcher`, `Loader2` pequeno ao lado enquanto
grava; erro em `Notice` pequeno). Abaixo, linha `text-[0.85rem]`: `Heart` + "12 curtidas · 3 nesta semana"; selo de estado: "Na vitrine"
(`#4cc98f`), "Fora da vitrine: precisa de foto e de 5 peças" (texto auxiliar, quando público e não entra), "Só você vê"; link `font-semibold`
"Ver como os visitantes veem →". Sem `@`: no lugar de tudo, "Escolha um @ no seu perfil para receber visitas." Escondido: o aviso amarelo das
decisões (com `EyeOff`) acima do palco e, no cartão, o segmentado desabilitado com `title` "Seu quarto está fora do ar pela equipe".

**Moderação `/admin/quarto/vitrine`** (kit do painel `~/components/admin/ui`: `Cabecalho`, `Cartao`, `Botao`, `Selo`, `Vazio`, `Confirmar`, `Aviso`):

- `Cabecalho` "Vitrine de quartos", desc "Quartos dos usuários: destaque os melhores e tire do ar o que não pode ficar."; ações: `Botao icone={Eye}`
  "Ver a vitrine" (`/admin/quarto/vitrine/ver`) e `Botao icone={Flag}` "Denúncias (n)" (`/admin/denuncias`). Voltar: "Quarto otaku".
- Filtros em chips (o mesmo estilo dos filtros de `quarto-modelos.tsx`): Todos · Na vitrine · Escolhidos · Privados · Escondidos · Sem foto · Com
  denúncia, cada um com a contagem; busca por @ ou nome (400 ms de espera, como em Usuários).
- Lista `divide-y divide-line` dentro de um `Cartao`; linha `flex flex-wrap items-center gap-3 py-3`: foto 96 × 72 `rounded-lg` com fundo `CEU`
  (sem foto: `bg-sunken` + `ImageOff`); dono (retrato 28 px, nome `font-semibold`, @ `text-ink-soft`); "10 × 10 · 24 peças"; "♥ 12 · 3 na semana";
  selos (`Selo`): Público `ok` / Privado `neutro`, Escolhido `info`, Escondido `aviso` (com o motivo no `title`), Sem foto `neutro`, "2 denúncias"
  `aviso`; "foto de 01/12"; ações à direita (`Botao` pequenos): "Escolher"/"Tirar da escolha" (`Star`), "Esconder" (`EyeOff`, abre `Confirmar` com
  campo de motivo obrigatório, 5 a 200, texto "O dono vê este motivo.") / "Mostrar de novo" (`Eye`), "Visitar" (`/admin/quarto/vitrine/ver/<user>`),
  "Ficha" (`/admin/users/<id>`). Resposta de cada ação em `Aviso` no topo. Em 390 px a linha quebra: foto e dono em cima, selos, ações embaixo.
- Vazio: `Vazio` "Nenhum quarto de usuário ainda. Eles aparecem quando alguém salvar o próprio quarto (ou você, pela prévia na ficha)."

**`/admin/denuncias`:** `Cabecalho` "Denúncias", desc "O que a comunidade denunciou. Hoje: quartos otaku."; abas Abertas (n) · Resolvidas ·
Descartadas; um `Cartao` por alvo: foto 96 × 72 + "Quarto de <nome>" (link "Visitar") + selo do estado do quarto; lista das denúncias (motivo em
`font-semibold`, nota em `text-ink-soft [overflow-wrap:anywhere]`, "por @quem" com link para a ficha, data); ações "Esconder o quarto" (primário,
mesmo `Confirmar` com motivo) e "Descartar" (secundário). Vazio: `Vazio` "Nenhuma denúncia aberta. Tudo em paz."

**Reuso:** `Palco`, `Sobreposicao`, `BotaoPalco` (`~/components/mundo/Palco`), `Quarto3D` (+ `somenteVer`), `Cena` (`foto`), molde do `Retrato3D`,
`CabecalhoMundo`, `Fechado`, `FaixaPrevia` (estilo da `FaixaPreviaVitrine`), `Notice` (`~/components/form`), kit do painel
(`~/components/admin/ui`), `usuarioParaPrevia`, `dadosDoQuartoUsuario`, `saveOwnMedia`/`isImageBytes`/`MediaError`, `site.url` (`app/lib/site.ts`).

**Critério de pronto (visual)**

- 1440 px, claro e escuro: visita com faixa (retrato, "Quarto de …", Curtir vermelho quando curtido), palco subindo sobre a faixa, "Mais quartos"
  em 4 colunas; vitrine com "Escolhidos pela equipe" 2 × 2, abas em pílula e grade de 4 colunas com fotos no céu roxo.
- 390 px: faixa da visita com Curtir + 2 ícones numa linha, palco ~64% da altura, etiqueta do móvel sem cobrir os botões de baixo; vitrine em 2
  colunas e destaques em faixa que rola de lado **dentro** da seção; nenhuma rolagem lateral da página.
- Curtir: o coração pula, o número muda na hora; recarregar mantém. Dono nunca vê Curtir nem "⋯".
- Quarto privado/escondido/inexistente para os outros: a mesma página "não está aberto para visitas" (404).
- Prévia: faixa amarela em cima e, abaixo, exatamente a tela pública.

#### Arquivos afetados (entrega 6)

Novos: `db/migrations/026_mundo_vitrine.sql`; `app/lib/mundo/vitrine.ts`; `tests/mundo-vitrine.test.ts`; `app/server/mundo/social.server.ts`,
`foto-lugar.server.ts`; `app/components/mundo/3d/FotoQuarto3D.tsx`; `app/components/mundo/visita/CabecalhoVisita.tsx`, `VisitaQuarto.tsx`,
`BotaoCurtir.tsx`, `Compartilhar.tsx`, `DenunciarQuarto.tsx`, `QuartoIndisponivel.tsx`, `CartaoQuarto.tsx`, `VitrineQuartos.tsx`;
`app/components/mundo/usuario/CartaoVisitas.tsx`; `app/components/admin/FaixaPreviaVitrine.tsx`; `app/routes/quartos.tsx`, `quarto-visita.tsx`,
`quarto-foto.ts`; `app/routes/admin/quarto-vitrine.tsx`, `vitrine-ver.tsx`, `vitrine-visita.tsx`, `usuario-quarto-foto.ts`, `denuncias.tsx`.

Alterados: `app/components/mundo/3d/Quarto3D.tsx` (`somenteVer`); `app/components/mundo/EditorLugar.tsx` (`usuario.fotoAcao`);
`app/components/mundo/usuario/QuartoDoUsuario.tsx`, `CabecalhoMundo.tsx`, `Fechado.tsx`, `AvatarDoUsuario.tsx` (aba Vitrine);
`app/components/admin/FaixaPrevia.tsx`; `app/server/mundo/editor-lugar.server.ts`; `app/routes/admin/quarto-imagem.ts`, `quarto.tsx`, `usuario.tsx`,
`usuario-quarto.tsx`; `app/routes/quarto.tsx`, `quarto-avatar.tsx`; `app/routes.ts`; `app/lib/admin-nav.ts`; `server-app.js`; `docs/README.md`,
`docs/decisoes.md`, `docs/banco-de-dados.md`, `docs/enderecos.md`, `docs/plano-contas-fase2.md`.

#### Riscos e cuidados (entrega 6)

- **Cache:** o commit em que `quarto-visita.tsx`/`quartos.tsx` passam a ler viewer **tem** que trazer a regex nova do `server-app.js` (passo 107).
  Conferir `curl -sI` com e sem `.data`: `/quartos`, `/quartos.data`, `/u/x/quarto`, `/u/x/quarto.data` → `Cache-Control: no-store` e `X-Robots-Tag`.
  Atenção: a regex de `/quartos` precisa de `quartos` na lista (a de `quarto` não casa com ela).
- **Vazar dados:** o id (UUID) do dono, e-mail e status nunca vão para a página; a visita trabalha só com `username`. As actions resolvem o quarto
  pelo `:username` da URL e o usuário pela sessão (público) ou pelo `?como` (prévia, com `requireAdmin` **no loader e no action**, porque o `.data`
  é pedido direto ao navegar).
- **Privacidade por resposta igual:** privado, escondido, conta suspensa e `@` inexistente dão **a mesma** resposta 404 com o mesmo texto e o mesmo
  tempo (sem consulta extra só num dos casos que dê para medir).
- **`updated_at` do lugar:** destacar, esconder, mostrar e foto usam `updated_at = updated_at` para não fingir que o dono salvou. A aba "Novos" usa
  `thumb_at`, nunca `updated_at`.
- **GPU no celular:** a foto abre um segundo contexto WebGL por ~1 s depois de salvar. Se o contexto cair, a foto é pulada em silêncio (o quarto já
  foi salvo). O debounce evita uma foto por clique. Fotos antigas ficam em `/media/mundo` (anotar para a limpeza de mídias, como os retratos).
- **`somenteVer` não pode quebrar o editor:** a prop só desliga coisas; conferir que `/admin/quarto/teste`, um modelo e a prévia do Meu quarto
  continuam iguais (decorar, passear, arrastar).
- **Curtidas e o login fechado:** hoje ninguém curte de verdade; as curtidas da prévia são de contas reais importadas. Antes da B5, **apagar as
  curtidas e denúncias de teste** (`DELETE FROM place_likes; DELETE FROM reports WHERE target_type = 'quarto';`) ou deixar (pergunta 5).
- **`VISITAS_ABERTAS` esquecido:** a B5 precisa virar a constante; anotado no plano das contas (passo 124).
- **Denúncia como arma:** nada é automático; denúncia só vira ação quando a equipe decide.
- **Migration 026 imutável depois de aplicada**; ajustes viram 027. Aplicada no deploy, conferida no log do Coolify.
- **`npm run build` antes do push**; Vitest a partir de `C:\` maiúsculo.

#### Como verificar (entrega 6)

- `npm test` (`C:\` maiúsculo): `mundo-vitrine`, `mundo-posse` e os testes antigos do mundo verdes; `npm run typecheck`; `npm run build`.
- Fatia A: `SHOW CREATE TABLE`; salvar um quarto-modelo continua gerando a foto (a função extraída).
- Fatia B: passo 101. Fatia C: passo 109. Fatia D: passo 113. Fatia E: passos 118 e 119. Fatia F: passo 122.
- Manifesto (`build/client/.vite/manifest.json`): os chunks de `routes/quartos`, `routes/quarto-visita` e `routes/admin/quarto-vitrine` não
  importam o three diretamente (só por `dynamicImports`).
- Nenhum sitemap lista `/quartos` nem `/u/`.
- 390 e 1440 px, claro e escuro, em todas as telas novas, na ficha e no Meu quarto.

#### Perguntas em aberto (entrega 6)

Nenhuma bloqueia; sem resposta, o executor segue com a recomendada.

1. **Padrão de privacidade do quarto:** (a) **público** (**recomendado**: o quarto só existe se a pessoa entrar e montar; a vitrine precisa de
   gente; o dono muda com um clique) ou (b) privado até a pessoa liberar?
2. **O visitante:** (a) **só olha, com o boneco do dono acenando, e toca nos móveis para ver o nome** (**recomendado**) ou (b) passeia com o próprio
   boneco no quarto dos outros (vira assunto da entrega 8)?
3. **Critério da vitrine:** (a) **escolhidos pela equipe + abas Em alta (7 dias), Mais curtidos e Novos** (**recomendado**) ou (b) só a escolha da
   equipe, sem ranking por curtidas?
4. **SEO:** (a) **`noindex` na vitrine e nas visitas, com Open Graph para compartilhar** (**recomendado** no começo) ou (b) indexar a vitrine
   `/quartos` desde já (entraria no sitemap)?
5. **Curtidas e denúncias feitas na prévia (como usuários reais):** (a) **apagar tudo na B5, antes de abrir** (**recomendado**: a vitrine abre
   limpa) ou (b) manter?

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
