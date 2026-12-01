# Plano (temporário): Quarto otaku com o visual do QG (blocos, luz e sombra)

Planejado em 2026-12-01 (planejador), a pedido do dono. **Substitui a parte visual** do [plano-quarto-otaku.md](plano-quarto-otaku.md)
(seções "Formato dos itens", "Avatar › Corpo e ossos", "Design › Direção visual/Tokens" e o "Critério de pronto" visual). Regras,
banco, grade, posse, telas e entregas continuam valendo; o que muda é **como tudo é desenhado**.

## Objetivo

Trocar o traço "chibi de anime" (formas arredondadas, toon de 3 tons, contorno escuro, boneco de 1,10 m) pelo **formato do QG** do
site antigo: tudo de blocos, material com luz e sombra de verdade, sem contorno, câmera ortográfica na diagonal e boneco de blocos de
~1,80 m, sem quebrar nenhum quarto, visual (look) ou inventário já salvo.

## Contexto

- **Pedido do dono (2026-12-01), literal:** "o boneco e tudo deve ser no formato do QG, o formato de agora não gostei. A ideia é que fosse
  parecido com o habbo hotel, mas o formato do QG é melhor do jeito que é agora". O QG era o escritório 3D do painel do `animeprofile-old`.
- **O QG (referência, lida no código):** `animeprofile-old/src/components/admin/office/Office3D.tsx`:
  - `Box` = `boxGeometry` + `meshStandardMaterial` com `castShadow receiveShadow`; alguns cilindros (8 a 12 lados, mesa redonda com 32)
    e um cone de 6 lados (planta). Nada arredondado, nenhum contorno, nenhum toon.
  - `Person3D` (linhas 890 a 1182): pernas `0,20 × 0,58 × 0,22` presas em `y 0,68` (`x ±0,11`), sapato `0,21 × 0,08 × 0,26`, tronco
    `0,44 × 0,60 × 0,26` (de 0,68 a 1,28), braços `0,15 × 0,44 × 0,18` presos em `(±0,30; 1,24)` com mão de pele `0,155 × 0,12 × 0,185`,
    cabeça cúbica `0,40` com centro em 1,50, cabelo = placa de cima `0,42 × 0,10 × 0,42` + placa de trás `0,42 × 0,26 × 0,10`, olhos =
    dois quadradinhos `0,07` escuros. Andar: `swing = sin(t·9)·0,6` (pernas e braços opostos), quique `|sin(t·9)|·0,04`, 1,6 m/s.
    Sentar: corpo desce 0,22, pernas a −90° retas para a frente (sem joelho), braços −0,6.
  - `AccessoryMesh`: óculos, boné, fone, laço e coroa, todos com 2 a 4 caixas.
  - `<Canvas shadows={!compact} orthographic dpr={compact ? [1,1.5] : [1,2]}>` com `ambientLight 0,25 + 0,4·L`,
    `hemisphereLight ["#fff7e6", "#3b2f25", 0,2 + 0,25·L]` e `directionalLight 0,45 + 0,9·L` (branca de dia, `#c7d2fe` à noite) com
    sombra 2048, vindo de `(+10, 22, +6)` em relação ao centro da sala. Câmera em `(+22, 24, +22)` do centro (azimute 45°, ~37,6° acima do
    chão). Fundo do canvas escuro e quente (`#1a1410`; noite `#0c0a14`). Celular: sem sombra e resolução menor.
  - Mesma versão de biblioteca do site novo (three 0.180 lá, 0.187 aqui; fiber 9): os números de luz valem direto.
- **O que existe hoje no site novo** (não refazer à toa): motor em `app/components/mundo/3d/` (Cena ortográfica com órbita limitada,
  Lugar, Pecas com `InstancedMesh`, Quarto3D com decorar/passear, Avatar com 12 ossos, Provador3D, Retrato3D, Montador3D, Fotografo3D,
  `compilar.ts`, `formas.ts`, `materiais.ts`, `glb.ts`), regras puras em `app/lib/mundo/` (modelo, avatar com `lookSchema`, animacoes, lugar,
  grade, caminho A*, tampo, posse), kits `kit-moveis.ts` (28) e `kit-vestiveis.ts` (30) **já importados na produção** (`world_items`),
  quartos-modelo com foto, quarto do usuário na prévia, retrato `avatars.face_url`.
- **Achado ao planejar:** os móveis do kit já estão em **escala real** (tampo da escrivaninha 0,76 m, assento da cadeira 0,45 m, cama de
  2 m), quem era pequeno era o boneco chibi. O boneco do QG (1,80 m, assento 0,45, mesa 0,74) **casa com as medidas atuais**: pegadas,
  alturas em células e tampos podem ficar iguais.
- **Entrega 6 pausada:** a fatia A (migration 026 + `vitrine.ts` + `social.server.ts`, só dados) já foi feita; as fatias B a G esperam este
  plano, porque a foto do quarto e a vitrine dependem do visual.

## Decisões (recomendadas; o dono costuma aceitar)

1. **Motor:** `MeshToonMaterial` + contorno por casca saem; entra `MeshStandardMaterial` (cor por vértice) com sombra real (uma luz
   direcional) e as luzes do QG. A geometria continua fundida por acabamento e desenhada com `InstancedMesh` (o jeito de fazer não muda).
   **Seleção** passa a ser por "brilho" (emissivo pulsando na cor de seleção) + células coloridas no chão, já que não há contorno.
2. **Câmera:** continua ortográfica e limitada (nunca mostra o lado de trás das paredes), mas começa no **ângulo do QG** (azimute 45°,
   ~37,6° acima do chão) e ganha **arrastar para os lados** (botão direito ou dois dedos), preso aos limites do quarto. Zoom, girar
   (Q/E), centralizar (0), de cima (T) e seguir (F) ficam como estão.
3. **Celular (< 768 px):** sem sombra (como o QG), `dpr [1, 1.5]`; a "bolinha" escura sob o boneco volta só nesse caso.
   768 a 1279 px: sombra com mapa 1024. ≥ 1280 px: mapa 2048.
4. **Boneco:** o mesmo rig de 12 ossos (nada de rig novo), com os **pivôs e o corpo base do QG** (tabela abaixo). `lookSchema` **não muda**:
   os visuais salvos continuam válidos. Rosto = **textura "pixel" 16 × 16** num plano na frente da cabeça cúbica (cada pixel = 2,5 cm,
   filtro `Nearest`), mantendo os 6 olhos, 4 sobrancelhas, 5 bocas, bochecha e cor dos olhos como "blocos" desenhados. Sem item de cabelo,
   o boneco usa o **cabelo do QG** (placa de cima + placa de trás) na cor do cabelo, em vez de ficar careca.
5. **Animações:** as do QG (andar mais largo e rápido, sentar com pernas retas para a frente), com a transição de 200 ms que já existe.
6. **Formato dos itens:** o JSON v1 continua (nada de versão 2): o montador **prioriza bloco (caixa), cilindro, cunha (nova) e imagem**;
   as formas arredondadas antigas ficam escondidas em "Mais formas" (o suporte não é apagado). Cilindro e cone ganham `n` (número de lados,
   3 a 32). `rr` e `sc` continuam aceitos no esquema, mas o montador esconde. `.glb` continua, desenhado com material standard e sombra
   (a opção "Contorno de desenho" some; o campo fica no JSON e é ignorado).
7. **Kits redesenhados em blocos com os mesmos** `slug`, ids, `w × d × h`, `placement`, `surface_h`, `surface_cells`, `small`, `slot`,
   `free_colors`, **número e nomes das variantes** e **tipos e quantidade dos pontos** (sentar/deitar/usar). Um teste garante isso.
8. **Banco de produção sem migration:** botão **"Atualizar kit para o visual novo"** no catálogo (por aba). Troca o `model` só dos itens
   que estão **exatamente** como o kit antigo (comparando o texto com uma cópia congelada do kit antigo, `kit-*-v1.ts`), apaga a miniatura
   deles (`thumb_url = NULL`) e o "Tirar miniaturas" que já existe refaz as fotos. Itens que o dono mexeu no montador aparecem numa lista
   com "Trocar também estes", e o montador ganha "Usar o desenho do kit" item a item. **Ids não mudam** → quartos, looks e inventários
   continuam apontando para os mesmos itens.
9. **Fotos dos quartos-modelo:** botão "Refazer fotos" em `/admin/quarto/modelos`, usando o palco escondido `FotoQuarto3D` **exatamente
   como o passo 98 da entrega 6** (assim a fatia B da entrega 6 já encontra o componente pronto). Retratos (`face_url`) se refazem no
   próximo salvar do boneco (login fechado: só bonecos de teste/prévia).
10. **Telas:** o layout de catálogo, montador, provador, quarto de teste, Meu quarto e Meu avatar **não muda**. Muda o palco (fundo escuro
    quente do QG no lugar do céu de anoitecer), o chão vira uma laje com espessura, as paredes ficam retas (sem topo arredondado nem
    contorno) e o pedestal do provador vira bloco.
11. **Nada de Habbo:** nenhum nome, arte, logotipo ou elemento do Habbo; é só a referência de gênero. O estilo é o do QG, do próprio dono.
    Multijogador continua fora (entrega 8).

## Design concreto

### Direção visual

**Diorama de blocos iluminado**, como o QG: uma sala de brinquedo de montar vista na diagonal, flutuando sobre um fundo escuro e quente;
cores sólidas e um pouco dessaturadas, luz branca do alto à direita fazendo sombras macias no chão e nas paredes; detalhes otaku (pôster,
lanterna, gashapon, figures) dão o ponto de cor saturada. Evitar: contorno, sombreado chapado de desenho, cantos arredondados, texturas
fotográficas, neon. Hierarquia: (1) o boneco e o quarto iluminados no centro do palco escuro, (2) a ação principal (Salvar, Colocar,
Vestir), (3) propriedades e filtros (sem mudança).

### Tokens

**Luz** (fórmula do QG com `L`: dia 1, tarde 0,75, noite 0,4), em `3d/Cena.tsx`:

| Luz | ambiente | hemisfério (céu, chão, intensidade) | direcional (intensidade, cor) |
|---|---|---|---|
| dia | 0,65 `#ffffff` | `#fff7e6`, `#3b2f25`, 0,45 | 1,35 `#ffffff` |
| tarde (padrão) | 0,55 `#ffffff` | `#fff7e6`, `#3b2f25`, 0,39 | 1,125 `#ffd9b8` |
| noite | 0,41 `#c9ccf0` | `#fff7e6`, `#3b2f25`, 0,30 | 0,81 `#c7d2fe` |

- Direcional: posição = centro do lugar + `(4, 9, 2,5)` (mesma direção do QG), alvo = centro do lugar; sombra com câmera ortográfica
  `±(max(largura, profundidade)/2 + 1,5)`, `near 0,5`, `far 30`, `bias −0,0004`, `normalBias 0,02`, tipo padrão do fiber (PCF suave).
  Montador e provador: mesma luz, câmera de sombra `±2`.
- Tom: o padrão do fiber (ACES + sRGB), igual ao QG.

**Materiais** (`3d/materiais.ts`, cor por vértice, compartilhados):

| Acabamento (chave no JSON) | Rótulo no montador | Material |
|---|---|---|
| `toon` (padrão) | Fosco | `MeshStandardMaterial { roughness 0,8, metalness 0 }` |
| `brilho` | Acetinado | `roughness 0,35, metalness 0` |
| `metal` | Metal | `roughness 0,3, metalness 0,6` |
| `vidro` | Vidro | `roughness 0,1, transparent, opacity 0,35, depthWrite false`; não projeta sombra |
| `luz` | Luz | `MeshBasicMaterial { toneMapped: false }`; não projeta nem recebe sombra |

A chave `toon` fica no JSON (dados salvos), só o rótulo muda.

**Palco** (fundo atrás do canvas transparente, `app/components/mundo/Palco.tsx`), igual nos temas claro e escuro do site:
- dia e tarde: `radial-gradient(ellipse 120% 90% at 50% 30%, #2b221c 0%, #1a1410 60%, #110d0a 100%)`;
- noite: `radial-gradient(ellipse 120% 90% at 50% 30%, #1a1626 0%, #0c0a14 65%, #07060c 100%)`;
- borda e cantos como hoje (`rounded-[14px] border border-line overflow-hidden`); sobreposições do palco como hoje (já são escuras e translúcidas).

**Quarto** (`3d/Lugar.tsx`):
- Chão = **laje** de 0,12 m (topo em y = 0), lados na cor do chão escurecida 25% (`offsetHSL(0, 0, −0,25)`); topo com as tábuas atuais,
  mas linhas mais suaves (opacidade das linhas de 0,45 para 0,25). A borda fina de hoje (frente e direita) sai: a laje faz esse papel.
- Paredes: caixas retas, espessura `ESPESSURA_PAREDE` (0,14, não muda), altura `ALTURA_PAREDE` (2,75, não muda: 11 níveis de parede).
  A da esquerda um tom mais escura (como hoje). **Tampa** de 0,04 m em cima, na cor da parede clareada 6% (lê como bloco). Rodapé de
  0,10 m na cor da parede escurecida 30% (sai o marrom fixo). Sem topo arredondado, sem contorno.
- Grade (Decorar): linhas `#000000` opacidade 0,12.
- Estilo padrão novo: chão `#efe6d6`, parede `#c9c9d1` (as do QG). Entram como **primeira opção** das paletas (`PALETA_CHAO` e
  `PALETA_PAREDE` passam a ter 7 cores). Quartos salvos mantêm as cores deles.

**Seleção e colocação:**
- Peça escolhida: desenhada à parte (como hoje) com material de destaque = o mesmo material + `emissive #ff9a90` pulsando de 0,2 a 0,5
  em 1,2 s; células dela no chão em `#ff9a90` 30%.
- Fantasma: emissivo fixo 0,35 em `#4cc98f` (cabe) ou `#ff5a4f` (não cabe) + as células verde/vermelho de hoje.
- Montador: parte escolhida com o mesmo emissivo + arestas (`EdgesGeometry` da parte, `LineSegments` `#ff9a90`).
- `prefers-reduced-motion`: sem pulsar (emissivo fixo 0,35).

**Boneco:** pele, cabelo e olhos com as paletas atuais (`PALETA_PELE`, `PALETA_CABELO`, `CORES_OLHOS`); camiseta base `#f3eef6`, short
base `#8f86a3`, meia base `#ece8f0`; detalhes escuros do rosto `#1f1a24`; boca `#5a2a32`; boca aberta `#7a2a3a` com língua `#e8798a`;
bochecha `#f49a9a` a 80%.

**Provador:** pedestal = bloco `1,0 × 0,10 × 1,0` `#e3d8c8` (gira devagar como hoje); banquinho de sentar = bloco `0,40 × 0,45 × 0,40`
`#a8774c` (a madeira da mesa do QG).

**Miniaturas** (`Fotografo3D`): fundo transparente, sombra ligada e um "apanhador de sombra" no chão (`ShadowMaterial` opacidade 0,18,
plano 3 × 3 m em y = 0) para o item não flutuar na foto.

### Boneco do QG no rig de 12 ossos (`app/lib/mundo/avatar.ts`)

O boneco olha para +z; o lado esquerdo dele é +x (como hoje). Todas as partes são `caixa` sem `rr`.

**Pivôs (`PIVO`, relativos ao pai):**

| Osso | Pivô | No boneco parado (absoluto) |
|---|---|---|
| raiz | `[0, 0, 0]` | chão |
| quadril | `[0, 0.68, 0]` | 0,68 |
| tronco | `[0, 0, 0]` | 0,68 |
| cabeca | `[0, 0.60, 0]` | 1,28 (pescoço) |
| braco_e / braco_d | `[0.30, 0.56, 0]` / `[-0.30, 0.56, 0]` | ombro em 1,24 |
| mao_e / mao_d | `[0, -0.44, 0]` | pulso em 0,80 |
| perna_e / perna_d | `[0.11, 0, 0]` / `[-0.11, 0, 0]` | 0,68 |
| pe_e / pe_d | `[0, -0.54, 0]` | tornozelo em 0,14 |

**Corpo base (`CORPO_BASE`):**

| Osso | Corpo (para `esconde`) | Posição `p` | Tamanho `s` | Cor |
|---|---|---|---|---|
| tronco | tronco | `[0, 0.30, 0]` | `[0.44, 0.60, 0.26]` | camiseta base |
| braco_e/d | tronco (manga curta da camiseta base) | `[0, -0.07, 0]` | `[0.155, 0.14, 0.185]` | camiseta base |
| braco_e/d | bracos | `[0, -0.22, 0]` | `[0.15, 0.44, 0.18]` | pele |
| mao_e/d | (nunca some) | `[0, -0.06, 0]` | `[0.155, 0.12, 0.185]` | pele |
| cabeca | cabeca (pescoço) | `[0, 0.01, 0]` | `[0.18, 0.04, 0.18]` | pele |
| cabeca | cabeca | `[0, 0.22, 0]` | `[0.40, 0.40, 0.40]` | pele |
| perna_e/d | (short base) | `[0, -0.08, 0]` | `[0.205, 0.16, 0.225]` | short base |
| perna_e/d | pernas | `[0, -0.27, 0]` | `[0.20, 0.54, 0.22]` | pele |
| pe_e/d | pes | `[0, -0.07, 0.02]` | `[0.21, 0.14, 0.26]` | meia base |

- `ALTURA_BONECO = 1.80` (cabeça até 1,70; cabelo até ~1,80). `ALTURA_QUADRIL` continua `PIVO.quadril[1]` (0,68).
- **Cabelo base (sem item no slot `cabelo`)**, no osso `cabeca`, cor `cabelo`: placa de cima `p [0, 0.45, -0.01]` `s [0.42, 0.10, 0.42]` e
  placa de trás `p [0, 0.30, -0.17]` `s [0.42, 0.26, 0.10]`. Vem do `compilarBoneco` (não do `CORPO_BASE`), só quando o slot está vazio
  e a cabeça não está escondida.
- **Rosto:** plano `0,40 × 0,40` no osso `cabeca` em `[0, 0.22, 0.2015]`, textura 16 × 16 (`CanvasTexture`, `NearestFilter` nos dois
  filtros, sem mipmap, transparente fora dos pixels), material `MeshStandardMaterial { map, transparent, roughness 0,8 }` com
  `polygonOffset` (como hoje). Linhas 0 a 15 de cima para baixo, colunas 0 a 15 da esquerda para a direita **de quem olha**:

| Elemento | Desenho (pixels: linha, colunas) |
|---|---|
| Olho `redondo` | linhas 7–8, colunas 4–5 e 10–11, cor dos olhos |
| `brilhante` | linhas 6–8, colunas 4–5 e 10–11, cor dos olhos; pixel branco na linha 6, colunas 4 e 10 |
| `gato` | linhas 6–8, colunas 4–5 e 10–11, cor dos olhos; colunas 5 e 10 escuras (pupila de fenda) |
| `sonolento` | linha 8 cor dos olhos e linha 7 escura, colunas 4–5 e 10–11 |
| `feliz` (^) | escuro: (8, 3), (7, 4), (8, 5) e (8, 10), (7, 11), (8, 12) |
| `decidido` | linhas 7–8 cor dos olhos, linha 6 escura, colunas 4–5 e 10–11 |
| Olho fechado (piscar e dormir) | linha 8, colunas 4–5 e 10–11, escuro (no `feliz`, o mesmo ^) |
| Sobrancelha `normal` | linha 5, colunas 3–5 e 10–12, cor do cabelo escurecida 20% |
| `alta` | linha 4, colunas 3–5 e 10–12 |
| `brava` | (4, 3), (4, 4), (5, 5) e (5, 10), (4, 11), (4, 12) |
| `triste` | (5, 3), (5, 4), (4, 5) e (4, 10), (5, 11), (5, 12) |
| Boca `sorriso` | linha 12, colunas 6–9; linha 11, colunas 5 e 10 |
| `aberta` | linhas 11–12, colunas 6–9 boca aberta; (12, 7) e (12, 8) língua |
| `gatinho` (ω) | linha 11, colunas 5, 7, 8 e 10; linha 12, colunas 6 e 9 |
| `reta` | linha 12, colunas 6–9 |
| `surpresa` | linhas 11–12, colunas 7–8 |
| Bochecha | linha 10, colunas 2–3 e 12–13 |

  Duas texturas por visual (aberto e fechado), trocadas no piscar, como hoje (`3d/rosto.ts` reescrito; `geometriaRosto` vira o plano).

### Animações (`app/lib/mundo/animacoes.ts`)

| Animação | Valores (radianos; `s = sin(9·t)`) |
|---|---|
| parado | raiz no lugar; cabeça balança `z = 0,025·sin(2π·t/4)`; braços retos (`BRACOS_SOLTOS = 0`); sem "respirar" do tronco |
| andar | `pos.y = 0,04·|s|`; `perna_e.x = 0,6·s`, `perna_d.x = −0,6·s`; `braco_e.x = −0,6·s`, `braco_d.x = 0,6·s`; pés, tronco e cabeça em 0 |
| sentar | `perna_e.x = perna_d.x = −π/2` (retas para a frente), pés 0; `braco_e.x = braco_d.x = −0,6`; `pos.y = assento + FOLGA_SENTAR − ALTURA_QUADRIL` com `FOLGA_SENTAR = 0.10` (nova constante exportada); `ALTURA_ASSENTO = 0.45` (banquinho do provador) |
| deitar | `raiz.x = −π/2`; `pos = [0, 0.13, 0.88]` (costas na superfície, meio do corpo sobre o ponto); braços `z = ±0,25`; pernas 0; olhos fechados |
| acenar | a de hoje com `BRACOS_SOLTOS = 0` (braço direito sobe pelo lado e balança 3 vezes) |

- `Quarto3D.tsx`: `VELOCIDADE = 1.6` (m/s, a do QG); o cálculo da altura ao sentar (linha ~447, hoje `fim.pos[1] − ALTURA_ASSENTO`) passa a usar
  `FOLGA_SENTAR` para a coxa encostar no assento. Conferir à vista: a coxa não atravessa o assento mais que 2 cm.

### Formas no montador (`app/lib/mundo/modelo.ts` e `3d/formas.ts`)

- `FORMAS` ganha **`cunha`** (adicionada no fim da lista; compatível com o que está salvo): prisma triangular dentro da caixa `s`, com o fundo
  inteiro, a face de trás (−z) inteira e a rampa descendo da aresta de cima de trás até a aresta de baixo da frente. Geometria própria
  (`BufferGeometry` não indexada, 8 triângulos, normais planas). `caixaDoModelo` trata como caixa.
- Parte ganha **`n`** opcional (`z.number().int().min(3).max(32)`), só para `cilindro` e `cone`: número de lados. Sem `n`: 24 (o de hoje).
  O kit novo usa 8 (padrão do QG), 12 nos redondos maiores e 6 nas copas de planta.
- "+ Parte" no montador: 4 botões grandes **Bloco** (caixa), **Cilindro**, **Cunha** e **Imagem** (plano com a imagem do item) e, abaixo,
  um `<details>` "Mais formas (arredondadas)" com esfera, cápsula, cone, toro, perfil e desenho. Bloco novo nasce `0,20 × 0,20 × 0,20` sem `rr`.
- Propriedades: "Arredondado" só aparece se a parte já tiver `rr > 0`; "Sem contorno" sai; "Lados" (3 a 32) em cilindro e cone.
- SVGs das miniaturas dos botões: quadrado em perspectiva (bloco), cilindro de 8 lados, cunha, retângulo com montanhas (imagem).

### Kit de roupas em blocos (`app/lib/mundo/kit-vestiveis.ts`)

Regras: mesmo `slug`, `slot`, `collection`, `freeColors`, `starter`, `price`, **mesmas variantes (quantidade, ordem, nomes e cores)** e o
mesmo `esconde` (tabela de hoje). Só `partes` muda. Coordenadas relativas ao osso (pivôs acima). Roupa fica **1 cm maior** que a parte do
corpo que cobre em cada lado (ex.: tronco 0,44 → camiseta 0,46). Calçado que esconde `pes` desenha o pé inteiro. Cores: `cor1/cor2/cor3`
como no item de hoje (o executor lê o arquivo atual).

| Item | Partes (osso: posição → tamanho, cor) |
|---|---|
| cabelo-curto-espetado | cabeca: cima `[0,0.45,-0.01]→[0.42,0.10,0.42]`; trás `[0,0.30,-0.17]→[0.42,0.26,0.10]`; 4 pontas `0,10` em cima (`[±0.10,0.53,±0.08]`, alturas 0,08 a 0,14), cabelo |
| cabelo-longo-liso | cabelo base + trás longo `[0,0.12,-0.18]→[0.42,0.62,0.10]` + mechas laterais `[±0.215,0.18,0.02]→[0.04,0.40,0.30]` |
| cabelo-maria-chiquinha | cabelo base + 2 rabos `[±0.27,0.22,-0.05]→[0.12,0.34,0.12]` + 2 prendedores `[±0.24,0.38,-0.05]→[0.06,0.06,0.06]` cor2 |
| cabelo-coque-hashi | cabelo base + coque `[0,0.50,-0.14]→[0.18,0.16,0.16]` + 2 hashis `[±0.05,0.56,-0.14]→[0.02,0.02,0.32]` girados `r [0,±30,0]` cor2 |
| cabelo-franja-reta | cabelo base + franja `[0,0.37,0.205]→[0.42,0.08,0.03]` (fica acima da linha 4 do rosto) + laterais até o queixo `[±0.215,0.16,0.06]→[0.04,0.30,0.20]` + trás longo `[0,0.08,-0.18]→[0.42,0.70,0.10]` |
| cabelo-rabo-de-cavalo | cabelo base + prendedor `[0,0.40,-0.22]→[0.08,0.08,0.06]` cor2 + rabo `[0,0.18,-0.27]→[0.10,0.40,0.10]` girado `r [-15,0,0]` |
| cabelo-cacheado-volumoso | cima `[0,0.46,-0.02]→[0.50,0.14,0.50]` + 6 cachos `0,14` cúbicos nas laterais e atrás (`x ±0.25`, `z -0.20`, alturas 0,18 a 0,38) |
| orelhas-de-gato | cabeca: 2 orelhas `[±0.13,0.49,0]→[0.10,0.12,0.06]` cor1 + parte de dentro `[±0.13,0.48,0.032]→[0.05,0.07,0.01]` cor2 |
| headphone-de-gato | arco `[0,0.46,0]→[0.46,0.05,0.08]`; conchas `[±0.235,0.22,0]→[0.06,0.15,0.15]` cor1; 2 orelhinhas no arco `[±0.12,0.51,0]→[0.07,0.08,0.05]` cor2 |
| laco-grande | `[0.13,0.47,0]`: 2 abas `[±0.10,0,0]→[0.18,0.15,0.06]` girado `r [0,0,±25]` cor1 + nó `[0.06,0.08,0.07]` cor2 (o laço do QG 1,5×) |
| chapeu-de-bruxa | aba `[0,0.44,0]→[0.62,0.03,0.62]` + 4 blocos empilhados `0,34 / 0,26 / 0,18 / 0,10` de largura, 0,12 de altura cada, a partir de y 0,455, o último deslocado `z -0.05` e girado `r [-15,0,0]` + faixa `[0,0.47,0]→[0.35,0.04,0.35]` cor2 |
| faixa-ninja | faixa `[0,0.30,0]→[0.42,0.07,0.42]` cor1 + placa `[0,0.30,0.212]→[0.16,0.06,0.01]` `metal` `#9aa5b1` (lisa, sem símbolo) + 2 pontas atrás `[±0.04,0.24,-0.23]→[0.05,0.18,0.02]` |
| oculos-redondos | cada lente = 4 barras finas (`0,13 × 0,02` e `0,02 × 0,11`, z 0,206) centradas em `[±0.09,0.245,0.206]` + ponte `[0,0.26,0.206]→[0.06,0.02,0.02]` + hastes `[±0.205,0.26,0.10]→[0.01,0.02,0.20]`, cor1 |
| tapa-olho | tapa `[0.09,0.24,0.207]→[0.11,0.11,0.02]` escuro + faixa `[0,0.30,0]→[0.42,0.02,0.42]` |
| mascara | `[0,0.12,0.207]→[0.34,0.14,0.02]` cor1 + presilhas `[±0.205,0.16,0.10]→[0.01,0.02,0.20]` |
| camiseta | tronco `[0,0.30,0]→[0.46,0.62,0.28]` cor1; mangas curtas (braco_e/d) `[0,-0.08,0]→[0.17,0.18,0.20]` cor1; gola `[0,0.59,0.10]→[0.18,0.02,0.09]` cor2 |
| moletom-orelhinhas | tronco `[0,0.30,0]→[0.46,0.62,0.28]` cor1; bolso `[0,0.12,0.142]→[0.26,0.12,0.01]` cor2; capuz caído `[0,0.62,-0.13]→[0.40,0.14,0.12]` cor1 com 2 orelhinhas `[±0.12,0.71,-0.13]→[0.07,0.07,0.04]`; mangas longas (braco) `[0,-0.22,0]→[0.17,0.44,0.20]` cor1 |
| uniforme-marinheiro | tronco `[0,0.30,0]→[0.46,0.62,0.28]` branco; gola atrás `[0,0.52,-0.145]→[0.40,0.18,0.01]` cor1; gola da frente em V = 2 barras `[±0.07,0.50,0.142]→[0.05,0.18,0.01]` girado `r [0,0,±25]` cor1; laço `[0,0.42,0.15]→[0.12,0.08,0.03]` cor2; mangas curtas brancas com punho cor1 |
| gakuran | tronco `[0,0.30,0]→[0.46,0.62,0.28]` cor1; gola alta `[0,0.61,0]→[0.30,0.06,0.28]` cor1; 4 botões `[0, 0.48 a 0.12, 0.142]→[0.03,0.03,0.01]` `metal` cor2; mangas longas cor1 |
| haori | painéis abertos `[±0.13,0.25,0.145]→[0.20,0.70,0.01]` cor1 + costas `[0,0.25,-0.145]→[0.46,0.70,0.01]` cor1 + laterais; mangas largas (braco) `[0,-0.18,0]→[0.22,0.40,0.24]` cor1; barra `[0,-0.09,±0.146]` faixa cor2 |
| saia-pregueada | quadril `[0,-0.06,0]→[0.48,0.24,0.30]` cor1 + 4 pregas `[−0.18 a 0.18,-0.06,0.152]→[0.02,0.24,0.01]` cor2; cós `[0,0.04,0]→[0.47,0.04,0.29]` |
| shorts | cós (quadril) `[0,0.02,0]→[0.46,0.06,0.28]` cor1; pernas `[0,-0.09,0]→[0.22,0.18,0.24]` cor1 |
| calca | cós (quadril) `[0,0.02,0]→[0.46,0.06,0.28]` cor1; pernas `[0,-0.27,0]→[0.22,0.55,0.24]` cor1; barra `[0,-0.52,0]→[0.225,0.04,0.245]` cor2 |
| yukata | tronco `[0,0.30,0]→[0.46,0.62,0.28]` cor1 + gola cruzada (2 barras finas cor2 em V) + obi `[0,0.10,0]→[0.47,0.12,0.29]` cor2; pernas (cada uma, para não atravessar ao andar) `[0,-0.25,0]→[0.23,0.50,0.25]` cor1; mangas largas `[0,-0.20,0]→[0.22,0.40,0.24]` cor1 |
| traje-piloto-mecha | macacão por osso (tronco, braços, pernas, 1 cm maior) cor1 + peitoral `[0,0.40,0.15]→[0.36,0.22,0.04]` cor2 + ombreiras `[0,0.02,0]→[0.20,0.06,0.22]` (braços) cor2 + faixas nos joelhos `[0,-0.30,0.115]→[0.16,0.06,0.02]` cor3 |
| tenis | pé: corpo `[0,-0.06,0.02]→[0.22,0.12,0.27]` cor1 + sola `[0,-0.125,0.02]→[0.225,0.03,0.275]` branco + biqueira `[0,-0.09,0.14]→[0.20,0.06,0.02]` branco |
| botas | pé: pé `[0,-0.07,0.02]→[0.22,0.14,0.27]` cor1 + cano `[0,0.10,0]→[0.22,0.20,0.24]` cor1 + dobra `[0,0.19,0]→[0.23,0.04,0.25]` cor2 |
| geta | pé: meia `[0,-0.05,0.02]→[0.21,0.10,0.26]` branco + base `[0,-0.11,0.02]→[0.22,0.03,0.30]` madeira cor1 + 2 dentes `[0,-0.13,±0.08]→[0.20,0.02,0.04]` + tira `[0,-0.02,0.08]→[0.215,0.02,0.04]` cor2 |
| cachecol-longo | tronco: volta `[0,0.57,0]→[0.48,0.08,0.30]` cor1 + ponta pendurada `[0.10,0.38,0.15]→[0.10,0.30,0.03]` cor1 + franja `[0.10,0.22,0.15]→[0.10,0.03,0.03]` cor2 |
| randoseru | tronco: corpo `[0,0.34,-0.21]→[0.34,0.36,0.16]` cor1 + aba `[0,0.42,-0.13]→[0.35,0.22,0.02]` cor1 escurecida (cor2) + fecho `[0,0.30,-0.12]→[0.06,0.04,0.01]` `metal` + alças na frente `[±0.12,0.38,0.142]→[0.04,0.36,0.01]` cor2 |

Exemplo completo (camiseta; variantes copiadas do arquivo atual):

```json
{ "v": 1, "esconde": ["tronco"], "variantes": [ "...as mesmas de hoje..." ],
  "partes": [
    { "f": "caixa", "osso": "tronco",  "p": [0, 0.30, 0],    "s": [0.46, 0.62, 0.28],  "c": "cor1" },
    { "f": "caixa", "osso": "tronco",  "p": [0, 0.59, 0.10], "s": [0.18, 0.02, 0.09],  "c": "cor2" },
    { "f": "caixa", "osso": "braco_e", "p": [0, -0.08, 0],   "s": [0.17, 0.18, 0.20],  "c": "cor1" },
    { "f": "caixa", "osso": "braco_d", "p": [0, -0.08, 0],   "s": [0.17, 0.18, 0.20],  "c": "cor1" }
  ] }
```

### Kit de móveis em blocos (`app/lib/mundo/kit-moveis.ts`)

Regras: mesmo `slug`, `name`, `category`, `collection`, `placement`, `w`, `d`, `h`, `starter`, `price`, `surfaceH`, `surfaceCells`, `small`;
**mesmas variantes** e **os mesmos pontos** (tipo e quantidade; a posição pode ser ajustada à nova altura de assento). Só caixas, cunhas e
cilindros/cones de 6 a 12 lados; `rr` nenhum; entre 6 e 40 partes; dentro do tamanho (o teste `foraDoTamanho` continua). Madeira clara
`#a8774c`, escura `#8a5d36`, preto suave `#2b2d42`, tela `#1f2937` (cores do QG) onde o item de hoje não usa `cor1..3`.

| Item | Receita em blocos (centro `x z`, alturas em metros) |
|---|---|
| cama-onigiri (2×4) | estrado `0,98 × 0,25 × 1,96` madeira; colchão `0,92 × 0,16 × 1,86` branco a 0,25–0,41; edredom `0,94 × 0,08 × 1,20` cor1 na metade da frente com faixa "alga" `0,94 × 0,085 × 0,24` escura; travesseiro `0,60 × 0,10 × 0,30`; cabeceira "onigiri" de 3 blocos empilhados (`0,98`, `0,66`, `0,34` de largura × 0,22 × 0,08) branco + faixa escura embaixo. Deitar em y 0,42 |
| futon (2×4) | colchão `0,92 × 0,12 × 1,90`; cobertor `0,94 × 0,04 × 1,30` cor1 com 3 listras `0,94 × 0,042 × 0,10` cor2; travesseiro. Deitar em y 0,18 |
| kotatsu (2×2) | cobertor `1,00 × 0,30 × 1,00` cor1 de 0,07 a 0,37 com barra cor2; tampo `0,96 × 0,05 × 0,96` madeira com topo em 0,42; tangerinas = 2 cubos `0,07` laranja + folha. Os 4 pontos sentar de hoje |
| escrivaninha-estudos (3×2) | tampo `1,46 × 0,05 × 0,96` com topo em 0,76; gaveteiro `0,45 × 0,71 × 0,90` à esquerda com 3 frentes `0,40 × 0,20 × 0,01` cor1 e puxadores; painel direito `0,05 × 0,71 × 0,90`; livros na célula 0,0 e porta-lápis na 1,0 (as mesmas células de hoje) |
| cadeira-gamer-orelhinhas (1×1) | base em cruz `0,40 × 0,05 × 0,06` + `0,06 × 0,05 × 0,40` preto; haste cilindro 8 lados; assento `0,46 × 0,08 × 0,46` cor1 com topo em 0,45; encosto `0,46 × 0,62 × 0,08` cor1 com listra cor2; braços; 2 orelhas de gato `0,12 × 0,14 × 0,06` cor2 no topo. Sentar em y 0,45 |
| mesa-centro-ramen (2×1) | tampo `0,96 × 0,05 × 0,46` topo 0,33 madeira; 4 pés `0,05 × 0,28 × 0,05`; tigela cilindro 10 lados `Ø0,22 × 0,09` cor1 na célula 0; caldo cilindro `Ø0,19 × 0,01` `#e8b26a`; ovo (2 blocos branco/amarelo); hashis 2 barras |
| sofa-nuvem (4×2) | o sofá do QG: assento `1,90 × 0,40 × 0,80` cor1, encosto `1,90 × 0,50 × 0,18`, braços `0,16 × 0,40 × 0,80`; "nuvem" = 4 blocos brancos de `0,30` a `0,45` de lado em alturas diferentes em cima do encosto. 2 pontos sentar em y 0,42 |
| pufe-slime (1×1) | gota em blocos: `0,44 × 0,22 × 0,44` + `0,34 × 0,08 × 0,34` + `0,18 × 0,06 × 0,18` cor1 `brilho`; 2 olhos `0,05` escuros; brilho `0,06 × 0,04` `luz` branco. Sentar em y 0,36 |
| zabuton (1×1) | almofada `0,44 × 0,08 × 0,44` cor1 + 4 borlas `0,04` cor2 nos cantos. Sentar em y 0,08 |
| estante-mangas (3×1) | a estante do QG: laterais `0,04 × 1,60 × 0,44`, fundo `1,46 × 1,60 × 0,02`, 4 prateleiras `1,42 × 0,04 × 0,42` (0, 0,52, 1,06, topo 1,60) madeira cor1; 3 fileiras de 8 lombadas `0,10–0,14 × 0,26–0,34 × 0,20` nas cores do QG (`#ef4444 #3b82f6 #f59e0b #10b981 #a855f7`) |
| vitrine-figures (2×1) | caixa de madeira (laterais, base, topo, fundo) + porta `vidro` `0,92 × 1,70 × 0,01`; 3 prateleiras; 3 figures de 3 blocos (base, corpo, cabeça cúbica `0,10`) nas cores ninja (`#2b2d42`/`#ff8c42`), maga (`#6a4fc4`) e piloto (`#ffffff`/`#4fb3e8`) |
| gashapon (1×1) | base `0,40 × 0,70 × 0,40` cor1; globo `vidro` `0,36 × 0,36 × 0,36` em 0,70–1,06 com 6 cápsulas `0,08` coloridas dentro; tampa `0,40 × 0,05 × 0,40`; manivela cilindro 8 lados + bloco; saída `0,12 × 0,08 × 0,02` escura |
| maquete-robo (1×1) | pedestal `0,36 × 0,06 × 0,36`; robô de blocos: pernas `0,08 × 0,30`, tronco `0,22 × 0,22 × 0,14` cor1, peito cor2, braços, cabeça `0,12` com viseira `luz` cor3 |
| tv-tubo-retro (2×1) | rack `0,96 × 0,40 × 0,44` preto suave; TV `0,62 × 0,48 × 0,44` cor1 em cima; tela `0,50 × 0,36 × 0,01` `luz` `#8ecae6`; console `0,26 × 0,06 × 0,20`; 2 antenas `0,015 × 0,30` giradas ±25°. Ponto usar de hoje |
| pc-led (1×1) | gabinete `0,22 × 0,46 × 0,44` preto suave; faixa `0,01 × 0,40 × 0,02` `luz` cor2 na quina da frente; lateral `vidro`; ventoinha cilindro 8 lados `Ø0,12 × 0,01` `luz` cor2 atrás do vidro |
| tapete-sakura (4×4) | base `1,90 × 0,02 × 1,90` cor1; flor "pixel": 5 pétalas `0,40 × 0,022 × 0,40` cor2 em cruz + diagonal, miolo `0,20` cor3 |
| tapete-controle (4×3) | corpo `1,90 × 0,02 × 1,00` cor1 + 2 cabos `0,45 × 0,02 × 0,45` nos cantos de baixo; cruz direcional 2 blocos `0,30 × 0,022 × 0,10` cor2; 4 botões `0,12` cor3/cores |
| luminaria-lua (1×1) | base cilindro 8 lados `Ø0,24 × 0,04`; haste `0,03 × 1,00`; lua crescente "pixel" de 5 blocos `luz` `#fff1a8` no topo (~1,20) |
| lanterna-chochin (1×1) | base + haste; lanterna cilindro 8 lados `Ø0,34 × 0,44` `luz` cor1 + 2 aros cilindro `Ø0,36 × 0,04` escuros |
| bonsai (1×1, pequeno) | vaso `0,36 × 0,10 × 0,24` cor1; tronco 3 blocos marrons deslocados; 3 copas `0,18 × 0,08 × 0,16` verdes |
| sakura-vaso (1×1) | a planta do QG: vaso cilindro 10 lados `Ø0,40/0,32 × 0,40` `#e7e5e4`; tronco `0,08 × 0,90`; copa 3 blocos rosa (`0,46`, `0,38`, `0,24`) deslocados; 4 pétalas `0,05 × 0,005 × 0,05` no chão |
| maneki-neko (1×1, pequeno) | gato de blocos: corpo `0,20 × 0,22 × 0,16`, cabeça `0,22 × 0,18 × 0,18`, orelhas, pata erguida `0,05 × 0,10 × 0,05`, coleira vermelha, moeda `metal` dourada |
| poster-anime (parede 2 × 6 níveis) | moldura de 4 barras `0,04` de largura em volta de `0,96 × 1,46`, fundo `0,02` + `plano` com `img` (igual hoje) |
| janela-noren (parede 3 × 6 níveis) | moldura de 4 barras + travessa; céu `luz` `#ffb38a`; 4 prédios em blocos escuros de alturas diferentes; varão + noren em 2 painéis `0,70 × 0,42 × 0,01` cor1 com fenda |
| pilha-mangas (pequeno) | 4 blocos `0,18 × 0,04 × 0,13` empilhados com giro ±5° em y, cores das lombadas |
| luminaria-cogumelo (pequeno) | haste cilindro 8 lados `Ø0,10 × 0,14` branco; chapéu `0,28 × 0,12 × 0,28` `luz` cor1; 3 pintas `0,05` brancas |
| figure-maga (pequeno) | base cilindro 8 lados `Ø0,16 × 0,02`; maga de blocos (saia, tronco, cabeça `0,10`, chapéu de bruxa mini de 3 blocos, varinha) |
| despertador-gato (pequeno) | corpo `0,16 × 0,14 × 0,08` cor1; mostrador `0,12 × 0,10 × 0,01` branco; 2 orelhas; 2 sinos `0,04` `metal` em cima; 2 pés |

Exemplo completo (pufe de slime; variantes copiadas do arquivo atual):

```json
{ "v": 1, "variantes": [ "...as mesmas de hoje (Azul, Rosa, Verde)..." ],
  "pontos": [{ "tipo": "sentar", "p": [0, 0.36, 0], "r": 0 }],
  "partes": [
    { "f": "caixa", "p": [0, 0.11, 0],       "s": [0.44, 0.22, 0.44], "c": "cor1", "a": "brilho" },
    { "f": "caixa", "p": [0, 0.26, 0],       "s": [0.34, 0.08, 0.34], "c": "cor1", "a": "brilho" },
    { "f": "caixa", "p": [0, 0.33, 0],       "s": [0.18, 0.06, 0.18], "c": "cor1", "a": "brilho" },
    { "f": "caixa", "p": [-0.08, 0.15, 0.221], "s": [0.05, 0.06, 0.01], "c": "#1f1a24" },
    { "f": "caixa", "p": [0.08, 0.15, 0.221],  "s": [0.05, 0.06, 0.01], "c": "#1f1a24" },
    { "f": "caixa", "p": [0.12, 0.20, 0.221],  "s": [0.06, 0.04, 0.01], "c": "#ffffff", "a": "luz" }
  ] }
```

### Telas (layout igual, só o palco muda)

- **Catálogo `/admin/quarto`:** ganha o botão "Atualizar kit para o visual novo" (ícone `RefreshCw`, secundário) ao lado de "Importar kit",
  só quando houver item do kit com o desenho antigo (o loader conta). Resposta em `Aviso`: "N itens trocados pelo desenho novo; as miniaturas
  estão sendo refeitas." Se houver editados: `Aviso tom="aviso"` "Estes você mudou no montador e não foram trocados: A, B, C." + botão
  "Trocar também estes" (abre `Confirmar`: "Você perde as mudanças feitas no montador nesses itens.").
- **Montador:** "+ Parte" novo (acima); para item do kit cujo modelo difere do kit, botão "Usar o desenho do kit" no rodapé (com `Confirmar`).
- **Quartos-modelo `/admin/quarto/modelos`:** botão "Refazer fotos" (`Camera`) no cabeçalho; durante: `Aviso info` com `Loader2` "Refazendo as
  fotos: 2 de 5. Não feche a aba." (mesmo molde do "Tirando as miniaturas").
- **Provador, Quarto de teste, Meu quarto, Meu avatar, prévias:** só o palco, o pedestal e o boneco mudam.

### Critério de pronto (visual, comparando com o QG)

- Nenhum contorno escuro em nada; nenhum canto arredondado visível nos itens do kit e no boneco a 1× de zoom.
- Sombra do boneco e dos móveis visível no chão e na parede, caindo para trás/esquerda; a 390 px não há sombra (só a "bolinha" sob o boneco).
- Ao abrir o quarto (Centralizar), a câmera está a 45° entre as duas paredes e ~37° acima do chão, como o QG.
- Boneco: cabeça cúbica com olhos de pixel, mede ~1,80 m (cabe 3,6 células de altura), braços e pernas balançam bem abertos ao andar,
  senta com as pernas retas para a frente, a coxa encosta no assento da cadeira gamer e do sofá.
- Palco escuro e quente atrás do quarto; a laje do chão mostra a espessura na frente e na direita.
- Tema escuro do painel: muda o painel, o palco é o mesmo.
- 390 px: nada rola para o lado. 1440 px: telas iguais às de hoje.

## Passos

### Fatia A: motor, luz, sombra e câmera (passos 1 a 8)

**Feita em 2026-12-01.** Diferenças: o enquadre do quarto passou a `alvo y 1,1` e `extensão = maior lado × 1,3` (com o ângulo do QG a parede
alta cortava em cima); o zoom inicial também cabe na largura (`largura / (extensão × 1,45)`) para telas estreitas; os limites do arrastar e da
câmera de sombra usam `extensão / 2,6` (metade do maior lado). Fundo `CEU` virou o gradiente escuro e quente do QG (vale também para os cartões
de foto dos quartos-modelo e o círculo do retrato); `CEU_NOITE` para a noite. As cores padrão novas entraram em `ESTILO_PADRAO` e no começo das paletas.

1. **`3d/materiais.ts`:** trocar `materialDe` pelos materiais da tabela "Materiais" (standard, cor por vértice); `materialToonComMapa` vira
   `materialComMapa` (standard com `map`; "luz" = basic); **apagar** `gradienteToon` e `materialContorno`; criar
   `materialDestaque(acabamento, cor, intensidade)` (cópia do material com `emissive`, cache por chave). `CONTORNO` e
   `CONTORNO_SELECIONADO` de `categorias.ts`: o primeiro sai, o segundo vira `COR_SELECAO = "#ff9a90"`.
2. **`3d/compilar.ts` e `3d/glb.ts`:** parar de gerar casca: `Compilado.contorno` sai do tipo; `casca` e `contornoDaParte` saem; o `glb`
   ignora `g.contorno`. Corrigir todos os usos (o `npm run typecheck` aponta: `Avatar.tsx`, `Item.tsx`, `Pecas.tsx`, `Lugar.tsx`).
3. **Sombras:** `Pecas.tsx` (`InstancedMesh`) e `Item.tsx` com `castShadow` e `receiveShadow` (exceto acabamentos `luz` e `vidro`, que não
   projetam; planos com imagem só recebem); `Avatar.tsx` com as duas em cada malha; a `Sombra` ("bolinha") só aparece quando a sombra está
   desligada (prop `semSombra`).
4. **`3d/Cena.tsx`:** `shadows` = `largura >= 768`; luzes da tabela "Luz" (substitui `LUZES`); direcional com alvo no centro do lugar e
   câmera de sombra pela extensão (`extensao` já existe; prop nova `centro`), `shadow-mapSize` 2048 (≥ 1280 px) ou 1024; `dpr` como hoje.
   Câmera inicial do quarto: `inicio` com a direção do QG (`[10, 10.9, 10]`); conferir que `Quarto3D`/`EditorLugar` passam esse `inicio`.
   **Arrastar:** `enablePan = true` só quando `giroLivre` é falso (quarto), `screenSpacePanning = false`, `mouseButtons.RIGHT = PAN`,
   `touches.TWO = DOLLY_PAN`; no `useFrame`, prender `target.x` em `[0, L]` e `target.z` em `[0, P]` (props novas `limites`) e levar a
   câmera junto. Centralizar volta ao alvo original. Montador e provador: sem pan.
5. **`3d/Lugar.tsx`:** laje, paredes retas com tampa e rodapé, grade suave (seção "Quarto"); tirar `RoundedBoxGeometry` e o contorno.
   `lugar.ts`/`categorias.ts`: `ESTILO_PADRAO` `{ chao: "#efe6d6", parede: "#c9c9d1" }` e as duas cores no começo das paletas.
6. **Seleção sem contorno:** `ItemSolto` troca a prop `contorno` por `destaque?: { cor: string; pulsar?: boolean }` (usa `materialDestaque`;
   pulso no `useFrame`, desligado com `prefers-reduced-motion`); `Quarto3D` passa `destaque` no fantasma (verde/vermelho fixo) e na peça
   escolhida (rosa pulsando) e desenha as células da peça escolhida em rosa 30%. No montador (`Item.tsx`, parte por parte), a parte escolhida
   ganha o emissivo + `LineSegments` de `EdgesGeometry`.
7. **`Palco.tsx`:** fundo escuro da seção "Palco" (prop `noite` para o gradiente da noite; quem passa `luz` ao `Cena` passa também ao palco).
   `Fotografo3D` e `Montador3D`: sombra ligada e o "apanhador de sombra" (`ShadowMaterial` 0,18). Os kits antigos (arredondados) continuam
   desenhando, agora sem contorno e com sombra: é esperado até as fatias D e E.
8. **Verificar e subir:** `npm test` (de `C:\` maiúsculo), `npm run typecheck`, `npm run build`, manifesto sem `WebGLRenderer` fora das rotas
   do quarto (passo 16 do plano original); quarto de teste a 1440 e 390 px (sombra / sem sombra), arrastar com o botão direito sem sair do
   quarto, girar até os limites sem ver o lado de trás das paredes. Commit e push; conferir em produção (log do Coolify).

### Fatia B: boneco do QG (passos 9 a 16)

**Feita em 2026-12-01.** Diferenças: a placa de cima do cabelo base subiu para `p [0, 0.47, -0.01]` (encosta no topo da cabeça; em 0,45 a
frente dela ficava no mesmo plano da frente da cabeça e "piscava"); `normalBias` da sombra 0,04; mapa de sombra 2048 em cenas pequenas
(provador, montador, retrato). O `Quarto3D` não precisou do `FOLGA_SENTAR`: a pose de sentar já inclui a folga e o quarto desloca a raiz por
`assento − ALTURA_ASSENTO`. Banquinho do provador no lugar do pufe (`PufeProvador` mantém o nome). Push junto com a fatia D.

9. **`app/lib/mundo/avatar.ts`:** `PIVO`, `CORPO_BASE` (com `COR_MEIA_BASE = "#ece8f0"`), `CABECA = { centro: [0, 0.22, 0], lado: 0.40 }`,
   `ALTURA_BONECO = 1.8`, `CABELO_BASE` (as 2 placas) exportado. `lookSchema`, `vestir`, `conferirLook`, `escondidas`, `sortearLook` **não mudam**.
   Atualizar os testes de `avatar` (pivô absoluto da cabeça = 1,28; da mão = 0,80; do pé = 0,14).
10. **`app/lib/mundo/animacoes.ts`:** valores da tabela "Animações"; exportar `FOLGA_SENTAR`; `ALTURA_ASSENTO = 0.45`. Testes: `pose("andar", t)`
    nunca passa de 0,6 rad nas pernas; `sentar` põe o quadril em `assento + 0,10`.
11. **`3d/rosto.ts`:** reescrever para a textura 16 × 16 da seção "Rosto" (uma função `pixel(linha, coluna, cor)`; tabelas de desenho por tipo
    em constantes); `geometriaRosto()` devolve o `PlaneGeometry(0.40, 0.40)` já posicionado.
12. **`3d/Avatar.tsx`:** cabelo base quando `look.slots.cabelo` está vazio e a cabeça não está escondida; rosto com `MeshStandardMaterial`;
    manequim cinza sem rosto e **sem cabelo base** (montador e miniaturas das roupas, como hoje).
13. **`3d/Quarto3D.tsx`:** `VELOCIDADE = 1.6`; altura ao sentar com `FOLGA_SENTAR`; conferir deitar na cama e no futon (corpo inteiro em cima,
    cabeça no travesseiro; se a cabeça cair para fora, ajustar o `z` do ponto de deitar no kit da fatia E, não a pose).
14. **`3d/Provador3D.tsx`:** pedestal e banquinho de bloco (tokens); alvo do "Corpo" `[0, 0.95, 0]`, do "Rosto" `[0, 1.50, 0]`, zoom para caber
    1,9 m / 0,6 m de altura. **`3d/Retrato3D.tsx`:** enquadrar a cabeça cúbica de frente, levemente de cima (centro `[0, 1.50, 0]`), mantendo
    o tamanho da imagem (WebP 256 px).
15. **Montador de roupas:** o manequim já vem do `Avatar` (nada a mudar além de conferir o enquadre dos slots da cabeça com a cabeça nova:
    `SLOTS_DA_CABECA` focam em y 1,50).
16. **Verificar e subir:** testes, typecheck, build; provador: as 5 animações, os 6 olhos × 5 bocas × 4 sobrancelhas (sortear 10 vezes),
    piscar, deitar com olhos fechados; quarto de teste: andar, sentar na cadeira gamer e no sofá, deitar. As roupas do kit antigo vão ficar
    fora do lugar até a fatia D (aviso no commit). Commit e push. Se preferir não deixar isso no ar, juntar B e D num push só.

### Fatia C: formato e montador (passos 17 a 21)

**Feita em 2026-12-01.** O "Usar o desenho do kit" (passo 20) saiu na fatia D (precisa do kit novo). Os rótulos das formas: "Bloco" (caixa),
"Imagem (plano)"; o `+ Parte` tem 4 botões e o `<details>` "Mais formas (arredondadas)".

17. **`modelo.ts`:** `cunha` no fim de `FORMAS`; campo `n` (3 a 32) na parte; testes (cunha válida; `n` 2 recusado; `n` em caixa ignorado).
18. **`formas.ts`:** geometria da `cunha` (seção "Formas") e `n` em cilindro e cone (padrão 24).
19. **`app/routes/admin/quarto-editar.tsx`:** "+ Parte" com os 4 botões e "Mais formas (arredondadas)"; "Lados"; esconder "Arredondado" (salvo
    se `rr > 0`), "Sem contorno" e, no `.glb`, "Contorno de desenho"; rótulos dos acabamentos da tabela "Materiais".
20. **"Usar o desenho do kit"** no rodapé do montador (só para item com `slug` dos kits cujo `model` difere do kit novo): `intent
    "restaurar-kit"` no `action` do montador, grava o `model` do kit e `thumb_url = NULL`, a miniatura é tirada na hora pelo próprio montador
    (o fluxo de salvar com foto que já existe).
21. **Verificar e subir:** criar um móvel de teste com 3 blocos, 1 cunha (telhadinho) e 1 cilindro de 6 lados, salvar (miniatura com sombra),
    apagar o rascunho. Testes, typecheck, build, commit e push.

### Fatia D: roupas em blocos + "Atualizar kit" (passos 22 a 27)

**Feita em 2026-12-01.** Diferenças: o `kit-vestiveis.ts` novo **reaproveita do `kit-vestiveis-v1.ts`** nome, slot, coleção, preço, variantes
e `esconde` (só define as partes por slug), então o v1 **fica** (não apagar no passo 35, ou copiar os metadados para o novo antes). As cores
seguem as variantes de hoje (ex.: prendedores e hashis em `cor1`, que é a única cor das variantes desses cabelos; obi da yukata em `cor3`; meia
da geta em `cor3`); o teste confere que toda `corN` usada existe em todas as variantes. Placas de cima dos cabelos em y 0,47 (sem sobrepor
a frente da cabeça); acessórios da cabeça (orelhas, headphone, laço, chapéu) acima do cabelo (topo em 0,52); botas com cano mais largo que a
perna da calça (sem brigar com ela). O "Usar o desenho do kit" do montador troca o desenho na tela (com `Confirmar`) e o Salvar normal grava e
refaz a miniatura (sem intent novo). O kit de roupas só teve um commit (aaa4862), então a produção deve estar igual ao v1.

22. **Congelar o kit antigo antes de mexer:** copiar `app/lib/mundo/kit-vestiveis.ts` para `app/lib/mundo/kit-vestiveis-v1.ts` (exporta
    `KIT_VESTIVEIS_V1`, comentário "kit importado até 2026-12-01; só para comparar no 'Atualizar kit'; apagar depois que a produção
    trocar"). Conferir com `git log -p app/lib/mundo/kit-vestiveis.ts` se algum `model` mudou depois da primeira importação na produção; se
    mudou, os itens afetados vão aparecer como "editados" e o "Trocar também estes" resolve (anotar no commit).
23. **`kit-vestiveis.ts`:** os 30 itens em blocos pela tabela "Kit de roupas", variantes e `esconde` copiados de hoje.
24. **Teste novo `tests/mundo-kit-blocos.test.ts`:** para cada item, comparar com o v1: mesmos `slug`, `slot`, `freeColors`, `starter`, número
    e nomes das variantes, `esconde`; zod válido; nenhuma parte com `rr > 0` nem forma fora de `caixa | cunha | cilindro | cone | plano`;
    toda parte com `osso`; até 40 partes.
25. **Servidor:** `atualizarKit(tipo, forcar = false)` em `catalogo.server.ts`. Para cada item do kit novo: acha a linha por `slug`; pula se não
    existe (o "Importar kit" cuida) ou se `format <> 'partes'`; se `model === JSON.stringify(v1.model)` (ou `forcar`) →
    `UPDATE world_items SET model = ?, thumb_url = NULL WHERE id = ?`; se já é igual ao novo → conta "já novo"; senão → lista "editados".
    Devolve `{ trocados, jaNovos, editados: string[] }`. `contarKitAntigo(tipo)` para o loader (quantos ainda estão iguais ao v1).
26. **Catálogo:** `intent "atualizar-kit"` (com `tipo` e `forcar`), botão e avisos da seção "Telas"; depois do sucesso, o "Tirar miniaturas"
    começa sozinho (o mesmo efeito do "Importar kit": marcar `importou.current = true` quando `trocados > 0`).
27. **Verificar e subir:** local: banco com o kit antigo importado → "Atualizar kit" (Roupas) → 30 trocados, miniaturas refeitas; de novo →
    "0 trocados, 30 já novos"; editar 1 no montador antes e conferir que ele cai em "editados". Provador: vestir cada slot e sortear. Testes,
    typecheck, build, commit e push. **Produção:** em `/admin/quarto?tipo=vestivel`, "Atualizar kit para o visual novo" e esperar as
    miniaturas (o executor faz se tiver a sessão de admin; senão vira pendência do dono).

### Fatia E: móveis em blocos (passos 28 a 31)

**Feita em 2026-12-01.** Como nas roupas, o `kit-moveis.ts` novo reaproveita do `kit-moveis-v1.ts` nome, categoria, coleção, preço, pegada,
tampo, "pequeno" e variantes, e troca as partes e a altura dos pontos de sentar/deitar (cama 0,42, futon 0,18, sofá 0,42, pufe 0,36,
zabuton 0,08, cadeira 0,45; os "usar" ficam). O `kit-moveis-v1.ts` também guarda `MODELOS_ANTIGOS_EXTRA`: a mesa de ramen da entrega 1
(commit 47e410f), porque o desenho dela mudou na entrega 4 depois de já estar importada na produção; o "Atualizar kit" trata as duas
versões como antigas. As cores seguem as variantes de hoje (ex.: vaso da sakura em `cor1`, não o cinza do QG); o teste confere pegada, tampo,
variantes, tipos de ponto, 6 a 40 partes, só blocos e o `foraDoTamanho`.

28. Copiar `kit-moveis.ts` para `kit-moveis-v1.ts` (`KIT_MOVEIS_V1`, mesmo comentário e a mesma conferência pelo `git log`).
29. **`kit-moveis.ts`:** os 28 itens pela tabela "Kit de móveis"; ajustar a altura dos pontos `sentar`/`deitar` ao assento novo de cada um.
30. **Teste** (`tests/mundo-kit-blocos.test.ts`): mesmos `slug`, `category`, `placement`, `w`, `d`, `h`, `surfaceH`, `surfaceCells`, `small`,
    `starter`, variantes (número e nomes), pontos (tipo e quantidade); cabe no tamanho (`foraDoTamanho` nulo); 6 a 40 partes; sem `rr`.
31. **Verificar e subir:** "Atualizar kit" (Móveis) local, miniaturas; quarto de teste com cama, kotatsu sobre o tapete de sakura, escrivaninha
    + cadeira gamer, estante com itens pequenos em cima, pôster e janela; passear (sentar, deitar), noite (lanterna, luminárias, TV e PC
    brilham); 60 peças + boneco andando fluido no computador; aba oculta para a GPU. Commit, push e "Atualizar kit" (Móveis) na produção.

### Fatia F: fotos, acabamento e docs (passos 32 a 36)

**Feitos em 2026-12-01: passos 32 e 33.** `FotoQuarto3D` fica na tela, invisível (`opacity 0`), e não fora dela: o `Cena` com `sempre`
pausa quando sai da vista. Ele espera 1,5 s (itens `.glb` e texturas), centraliza e fotografa. O "Refazer fotos" pede o layout e os móveis
dos modelos ao `action` (`intent "dados-fotos"`) só quando é clicado, e não no loader. **Faltam** a conferência das telas no navegador
(passo 34, com a sessão de admin) e a limpeza (passo 35: os dois `*-v1.ts` ficam, porque os kits novos reaproveitam os metadados deles).

32. **`3d/FotoQuarto3D.tsx`** exatamente como o passo 98 da entrega 6 (palco escondido 1200 × 900, `Cena` com `foto` e `sempre`, `Quarto3D`
    `limpo`, 4 quadros, centralizar, 2 quadros, `controle.foto()` → `onFoto(png)`), com sombra ligada.
33. **Quartos-modelo:** o loader de `/admin/quarto/modelos` devolve, para "Refazer fotos", o layout e o estilo de cada modelo e os itens que eles
    usam (`itensParaTeste("movel")` já existe); botão "Refazer fotos" percorre os modelos um a um com `FotoQuarto3D` e envia para
    `POST /admin/quarto/imagem` `tipo=lugar` (o caminho de hoje), com o aviso de progresso.
34. Conferir telas a 390 e 1440 px, claro e escuro: catálogo (miniaturas novas), montador, provador, quarto de teste, quartos-modelo, prévia
    `/admin/users/:id/quarto` e `/avatar` (salvar o avatar refaz o retrato com a cabeça cúbica).
35. **Limpeza:** depois que a produção tiver os dois kits trocados, apagar `kit-moveis-v1.ts` e `kit-vestiveis-v1.ts` e o botão "Atualizar kit"
    some sozinho (sem itens antigos); se preferir manter o código, deixar o botão escondido quando `contarKitAntigo = 0` (já é assim).
36. **Docs:** marcar este plano como feito no `docs/README.md` (status, Próximos passos, Pendências suas), nota "Feito em" em cada fatia aqui,
    e retomar a **entrega 6 na fatia B** (o passo 98 já estará feito: começar no 99).

## Arquivos afetados

- Alterados: `app/components/mundo/3d/materiais.ts`, `compilar.ts`, `glb.ts`, `formas.ts`, `Cena.tsx`, `Lugar.tsx`, `Pecas.tsx`, `Item.tsx`,
  `Avatar.tsx`, `rosto.ts`, `Quarto3D.tsx`, `Provador3D.tsx`, `Retrato3D.tsx`, `Montador3D.tsx`, `Fotografo3D.tsx`;
  `app/components/mundo/Palco.tsx`, `EditorLugar.tsx` (só se repassar `inicio`/`limites`/`noite`); `app/lib/mundo/modelo.ts`, `avatar.ts`,
  `animacoes.ts`, `categorias.ts`, `lugar.ts`, `kit-moveis.ts`, `kit-vestiveis.ts`; `app/server/mundo/catalogo.server.ts`;
  `app/routes/admin/quarto.tsx`, `quarto-editar.tsx`, a rota de `/admin/quarto/modelos`; testes em `tests/mundo*.test.ts`.
- Novos: `app/lib/mundo/kit-moveis-v1.ts`, `kit-vestiveis-v1.ts` (temporários), `app/components/mundo/3d/FotoQuarto3D.tsx`,
  `tests/mundo-kit-blocos.test.ts`.
- Banco: **nenhuma migration** (a próxima livre continua sendo a 027).
- Docs: `docs/README.md`, `docs/decisoes.md`, este arquivo; nota no topo do `docs/plano-quarto-otaku.md`.

## Riscos e cuidados

- **Ids e variantes:** nunca apagar e reimportar item do kit (mudaria o id e quebraria quartos, looks e inventários): só `UPDATE` do `model`.
  Mudar o número de variantes quebra peças e looks salvos com `variant`/`variante` alto; o teste da fatia D/E impede.
- **Pegadas e tampos:** `w`, `d`, `h`, `surface_h` e `surface_cells` iguais; senão o servidor recusa salvar quartos que hoje são válidos
  (`cabe` + `conferirLayout`) e itens "sobre" perdem a base.
- **Comparação com o v1:** só funciona se o `model` na produção for o texto exato de `JSON.stringify` do kit importado. Itens importados de uma
  versão anterior do arquivo caem em "editados" (o "Trocar também estes" resolve). Não comparar por `updated_at` (a miniatura mexe nele).
- **Sombra:** acne/listras nas caixas → ajustar `normalBias` (0,02 a 0,04) antes de mexer no `bias`; sombra cortada nas bordas → câmera de
  sombra pequena demais para quarto 12 × 12. Com `frameloop="demand"` a sombra só se refaz quando a cena muda (ok); com boneco, a cada quadro.
- **Desempenho no celular:** sem sombra abaixo de 768 px. Se algum computador fraco engasgar, cair para mapa 1024 em vez de desligar.
- **Transparência:** vidro e o plano do rosto com `depthWrite false`/`polygonOffset`; conferir que a vitrine e o gashapon não somem atrás do vidro.
- **three fora do lugar:** nada de import não-`type` de `components/mundo/3d` fora do `lazy` (passo 16 do plano original no manifesto).
- **Pan:** `OrbitControls` com pan muda o `target`; prender a cada quadro para o usuário não "perder" o quarto. `Centralizar` sempre resolve.
- **Retratos antigos** (`face_url`) ficam com o rosto chibi até o próximo salvar do boneco; como o login está fechado, só afeta prévias.
- **Fatia B sozinha no ar** deixa as roupas do kit fora do lugar no boneco novo (só o admin vê). Juntar B e D num push se incomodar.
- **Sem Habbo:** nada de nome, arte ou elemento dele nos itens, textos ou commits. Direitos dos itens otaku: sem logotipo, nome ou símbolo real.
- `npm run build` antes de cada push; loaders pedidos por `routePath` (`.data`); testes do Vitest a partir de `C:\` maiúsculo.

## Como verificar

- `npm test` (de `C:\`): `modelo` (cunha, `n`), `avatar` (pivôs), `animacoes`, `grade`, `caminho`, `tampo`, `posse` e `mundo-kit-blocos` verdes.
- `npm run typecheck` e `npm run build`; manifesto: `WebGLRenderer` só nos chunks do quarto.
- Por fatia, o "Verificar e subir" de cada uma; ao fim, o "Critério de pronto" visual a 390 e 1440 px, claro e escuro, em: catálogo, montador
  (móvel e roupa), provador, quarto de teste (decorar e passear, dia/tarde/noite), quartos-modelo (fotos novas), prévias do usuário.
- Produção: "Atualizar kit" nas duas abas → "0" na segunda vez; nenhum quarto salvo some ou dá erro ao abrir; o look salvo do boneco de
  teste abre igual (mesmas peças, desenho novo); log do Coolify sem erro.

## Perguntas em aberto (nenhuma bloqueia; sem resposta, seguem as recomendadas)

1. **Rosto:** (a) **pixels desenhados numa textura na frente da cabeça cúbica, com os 6 olhos, 5 bocas e 4 sobrancelhas de hoje
   (recomendada:** é o "olho de bloco" do QG, mas sem perder as escolhas do provador); (b) só os 2 quadradinhos escuros do QG, sem opções.
2. **Cabelo sem item:** (a) **cabelo do QG por baixo, na cor escolhida (recomendada:** o boneco do QG nunca é careca); (b) careca como hoje.
3. **Fundo do palco:** (a) **escuro e quente como o QG (recomendada:** o quarto "acende" no meio); (b) manter o céu de anoitecer de hoje.
4. **Itens do kit que você mexeu no montador:** (a) **não trocar e listar, com "Trocar também estes" (recomendada)**; (b) trocar tudo direto.
5. **Mureta baixa na frente e na direita, como no QG:** (a) **não, só a laje com espessura (recomendada:** a mureta esconde os pés do boneco
   e os tapetes na primeira fileira); (b) sim, de 0,40 m.
