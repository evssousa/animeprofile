# Plano (temporário): Quarto otaku em 3D (painel `/admin/quarto` primeiro)

Planejado em 2026-12-01 (planejador). Tela 7 da ordem do dono (README, 3b3): "Quarto otaku (refazer com three.js, como o QG)".

## Objetivo

Recriar o quarto otaku em 3D de blocos, no estilo do QG do site antigo, começando pelo painel: catálogo de móveis
3D (`/admin/quarto`), um montador de móveis e um quarto de teste do admin. Tudo o que depende de contas e economia
(quarto de cada usuário, loja, visitas) fica desenhado no banco, mas só abre depois.

## Contexto

- **O que existia no antigo** (`../animeprofile-old`): quarto **2D isométrico** com imagens PNG recortadas
  (`src/lib/room/geometry.ts`: grade 10×10 desenhada sobre `room-base.png`, imagem com enquadramento, espelhar), um
  jogo inteiro em volta (`src/lib/room/economy.ts`: ~60 regras de energia, água, plantas que morrem, produção de
  moedas, cofre, conjuntos, concursos, ajudas, loja rotativa, pets com fome) e um painel com 8 abas (`src/routes/admin.quarto.tsx`:
  Móveis, Quartos, Configurações, Conjuntos, Concursos, Economia, Membros, Denúncias).
- **O QG** (`src/components/admin/office/Office3D.tsx` e `OfficeStage.tsx`): tudo desenhado por código com caixas,
  cilindros, cones e esferas (`@react-three/fiber` + `drei`), câmera **ortográfica** com `MapControls`, peças iguais
  desenhadas de uma vez com `<Instances>`, botões de câmera sobrepostos, `lazy(() => import("./Office3D"))` e checagem
  de WebGL antes de montar. É esse o "jeito" a seguir.
- **Decisões já tomadas** ([decisoes.md](decisoes.md)): o quarto 3D começa do zero; nenhuma tabela `room_*` nem pet
  foi importada (limpeza de 2026-11-29). Os dados antigos continuam só no `.backup` do PC do dono.
- **Site novo hoje:** sem three.js no `package.json`; banco **MySQL/MariaDB** (`mysql2`, migrations em `db/migrations/`,
  a última é `022_pedidos_ia.sql`; JSON gravado como **texto**, nada de `CAST(? AS JSON)`); envio de imagem do painel
  em `app/routes/admin/posts-imagem.ts` + `saveOwnMedia` (`app/server/content/media-import.server.ts`, só WebP, pastas
  `robo|painel|perfil`); kit visual do painel em `app/components/admin/ui.tsx`; item da barra em `app/lib/admin-nav.ts`
  (sem `pronto`); `/quarto` público está em `ACCOUNT_PENDING` (`app/routes.ts`) e no menu como `soon`+`auth` (`app/lib/nav.ts`).
- **Contas e economia não existem ainda** (topo mostra 0 em `app/server/economia-topo.server.ts`). Por isso o escopo
  se divide assim:

| Entrega | O que é | Depende de contas/economia? | Quando |
|---|---|---|---|
| **1** | Base 3D + migration 023 + catálogo `/admin/quarto` + montador de móveis + kit inicial | Não | **Agora** |
| **2** | Quarto de teste do admin `/admin/quarto/teste` (colocar, girar, cores, salvar, dia/noite) | Não | **Agora** |
| 3 | Itens em cima de tampos (abajur na escrivaninha) e quartos-modelo (vitrine feita pelo admin) | Não | Logo depois, se o dono quiser |
| 4 | `/quarto` do usuário: editor do próprio quarto com o kit inicial grátis, inventário (`room_inventory`) | **Contas** | Parte B das contas |
| 5 | Visitar quartos (`/u/:username` aba Quarto), curtidas, vitrine dos melhores | Contas | Depois da 4 |
| 6 | Loja (comprar com AP Coins/Rubis), preços valendo, itens limitados, compensação aos antigos | **Economia** | Fase de economia |

Este plano detalha as entregas **1 e 2**; as outras ficam como fichas no fim.

## Formato dos móveis (decisão central)

| Opção | Como é | Prós | Contras |
|---|---|---|---|
| **A. Blocos (recomendada)** | Cada móvel é um JSON com até 60 "partes" (caixa, cilindro, esfera, cone, plano) com posição, tamanho, giro, cor e acabamento, como o QG | Mesmo visual do QG; o móvel pesa ~2 KB; sem arquivo para hospedar nem licença; cores trocáveis (variantes); desenha centenas de peças em ~10 chamadas de GPU com instâncias; o dono cria móvel novo no painel sem programa externo | Alguém tem que "montar" cada móvel (o kit inicial é escrito pelo executor) |
| B. Modelos glTF (`.glb`) | Arquivo 3D por móvel (ex.: pacotes CC0 da Kenney) | Muito conteúdo pronto, formas curvas | Visual misturado com o QG, envio e validação de arquivo, peso de 50–500 KB por móvel, cor fixa, sem instâncias fáceis, cuidar de licença |
| C. Sprites (imagens planas) | Imagem em pé dentro do 3D | Reusa a ideia do antigo | Some ao girar a câmera; parece "papel recortado"; é o que se quer deixar para trás |

**Recomendação: A.** O banco já nasce com a coluna `format` (`blocos` | `gltf`) e `model_url`, para a opção B entrar
depois sem migration nova, se algum dia fizer falta. **Sprites: descartados.** Imagens entram só como **textura de
pôster/quadro/tela** (parte `plano` com `img: true`), que é o que mais dá "cara de otaku" ao quarto.

### Formato do JSON (`model`, versão 1)

```ts
// app/lib/quarto/modelo.ts (puro, sem three; validado com zod no servidor e no navegador)
type Forma = "caixa" | "cilindro" | "esfera" | "cone" | "plano";
type Acabamento = "fosco" | "brilho" | "metal" | "vidro" | "luz"; // luz = emissivo, não recebe sombra
type Parte = {
  f: Forma;
  p: [number, number, number];   // centro da parte, em metros, a partir da origem do móvel
  s: [number, number, number];   // tamanho em metros (cilindro/cone: [diâmetro, altura, diâmetro]; esfera: [diâmetro x3]; plano: [largura, altura, 0])
  r?: [number, number, number];  // giro em graus (passo de 5°)
  c: string;                     // "#rrggbb" ou "cor1" | "cor2" | "cor3" (vem da variante escolhida)
  a?: Acabamento;                // padrão "fosco"
  img?: true;                    // só em "plano": usa a image_url do item como textura
};
type Modelo = { v: 1; partes: Parte[]; variantes: { nome: string; cor1: string; cor2?: string; cor3?: string }[] };
```

- **Origem:** móvel de chão = centro da base, no chão (y = 0); móvel de parede = centro da base, encostado na parede
  (z = 0 é a face da parede, o móvel cresce para +z).
- **Limites (zod):** 1 a 60 partes; cada coordenada entre −3 e 3 m; tamanhos entre 0,01 e 3 m; cores `#rrggbb`;
  1 a 6 variantes; a caixa envolvente das partes tem que caber no "tamanho no chão" do item com folga de 5 cm (o
  montador avisa em vermelho, o servidor recusa).
- **Unidade de grade:** **1 célula = 0,5 m** no chão; na parede, 0,5 m na horizontal e **0,25 m** por nível na vertical.

## Grade e colocação

- **Quarto padrão:** 10 × 10 células (5 × 5 m), com **duas paredes** (fundo, em z = 0, e esquerda, em x = 0) de 2,75 m
  e 0,12 m de espessura, rodapé de 8 cm. As outras duas ficam abertas, como no antigo (visão de casinha de boneca).
  Tamanho guardado em `rooms.w`/`rooms.d` (mínimo 6, máximo 16).
- **Chão:** peça ocupa `w × d` células a partir de `(x, y)` (canto de menor x e y). Giro `rot` em 0..3 (×90°); com
  giro ímpar, `w` e `d` trocam. Não pode sair do quarto nem sobrepor outra peça de chão (mapa de ocupação).
  Tapetes (`category = 'tapete'`) ficam numa camada própria: só colidem com outros tapetes.
- **Parede:** `surface = 'parede_fundo' | 'parede_esq'`, `x` = posição ao longo da parede (células), `y` = nível
  (0..10, de 0,25 m). Ocupa `w` células × `h` níveis; não sobrepõe outra peça da mesma parede; precisa caber na parede.
- **Em cima de tampo (entrega 3):** item com `small = 1` pode ir em célula coberta por um item com `surface_h` (altura
  do tampo, ex.: escrivaninha 0,75). `surface = 'sobre'`, a altura vem do móvel de baixo. Colunas já criadas na 023.
- **Regras num só lugar:** `app/lib/quarto/grade.ts` (puro): `pegada(item, rot)`, `cabe(quarto, pecas, nova)`,
  `primeiroLivre(...)`, `celulaDoPonto(...)`. O servidor reaproveita `cabe` para recusar layout inválido. Testes em
  `app/lib/quarto/grade.test.ts`.

## Câmera

- **Ortográfica**, como o QG (`<Canvas orthographic camera={{ position: [12, 11, 12], zoom: 60, near: -100, far: 200 }}>`),
  olhando para o centro do chão.
- `OrbitControls` do drei com limites: azimute entre **10° e 80°** (sempre de frente para as duas paredes; nunca por
  trás delas), ângulo vertical entre **0,45 e 1,15 rad**, zoom de **0,6× a 2,5×** do ajuste inicial, **sem arrastar
  para os lados** (`enablePan={false}`), `enableDamping`.
- Zoom inicial calculado pela largura do palco (como o `fit()` do QG): o quarto inteiro cabe com 8% de margem.
- Botões sobrepostos (canto superior direito, coluna): girar à esquerda (Q), girar à direita (E), aproximar (+),
  afastar (−), **centralizar** (0), **visão de cima** (T, liga/desliga, para posicionar com precisão).
- Enquanto arrasta uma peça, os controles ficam desligados (`controls.enabled = false` no `pointerdown` da peça).
  No toque: um dedo no chão vazio gira; um dedo na peça arrasta; dois dedos aproximam.

## Desempenho

1. **three só na rota do quarto:** o 3D vive em `app/components/quarto/3d/*` e só é importado por `lazy(() => import(...))`
   dentro das rotas `/admin/quarto/*`. A rota e o `quarto.server.ts` usam apenas `import type` dessas pastas.
   Nenhum arquivo fora de `components/quarto/3d/` importa `three`, `@react-three/*`.
2. **Só no navegador:** igual ao `OfficeStage`, estado `gl: boolean | null` começa `null`, vira `hasWebGL()` num
   `useEffect`; só com `true` monta `<Suspense><Palco3D/></Suspense>`. No servidor sai só a moldura (fundo escuro e
   o carregando). Sem WebGL: cartão "Este aparelho não consegue mostrar o 3D".
3. **`frameloop="demand"`:** só desenha quando algo muda (`invalidate()` ao mover, girar câmera, trocar cor). Parado = 0% de GPU.
4. **Instâncias:** o quarto agrupa todas as partes de todas as peças por `forma|acabamento` e desenha cada grupo
   com um `InstancedMesh` (geometria unitária escalada, cor por `setColorAt`). Resultado: ~10–12 chamadas de GPU
   com qualquer número de móveis. Só os planos com textura (pôsteres) são meshes soltos.
5. `dpr={[1, 2]}` no computador e `[1, 1.5]` abaixo de 768 px; sombras só a partir de 1024 px de largura (uma luz
   direcional, `shadow-mapSize` 1024).
6. **Miniaturas em imagem:** a grade do catálogo nunca abre um `<Canvas>` por móvel. O montador tira a "foto" do
   móvel ao salvar (PNG transparente → WebP em `/media/quarto/`) e o catálogo mostra `<img>`.
7. Evitar `Text`/`Html` do drei (puxam fontes e trabalho extra); rótulo em 3D, se precisar, com `CanvasTexture` como o `SectorSign` do QG.

## O que reaproveitar e o que descartar do antigo

| Do antigo | Destino |
|---|---|
| Estilo de blocos, `Box`, `Instances`, câmera ortográfica, botões de câmera sobrepostos, checagem de WebGL, `lazy` (QG) | **Reaproveitar** (reescrever no site novo, não copiar o arquivo inteiro) |
| Ideias do `geometry.ts`: grade 10×10, `footprint` com giro, `canPlace`, `firstFreeSpot`, superfícies chão/parede | **Reaproveitar a lógica**, em metros/células 3D |
| Campos do catálogo: nome, categoria, chão/parede, tamanho, preço, moeda, ativo, ordem, kit inicial (`starter`), estoque | **Reaproveitar** (estoque fica para a loja) |
| Imagens PNG dos móveis, recorte de transparência (`trim.ts`), enquadramento, espelhar, tipos de quarto desenhados | **Descartar** (2D) |
| Economia do quarto: energia, água, plantas que secam/morrem, produção e cofre, manutenção e níveis de móvel, ajuda de visitante, conjuntos com bônus, concursos automáticos, loja rotativa, presentes | **Descartar agora**; o dono decide na fase da economia se algo volta (pergunta 4) |
| Pets com fome/felicidade e folhas de sprites (`pet-sprites.ts`, `PetActors.tsx`) | **Não agora** (ver "Pets") |
| Abas Membros e Denúncias do painel antigo | Ficam para a entrega 5 (social) |

## Pets

**Recomendação: não no MVP.** No antigo, pet era parte do jogo (fome, felicidade, moedas de visitante) e isso
depende de contas e economia. Quando voltar, o caminho barato é o do QG (`PetMesh`): pet como **móvel de blocos com
animação simples** (balançar a cabeça, respirar), sem necessidades. Para isso o formato ganha `anim` por parte numa
versão 2 do JSON, e o palco liga `frameloop="always"` só quando houver peça animada. Nada disso entra nas entregas 1 e 2.

## Banco: migration 023 (`db/migrations/023_quarto.sql`)

```sql
-- 023: quarto otaku 3D (docs/plano-quarto-otaku.md). Catálogo de móveis de blocos, quartos e peças colocadas.
CREATE TABLE IF NOT EXISTS room_items (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL,
  name VARCHAR(80) NOT NULL,
  category VARCHAR(20) NOT NULL,                    -- cama | mesa | cadeira | sofa | estante | armario | tapete | luz | planta | eletronico | decoracao | poster | parede
  placement VARCHAR(8) NOT NULL DEFAULT 'chao',     -- chao | parede
  w TINYINT UNSIGNED NOT NULL DEFAULT 1,            -- células (0,5 m) na largura
  d TINYINT UNSIGNED NOT NULL DEFAULT 1,            -- células na profundidade (parede: sempre 1)
  h TINYINT UNSIGNED NOT NULL DEFAULT 1,            -- parede: níveis de 0,25 m; chão: só informativo
  surface_h DECIMAL(4,2) NULL,                      -- altura do tampo, se aceita itens em cima (entrega 3)
  small TINYINT(1) NOT NULL DEFAULT 0,              -- pode ir em cima de tampo (entrega 3)
  format VARCHAR(8) NOT NULL DEFAULT 'blocos',      -- blocos | gltf (gltf: reservado)
  model MEDIUMTEXT NOT NULL,                        -- JSON do modelo (texto; validado por zod)
  model_url VARCHAR(500) NULL,                      -- reservado para gltf
  image_url VARCHAR(500) NULL,                      -- textura de pôster/quadro/tela
  thumb_url VARCHAR(500) NULL,                      -- miniatura gerada pelo montador
  price INT UNSIGNED NOT NULL DEFAULT 0,
  currency VARCHAR(6) NOT NULL DEFAULT 'coins',     -- coins | rubis
  status VARCHAR(8) NOT NULL DEFAULT 'draft',       -- draft | active | hidden
  starter TINYINT(1) NOT NULL DEFAULT 0,            -- faz parte do kit inicial grátis (entrega 4)
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_room_items_slug (slug),
  KEY idx_room_items_lista (status, category, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rooms (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) CHARACTER SET ascii NULL,        -- NULL = quarto do painel (teste ou modelo)
  kind VARCHAR(8) NOT NULL DEFAULT 'usuario',       -- teste | modelo | usuario
  name VARCHAR(60) NOT NULL DEFAULT 'Meu quarto',
  w TINYINT UNSIGNED NOT NULL DEFAULT 10,
  d TINYINT UNSIGNED NOT NULL DEFAULT 10,
  floor_color CHAR(7) NOT NULL DEFAULT '#c9a27a',
  wall_color CHAR(7) NOT NULL DEFAULT '#efe3d3',
  version INT UNSIGNED NOT NULL DEFAULT 0,          -- sobe a cada salvamento (aviso de conflito entre abas)
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  KEY idx_rooms_user (user_id),
  KEY idx_rooms_kind (kind),
  CONSTRAINT fk_rooms_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS room_pieces (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT UNSIGNED NOT NULL,
  item_id BIGINT UNSIGNED NOT NULL,
  surface VARCHAR(12) NOT NULL DEFAULT 'chao',      -- chao | parede_fundo | parede_esq | sobre
  x TINYINT UNSIGNED NOT NULL,
  y TINYINT UNSIGNED NOT NULL,
  rot TINYINT UNSIGNED NOT NULL DEFAULT 0,          -- 0..3 (×90°); parede: sempre 0
  variant TINYINT UNSIGNED NOT NULL DEFAULT 0,      -- índice em model.variantes
  KEY idx_room_pieces_room (room_id),
  KEY idx_room_pieces_item (item_id),
  CONSTRAINT fk_room_pieces_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_room_pieces_item FOREIGN KEY (item_id) REFERENCES room_items(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- `users(id)` existe desde a 016. O inventário do usuário (`room_inventory`) e o extrato de compras ficam para as
  entregas 4 e 6 (migration própria).
- Conferir antes que nenhuma tabela `room_items`/`rooms`/`room_pieces` existe (`grep` em `db/migrations` deu vazio em 2026-12-01).
- Salvar o quarto = transação: confere `version`, apaga as peças do quarto, insere as novas, `version = version + 1`.

## Arquivos afetados

Novos:
- `db/migrations/023_quarto.sql`
- `app/lib/quarto/modelo.ts` (tipos + zod + `caixaDoModelo`), `app/lib/quarto/grade.ts` (+ `grade.test.ts`, `modelo.test.ts`),
  `app/lib/quarto/categorias.ts` (rótulo e ícone lucide de cada categoria), `app/lib/quarto/kit-inicial.ts` (os 24 móveis)
- `app/server/admin/quarto.server.ts` (listar, obter, salvar, duplicar, status, apagar, importar kit, quarto de teste)
- `app/routes/admin/quarto.tsx` (catálogo), `app/routes/admin/quarto-editar.tsx` (montador, ids `quarto-novo`/`quarto-editar`),
  `app/routes/admin/quarto-teste.tsx`, `app/routes/admin/quarto-imagem.ts` (envio de textura/miniatura)
- `app/components/quarto/Palco.tsx` (moldura sem three: WebGL, `lazy`, carregando, botões de câmera em HTML)
- `app/components/quarto/3d/Cena.tsx` (Canvas, luzes, câmera, controles), `3d/QuartoBase.tsx` (chão, paredes, grade),
  `3d/Pecas.tsx` (instâncias), `3d/Movel.tsx` (um móvel solto: montador e "fantasma"), `3d/Colocar.tsx` (arrastar/colocar),
  `3d/foto.ts` (miniatura)

Alterados:
- `package.json` (`three`, `@react-three/fiber`, `@react-three/drei`; dev: `@types/three`)
- `app/routes.ts` (rotas `quarto`, `quarto/novo`, `quarto/teste`, `quarto/imagem`, `quarto/:id` dentro de `admin`, **antes** do `*`)
- `app/lib/admin-nav.ts` (`pronto: true` e nova `desc` no item Quarto otaku; tirar "Quarto otaku" do comentário de reavaliar)
- `app/server/content/media-import.server.ts` (pasta `"quarto"` no tipo de `saveOwnMedia`)
- `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (tabelas da 023)

## Design

### Direção visual

Quarto **aconchegante de blocos**, luz quente de fim de tarde, como o QG: cores de madeira, tecidos e pôsteres
saturados de anime, contornos limpos, nada de realismo nem de neon gamer exagerado. O painel em volta segue o kit
claro/escuro do site (cartões brancos, vermelho só em ação); o **palco 3D é sempre escuro** (como o QG), para o
quarto "acender" no meio da tela. Hierarquia: (1) o móvel/quarto no palco, (2) a ação principal (Salvar / Colocar),
(3) propriedades e filtros.

### Tokens

- Painel: os tokens do site (`app/app.css`): `--surface`, `--sunken`, `--line`, `--ink`, `--ink-soft`, `--brand #c2352b`,
  `--ok`, `--warn`. Fonte Sora. Cartões `rounded-[14px]` (kit `Cartao`).
- Palco (claro e escuro iguais): fundo `radial-gradient(ellipse at 50% 35%, #2a2230 0%, #16121a 70%)`, borda
  `border-line`, `rounded-[14px]`, `overflow-hidden`.
- Sobreposições do palco (iguais ao QG): `rounded-lg border border-white/10 bg-zinc-900/85 text-white/80 backdrop-blur`,
  botões 32 × 32 px (`h-8 w-8`), hover `text-white`, foco `ring-2 ring-[#ff9a90] ring-offset-0`.
- Quarto: chão `#c9a27a`, linhas da grade `#ffffff` 18% (só no modo editar), paredes `#efe3d3` (fundo) e `#e6d6c3`
  (esquerda, um tom abaixo para dar volume), rodapé `#8a5d36`, borda superior da parede `#d9c7b0`.
- Colocação: célula livre `#4cc98f` 40%, ocupada/fora `#ff5a4f` 45%, peça selecionada com contorno `#c2352b`
  (linhas `Edges` do drei, 2 px) e o "fantasma" com 60% de opacidade.
- Luz: `ambientLight 0.55`, `hemisphereLight ["#fff7e6", "#3b2f25", 0.35]`, `directionalLight` em `[8, 12, 10]`,
  intensidade 1, cor `#fff3e0`. **Noite** (botão): ambiente 0,18, hemisfério 0,12, direcional 0,25 cor `#c7d2fe`;
  peças com acabamento `luz` brilham (material básico, `toneMapped={false}`).
- Microanimações: troca de aba e de filtro sem animação; peça colocada faz um "pulo" de 120 ms (escala 1 → 1,04 → 1);
  selo "Alterações não salvas" entra com fade de 150 ms. Respeitar `prefers-reduced-motion` (sem o pulo).

### Tela 1: Catálogo `/admin/quarto`

Ordem de cima para baixo:
1. `Cabecalho` título "Quarto otaku", desc "Móveis 3D do quarto. Os preços valem quando a loja abrir.";
   ações: `Botao` primário "Novo móvel" (ícone `Plus`, vai a `/admin/quarto/novo`) e secundário "Quarto de teste" (ícone `Box`).
2. `Abas` (por `?status=`): Todos · À venda · Rascunhos · Escondidos, com contagem.
3. Linha de filtros: busca por nome (`input` com espera de 300 ms, `?q=`) e chips de categoria com ícone (rolagem
   lateral própria no celular, `overflow-x-auto`, sem empurrar a página). Chip ativo: `bg-brand text-brand-ink`.
4. Grade de cartões: 2 colunas (< 640), 3 (≥ 640), 4 (≥ 1024), `gap-4`. Cartão:
   - miniatura quadrada (`aspect-square`) sobre `bg-sunken` com um piso discreto (gradiente radial `#00000010` embaixo),
     `object-contain p-3`; sem miniatura: ícone da categoria 40 px em `text-ink-soft/50`;
   - nome (1 linha, `font-bold`), linha pequena `text-ink-soft`: categoria · "2 × 4" (ou "parede 2 × 3");
   - preço com ícone (`Coins` âmbar `#d99a1e` para AP Coins, `Gem` `#c2352b` para Rubis) e `Selo` do status
     (À venda `ok`, Rascunho `neutro`, Escondido `aviso`); "Kit inicial" como `Selo info` quando `starter`;
   - bolinhas das variantes de cor (até 6, 10 px, borda branca);
   - hover: borda `border-brand/40` e sombra `0 4px 14px rgba(28,20,20,.08)`; o cartão inteiro leva ao montador;
     menu de 3 pontos (Duplicar, Testar no quarto → `/admin/quarto/teste?item=ID`, Esconder/Pôr à venda, Apagar só rascunho com `Confirmar`).
5. Vazio (sem nenhum item): `Vazio` com ícone `Sofa`, título "Nenhum móvel ainda", texto "Comece pelo kit inicial
   (24 móveis prontos) ou monte o primeiro.", ações "Importar kit inicial" (primário) e "Novo móvel".
   Com filtro e sem resultado: "Nada com esse filtro." + "Limpar filtros".
6. Erro de banco: `Aviso tom="erro"` "Não consegui carregar o catálogo agora." (padrão das outras telas).

### Tela 2: Montador `/admin/quarto/novo` e `/admin/quarto/:id`

Computador (≥ 1100 px, conteúdo de até 1200): 3 colunas `grid-cols-[260px_minmax(0,1fr)_290px] gap-4`.
- **Esquerda, cartão "Móvel":** nome; endereço (`slug`, gerado do nome, editável até existir em algum quarto);
  categoria (select com ícone); colocação (Chão | Parede, segmentado); tamanho em células (Largura, Profundidade ou
  Altura em níveis, `input number` com − / +, 1 a 8); "Aceita itens em cima" + altura do tampo (só chão, entrega 3:
  campo visível mas com nota "vale na entrega 3"); preço + moeda (segmentado AP Coins | Rubis) com dica "vale quando
  a loja abrir"; "Kit inicial" (interruptor); status (Rascunho | À venda | Escondido). Variantes de cor: lista de
  linhas "nome + 3 bolinhas de cor (`input type=color`)", "+ Variante" (máx. 6).
- **Centro, palco** (altura 520 px; tela cheia com o botão `Maximize2`): o móvel sozinho sobre um piso de células do
  tamanho dele (linhas da grade) e, para itens de parede, um pedaço de parede atrás. Clique numa parte seleciona (pisca
  o contorno vermelho). Em cima à esquerda, sobreposição com a variante em uso (bolinhas clicáveis). Em cima à direita,
  os botões de câmera. Embaixo, pílula de aviso quando a caixa do modelo sai do tamanho: "Sai 12 cm do tamanho no
  chão" em `bg-[#ff5a4f]/90 text-white`.
- **Direita, cartão "Partes":** lista com ícone da forma, nome curto ("Caixa 3") e cor; botões por linha: subir,
  descer, duplicar (`Copy`), apagar (`Trash2`). "+ Parte" abre um menu das 5 formas. Abaixo, **propriedades da parte
  selecionada**: forma; posição X/Y/Z; tamanho X/Y/Z; giro X/Y/Z; cor (`input type=color` + atalhos "cor1/cor2/cor3"
  da variante); acabamento (segmentado fosco/brilho/metal/vidro/luz); "usar imagem" (só plano). Campos numéricos com
  passo 0,05 m (Shift = 0,01; giro 5°) e setas do teclado; as mudanças aparecem no palco na hora.
- **Barra de ações fixa no rodapé do conteúdo** (como o editor de Posts): "Salvar" primário (Ctrl+S), "Testar no
  quarto", "Duplicar", "Voltar ao catálogo"; texto "Salvo às 14:32" ou selo "Alterações não salvas".
- Imagem (pôster): campo "Imagem" no cartão Móvel com envio (`/admin/quarto/imagem`), prévia 64 px e "Remover".
- Ao salvar: valida no navegador (zod) → tira a foto do palco (ângulo fixo 35°/45°, fundo transparente, 512 × 512)
  → envia junto com o formulário (multipart) → o servidor grava a miniatura em `/media/quarto/` e o item.
- Celular/tablet (< 1100): palco em cima (altura 320 px, 420 a partir de 640), depois "Partes" e por último "Móvel",
  um embaixo do outro. Aviso pequeno no topo: "Fica melhor no computador."
- Estados: carregando o 3D (palco com `Loader2` girando no centro, `text-white/60`); sem WebGL (cartão de aviso no
  lugar do palco, o resto do formulário funciona); erro ao salvar (`Aviso erro` acima da barra, com a mensagem do servidor).

### Tela 3: Quarto de teste `/admin/quarto/teste`

- `Cabecalho` "Quarto de teste", desc "Monte um quarto com os móveis do catálogo, como o usuário vai fazer. Só você vê."
  Ações: "Salvar" (primário, Ctrl+S), "Desfazer"/"Refazer" (ícones, Ctrl+Z / Ctrl+Shift+Z, 50 passos), "Esvaziar" (com `Confirmar`).
- **Palco grande:** `h-[calc(100dvh-220px)] min-h-[480px]`, largura toda. Sobreposições:
  - em cima à esquerda: pílula "Quarto de teste · 23 peças" e, se houver, selo "Alterações não salvas";
  - em cima à direita: coluna de botões de câmera + "Dia/Noite" (`Sun`/`Moon`) + "Grade" (`Grid3x3`) + tela cheia;
  - embaixo, centralizada, **barra da peça selecionada** (aparece só com seleção): nome, bolinhas das variantes,
    girar (`RotateCw`, R), "Tirar do quarto" (`Trash2`, Delete), "Abrir no montador" (`Pencil`);
  - à direita, **gaveta "Catálogo"** de 300 px (abre/fecha pelo botão `Sofa`; aberta por padrão ≥ 1280): busca,
    chips de categoria, grade de 3 colunas de miniaturas 80 px com nome embaixo; mostra itens `active` e `draft`
    (rascunho com selo pequeno). Clicar numa miniatura põe o móvel "na mão" (fantasma segue o ponteiro, células
    verdes/vermelhas); clique coloca; Esc solta; R gira antes de colocar. Também aceita arrastar da gaveta para o palco.
- Interações no quarto: clique seleciona; arrastar move (mantém a posição antiga se soltar em lugar inválido, com um
  tremor de 150 ms no fantasma); setas movem 1 célula; R gira; Delete tira; duplo clique abre a variante seguinte.
- Cores do quarto: no cartão abaixo do palco, "Chão" e "Paredes" com 6 bolinhas prontas cada (chão: `#c9a27a`,
  `#8a5d36`, `#d8cfc4`, `#6b7280`, `#e8d5b9`, `#3f2a1d`; paredes: `#efe3d3`, `#f6d5dc`, `#cfe3f2`, `#d9ead3`, `#2b2d42`, `#f4f1ea`) e "Tamanho" (8, 10, 12).
- `?item=ID` (vindo do catálogo/montador): abre com esse móvel na mão.
- Conflito: se outra aba salvou antes (`version` diferente), `Aviso` "Este quarto mudou em outra aba. Recarregar?" sem perder o que está na tela.
- Sair com alterações não salvas: `beforeunload` + aviso no `useBlocker` do React Router.
- Celular: palco `h-[60dvh]`; gaveta vira faixa inferior com miniaturas em rolagem horizontal (altura 104 px);
  barra da peça selecionada acima da faixa.

### Reuso

- `app/components/admin/ui.tsx`: `Cabecalho`, `Cartao`, `Abas`, `Botao`, `Selo`, `Vazio`, `Aviso`, `Confirmar`.
- `app/lib/admin-meta.ts` (`adminMeta("Quarto otaku")`), `requireAdmin` (`app/server/auth/viewer.server.ts`).
- Envio de imagem: copiar o padrão de `app/routes/admin/posts-imagem.ts` (limites, `isImageBytes`, `sharp` → WebP),
  mantendo a **transparência** (`webp({ quality: 85, alphaQuality: 90 })`) e salvando com `saveOwnMedia("quarto", ...)`.
- Padrão de `lazy` + `Suspense` do editor de Posts (`app/routes/admin/posts-editar.tsx`) e de checagem de WebGL do
  `OfficeStage` antigo.
- Ícones `lucide-react` (já no projeto).

### Critério de pronto (visual)

- 1440 px: catálogo em 4 colunas com miniaturas reais; montador em 3 colunas sem rolagem lateral; quarto de teste
  com gaveta aberta, palco ocupando a altura da tela.
- 390 px: nenhuma tela rola para o lado (regra de 2026-11-28); chips e faixa de miniaturas rolam só dentro delas.
- Tema escuro: cartões e textos do painel trocam; o palco continua igual.
- No quarto, girar a câmera até os limites nunca mostra o "lado de trás" das paredes.
- Com 60 peças no quarto de teste, girar a câmera continua liso no computador do dono (e o DevTools mostra a GPU parada quando nada mexe).

## Passos

### Entrega 1: base, banco, catálogo e montador

1. **Dependências.** `npm i three @react-three/fiber @react-three/drei` e `npm i -D @types/three`. Conferir com
   `npm view @react-three/fiber peerDependencies` que a versão aceita React 19.2 (fiber 9.x; drei 10.x). `npm run build`
   ainda passa e nenhuma página muda.
2. **Migration 023** com o SQL acima. Aplicar no banco local (`npm run db:migrate`), conferir `SHOW CREATE TABLE` das 3.
3. **`app/lib/quarto/modelo.ts`**: tipos, esquema zod `modeloSchema`, `caixaDoModelo(modelo)` (caixa envolvente
   considerando giro), `corDaParte(parte, variante)`. Testes em `modelo.test.ts` (modelo válido, 61 partes recusado,
   cor inválida recusada, caixa de um cilindro girado).
4. **`app/lib/quarto/grade.ts`**: `pegada`, `ocupacao`, `cabe` (chão, tapete em camada própria, parede), `primeiroLivre`,
   `celulaDoPonto`. Testes em `grade.test.ts` (giro troca w/d, borda do quarto, sobreposição, tapete sob cama permitido,
   parede fora da altura). Rodar `npm test` a partir de `C:\` maiúsculo.
5. **`app/lib/quarto/categorias.ts`** e **`kit-inicial.ts`**: 24 móveis (lista abaixo), todos em `status 'draft'`,
   `starter` marcado nos 10 indicados. Um teste confere que todos passam no `modeloSchema` e cabem no próprio tamanho.
6. **`app/server/admin/quarto.server.ts`**: `listarItens(filtro, q, categoria)` com contagens, `obterItem(id)`,
   `salvarItem(dados)` (zod; slug único; `JSON.stringify` do modelo), `duplicarItem`, `mudarStatus`, `apagarItem`
   (só rascunho e sem peça em nenhum quarto), `importarKit()` (insere por `slug`, ignora os que já existem; devolve quantos entraram).
7. **`saveOwnMedia`** aceita a pasta `"quarto"`; **rota `app/routes/admin/quarto-imagem.ts`** (POST, admin, até 4 MB,
   PNG/JPG/WebP, sem animação, WebP com transparência, 1024 px + miniatura 256 px; nome pelo sha1).
8. **Rotas** em `app/routes.ts` dentro de `admin`, antes do `*`: `quarto`, `quarto/novo` (id `quarto-novo`),
   `quarto/teste`, `quarto/imagem`, `quarto/:id` (id `quarto-editar`). Lembrar: os loaders são chamados por
   `routePath` com sufixo `.data` ao navegar pelo painel; conferir que cada loader chama `requireAdmin`.
9. **Tela Catálogo** (`app/routes/admin/quarto.tsx`) conforme "Tela 1", com as ações `importar-kit`, `duplicar`,
   `status`, `apagar` no `action` (mesmo formato `{ ok, msg }` de Quizzes).
10. **Palco sem three** (`app/components/quarto/Palco.tsx`): moldura escura, `hasWebGL` no `useEffect`, `lazy` da
    `Cena`, carregando, aviso sem WebGL, botões de câmera em HTML que chamam uma API (`ref`) da cena, tela cheia (Esc sai).
11. **Cena 3D base** (`3d/Cena.tsx`, `3d/QuartoBase.tsx`): Canvas ortográfico, `frameloop="demand"`, luzes, câmera com
    os limites da seção "Câmera", ajuste de zoom pela largura, chão e duas paredes, grade opcional.
12. **Móvel solto** (`3d/Movel.tsx`): desenha um modelo (partes como meshes simples; aqui não precisa de instâncias),
    variante escolhida, seleção de parte por clique com contorno, textura do pôster.
13. **Foto** (`3d/foto.ts`): câmera fixa, fundo transparente, `gl.domElement.toBlob("image/png")` de 512 px.
    O Canvas do montador usa `gl={{ preserveDrawingBuffer: true, alpha: true }}`.
14. **Tela Montador** (`app/routes/admin/quarto-editar.tsx`) conforme "Tela 2": estado local do item, lista de partes,
    propriedades, Ctrl+S, salvar com foto (multipart para o `action`, que valida, grava a miniatura e o item).
15. **Barra do painel:** `pronto: true` e `desc: "Móveis 3D do quarto: montar, preço, kit inicial e quarto de teste."`.
16. **Conferir o chunk:** `npm run build`; em `build/client/assets` o código do three (procure `WebGLRenderer`) está
    num arquivo que **só** aparece em `dynamicImports` das rotas `quarto*` no `build/client/.vite/manifest.json`; abrir
    `/admin/posts` com a aba Rede do DevTools e ver que nenhum arquivo do three é baixado.
17. Commit, push, migration 023 aplicada no deploy (log do Coolify), conferir `/admin/quarto` em produção: importar o kit,
    abrir 3 móveis, salvar um (miniatura aparece no catálogo).

### Entrega 2: quarto de teste

18. **Servidor:** `obterQuartoTeste()` (cria `rooms` com `kind 'teste'`, `user_id NULL` se não existir) devolve quarto
    + peças + itens usados; `salvarQuartoTeste({ version, pecas, w, d, floor_color, wall_color })` valida cada peça com
    `cabe`, confere `version` e grava na transação. Itens `hidden` não podem ser colocados (os já colocados continuam).
19. **Peças com instâncias** (`3d/Pecas.tsx`): agrupa partes de todas as peças por `forma|acabamento`, um
    `InstancedMesh` por grupo (geometrias unitárias criadas uma vez), cor por instância, matriz = peça (posição da
    célula + giro) × parte. Mapa `instanceId → peça` para o clique. Pôsteres como meshes soltos.
20. **Colocar e mover** (`3d/Colocar.tsx`): plano invisível do chão e das duas paredes para o raio do ponteiro;
    fantasma com `Movel` translúcido; células verdes/vermelhas; clique coloca; arrastar move; R, Delete, setas, Esc;
    desliga os controles durante o arraste; `invalidate()` a cada mudança.
21. **Tela Quarto de teste** (`app/routes/admin/quarto-teste.tsx`) conforme "Tela 3": gaveta do catálogo, barra da
    peça, desfazer/refazer (pilha de layouts), cores e tamanho do quarto, dia/noite, `?item=`, aviso de conflito,
    aviso ao sair sem salvar.
22. Conferir desempenho: colocar 60 peças, girar e aproximar; com o painel Rendering do DevTools ("Frame rendering stats")
    ver a GPU parada quando nada mexe. Conferir 390 px e 1440 px, claro e escuro.
23. Commit, push, conferir em produção, atualizar `docs/README.md` (status, Próximos passos, Pendências suas) e
    `docs/banco-de-dados.md`.

### Kit inicial (passo 5)

Medidas em células (0,5 m). `*` = `starter`. Estilo: blocos simples, 4 a 25 partes cada, cores quentes, sempre com
pelo menos uma variante a mais.

| # | Móvel | Categoria | Colocação | Tamanho | Partes principais |
|---|---|---|---|---|---|
| 1 | Cama de solteiro* | cama | chão | 2 × 4 | estrado, colchão, travesseiro, cabeceira, edredom (cor1) dobrado no pé |
| 2 | Cama de casal | cama | chão | 4 × 4 | igual, dois travesseiros |
| 3 | Futon | cama | chão | 2 × 4 | colchão baixo, travesseiro, cobertor (cor1) |
| 4 | Escrivaninha* | mesa | chão | 3 × 2 | tampo a 0,75 m (`surface_h 0.75`), 2 laterais, gaveteiro |
| 5 | Cadeira gamer* | cadeira | chão | 1 × 1 | base em cruz, pistão, assento e encosto (cor1 + faixa cor2) |
| 6 | Mesa kotatsu | mesa | chão | 2 × 2 | tampo, cobertor que cai até o chão (cor1), almofadas |
| 7 | Mesa de centro | mesa | chão | 2 × 1 | tampo e 4 pés |
| 8 | Sofá* | sofa | chão | 4 × 2 | assento, encosto, braços (cor1), 2 almofadas (cor2) |
| 9 | Pufe | sofa | chão | 1 × 1 | esfera achatada (cor1), como o pufe do QG |
| 10 | Almofada de chão (zabuton) | sofa | chão | 1 × 1 | caixa baixa com borda |
| 11 | Estante de mangás* | estante | chão | 3 × 1 | móvel, 3 prateleiras, lombadas coloridas (como a estante do QG) |
| 12 | Vitrine de figures | estante | chão | 2 × 1 | móvel de vidro (`vidro`), 3 bonequinhos de blocos |
| 13 | Guarda-roupa | armario | chão | 3 × 2 | corpo, 2 portas, puxadores `metal` |
| 14 | Rack com TV* | eletronico | chão | 3 × 1 | rack, TV fina, tela `luz` azul |
| 15 | Setup de PC | eletronico | chão | 1 × 1 | gabinete com faixa `luz` (cor2) — fica ao lado da escrivaninha |
| 16 | Videogame com controle | eletronico | chão | 1 × 1 | console baixo e controle (pode ir em cima na entrega 3: `small`) |
| 17 | Tapete redondo* | tapete | chão | 4 × 4 | cilindro de 1 cm (cor1) com anel (cor2) |
| 18 | Tapete retangular | tapete | chão | 4 × 3 | caixa de 1 cm com borda |
| 19 | Luminária de chão* | luz | chão | 1 × 1 | base, haste `metal`, cúpula `luz` |
| 20 | Lanterna japonesa (chōchin) | luz | chão | 1 × 1 | cilindro vermelho `luz` com faixas pretas, pendurada num suporte |
| 21 | Planta em vaso* | planta | chão | 1 × 1 | vaso (cilindro) e copa (cone), como a planta do QG |
| 22 | Pôster de anime* | poster | parede | 2 × 6 níveis | moldura fina + plano com `img` (imagem enviada pelo dono; sem imagem, cor1) |
| 23 | Prateleira de parede | parede | parede | 3 × 2 níveis | tábua, mãos-francesas, 3 mangás e 1 figure |
| 24 | Janela com cortina noren* | parede | parede | 3 × 6 níveis | moldura, vidro `luz` céu `#9ed8f5`, cortina curta (cor1) |

Exemplo do formato (pufe, 1 × 1):

```json
{ "v": 1, "variantes": [{ "nome": "Roxo", "cor1": "#7c3aed" }, { "nome": "Rosa", "cor1": "#ec4899" }, { "nome": "Laranja", "cor1": "#f97316" }],
  "partes": [{ "f": "esfera", "p": [0, 0.2, 0], "s": [0.46, 0.4, 0.46], "c": "cor1" },
             { "f": "cilindro", "p": [0, 0.39, 0], "s": [0.2, 0.02, 0.2], "c": "#ffffff", "a": "brilho" }] }
```

## Riscos e cuidados

- **three no servidor/no pacote principal:** qualquer `import` não-`type` de `components/quarto/3d` fora do `lazy`
  leva ~600 KB para todas as páginas do painel ou quebra o SSR. O passo 16 é obrigatório.
- **React 19.2 + Vite 8:** usar as versões de fiber/drei que declaram React 19; se o `npm i` reclamar de peer, parar e
  anotar a versão em vez de usar `--force`.
- **Loaders do painel usam `routePath` com `.data`** ao navegar: cada rota nova do quarto confere `requireAdmin` no
  loader e no action. `npm run build` antes do push (regra do projeto).
- **MariaDB:** JSON como texto (`JSON.stringify`), nada de `CAST(? AS JSON)` nem colunas `JSON` com funções.
- **Migration 023 é imutável depois de aplicada:** qualquer ajuste vira 024. Rodar no deploy e conferir no log do Coolify (permissão do dono de 2026-11-28).
- **Miniatura transparente:** sem `alpha: true` e `preserveDrawingBuffer: true` no Canvas do montador a foto sai preta.
- **Toque no celular:** sem `touch-action: none` no Canvas a página rola junto com o arraste da peça.
- **Celular sem rolagem lateral:** chips e faixa de miniaturas com rolagem própria; nunca largura fixa maior que a tela.
- **Testes:** rodar o Vitest a partir de `C:\` maiúsculo.
- **Não mexer no `/quarto` público** nestas entregas (continua em `ACCOUNT_PENDING`).

## Como verificar

- `npm test` (C:\ maiúsculo): `modelo.test.ts`, `grade.test.ts`, teste do kit inicial verdes.
- `npm run typecheck` e `npm run build` sem erro; passo 16 (chunk do three só nas rotas do quarto).
- Local, logado como admin: `/admin/quarto` vazio mostra "Importar kit inicial"; importar → 24 cartões; importar de
  novo → "0 novos". Abrir o pufe, trocar a cor, salvar → miniatura nova no catálogo. Aumentar uma parte além do tamanho
  → aviso vermelho e o servidor recusa.
- `/admin/quarto/teste`: colocar cama, tapete por baixo, escrivaninha, cadeira, pôster na parede do fundo, janela na
  esquerda; tentar sobrepor → vermelho; salvar, recarregar → igual; abrir em outra aba, salvar nas duas → aviso de conflito.
- Larguras 390 e 1440, tema claro e escuro (critério de pronto acima).
- Produção: migration 023 no log do Coolify, `/admin/quarto` responde, `/admin/posts` não baixa o three.

## Perguntas em aberto (para o dono)

Bloqueiam o começo:

1. **Formato dos móveis:** blocos desenhados por código, como o QG (A), ou modelos 3D prontos `.glb` (B)?
   **Recomendado: A** (o banco já aceita B depois, sem migration).
2. **Formato do quarto:** duas paredes (fundo e esquerda), câmera girando só pela frente, como o antigo
   (**recomendado**), ou quatro paredes com a câmera dando a volta (paredes da frente somem)?
3. **Kit inicial:** o executor monta os 24 móveis da tabela e você só ajusta (**recomendado**), ou você prefere montar
   tudo pelo montador?

Não bloqueiam (decidir até a fase de contas/economia):

4. **O quarto volta como jogo?** O antigo tinha energia, água, plantas que morrem, produção de moedas, concursos.
   **Recomendado:** só decoração + social (visitar, curtir, vitrine); prêmios, se houver, por missões gerais.
5. **Pets:** **recomendado** voltar depois como móvel animado de blocos, sem fome/felicidade.
6. **Quem tinha móveis no antigo:** os dados ficaram só no `.backup`. **Recomendado:** compensar em AP Coins (valor
   pago somado, calculado do backup) quando a loja abrir, em vez de converter móvel a móvel.
7. **Quantos quartos por usuário:** **recomendado** 1 grátis, outros comprados (como o antigo), definido na entrega 6.
