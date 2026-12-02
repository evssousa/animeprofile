# Plano (temporário): Quarto otaku em voxel chibi (boneco, roupas e móveis em cubinhos)

Planejado em 2026-12-01 (planejador), a pedido do dono. **Substitui** o pedido anterior "formas menos quadradas" (que não chegou a virar
plano) e **substitui a parte de desenho** do [plano-quarto-visual-qg.md](plano-quarto-visual-qg.md): seções "Boneco do QG no rig de 12
ossos", "Animações" (valores), "Kit de roupas em blocos" e "Kit de móveis em blocos". Continuam valendo dele: motor (materiais standard,
sombra, luzes, câmera, palco escuro, laje, seleção por brilho), "Atualizar kit", "Refazer fotos", regras de ids/variantes/pegadas.

## Objetivo

Trocar o boneco de blocos lisos de 1,80 m e os kits de "poucas caixas grandes" por **voxel chibi**: cabeça grande (~45% da altura),
corpo e pernas curtos, mãos e pés em cubo, tudo feito de **muitos cubinhos de 3,5 a 5 cm com 2 a 3 tons por peça**, acessórios grandes e
angulosos (pirâmide de degraus, viseira com fendas, capuz), sem quebrar quartos, looks e inventários salvos.

## Contexto

- **Pedido do dono (2026-12-01):** mandou duas referências de estilo: (1) "voxel art" chibi (cabeça ~metade do corpo, corpo/pernas curtos e
  gordinhos, acessórios grandes de muitos cubinhos, 2–3 tons por peça, brilho suave nas cores quentes, rosto pequeno de poucos pixels, mãos e
  pés como cubos); (2) bonecos isométricos de blocos grandes (cabeça-caixa, corpo-caixa, chapéu de mago em pirâmide de degraus, elmo com
  viseira de fendas, capuz). **Só o estilo**: nenhum personagem, nome ou arte das imagens é copiado.
- **Hoje (código lido):** `app/lib/mundo/avatar.ts` tem o boneco do QG (pivôs `PIVO`, `CORPO_BASE` de 15 caixas, `CABELO_BASE`,
  `CABECA = { centro [0,0.22,0], lado 0.40 }`, `ALTURA_BONECO 1.8`); `kit-vestiveis.ts` (30) e `kit-moveis.ts` (28) em caixas lisas, com os
  metadados vindos de `kit-*-v1.ts`; `3d/formas.ts` desenha caixa/cunha/cilindro/cone (`n` ≤ 12 vira facetado)/esfera etc.; `3d/compilar.ts`
  funde partes por acabamento com **uma cor por parte** (`pintar`); `3d/Cena.tsx` chegou a desenhar pixelado (`PIXEL = 4`), já desfeito
  pelo coordenador (a cena voltou nítida); `tests/mundo-kit-blocos.test.ts` exige só `caixa|cunha|cilindro|cone|plano`, `rr = 0`, móveis com **6 a 40 partes**;
  `problemaDaRoupa` limita roupa a 40 partes; o esquema aceita até 80 partes por modelo; `world_items.model` é `MEDIUMTEXT`.
- **Por que precisa de forma nova:** voxel denso com caixas soltas estoura o limite de partes (uma cabeça 16 × 16 × 16 = 4.096 cubos) e
  desenha faces escondidas à toa. A saída é **uma parte "voxel" = uma grade inteira de cubinhos com paleta**, montada em uma geometria só,
  sem as faces internas.
- **Escala:** os móveis continuam em escala real (assento 0,45, mesa 0,76, cama 2 m). O chibi fica **mais baixo (1,33 m)**: é o jeito de ter
  cabeça grande sem a cabeça passar de 0,56 m (quase a célula de 0,50 m) e sem mexer em pegadas, tampos e pontos dos móveis.

## Decisões (recomendadas; ver "Perguntas em aberto")

1. **Forma nova `voxel` no JSON v1** (no fim de `FORMAS`, compatível com o que está salvo). Os kits passam a ser feitos quase só dela;
   caixa/cunha/cilindro/cone continuam para coisas finas (antenas, hashis, varões) e vidro.
2. **Os voxels são gerados por código** (helpers puros em `app/lib/mundo/voxel.ts`) e gravados já expandidos no `model` (texto RLE). Ninguém
   escreve grade à mão; o montador mostra a parte voxel como bloco único (mover, girar, apagar), sem editor de cubinhos por enquanto.
3. **Tom por cubinho** na paleta (`t` de −3 a +3): claro puxa para um creme quente, escuro para um roxo frio (é o "brilho quente" das
   referências e o truque clássico de pixel art). A luz e a sombra do motor continuam por cima.
4. **Boneco chibi no mesmo rig de 12 ossos**, `lookSchema` igual; muda `PIVO`, `CORPO_BASE`, `CABELO_BASE`, `CABECA`, `ALTURA_BONECO`
   e os números das animações. Grade do boneco: **V = 0,035 m** (a cabeça tem 16 voxels de lado = os 16 pixels do rosto).
5. **Sem pixelação de render:** o "mais pixelado" do dono sempre foi **mais detalhe em cubinhos**, não resolução baixa. A renderização em
   fração da resolução (`PIXEL` em `Cena.tsx`) já foi desfeita pelo coordenador: a cena é nítida, como nas referências. O aspecto "pixel"
   vem só dos voxels e dos tons por cubinho. Não reintroduzir `dpr` reduzido nem `image-rendering: pixelated`.
6. **Ordem de produção:** boneco + todas as roupas sobem **num push só** (os pivôs mudam; roupas velhas ficariam fora do lugar) e o
   "Atualizar kit" (Roupas) roda logo depois do deploy. Móveis: podem subir em duas fatias (só mudam na produção ao clicar em "Atualizar kit").

## Design concreto

### Direção visual

**Brinquedo de voxel iluminado no diorama do QG**: o boneco é um bonequinho cabeçudo de cubinhos, com cabelo de "dentes" de voxel na franja,
roupa com costura de 1 voxel mais escuro e brilho de 1 voxel mais claro no alto; móveis com veio de madeira, almofada com borda escura e
canto comido. Evitar: superfícies lisas grandes de cor única (sempre tem 2–3 tons), ruído "sujo" em pele (pele quase lisa), cubinhos
menores que 2,5 cm (viram ruído e custam triângulos), contorno. Hierarquia: (1) a cabeça grande do boneco e o rosto, (2) os móveis grandes com textura
de voxel, (3) detalhes pequenos (itens sobre tampos).

### Tokens

| Token | Valor |
|---|---|
| Voxel do boneco, roupas e acessórios | `V = 0.035` m (mesma grade: roupa = corpo + 1 voxel em cada lado) |
| Voxel dos móveis grandes | `0.05` m; itens `small` e detalhes: `0.035` m |
| Voxel "achatado" (tapetes, cobertores finos) | `t 0.05` com `ty 0.02` (altura própria) |
| Tom claro (`t > 0`) | mistura com `#fff1d6` em `0,12 × t` |
| Tom escuro (`t < 0`) | mistura com `#2a2440` em `0,14 × |t|` |
| Resolução da cena | nítida em tudo (sem pixelação de render); o detalhe vem dos voxels |
| Luzes, palco, laje, materiais | os do [plano-quarto-visual-qg.md](plano-quarto-visual-qg.md), sem mudança |

**Receitas de tom** (helpers de `voxel.ts`, semente = hash de `slug + nome da peça`, sempre a mesma):

| Receita | Regra |
|---|---|
| `pele` | tom 0; −1 só na fileira de baixo da cabeça e na face de baixo das mãos; sem ruído |
| `cabelo` | 0; +1 em uma faixa de 2 fileiras no alto ("brilho"); −1 em 15% sorteado e na fileira de baixo |
| `tecido` | 0; +1 na camada de cima; −1 na camada de baixo e na borda de 1 voxel ("costura"); −1 em 12% sorteado |
| `madeira` | 0; −1 em listra a cada 3 voxels ao longo do maior lado (veio); +1 nas arestas de cima |
| `metal` | −1 em 20% sorteado; +2 numa diagonal de 1 voxel (brilho) |
| `liso` | 0 e +1 na camada de cima (plástico, telas, louça) |

### Formato `voxel` (`app/lib/mundo/modelo.ts`)

```ts
vox: z.object({
  t: z.number().min(0.01).max(0.2),            // lado do voxel (x e z)
  ty: z.number().min(0.005).max(0.2).optional(), // altura do voxel (sem: = t)
  n: z.tuple([int 1..48, int 1..48, int 1..48]), // voxels em x, y, z; nx·ny·nz ≤ 24.000
  pal: z.array(z.object({ c: cor, t: z.number().int().min(-3).max(3) })).min(1).max(8),
  d: z.string().max(40_000),                     // RLE: "<qtd opcional><char>"; "." vazio, "a".."h" = pal[0..7]
}).optional()
```

- Ordem dos voxels: índice `x + nx·(z + nz·y)` (camadas de baixo para cima; em cada camada, linhas de trás (−z) para a frente; x crescente).
- `superRefine`: `f === "voxel"` exige `vox`; o `d` expandido tem exatamente `nx·ny·nz` caracteres válidos; `s` = `[nx·t, ny·(ty??t), nz·t]`
  (tolerância 1e-6), para `caixaDoModelo`/`foraDoTamanho` continuarem certos. `p` = centro da grade; `r` vale; `a` (acabamento) vale para a
  parte inteira (luz/metal separados em outra parte); `c` fica obrigatório pelo esquema: usar a cor de `pal[0]`.
- Funções puras novas em `modelo.ts`: `corComTom(hex, t)` (tabela de tons), `triangulosEstimados(partes)` (voxel: conta faces expostas × 2,
  decodificando; caixa 12; cunha 8; cilindro `4n`; cone `3n`; esfera `n` → `2·n·⌈0,75n⌉`; sem `n` → 600; plano 2).

### Helpers (`app/lib/mundo/voxel.ts`, puro, sem three)

- `type Grade = { n: [number, number, number]; v: Uint8Array }` (0 = vazio, 1..8 = paleta).
- Construção: `grade(nx, ny, nz)`, `caixa(g, x0, y0, z0, x1, y1, z1, i)`, `esfera(g, cx, cy, cz, r, i)`, `cortarArestas(g, k = 1, eixos?)`
  (tira os voxels das arestas: o "canto comido" que arredonda), `piramideDegraus(g, base, degrau, i)`, `estampar(g, face, linhas: string[],
  mapa)` (desenho ASCII numa face: emblemas, fendas de viseira, botões), `esvaziar(g)` (opcional: deixa só a casca).
- Tons: `receita(g, nome, semente, idx)` aplica a tabela de receitas acima (troca índices pelos tons da paleta).
- Saída: `parteVoxel(g, { t, ty?, centro, pal, a?, osso?, r? }): Parte` (calcula `s`, faz o RLE); `rle`/`expandir` exportados para testes.
- RNG: `mulberry32(hash(texto))`, nunca `Math.random` (o kit tem que sair igual em todo build: o "Atualizar kit" compara texto).

### Desenho (`3d/formas.ts` e `3d/compilar.ts`)

- `geometriaVoxel(parte, cores: (c: string) => string)`: para cada voxel cheio e cada uma das 6 faces, se o vizinho na mesma grade está
  vazio (ou fora), gera 2 triângulos com normal plana e cor por vértice = `corComTom(cores(pal.c), pal.t)`; centraliza na grade; cache por
  `JSON.stringify(vox)` + cores resolvidas. Não indexada (o formato que o `mergeGeometries` aceita).
- `fundir` passa a receber, por item da lista, um resolvedor de cor (`{ parte, cor, cores?: (c) => string }`); parte voxel usa o
  resolvedor (variante, `pele`, `cabelo`, cores livres) e **não** passa por `pintar`. `compilar` e `compilarBoneco` (`3d/Avatar.tsx`)
  montam o resolvedor com `corDaParte`. `ItemEditavel` (montador) resolve com a variante escolhida.
- Seleção de parte voxel no montador: arestas da caixa da grade (12 linhas), não `EdgesGeometry` da malha.
- **Otimização só se precisar** (ver "Como verificar"): fusão gulosa de faces vizinhas de mesma cor e direção (greedy meshing por fatia 2D).

### Boneco chibi (`app/lib/mundo/avatar.ts`), grade V = 0,035

Altura sem cabelo 1,26 m; com cabelo ~1,33. Cabeça 0,56 = 44%. Olha para +z; esquerda dele = +x.

| Osso | Pivô (relativo ao pai) | Absoluto parado |
|---|---|---|
| raiz | `[0, 0, 0]` | chão |
| quadril | `[0, 0.315, 0]` | 0,315 (9 V) |
| tronco | `[0, 0, 0]` | 0,315 |
| cabeca | `[0, 0.385, 0]` | 0,70 (pescoço) |
| braco_e / braco_d | `[0.28, 0.35, 0]` / `[-0.28, 0.35, 0]` | ombro 0,665 |
| mao_e / mao_d | `[0, -0.245, 0]` | pulso 0,42 |
| perna_e / perna_d | `[0.105, 0, 0]` / `[-0.105, 0, 0]` | 0,315 |
| pe_e / pe_d | `[0, -0.175, 0]` | tornozelo 0,14 |

`CABECA = { centro: [0, 0.28, 0], lado: 0.56 }`, `ALTURA_BONECO = 1.33`, `ALTURA_QUADRIL = 0.315`.

**Corpo base** (cada linha = uma parte voxel; grade em voxels, centro em metros no osso):

| Osso | Corpo (`esconde`) | Grade (x × y × z) | Centro | Paleta e receita |
|---|---|---|---|---|
| tronco | tronco | 12 × 11 × 7, `cortarArestas` nas 4 verticais | `[0, 0.1925, 0]` | camiseta base `#f3eef6`, `tecido` |
| braco_e/d | tronco (manga) | 4 × 3 × 4 | `[0, -0.0175, 0]` | camiseta base, `tecido` |
| braco_e/d | bracos | 4 × 5 × 4 | `[0, -0.1575, 0]` | pele, `pele` |
| mao_e/d | (nunca some) | 4 × 3 × 4 (cubo) | `[0, -0.0525, 0]` | pele, `pele` |
| perna_e/d | (short base) | 5 × 2 × 6 | `[0, -0.035, 0]` | short base `#8f86a3`, `tecido` |
| perna_e/d | pernas | 5 × 3 × 5 | `[0, -0.1225, 0]` | pele |
| pe_e/d | pes | 5 × 4 × 7, `cortarArestas` só na aresta de cima da frente | `[0, -0.07, 0.035]` | meia `#ece8f0`, `tecido` |
| cabeca | cabeca | 16 × 16 × 16, `cortarArestas(1)` nas 12 arestas | `[0, 0.28, 0]` | pele, `pele` |

Cabeça sem pescoço (a cabeça encosta no tronco, como nas referências). Total estimado ≤ 6.000 triângulos.

**Cabelo base** (`CABELO_BASE`, só sem item no slot `cabelo`), osso `cabeca`, receita `cabelo`:
- capa: grade 18 × 5 × 18 em `[0, 0.5775, 0]` (cobre as 2 fileiras de cima da cabeça), `cortarArestas(1)` nas arestas de cima;
- trás: 18 × 8 × 2 em `[0, 0.35, -0.2975]`;
- franja: na fileira da frente da capa, "dentes" pendurados com alturas por coluna (18 colunas, em voxels) `1 2 3 2 1 2 3 3 2 1 2 3 2 1 2 3 2 1`
  (helper `franja(alturas)`), no máximo 3 voxels (não chega nas sobrancelhas).

**Rosto** (`3d/rosto.ts`): textura 16 × 16 continua, agora do tamanho da cabeça (0,56; 1 pixel = 1 voxel), com `alphaTest 0.5` no material.
Para o rosto ficar "pequeno e baixo" como no chibi, **todas as linhas das tabelas descem 2** (constante `DESLOCA_ROSTO = 2`): olhos nas
linhas 8–10, sobrancelhas 6–7, bochecha 12, boca 13–14. Colunas iguais.

**Animações** (`app/lib/mundo/animacoes.ts`): andar com `s = sin(11·t)`, pernas ±0,7, braços ∓0,6, quique `0,03·|s|`; `VELOCIDADE` (em
`3d/Quarto3D.tsx`) 1,2 m/s; sentar com pernas a −π/2 (ficam penduradas: chibi), `FOLGA_SENTAR = 0.09`, braços −0,4; deitar `pos` ajustado ao
corpo de 1,33 m (ponto inicial `[0, 0.12, 0.62]`, conferir na cama e no futon); parado e acenar como hoje. `ALTURA_ASSENTO` continua 0,45.

**Enquadres:** `Provador3D.enquadre`: corpo alvo `[0, 0.68, 0]` cabendo 1,45 m; rosto `[0, 0.98, 0]` cabendo 0,75 m. `Retrato3D`: centro
`[0, 0.98, 0]`. `SLOTS_DA_CABECA` focam em y 0,98.

### Roupas e acessórios (kit de 30, `kit-vestiveis.ts`)

Regras: mesmos `slug`, `slot`, coleção, preço, variantes (quantidade, nomes, cores) e `esconde`; só `partes` muda; tudo na grade V = 0,035;
roupa = forma do corpo **+ 1 voxel em cada lado** (e +1 em cima quando cobre o ombro); cada peça com receita (`tecido`, `cabelo`, `metal`) e
uma costura/barra de 1 voxel em `cor2` onde a variante tiver `cor2`; até 40 partes e ≤ 4.000 triângulos por roupa.

Moldes exportados de `avatar.ts` (`moldeTronco(c)`, `moldeManga(c, comprida)`, `moldePerna(c, comprida)`, `moldePe(c)`, `capaCabelo(...)`)
devolvem a grade já com a folga, para roupas e corpo nunca se desencontrarem.

| Grupo | Itens | Como fica |
|---|---|---|
| Cabelos (7) | curto-espetado, longo-liso, maria-chiquinha, coque-hashi, franja-reta, rabo-de-cavalo, cacheado-volumoso | capa + trás do cabelo base e: espetado = 5 pontas em pirâmide de degraus (3–4 voxels); longo = trás até 0,05 acima do ombro + mechas laterais 2 voxels; chiquinhas = 2 esferas raio 3 V com prendedor `cor1`; coque = esfera raio 3 + 2 hashis (caixa fina); franja reta = franja de 3 voxels uniforme; rabo = coluna 4 × 9 × 4 inclinada (`r [-15,0,0]`); cacheado = capa 20 × 6 × 20 + 8 esferas raio 2–3 |
| Cima (5) | camiseta, moletom-orelhinhas, uniforme-marinheiro, gakuran, haori | `moldeTronco` + mangas; detalhes por `estampar` na frente: gola (V de 1 voxel), bolso canguru 6 × 3, gola de marinheiro nas costas 10 × 4 + laço 3 × 2, 4 botões `metal` 1 voxel, haori aberto (painéis 1 voxel à frente com faixa `cor2` na barra); moletom com capuz caído 10 × 3 × 3 e 2 orelhas em pirâmide 3 × 3 |
| Baixo (3) | saia-pregueada, shorts, calca | saia 15 × 5 × 9 com pregas = colunas alternadas tom −1; shorts = perna 7 × 3 × 7 + cós; calça = `moldePerna` comprida + barra `cor2` |
| Inteiro (2) | yukata, traje-piloto-mecha | yukata = tronco + obi 14 × 3 × 9 `cor3` + mangas largas 6 × 6 × 6 + pernas; traje = tronco/braços/pernas + peitoral 8 × 4 × 1 `cor2`, ombreiras 6 × 2 × 6, joelheiras `cor3` |
| Calçados (3) | tenis, botas, geta | `moldePe` + sola 1 voxel `cor2` com bico arredondado (`cortarArestas` na sola); botas com cano 7 × 5 × 8; geta com base `madeira` e 2 dentes |
| Cabeça (5) | orelhas-de-gato, headphone-de-gato, laco-grande, chapeu-de-bruxa, faixa-ninja | **acessórios grandes**: orelhas = pirâmide de degraus 5 × 5 × 2 com miolo `cor2`; headphone = arco 18 × 2 × 3 + conchas 3 × 6 × 6 com orelhinhas; laço = 2 abas 6 × 5 × 2 + nó 2 × 3 × 2; chapéu = aba 22 × 1 × 22 + **pirâmide de degraus** (16 → 4, degraus de 1 voxel, ponta torta) + faixa `cor2`; faixa ninja = anel 18 × 2 × 18 + placa `metal` 6 × 2 × 1 sem símbolo + 2 pontas atrás |
| Rosto (3) | oculos-redondos, tapa-olho, mascara | óculos = 2 aros 5 × 5 × 1 com o miolo vazio (`estampar`) nas linhas dos olhos (8–10) + ponte + hastes; tapa-olho 4 × 4 × 1 + faixa diagonal; máscara 12 × 4 × 1 na altura da boca (linhas 12–15) |
| Pescoço/costas (2) | cachecol-longo, randoseru | cachecol = anel 14 × 2 × 9 + ponta 3 × 7 × 1 com franja; randoseru 10 × 10 × 5 com tampa arredondada (`cortarArestas` em cima), fecho `metal`, alças |

### Móveis (kit de 28, `kit-moveis.ts`)

Regras: mesmos `slug`, nome, categoria, coleção, preço, `w × d × h`, `placement`, `surfaceH`, `surfaceCells`, `small`, variantes e pontos
(tipo e quantidade; alturas de assento/deitar iguais às de hoje); cabem no tamanho; **1 a 40 partes**; ≤ 8.000 triângulos. Assento e tampo
continuam na mesma altura (o helper `apoiarTopo(grade, yTopo)` posiciona a grade para o topo bater na medida).

**Fatia E (maior efeito, ficam em todo quarto-modelo):**

| Item | Receita voxel (t 0,05 salvo indicado) |
|---|---|
| sofa-nuvem | base 38 × 2 × 16 `cor2`; 2 almofadas 16 × 3 × 15 `cor1` `tecido` com `cortarArestas` (topo do assento em 0,42); encosto 38 × 10 × 4 com arestas comidas; braços 3 × 11 × 16 com topo arredondado; nuvens = 5 esferas raio 3–4 `cor1` tom +1 em cima do encosto; 2 almofadas soltas `cor3` 7 × 6 × 2 |
| cama-onigiri | estrado 19 × 5 × 39 `madeira` `cor2`; colchão 18 × 3 × 37 `#f6f1ea` `tecido`; edredom 19 × 2 × 24 branco com faixa "alga" `cor1` 19 × 2 × 5; travesseiro 12 × 2 × 6 com arestas comidas; cabeceira em **pirâmide de degraus** (20 → 6) branca com 2 olhinhos e boca estampados `#1f1a24` |
| cadeira-gamer-orelhinhas | base em cruz 8 × 1 × 8 + 4 rodinhas 1 voxel; haste 1 × 6 × 1 (t 0,05); assento 9 × 2 × 9 `cor1` (topo 0,45); encosto 9 × 13 × 2 `cor1` com listra `cor2` estampada e cantos de cima comidos; braços; 2 orelhas em pirâmide 3 × 3 × 1 `cor2` |
| pufe-slime | esfera achatada (grade 10 × 8 × 10, `esfera` + corte em baixo) `cor1` acabamento `brilho`, tom +1 no topo e −1 na base; poça 12 × 1 × 12 com borda irregular; olhos 1 × 2 estampados; brilho 2 × 1 `luz` (parte à parte) |
| kotatsu | cobertor 20 × 6 × 20 `cor1` `tecido` com barra `cor2` e cantos caídos (`cortarArestas` nas verticais); tampo 20 × 1 × 20 `madeira` (topo 0,42); 2 tangerinas esfera raio 1 (t 0,035) laranja com folha |
| tv-tubo-retro | rack 19 × 8 × 9 `cor2` `madeira`; TV 12 × 10 × 8 `cor1` `liso` com cantos comidos; tela 10 × 7 × 1 `luz` `#8ecae6` com linhas de varredura (fileiras alternadas tom −1); botões estampados; antenas = caixas finas (como hoje) |
| sakura-vaso | vaso 8 × 8 × 8 `cor1` com borda +1; tronco 2 × 18 × 2 marrom `madeira` com galho; copa = 3 esferas raio 4–5 `cor2` com 20% tom +1 (flores claras) e 15% −1; 4 pétalas no chão (t 0,035, ty 0,01) |
| tapete-sakura | base 38 × 1 × 38 (t 0,05, ty 0,02) `cor1` com borda −1 e cantos comidos; flor estampada de 5 pétalas `cor2` + miolo `cor3` (desenho ASCII 16 × 16 ampliado) |

**Fatia F (os outros 20), receita curta:** futon (colchão + cobertor listrado `tecido`), zabuton (almofada 9 × 2 × 9 + 4 borlas),
mesa-centro-ramen (tampo `madeira`, tigela esfera cortada, ovo, hashis em caixa), escrivaninha-estudos (tampo e gaveteiro `madeira`, puxadores
`metal`, livros e porta-lápis voxel), estante-mangas (estrutura `madeira`; lombadas = colunas de 2–3 voxels com 5 cores e topo +1),
vitrine-figures (estrutura `madeira` + vidro em caixa + 3 figures voxel chibi de 6 × 10 × 6), gashapon (base `liso`, globo = vidro em
caixa + cápsulas esfera raio 1), maquete-robo (robô voxel com viseira `luz` de fendas estampadas), pc-led (gabinete `liso`, faixa `luz`,
ventoinha estampada), tapete-controle (como o de sakura, desenho de controle), luminaria-lua (haste + lua crescente voxel `luz`), lanterna-
chochin (esfera alongada `luz` `cor1` com aros −2), bonsai (vaso + tronco torto + 3 copas esfera), maneki-neko (gato voxel 8 × 12 × 6, t 0,035,
pata erguida, moeda `metal`), poster-anime (moldura voxel 1 × N + plano com imagem, como hoje), janela-noren (moldura voxel, céu `luz`, prédios
com janelinhas estampadas, noren `tecido`), pilha-mangas (6 livros 5 × 1 × 4, t 0,035), luminaria-cogumelo (chapéu esfera cortada `luz` com
pintas), figure-maga (maga voxel chibi com chapéu de degraus), despertador-gato (corpo 5 × 4 × 2 com mostrador estampado e sinos `metal`).

### Telas

Nada muda no layout. Montador: parte voxel aparece na lista como "Voxels 12 × 11 × 7" com ícone `Boxes` (lucide), propriedades só de
posição, giro, acabamento e apagar; rodapé mostra "≈ N triângulos" (aviso âmbar acima de 8.000). Provador e quarto: só o boneco e os itens.

### Critério de pronto (visual)

- Prévia `?tela=boneco` a 1440 px: cabeça ≈ 44% da altura, franja em dentes, olhos de 2–3 pixels na metade de baixo da cabeça, mãos e pés
  cubos, roupa com 2–3 tons visíveis e costura. `?tela=boneco&visao=rosto`: cada pixel do rosto coincide com um voxel da cabeça.
- Quarto de teste a 1440 px (render nítido): cubinhos dos móveis visíveis (veio da madeira, borda das almofadas); nenhuma superfície grande de cor
  lisa única; o boneco senta na cadeira gamer e no sofá com as pernas penduradas e deita na cama inteiro em cima do colchão.
- 390 px: sem sombra, nada rola para o lado, o quarto continua fluido.
- Nada copiado das referências (nomes, personagens, logotipos).

## Arquivos afetados

- Novos: `app/lib/mundo/voxel.ts`, `app/lib/mundo/kit-moveis-blocos.ts`, `app/lib/mundo/kit-vestiveis-blocos.ts` (cópias congeladas do kit
  de blocos), `tests/mundo-voxel.test.ts`.
- Alterados: `app/lib/mundo/modelo.ts`, `avatar.ts`, `animacoes.ts`, `kit-vestiveis.ts`, `kit-moveis.ts`; `app/components/mundo/3d/formas.ts`,
  `compilar.ts`, `Avatar.tsx`, `Item.tsx`, `rosto.ts`, `Cena.tsx` (só conferir que a pixelação saiu), `Quarto3D.tsx`, `Provador3D.tsx`,
  `Retrato3D.tsx`; `app/routes/admin/quarto-editar.tsx`; `app/server/mundo/catalogo.server.ts`; `tests/mundo-kit-blocos.test.ts` e os testes de
  `avatar`/`animacoes`/`modelo`; `.previa/main.tsx` e `.previa/vite.config.ts`.
- Banco: **nenhuma migration** (próxima livre continua 027).

## Passos

### Fatia A: forma `voxel`, helpers, desenho e prévia (passos 1 a 8) — pode subir sozinha

**Feita em 2026-12-01** (passos 1 a 8): forma `voxel` em `modelo.ts` (`vox`, RLE, `corComTom`, `triangulosEstimados`), `voxel.ts`, `geometriaVoxel`, `fundir` com resolvedor de cor, montador com a parte voxel (só mover/girar/apagar), testes e `.previa` com `?tela=item&slug=`, `?tela=kit` e `?tela=voxel`. 497 testes, typecheck e build OK. Nenhum kit mudou. Próxima: fatia B.

1. **`modelo.ts`:** `"voxel"` no fim de `FORMAS`; campo `vox` e validações da seção "Formato voxel"; `corComTom`, `triangulosEstimados`,
   `expandirVoxels`. Testes em `tests/mundo-voxel.test.ts`: RLE ida e volta; `d` com tamanho errado recusado; `s` diferente de `n·t` recusado;
   grade 2 × 2 × 2 cheia = 48 triângulos; `corComTom("#808080", 0)` igual.
2. **`voxel.ts`:** helpers da seção "Helpers" e receitas de tom; teste: mesma semente → mesmo texto; `cortarArestas` tira 12·(n−2)+8 voxels
   de um cubo n³ cheio com k = 1; `parteVoxel` passa no `parteSchema`.
3. **`formas.ts` + `compilar.ts`:** `geometriaVoxel` (só faces expostas, normal plana, cor por vértice com tom) e o resolvedor de cor no
   `fundir`/`compilar`; `compilarBoneco` e `ItemEditavel` passam o resolvedor. `npm run typecheck` aponta os outros usos.
4. **`Cena.tsx`:** conferir que a pixelação de render saiu (sem `const PIXEL`, `dpr` normal `[1, 2]`/celular `[1, 1.5]`, sem
   `imageRendering = "pixelated"`); se ainda houver resto, tirar. Nada mais muda no `Cena`.
5. **Montador (`quarto-editar.tsx`):** parte voxel na lista e nas propriedades (seção "Telas"); contador de triângulos.
6. **`tests/mundo-kit-blocos.test.ts`:** formas aceitas viram `caixa | cunha | cilindro | cone | plano | voxel` (+ `esfera` com `n` ≤ 16);
   cilindro/cone exigem `n` ≤ 12; `rr` continua 0; móveis **1 a 40 partes** (o mínimo 6 cai: um item pode ser uma grade só);
   `triangulosEstimados` ≤ 8.000 por móvel e ≤ 4.000 por roupa. Os testes de metadados iguais ao v1 continuam.
7. **`.previa/`:** em `vite.config.ts`, trocar o `outDir` (aponta para o scratchpad de uma sessão antiga) pelo scratchpad da sessão atual;
   em `main.tsx`, telas novas `?tela=item&slug=<slug>&v=<variante>` (um móvel ou roupa sozinho: `Cena` com `giroLivre`, `ItemSolto` e
   `ApanhaSombra`; roupa vestida no boneco) e `?tela=kit` (os 28 móveis em grade 7 × 4, espaçados 2,2 m, câmera de cima na diagonal).
   Conferir rodando `npx vite --config .previa/vite.config.ts --port 5180` e capturando como nas fatias anteriores (Chrome sem janela com
   SwiftShader, 1440 × 900, `--virtual-time-budget=8000`).
8. **Verificar e subir:** `npm test` (de `C:\` maiúsculo), `npm run typecheck`, `npm run build`; um item de teste no montador com uma parte
   voxel colada do teste (salvar, miniatura, apagar). Nada visual muda nos kits. Commit e push.

### Fatia B: boneco chibi (passos 9 a 14) — **não subir sozinha** (sobe com C e D)

**Feita em 2026-12-01, só local (commit sem push)** (passos 9 a 14): pivôs, corpo base e cabelo base em voxel, rosto 0,56 com `DESLOCA_ROSTO`, animações chibi, enquadres, prévia conferida (parado, andar, sentar e no quarto). O corpo ficou com 6.780 triângulos (limite de teste 8.000) e os braços chegam a x 0,35. Próxima: fatia C.

9. **`avatar.ts`:** `PIVO`, `CABECA`, `ALTURA_BONECO`, `ALTURA_QUADRIL`, `CORPO_BASE` (partes voxel da tabela), `CABELO_BASE` (capa, trás,
   franja), moldes exportados. `lookSchema`, `vestir`, `conferirLook`, `escondidas`, `sortearLook` não mudam. Testes: pivô absoluto da cabeça
   0,70, da mão 0,42, do pé 0,14; corpo base ≤ 6.000 triângulos (na prática 8.008 com o corpo alto de 1,54 m: limite 9.000); todas as partes do corpo dentro de `x ±0,32`, `y 0 a 1,26`.
10. **`rosto.ts` e `Avatar.tsx`:** plano do rosto 0,56 (vem de `CABECA`), `DESLOCA_ROSTO = 2`, `alphaTest 0.5`.
11. **`animacoes.ts` e `Quarto3D.tsx`:** valores da seção "Animações"; `VELOCIDADE 1.2`. Testes de `animacoes` atualizados (pernas ≤ 0,7 rad;
    sentar põe o quadril em `assento + 0,09`).
12. **`Provador3D.tsx`, `Retrato3D.tsx`, `SLOTS_DA_CABECA`:** enquadres da seção "Enquadres".
13. **Prévia:** `?tela=boneco` (parado, andar, sentar, deitar, acenar), `?tela=boneco&visao=rosto` com 3 combinações de olhos/boca; quarto
    `?modo=passear`. Ajustar o ponto de deitar só por `pos` da pose (não pelos kits).
14. **Testes, typecheck, build** e commit **local** (sem push).

### Fatia C: cabelos e roupas que dão a silhueta (passos 15 a 19) — local

**Feita em 2026-12-01, só local** (passos 15 a 19): kits de blocos congelados (`kit-vestiveis-blocos.ts`, `kit-moveis-blocos.ts`), `KITS.antigos` no `catalogo.server.ts`, e `app/lib/mundo/roupas-voxel.ts` com 7 cabelos e 13 roupas/calçados (acessórios ainda de blocos). A capa do cabelo ficou em degraus (base de 2 camadas + domo de 3). Limite de triângulos por roupa: 4.000, cabelo 6.000 (o mais pesado deu 5.596). Próxima: fatia D.

15. **Congelar os kits atuais antes de mexer:** copiar `kit-vestiveis.ts` → `kit-vestiveis-blocos.ts` (`KIT_VESTIVEIS_BLOCOS`) e
    `kit-moveis.ts` → `kit-moveis-blocos.ts` (`KIT_MOVEIS_BLOCOS`), cópias fiéis (comentário: "desenho em blocos publicado em 2026-12-01; só
    para o 'Atualizar kit'"). Teste: os slugs dos dois batem com os do v1.
16. **`catalogo.server.ts`:** `KITS` com lista de antigos `[v1, blocos]` (+ extras); `antigosDe` junta todos. Assim tanto a produção que ainda
    está no v1 quanto a que já clicou "Atualizar kit" para blocos trocam sem cair em "editados".
17. **`kit-vestiveis.ts`:** 7 cabelos + 5 de cima + 3 de baixo + 2 inteiros + 3 calçados (tabela "Roupas e acessórios") com os moldes de
    `avatar.ts`; acessórios ainda os de blocos (vão ficar fora do lugar até a D; é local).
18. **Prévia:** `?tela=boneco&roupas=camiseta:0,calca:1,tenis:0,cabelo-longo-liso:0` e cada item por `?tela=item&slug=`; sem roupa
    atravessando o corpo andando e sentado.
19. Testes, typecheck, build, commit local.

### Fatia D: acessórios + subir boneco e roupas (passos 20 a 23)

**Feita em 2026-12-01** (passos 20, 21 e 23; o 22 "com banco" é coberto pelo teste `atualizar kit`): 10 acessórios + cachecol e randoseru em `roupas-voxel.ts` (`ACESSORIOS`, `TRONCO_EXTRAS`); `kit-vestiveis.ts` ficou só o registro. Estilo ajustado ao pedido do dono (formato de referência: blocos grandes, arestas vivas, faces planas, sem ruído de tom). Subiu B + C + D num push. Falta o "Atualizar kit" na aba Roupas (dono).

20. **`kit-vestiveis.ts`:** os 10 acessórios (cabeça, rosto, pescoço/costas) da tabela.
21. **Prévia:** chapéu, headphone, orelhas, óculos e máscara com cada cabelo (sem atravessar); sortear 10 visuais no provador.
22. **Local com banco:** "Atualizar kit" (Roupas) → 30 trocados (vindos de v1 ou de blocos); de novo → "0 trocados, 30 já novos".
23. **Subir B + C + D num push** (build antes). Logo depois do deploy (log do Coolify), **"Atualizar kit" na aba Roupas da produção** e
    esperar as miniaturas (o executor faz se tiver a sessão de admin; senão vira pendência do dono, dita no fim). Retratos se refazem ao
    salvar o boneco.

### Ajustes de estilo pela referência do dono (2026-12-01 e 12-02)

O boneco foi refeito 3 vezes até ficar na proporção da imagem de referência: cabeça grande (largura dos ombros), cabelo em blocos assimétricos com laterais grossas e franja de um lado, rosto de 2 pontinhos (sem boca/sobrancelha/bochecha, opções novas `simples`/`nenhuma`), orelhas de cubinho, tronco de 9 voxels, braços de 4, pernas longas, sola grossa de 2 voxels, luz suave sem tone mapping (`flat`, luzes ~π vezes maiores por causa do material do three), fundo creme, sem pedestal no Provador. Item novo no kit: `jaqueta-capuz` (31 itens). Tons sem ruído sorteado. Pivôs atuais: quadril 0,49; cabeça 0,91; mão 0,56; pé 0,14; altura 1,47 m.

### Fatia E: 8 móveis de maior efeito (passos 24 a 26)

24. **`kit-moveis.ts`:** os 8 da tabela da fatia E com os helpers (pontos e tampos com as alturas de hoje).
25. **Prévia:** `?tela=kit` e `?tela=item` de cada um; quarto com sofá, cama, kotatsu sobre o tapete de sakura, cadeira gamer; passear
    sentando e deitando; contar o tempo de quadro com 60 peças (ver "Como verificar").
26. Testes, typecheck, build, commit e push (a produção só muda ao clicar em "Atualizar kit"; **não clicar ainda**).

**Feita em 2026-12-02 (fatia E):** `app/lib/mundo/moveis-voxel.ts` com os 8 móveis em cubos de 5 cm (`MOVEIS_VOXEL`), mesclados em `kit-moveis.ts`
(os outros 20 seguem em blocos). Sofá (peça única com braços, encosto, almofadas, 2 almofadas soltas e 5 bolas de nuvem; cubos de 5 × 5,25 cm
para o assento bater em 0,42) e cama (estrado + colchão + edredom com faixa de alga + travesseiro numa peça; cabeceira de onigiri em degraus com
olhos e boca) usam o helper `solido` (várias cores numa grade, menos faces escondidas); cadeira gamer (rodinhas, haste metal, assento, encosto
com listra, braços, orelhas), pufe de slime (elipsoide `brilho` + poça irregular), kotatsu (cobertor + tampo em 0,42 + 2 tangerinas), TV de
tubo (rack, console, TV, tela `luz` com linhas de varredura, antenas), sakura em vaso (vaso, tronco com galhos em degraus, copa de 5 bolas
com flores claras sorteadas por `hash`) e tapete de sakura (flor de 5 pétalas + miolo, borda escura). Triângulos estimados: sofá 7.344,
cama 6.740, tapete 6.016, kotatsu 4.392, TV 3.296, sakura 1.896, cadeira 1.632, pufe 1.032 (todos ≤ 8.000). Testes passam. Produção: **não
clicar "Atualizar kit" em Móveis ainda** (só depois da fatia F).

### Fatia F: os outros 20 móveis + produção (passos 27 a 30)

27. **`kit-moveis.ts`:** os 20 restantes (receitas da fatia F).
28. **Prévia:** `?tela=kit` dia/tarde/noite (luzes `luz` acesas à noite); itens pequenos sobre escrivaninha, estante e kotatsu.
29. Testes, typecheck, build, commit e push. Produção: **"Atualizar kit" na aba Móveis**, esperar miniaturas, depois **"Refazer fotos"** em
    Quartos-modelo.
30. **Docs:** "Feito em" em cada fatia, `docs/README.md` (status, Próximos passos, Pendências suas), `docs/decisoes.md` se algo mudar.

**Feita em 2026-12-02 (fatia F, código):** `app/lib/mundo/moveis-voxel-2.ts` com os 20 móveis restantes em cubos (futon, escrivaninha com tampo em 0,76,
mesa de centro com ramen em 0,33, zabuton, estante de mangás com 1,6 m, vitrine com 3 figures chibi e vidro, gashapon com cápsulas, maquete de
robô com viseira `luz`, PC com LED e ventoinhas `luz`, tapete de controle, luminária da lua `luz`, lanterna chochin `luz`, bonsai, maneki-neko,
pôster com moldura de cubos + imagem do dono, janela com noren, pilha de mangás girada, luminária de cogumelo `luz`, figure de maga,
despertador de gato). `kit-moveis.ts` agora só junta `MOVEIS_VOXEL_E` e `MOVEIS_VOXEL_F` (o desenho em blocos ficou só em
`kit-moveis-blocos.ts`, congelado). **Limite de triângulos dos móveis subiu de 8.000 para 12.000** (estante 11.532 e vitrine 10.208 são os maiores;
as outras 26 ficam abaixo de 8.000; estimativa conta faces escondidas). Falta a produção: "Atualizar kit" na aba Móveis, esperar as miniaturas e
"Refazer fotos" nos Quartos-modelo (ações do dono).

## Riscos e cuidados

- **Pivôs mudam:** qualquer roupa que o dono tenha criado/editado no montador fica fora do lugar no chibi (vai aparecer em "editados"; só ele
  decide). Por isso B, C e D sobem juntas.
- **Desempenho:** voxel gera muitos triângulos. Alvos: boneco ≤ 6.000 + roupas ≤ 4.000 cada; móvel ≤ 8.000; quarto cheio (60 peças) ≤ 350.000.
  Se o quarto de teste passar de 16 ms por quadro no computador ao passear, implementar a fusão gulosa (seção "Desenho") **antes** de
  diminuir detalhe. No celular já não há sombra; se engasgar, baixar o `dpr` do celular para `[1, 1.25]` (não pixelar).
- **Determinismo:** os helpers não podem usar `Math.random` nem depender da ordem de um `Map`/`Set` sem ordenar: o "Atualizar kit" compara o
  texto exato do `model`. Teste da fatia A garante.
- **Tamanho do texto:** cada `d` ≤ 40.000 caracteres (RLE); o `MEDIUMTEXT` aguenta, mas a lista do catálogo carrega os modelos: conferir que
  o loader do catálogo não ficou pesado (se passar de ~1,5 MB, pedir só o necessário na lista).
- **Comparação com antigos:** a produção pode estar no v1 (dono ainda não clicou) ou nos blocos; a lista de antigos tem os dois. Não clicar
  "Atualizar kit" entre a fatia E e a F (o texto da E viraria "editado" na F; se acontecer, "Trocar também estes" resolve).
- **Rosto:** com a cabeça de cantos comidos, o plano do rosto fica sobre "ar" nos cantos; `alphaTest` evita que a parte transparente apague
  o que está atrás.
- **Escala:** o chibi tem 1,33 m num quarto em escala real: na escrivaninha ele fica "criança na mesa". É o esperado (pergunta 2).
- **Referências:** nada de nome, personagem, logotipo ou arte das imagens; só proporção e técnica. Nada de Habbo.
- `npm run build` antes de cada push; loaders por `routePath` (`.data`); Vitest a partir de `C:\` maiúsculo; `three` só dentro do `lazy`
  (`voxel.ts` é puro e pode ir ao servidor).

## Como verificar

- `npm test` (de `C:\`): `mundo-voxel`, `modelo`, `avatar`, `animacoes`, `mundo-kit-blocos`, `grade`, `caminho`, `tampo`, `posse` verdes.
- `npm run typecheck`, `npm run build`; manifesto: `WebGLRenderer` só nos chunks do quarto.
- Prévia (`.previa/`) a cada fatia: capturas de `?tela=boneco`, `?tela=boneco&visao=rosto`, `?tela=item&slug=…`, `?tela=kit`, quarto em
  passear; comparar com o "Critério de pronto".
- Desempenho: no quarto de teste com 60 peças e o boneco andando, `renderer.info.render.triangles` (log temporário) ≤ 350.000 e quadro ≤ 16 ms.
- Produção: "Atualizar kit" nas duas abas → "0" na segunda vez; quartos salvos abrem sem erro; look salvo do boneco de teste abre com as
  mesmas peças no desenho novo; log do Coolify sem erro.

## Perguntas em aberto (sem resposta, seguem as recomendadas)

1. **Proporção do boneco:** (a) **chibi de 1,33 m com cabeça de 0,56 (44%) (recomendada:** cabe na célula, senta nas cadeiras de hoje com as
   pernas penduradas); (b) cabeça ainda maior, 0,66 (≈50%), passando da célula e encostando nos móveis vizinhos.
2. **Escala dos móveis:** (a) **ficam como estão, em escala real (recomendada:** nada de pegada, tampo ou quarto salvo muda); (b) encolher
   tudo para o tamanho do chibi (mudaria pegadas e quebraria quartos salvos; não recomendado).
3. **Tamanho do cubinho:** (a) **3,5 cm no boneco/roupas e 5 cm nos móveis (recomendada:** detalhe denso, triângulos sob controle);
   (b) 2,5 cm em tudo (mais detalhe, ~2× mais triângulos; pode pedir a fusão gulosa logo de cara).
4. **Editor de cubinhos no montador:** (a) **não agora: voxels só pelo código/kit (recomendada)**; (b) planejar um editor de voxel (pintar
   cubinho por cubinho) numa entrega futura.
5. **Tons "quentes":** (a) **claro puxando para creme e sombra para roxo (recomendada)**; (b) só claro/escuro neutro.
