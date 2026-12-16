# Plano: extras da matéria patrocinada e comentários à escolha do anunciante (2026-12-16)

Plano temporário. Pedido do dono em 2026-12-16, depois do 1º pedido pago e publicado sozinho:

1. "no respawnou, tem uns adicionais caso o usuário queira que fique em destaque, mostre em locais e etc, e precisamos fazer também no
   animeprofile, como mostrar nos destaques do dia, em artigos ou notícias na homepage, em destaque da sidebar quando entra em uma matéria,
   matéria de capa e outras ideias."
2. "devemos abrir comentários também, mas isso deve ser feito à escolha do próprio anunciante."

(O 3º pedido, o aviso discreto de "conteúdo pago", já foi feito.)

## Objetivo

Vender destaques pagos de curta duração (Destaque do dia, Card na home, Matéria de capa, Destaque na lateral), sempre marcados como
publicidade, e deixar o anunciante escolher se a matéria dele aceita comentários. Tudo reaproveitando o motor de extras que já veio do
respawnou.

## Contexto: o que já existe e o que falta

Conferido no código em 2026-12-16.

| Parte | Situação no animeprofile |
|---|---|
| Motor (núcleo) | **Pronto e igual ao respawnou.** `app/patrocinado/config.ts` (`EXTRAS` com 4 códigos: `home_principal`, `home_log`, `lateral`, `botao`), `extras.ts` (`extrasValidos`, `proximaVaga`), `extras.server.ts` (reserva no pagamento com cadeado, compra depois, cancelar, adiar, agenda, `proximasVagas`), `precos.ts` (preço e "Oferecer" de cada extra), `pedidos.server.ts` (aprovação aceita `extrasMantidos`), `publicar.server.ts` (reserva os extras quando a matéria entra no ar), `avisos.server.ts` e `mercadopago.server.ts` (citam os extras nos e-mails e na cobrança). |
| Banco | **Pronto.** `sponsored_boosts`, `sponsored_payments.kind = 'extra'`, `posts.sponsor_meta` (migration 060). Em `system_config.sponsored_prices` os 4 extras estão com `extrasAtivos` = `false`. |
| Painel `/admin/patrocinado` | **Sem nada de extras.** Preços sem a parte de extras (`routes/admin/patrocinado.tsx`, linha 110: "Os extras não têm tela neste site"), sem "Agenda dos extras", e a página do pedido (`routes/admin/patrocinado-pedido.tsx`) sem lista de extras (Adiar/Cancelar) nem as caixas `extra_ok` da aprovação. |
| Link do cliente `/pedido-patrocinado/:token` | **Sem extras.** `routes/patrocinado-pedido.tsx` manda `extras: []` no envio (linhas 187 e 190); não há seção "Extras" nem compra depois. O componente `ExtrasPedido` não foi copiado (decisão D10 do [plano-anuncie.md](plano-anuncie.md)). |
| Páginas públicas | **Nada aparece.** Não existe `findBoosted`/`getBoosts`; home, `/noticias`, `/artigos` e a lateral nunca leem `sponsored_boosts`. Matéria paga é tirada de tudo por `p.sponsor_order_id IS NULL` (`where()` em `app/server/content/posts.server.ts`). |
| `/anuncie` | Diz "não entra na home [...] e não tem comentários" (`routes/anuncie.tsx`, linha 182). Sem tabela de extras. |
| Comentários na paga | **Fechados no código:** `routes/post.tsx` não carrega (linha 58) nem mostra (linha 246) o bloco; `comentar()` recusa (`app/server/comentarios/escrita.server.ts`, linha 58, `p.sponsor_order_id IS NULL`). Os comentários obedecem ao sistema "Comentários" de `/admin/sistemas`. |

Ou seja: o motor, o banco, a cobrança, a reserva e o vencimento já funcionam. Faltam o **painel**, o **formulário do cliente**, a
**exibição nas páginas** e um código novo (`capa_lista`) para a "Matéria de capa", que não existe no respawnou.

## Decisões deste plano (com o porquê)

| # | Assunto | Decisão | Por quê |
|---|---|---|---|
| X1 | Códigos | Os 4 códigos do núcleo ficam (o núcleo compara com eles) e ganham sentido de anime: `home_principal` = **Destaque do dia**, `home_log` = **Card na home**, `lateral` = **Destaque na lateral**, `botao` = **Botão de ação**. Entra 1 código novo do site: `capa_lista` = **Matéria de capa**. Opcional: `leia_tambem`. | Mantém o núcleo igual nos dois sites. O nome que o cliente vê vem de `EXTRAS[...].nome`, que é do site. |
| X2 | Núcleo v3 | O tipo `ExtraCodigo` passa a ser declarado no `config.ts` de cada site (o `tipos.ts` só reexporta); `ORDEM_EXTRAS` vira a ordem das chaves de `EXTRAS`; a capa mínima passa a ser um campo `capaMin` de cada extra; extra novo nasce **desligado** quando já existe tabela de preços gravada. Mudança espelhada no respawnou no mesmo dia, sem mudar o comportamento de lá. | Permite extra próprio do site sem obrigar o outro site a declarar o que não vende. |
| X3 | Onde aparece | Só nos 4 lugares da tabela "Extras" abaixo (mais os 2 opcionais, se o dono aprovar). Fora de RSS, Google News, Otaku TV, ficha de anime, "mais lidas", "em alta", missões e robô, como hoje. | D4 do plano-anuncie continua valendo fora das vagas pagas. |
| X4 | Identificação | Todo lugar pago mostra o selo **PUBLICIDADE** (pílula neutra invertida, nunca o vermelho da marca) e "Conteúdo pago por {anunciante}". Link interno para a própria matéria; os links externos já saem com `rel="sponsored noopener noreferrer"` (`marcarLinksPatrocinados`); o botão de ação também leva `rel="sponsored noopener"`. | Regra do Google e do AdSense; vermelho é a cor editorial. |
| X5 | Limites por página | Home: no máximo 2 itens pagos ao mesmo tempo (Destaque do dia + Card na home) e nunca o mesmo anúncio duas vezes. Central: 1 (a capa); a matéria da capa sai da lista abaixo. Matéria: 1 card pago na lateral (+1 no "Leia também", se aprovado). Matéria paga nunca mostra anúncio pago de outro na lateral nem no "Leia também". | A home e as matérias continuam sendo da redação. |
| X6 | Sem patrocinado | Quando não há extra ativo, a página fica **exatamente** como hoje. Nada de "Anuncie aqui" nem espaço vazio. | Espaço vazio parece site quebrado; a venda acontece em `/anuncie`. |
| X7 | Interruptor | **Sem sistema novo em `/admin/sistemas`.** A venda de cada extra é ligada/desligada em `/admin/patrocinado` → Preços ("Oferecer"). Os comentários da paga obedecem ao sistema "Comentários" que já existe. | Desligar a exibição quebraria um destaque já pago; o "Para mim" não serve para HTML público em cache. O teste é com um pedido real de R$ 1 (fatia 8). |
| X8 | Comentários | Escolha do anunciante, **grátis**, padrão **fechados**. Pode mudar depois pelo link. O painel pode **fechar e travar**. Moderação só da equipe (`/admin/comentarios`). Comentário em matéria paga não conta para missões e não aparece em "Últimos comentários" da lateral. | Pedido do dono; grátis porque é um custo de moderação nosso, não um espaço vendido. |

## Extras propostos

Preços sugeridos (editáveis no painel). Base: o respawnou cobra 7,90/12,90/17,90 pelo destaque principal; aqui fica um pouco acima, como
nos pacotes (D9 do plano-anuncie). **Vaga** = anunciantes ao mesmo tempo; **folga** = tempo mínimo entre o fim de um e o começo do próximo.

### Pedidos pelo dono

| Código | Nome (o que o cliente vê) | Onde aparece | Opções e preço | Vagas | Folga | Capa mínima |
|---|---|---|---|---|---|---|
| `home_principal` | **Destaque do dia** | Cartão grande do topo da home (o "Destaque do dia") | 24 h R$ 12,90 · 48 h R$ 19,90 · 72 h R$ 26,90 | 1 | 24 h | 1200 px |
| `home_log` | **Card na home** | 3º cartão da fileira "Notícias" da home (se a matéria é notícia) ou 2º de "Mais artigos" (se é artigo) | 24 h R$ 4,90 · 3 dias R$ 11,90 · 7 dias R$ 22,90 | 1 | 0 | — |
| `capa_lista` (novo) | **Matéria de capa** | Cartão "Matéria de capa" da página 1 de `/noticias` (Todos) e da lista do tipo dela (`/noticias?tipo=noticias` ou `/artigos`) | 24 h R$ 9,90 · 48 h R$ 15,90 · 72 h R$ 21,90 | 1 | 24 h | 1200 px |
| `lateral` | **Destaque na lateral** | Bloco "Destaque" da lateral de todas as matérias e topo da lateral da Central (`/noticias`, `/artigos`) | 7 dias R$ 7,90 · 15 dias R$ 12,90 · 30 dias R$ 19,90 | 3 (sorteio a cada página aberta) | 0 | — |
| — | **Comentários abertos** | Bloco de comentários da própria matéria | **Grátis** (não é extra; é uma escolha no pedido) | — | — | — |

### Opcionais (outras ideias; só com o "ok" do dono)

| Código | Nome | Onde aparece | Opções e preço | Vagas |
|---|---|---|---|---|
| `botao` | **Botão de ação** | Botão grande no fim da própria matéria, levando ao link do anunciante (já existe no núcleo) | Enquanto estiver no ar: R$ 4,90 | sem limite |
| `leia_tambem` (novo) | **No "Leia também"** | 4º cartão do "Leia também" no fim das matérias da redação | 7 dias R$ 5,90 · 15 dias R$ 9,90 · 30 dias R$ 14,90 | 3 (sorteio) |
| — | Combo (Destaque do dia 24 h + Card 3 dias + Lateral 7 dias com desconto) | — | só ideia: exige mudar o núcleo (reserva em grupo); fica para depois de vender os avulsos | — |

**Ficam de fora de propósito:** ficha de anime, quiz, Top 10, temporada, ranking e figurinhas (patrocínio não compra lugar em lista,
regra do dono), Otaku TV, RSS e Google News.

## Regras de vaga e fila (o motor já faz; aqui é o que o executor deve preservar e o que o cliente lê)

1. **Reserva só no pagamento.** Pedido aprovado e não pago não segura vaga. O extra começa quando a matéria entra no ar (data escolhida ou
   pagamento); comprado depois, começa na confirmação do pagamento.
2. **Próxima vaga livre:** `proximaVaga()` com a capacidade e a folga do extra. O cliente vê "Próxima vaga: assim que entrar no ar" ou
   "a partir de 18/12 às 14:00" antes de pagar (estimativa); a data real vai no e-mail de confirmação (já existe em `avisos.server.ts`).
3. **Mesmo pedido:** o Card na home espera o fim do Destaque do dia do mesmo pedido (regra do núcleo para `home_log`), então o mesmo
   anúncio nunca aparece duas vezes na home. Dois extras do mesmo tipo no mesmo pedido ficam um depois do outro.
4. **Folga de 24 h** no Destaque do dia e na Matéria de capa: a redação fica com esses lugares pelo menos metade do tempo.
5. **Lateral e Leia também:** até 3 anunciantes ao mesmo tempo; a cada página aberta, 1 sorteado (nunca a própria matéria aberta).
6. **Compra depois** só se faltarem mais de 3 dias para a matéria vencer (ou se for permanente): `aceitaExtras()`.
7. **Matéria retirada ou estornada:** `cancelarExtrasDoPedido()` libera a agenda (já chamado em `publicar.server.ts`).
8. **Painel:** Adiar (próxima vaga a partir de 24 h, mesma duração) e Cancelar (o estorno, se houver, é pelo app do Mercado Pago).
9. **Cache:** a leitura dos destaques ativos tem cache de 60 s; um extra pode demorar até 1 minuto para aparecer ou sumir.

---

## Design

### Direção visual

O pago tem de parecer **nativo, mas nunca editorial**: o mesmo cartão, a mesma foto e o mesmo tamanho do lugar onde entra (o leiaute não
pula), com duas trocas que o olho percebe em menos de um segundo: o rótulo vermelho/degradê da redação ("Destaque do dia", "Matéria de
capa", categoria) vira a pílula neutra invertida **PUBLICIDADE**, e o botão vermelho vira um botão neutro. Nada de borda piscando, cor
nova ou "Patrocinado!" grande. Ordem do olhar em cada lugar: **imagem → pílula PUBLICIDADE → título → "Conteúdo pago por X"**.

### Tokens (todos já existem em `app/app.css`)

| Uso | Claro | Escuro | Classe |
|---|---|---|---|
| Pílula PUBLICIDADE (fundo / texto) | `--ink` #1a1314 / `--paper` #fcfafa | `--ink` #f5f5f5 / `--paper` #0d0d0d | `bg-ink text-paper` |
| "Conteúdo pago por X" | `--ink-soft` #5f5354 | `--ink-soft` #a4a4a4 | `text-ink-soft` |
| Botão neutro dos cartões pagos | `--surface` #ffffff + `--line` #e5dede | `--surface` #181818 + `--line` | `border-line bg-surface/90` |
| Destaque do esquema no formulário | `--brand` #c2352b | `--brand` #c94a40 | `bg-brand` |

- **Pílula** (`SeloPublicidade`, peça nova, ver Reuso): `inline-flex items-center rounded-full bg-ink px-2.5 py-0.5 text-[10px] leading-4
  font-bold tracking-[0.18em] text-paper uppercase`. Tamanho `md` (cartões grandes): `px-3 py-1 text-[11px]`. Texto fixo "Publicidade".
- **Linha do anunciante:** `text-xs text-ink-soft` (12 px, Inter), "Conteúdo pago por {nome}", `truncate` em cartões pequenos.
- **Botão neutro** (`BOTAO_PUBLI`, constante nova em `app/components/base.tsx`): `inline-flex min-h-10 items-center justify-center gap-2
  rounded-full border border-line bg-surface/90 px-5 text-sm font-semibold backdrop-blur transition hover:bg-sunken`.
- Raios, sombras e animação: os do cartão original (`rounded-3xl`/`rounded-2xl`, `shadow-card`, foto `group-hover:scale-[1.03]` em
  500 ms). Acrescentar `motion-reduce:transform-none` na foto dos cartões pagos.
- Foco: o link do título continua com `after:absolute after:inset-0`; acrescentar no `<Link>` dos cartões pagos
  `focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-link`.

### Reuso (não recriar)

- `PostCard`, `PostOverlay`, `PostRow`, `PostHorizontal` em `app/components/posts.tsx`. Já mostram uma pílula "Publicidade" quando
  `post.patrocinador` existe (constante `Publicidade`, linha 35). **Transformar essa constante em `export function SeloPublicidade({ tamanho
  = "sm" })`** e usar a mesma peça em todos os lugares novos.
- `HeroGrid` (em `app/routes/home.tsx`), cartão "Matéria de capa" (em `app/routes/posts-list.tsx`), `Sidebar` (`app/components/sidebar.tsx`,
  caso `featured` usa `PostOverlay`), `MobileRow`/`MobileRowItem`.
- Formulário: `Grupo`, `Opcao`, `Faixa`, `inputCls`, `rotulo` de `app/components/patrocinado/form-ui.tsx`; `BOTAO_MARCA_QUADRADO`,
  `BOTAO_SECUNDARIO`, `Cartao`, `Eyebrow` de `app/components/base.tsx`.
- Painel: kit `~/components/admin/ui` (`Cartao`, `Selo`, `Botao`, `Tabela`, `Confirmar`) e `CAMPO` de `~/components/admin/campos`.
- Lógica de tela a copiar do respawnou (só a lógica; o visual é do animeprofile): `respawnou/app/components/patrocinado/ExtrasPedido.tsx`,
  `respawnou/app/routes/patrocinado-pedido.tsx` (linhas 95–180 e 425–470: loader, `lerExtras`, intent `extras`, bloco "Extras" do "No ar"),
  `respawnou/app/routes/admin/patrocinado.tsx` (linhas 39–56, 120–140, 343–380, 420–440: agenda e preços dos extras),
  `respawnou/app/routes/admin/patrocinado-pedido.tsx` (linhas 14, 70–80 e o bloco de extras: Adiar/Cancelar, `extra_ok`),
  `respawnou/app/components/patrocinado/BotaoAnunciante.tsx`.

### Lugar 1: Destaque do dia (home, `HeroGrid`)

Hoje: cartão grande (`lg:col-span-2`, 460 px de altura no computador, 360 px no celular) + 2 cartões menores à direita (no celular,
embaixo). Escolha: as 3 mais recentes com capa larga.

Com `home_principal` ativo:
- **Ordem:** `[pago, editorial1, editorial2]`. A matéria editorial que seria a grande vira o 1º cartão pequeno; a 3ª editorial sai.
- **Cartão grande pago:** mesma estrutura e tamanho. Trocas:
  - No canto superior esquerdo, sobre a foto: `SeloPublicidade tamanho="md"` em `absolute top-4 left-4 sm:top-6 sm:left-6`.
  - O `Eyebrow` "Destaque do dia" com chama **some**; no lugar, a linha `text-xs text-ink-soft` "Conteúdo pago por {nome}".
  - Título como **`<h2>`** com as mesmas classes; acrescentar antes da `<section>` um `<h1 className="sr-only">{SITE.homeTitle}</h1>`
    (a home não pode ter o título de um anúncio como `h1`). Sem patrocinado, nada muda (o título editorial segue `h1`).
  - Botão: `BOTAO_PUBLI` com o texto "Ler a matéria" (no lugar do `BOTAO_MARCA` "Ler artigo/Ler matéria"); tempo de leitura ao lado, igual.
  - Foto com `fetchPriority="high"` (continua sendo o LCP).
- **Celular (390 px):** mesma coisa em 360 px de altura; a pílula fica a 16 px das bordas; o título quebra em até 3 linhas
  (`line-clamp-3` só no pago, para não cobrir a pílula).
- **Tela larga (1440 px):** igual ao editorial; a pílula a 24 px das bordas.

### Lugar 2: Card na home (fileiras "Notícias" e "Mais artigos")

- **Notícia paga:** entra na posição 3 (índice 2) da fileira "Notícias" (8 cartões; a fileira continua com 8, sai a última editorial).
- **Artigo pago:** entra na posição 2 (índice 1) de "Mais artigos" (4 cartões; continua com 4). Nunca vira o artigo grande (`leadArticle`).
- **Cartão:** o `PostCard` de sempre. Na linha da categoria, `SeloPublicidade` + ` · {nome}` (`text-ink-soft`, `truncate`), no lugar da
  categoria. Mudança dentro do `PostCard`, que já trata `patrocinador`; vale também para a busca e a categoria Publicidade.
- **Celular:** a fileira já rola para o lado (`MobileRow`); o pago é o 3º (ou o 2º), visível depois de um arraste. Nada muda no tamanho.

### Lugar 3: Matéria de capa (`/noticias`, `/noticias?tipo=noticias`, `/artigos`, só página 1)

Hoje: cartão de 360/460 px com a pílula vermelha "Matéria de capa" (degradê + estrela), título, resumo, botão "Ler agora".

Com `capa_lista` ativo, e se o tipo bate (Todos: qualquer; Notícias: só notícia; Artigos: só artigo):
- O pago é o `lead`; a matéria editorial que seria a capa volta para o 1º lugar da lista; o pago é tirado da lista abaixo (sem repetir).
- Pílula degradê "Matéria de capa" → `SeloPublicidade tamanho="md"`, seguida de "Conteúdo pago por {nome}" (`text-xs text-ink-soft`) na
  mesma linha (`flex flex-wrap items-center gap-2`).
- "Ler agora" (`BOTAO_MARCA`) → `BOTAO_PUBLI` "Ler a matéria"; o tempo de leitura fica.
- Título continua `<h2>` (a página tem o `h1` no `PageHeader`).
- Celular: igual, 360 px. Tipo que não bate: a capa editorial de sempre.

### Lugar 4: Destaque na lateral (matéria e Central)

- **Matéria** (`/noticias/:slug`, `/artigos/:slug`, só matérias da redação): o bloco "Destaque" (`kind: "featured"`, `PostOverlay` de
  260 px) é **trocado** pelo pago sorteado. Se a página não tiver bloco "Destaque", o pago entra logo depois do bloco do anime (ou em 1º).
- **Central** (`/noticias`, `/artigos`, todas as páginas): o pago entra **em 1º** na lateral.
- **Peça nova `DestaquePago`** (tipo de bloco `kind: "publi"`): o mesmo `PostOverlay` (`min-h-[260px]`, título `text-[1.15rem]`), com o
  `Selo` vermelho da categoria trocado por `SeloPublicidade` e, embaixo do título, "Conteúdo pago por {nome}" no lugar do tempo de leitura.
  Acrescentar `prop` opcional `publi?: boolean` ao `PostOverlay` em vez de duplicar o componente.
- **Celular:** a lateral desce para depois do texto; o bloco aparece (não tem `mobile: "hide"`), largura total, 260 px.
- Nunca na própria matéria paga (ela mostra o "Destaque" editorial de sempre).

### Lugar 5 (opcional): Botão de ação (fim da matéria paga)

Depois do texto e antes do card do anime: `Cartao` (`rounded-2xl border border-line bg-surface p-5 shadow-card`) com
`text-[11px] font-bold tracking-[0.18em] text-ink-soft uppercase` "Link do anunciante" e embaixo um `<a target="_blank" rel="sponsored
noopener">` com `BOTAO_MARCA` (largura total no celular, `sm:w-auto`), texto do cliente + ícone `ExternalLink` (lucide, `size-4`).

### Lugar 6 (opcional): No "Leia também"

4º cartão do "Leia também" (matérias da redação). `PostCard` com `hover={false}` como os outros; pílula já vem pelo `patrocinador`.

### Comentários na matéria paga

- **Abertos:** o bloco `Comentarios` de sempre, com 1 linha a mais no topo: ícone `Info` (`size-4`, `text-ink-soft`) + "Comentários
  abertos pelo anunciante e moderados pela equipe do Anime Profile." (`text-[0.85rem] text-ink-soft`). Fora isso, igual (campo, curtir,
  responder, reportar). Se o sistema "Comentários" estiver fechado para todos, vale a mensagem de sempre ("fechados por enquanto").
- **Fechados ou travados:** nada (como hoje). Os comentários já escritos ficam guardados e voltam se reabrir.

### Formulário do cliente (`/pedido-patrocinado/:token`)

Grupos novos, na ordem: 01 Quem anuncia · 02 O pacote · 03 Imagens · 04 A matéria · **05 Comentários** · **06 Destaques (opcional)** ·
07 Quando publicar (com o aceite das regras no fim, como hoje).

- **05 Comentários:** 2 `Opcao` lado a lado (`grid gap-3 sm:grid-cols-2`), `name="comentarios"`:
  - "Fechados" (padrão) · `text-xs text-ink-soft` "Ninguém comenta na sua matéria."
  - "Abertos" · "Leitores com conta comentam. Nossa equipe modera e você pode fechar quando quiser por este link."
  - Embaixo: `text-xs text-ink-soft` "Grátis. Comentários seguem as regras da comunidade."
- **06 Destaques (opcional):** só aparece se pelo menos 1 extra estiver com "Oferecer" ligado. Texto curto: "Apareça mais por pouco tempo.
  Cada lugar é de um anunciante por vez e sempre leva o selo Publicidade." Lista de cartões (port do `ExtrasPedido`):
  - Cartão: `rounded-2xl border-2 p-4`; desmarcado `border-line bg-surface hover:border-brand/40`; marcado `border-brand bg-brand-soft`.
    Linha de cima: esquema (abaixo) · caixa de marcar + nome (`text-sm font-semibold`) e descrição (`text-xs text-ink-soft`) · à direita
    "a partir de" (`text-[11px] text-ink-soft`) e o menor preço (`font-display text-2xl font-bold tabular-nums`).
  - Marcado: as opções em `Opcao` (`grid grid-cols-3 gap-2`; rótulo `text-xs font-semibold`, preço `text-lg font-bold tabular-nums`) e
    a linha "Próxima vaga: ..." (`text-xs text-ink-soft`; na lateral, "· até 3 anunciantes dividem as exibições").
  - Aviso de capa pequena (Destaque do dia e Matéria de capa): `text-xs font-semibold text-warn` "A capa precisa ter pelo menos 1200 px
    de largura para este destaque."
  - Botão de ação (se aprovado): 2 campos (`sm:grid-cols-[1fr_220px]`) endereço `https://` e texto (2 a 30 caracteres).
  - **Esquema** (miniatura do lugar): caixa `relative h-12 w-[72px] shrink-0 rounded-md border border-line bg-sunken`; o lugar do extra
    em `bg-brand`, o resto em `bg-line`, com `rounded-[3px]`:
    - Destaque do dia: bloco grande à esquerda (2/3 da largura, altura toda) em brand + 2 blocos pequenos empilhados à direita.
    - Card na home: 4 quadradinhos numa fileira embaixo, o 3º em brand, e uma faixa no alto.
    - Matéria de capa: bloco largo no alto em brand + 3 linhas finas embaixo.
    - Destaque na lateral: coluna larga à esquerda + coluna estreita à direita com o quadrado de cima em brand.
    - Leia também: 3 linhas de texto + fileira de 4 quadradinhos embaixo, o 4º em brand.
    - Botão: 3 linhas de texto + barra larga embaixo em brand.
- **Resumo (lateral fixa):** cada extra marcado vira uma linha "Destaque do dia · 24 h ... R$ 12,90" e o total soma os extras.
- **Depois de no ar** (estado "No ar"): dentro da `Faixa` verde, 2 blocos separados por `border-t border-line pt-4`:
  - "Comentários": estado atual + botão `BOTAO_SECUNDARIO` "Abrir comentários"/"Fechar comentários" (form com `intent=comentarios`).
    Travado pelo painel: `text-sm text-ink-soft` "Os comentários foram fechados pela equipe. Responda o e-mail se quiser conversar." e sem botão.
  - "Destaques": lista do que já foi comprado (nome, opção, "ativo até 18/12 às 14:00" / "agendado de ... a ..." / "encerrado" /
    "cancelado", com `Selo` do painel em tons ok/aviso/neutro) e, se `aceitaExtras`, a lista para comprar mais com o botão
    `BOTAO_MARCA_QUADRADO` largo "Pagar destaques · R$ X".

### Painel

- `/admin/patrocinado`, quadro **Preços**: nova parte "Destaques (extras)" com, para cada extra, a caixa "Oferecer: {nome}" e um campo de
  preço por opção (padrão ao lado). Novo quadro **Agenda dos destaques**: um bloco por extra com período (ativos e agendados nas próximas
  2 semanas: anunciante, de/até, `Selo` "ativo"/"agendado") e "Próxima vaga livre: agora / 18/12 14:00".
- `/admin/patrocinado/:id`: caixas `extra_ok` na aprovação (marcadas; desmarcar tira o extra do preço); cartão **Destaques** com a lista e
  os botões Adiar/Cancelar (com `Confirmar`); cartão **Comentários** com "Escolha do anunciante: abertos/fechados", nº de comentários com
  link para `/admin/comentarios`, e o botão "Fechar e travar" / "Destravar".
- `/admin/comentarios`: comentário de matéria paga ganha um `Selo` neutro "Publicidade" ao lado do título da matéria.

### Critério de pronto (visual)

Conferir em **390 px**, **1100 px** e **1440 px**, tema **claro e escuro**, com um destaque de teste ativo de cada tipo:
1. Home: o cartão grande tem a pílula PUBLICIDADE no canto, "Conteúdo pago por X", botão neutro, e o editorial que seria o grande virou o
   1º pequeno; a página tem 1 `h1` (oculto) e o título pago é `h2`. O Card na home é o 3º de Notícias (ou 2º de Mais artigos) com a pílula
   e o nome. Nunca o mesmo anúncio duas vezes.
2. `/noticias`, `/noticias?tipo=noticias`, `/artigos`: a capa paga só onde o tipo bate; não repete na lista; página 2 sem capa paga.
3. Matéria da redação: o bloco Destaque da lateral é o pago (recarregar mostra outro, se houver mais de 1). Matéria paga: lateral editorial.
4. Sem nenhum extra ativo: as 3 páginas idênticas às de antes (comparar com captura de antes).
5. Pílula legível nos dois temas (contraste ≥ 4,5:1: #fcfafa sobre #1a1314 e #0d0d0d sobre #f5f5f5).

---

## Arquivos afetados

**Núcleo (os dois sites, mesmo texto):** `app/patrocinado/tipos.ts`, `extras.ts`, `checagem.ts`, `precos.server.ts`,
`patrocinado.teste.ts`, `README.md` (animeprofile e respawnou).

**Do site (animeprofile):**
- `app/patrocinado/config.ts` (tipo `ExtraCodigo`, `EXTRAS` novo, `capaMin`)
- `app/patrocinado/comentarios.server.ts` (novo)
- `db/migrations/062_patrocinado_comentarios.sql` (novo)
- `app/server/content/posts.server.ts` (`postsComExtra`, `latestComments` sem paga, `getPost` com `sponsor_meta` se o botão for aprovado)
- `app/server/content/destaques-pagos.server.ts` (novo)
- `app/server/comentarios/escrita.server.ts` (portão da paga, missões)
- `app/lib/sidebar.ts` (tipo `publi`), `app/components/sidebar.tsx`
- `app/components/posts.tsx` (`SeloPublicidade`, `PostCard`, `PostOverlay` com `publi`), `app/components/base.tsx` (`BOTAO_PUBLI`)
- `app/components/patrocinado/ExtrasPedido.tsx` (novo, port), `app/components/patrocinado/BotaoAnunciante.tsx` (novo, opcional)
- `app/components/comentarios/Comentarios.tsx` (linha de aviso)
- `app/routes/home.tsx`, `app/routes/posts-list.tsx`, `app/routes/post.tsx`
- `app/routes/patrocinado-pedido.tsx`, `app/routes/admin/patrocinado.tsx`, `app/routes/admin/patrocinado-pedido.tsx`, a tela de `/admin/comentarios`
- `app/routes/anuncie.tsx`, `app/components/PacotesPatrocinado.tsx` (tabela de destaques)
- Testes: `tests/patrocinado-db.test.ts` e um novo `tests/destaques-pagos.test.ts`
- Docs: este plano, `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md`, `docs/plano-anuncie.md` (nota em D4, D5 e D10)

**Respawnou (só a fatia 0):** `app/patrocinado/config.ts` (declarar `ExtraCodigo` e `capaMin` no `home_principal`) + os arquivos de núcleo.

## Migration

`db/migrations/062_patrocinado_comentarios.sql` (a última é a 061). Sem `ADD COLUMN IF NOT EXISTS` (os testes rodam em MySQL 8.4):

```sql
-- 062: comentários da matéria patrocinada à escolha do anunciante (docs/plano-extras-patrocinado.md).
SET NAMES utf8mb4;
ALTER TABLE sponsored_orders
  ADD COLUMN comments        ENUM('fechados','abertos') NOT NULL DEFAULT 'fechados' AFTER video_url,
  ADD COLUMN comments_locked TINYINT(1) NOT NULL DEFAULT 0 AFTER comments;
```

Os extras **não** precisam de migration (tabelas da 060; o código novo cabe em `sponsored_boosts.kind VARCHAR(20)` e `opcao VARCHAR(10)`).
Os preços novos entram pela regra "extra novo nasce desligado" (fatia 0), não por SQL. A migration é aplicada pelo Claude no deploy
(conferir o log do Coolify), sem pendência para o dono.

---

## Passos

Uma fatia por commit: `npm run typecheck`, testes dos arquivos tocados rodando de `C:\` maiúsculo, `npx tsx --tsconfig tsconfig.json
app/patrocinado/patrocinado.teste.ts`, **`npm run build` antes do push**, commit e push. Docs (README, decisões) no fim de cada fatia.

### Fatia 0: núcleo v3 (animeprofile e respawnou, sem mudar comportamento)

1. `app/patrocinado/config.ts` (animeprofile): declarar
   `export type ExtraCodigo = "home_principal" | "home_log" | "lateral" | "botao";` (por enquanto os 4; o `capa_lista` entra na fatia 2),
   com o comentário "os 4 primeiros são obrigatórios: o núcleo usa estes nomes". Em `ExtraConfig`, acrescentar `capaMin?: number`
   ("largura mínima da capa para este extra"). Em `home_principal`, `capaMin: CAPA_MIN_DESTAQUE`. Mudar o `import type` do topo para não
   trazer mais `ExtraCodigo` de `./tipos`.
2. `app/patrocinado/tipos.ts`: trocar a linha do `ExtraCodigo` por `export type { ExtraCodigo } from "./config";` (e importar o tipo onde
   `ExtraPedido` o usa: `import type { ExtraCodigo } from "./config";`).
3. `app/patrocinado/extras.ts`: `export const ORDEM_EXTRAS = Object.keys(EXTRAS) as ExtraCodigo[];` com o comentário "a ordem das chaves
   de EXTRAS é a ordem de reserva: home_principal antes de home_log".
4. `app/patrocinado/checagem.ts` (linhas 72–73): trocar o teste do `home_principal` por um laço: para cada extra do pedido com
   `EXTRAS[codigo].capaMin`, se `(c.capaLargura ?? 0) < capaMin`, erro "A capa precisa ter pelo menos {capaMin} px de largura para
   {EXTRAS[codigo].nome}." (sem repetir a mesma mensagem duas vezes).
5. `app/patrocinado/precos.server.ts`, `normalizar`: se existe tabela gravada (`v?.extrasAtivos` é objeto) e o código não está nela, o
   extra fica **desligado**; sem tabela gravada, vale o padrão. (Linha 19.)
6. `patrocinado.teste.ts`: casos novos: extra sem `capaMin` não exige capa; `normalizar({ extrasAtivos: { botao: true } })` deixa os
   outros desligados; `normalizar(null)` liga todos; `ORDEM_EXTRAS[0] === "home_principal"`.
7. **Respawnou:** os mesmos passos 1 a 6 (no `config.ts` de lá: o tipo com os 4 códigos e `capaMin: CAPA_MIN_DESTAQUE` no
   `home_principal`). Typecheck, teste do módulo e build nos dois. **Nunca localizar-e-substituir entre os dois sites.** Atualizar os dois
   `app/patrocinado/README.md` ("v3: tipo `ExtraCodigo` no config do site; `capaMin`; extra novo nasce desligado").

Verificar: typecheck e build verdes nos dois; no respawnou, `/admin/patrocinado` Preços e a home com extra continuam iguais.

### Fatia 1: comentários à escolha do anunciante (migration 062)

8. Criar a migration 062 (SQL acima). Em `docs/banco-de-dados.md`, acrescentar as 2 colunas.
9. Criar `app/patrocinado/comentarios.server.ts` [SITE], usando `query`/`exec` de `./db` e `evento` de `./pedidos.server`:
   - `comentariosDoPedido(orderId): Promise<{ modo: "fechados" | "abertos"; travado: boolean }>`
   - `definirComentarios(orderId, modo, quem: "cliente" | "painel")`: grava `comments`; recusa (devolve erro) se `comments_locked = 1` e
     `quem = "cliente"`; registra `evento(id, "comentarios", { modo, quem })`.
   - `travarComentarios(orderId, travar: boolean)`: grava `comments_locked` (travar também põe `comments = 'fechados'`); evento.
   - `abertosNaMateria(postId): Promise<boolean>`: `SELECT o.comments, o.comments_locked FROM posts p JOIN sponsored_orders o ON o.id =
     p.sponsor_order_id WHERE p.id = ?` → `comments = 'abertos' AND comments_locked = 0`.
10. `app/server/comentarios/escrita.server.ts` (linha 58): trocar `AND p.sponsor_order_id IS NULL` por
    `AND (p.sponsor_order_id IS NULL OR EXISTS (SELECT 1 FROM sponsored_orders o WHERE o.id = p.sponsor_order_id AND o.comments = 'abertos'
    AND o.comments_locked = 0))` e trazer `p.sponsor_order_id` no `SELECT`. Depois de comentar, só chamar `registrarEvento(..., "comentar")`
    se `sponsor_order_id` for nulo. Na curtida (linha ~169), ler o `sponsor_order_id` da matéria do comentário e só registrar
    `curtir_comentario` se for nulo. Atualizar `tests/missoes-chamadas.test.ts` se ele reclamar.
11. `app/server/content/posts.server.ts`, `latestComments`: acrescentar `AND p.sponsor_order_id IS NULL` (a lateral "Últimos comentários"
    não divulga matéria paga). `mostCommentedSince` já tira (usa `where`).
12. `app/routes/post.tsx`: no loader, `const comentariosPagos = post.patrocinio ? await abertosNaMateria(post.id) : false;` e carregar
    `comentariosDaMateria` quando `!post.patrocinio || comentariosPagos`; devolver `comentariosPagos`. Na tela, mostrar `<Comentarios>`
    quando `!post.patrocinio || comentariosPagos`, passando `pago={comentariosPagos}`.
13. `app/components/comentarios/Comentarios.tsx`: prop opcional `pago?: boolean`; quando verdadeira, a linha de aviso do design no topo do
    bloco (só quando o sistema está aberto para quem vê).
14. Link do cliente (`routes/patrocinado-pedido.tsx`):
    - loader: `comentarios: await comentariosDoPedido(p.id)`;
    - formulário: grupo **05 Comentários** (design acima); renumerar "Quando publicar" para 07 (o 06 fica reservado aos destaques e só
      aparece na fatia 6; até lá, "Quando publicar" pode ser 06; o número é só visual);
    - action do envio: depois de `salvarEnvio` com sucesso, `definirComentarios(p.id, str("comentarios") === "abertos" ? "abertos" :
      "fechados", "cliente")`;
    - nova intent `comentarios` (aceita em `pago` e `no_ar`, **antes** da trava "não aceita mais envios", como a `prorrogar`): lê `modo`,
      chama `definirComentarios`; erro de travado vira mensagem;
    - bloco "Comentários" no estado "No ar" e "Pago" (design acima); `Enviado`/`Dados` mostram a linha "Comentários: abertos/fechados".
15. Painel do pedido (`routes/admin/patrocinado-pedido.tsx`): cartão **Comentários** (design acima) com intents `comentarios_travar` e
    `comentarios_destravar` (`requireAdmin`, `admin_log` como as outras ações do pedido).
16. `/admin/comentarios`: `Selo` "Publicidade" quando a matéria do comentário tem `sponsor_order_id`.
17. Textos: `routes/anuncie.tsx` linha 182 → "A matéria patrocinada não entra no RSS, nas “mais lidas” nem nas redes sociais do site. Na
    home e nas listas, só com um destaque pago. Comentários: você escolhe (fechados por padrão)."; FAQ do link do cliente: pergunta nova
    "Minha matéria terá comentários?" → "Só se você quiser. Você escolhe no pedido e pode mudar depois por este link. A moderação é nossa.".
    Em `docs/plano-anuncie.md`, nota em D5: "substituída em 2026-12-16 por X8 do plano-extras-patrocinado".

Verificar: migration aplicada (log do Coolify); pedido de teste com "Abertos" → a matéria mostra o bloco com a linha de aviso e aceita
comentário (logado); "Fechar" pelo link → bloco some e a API recusa (404); travar no painel → o link mostra "fechados pela equipe" e
não reabre; comentário na paga não aparece em "Últimos comentários" e não conta missão.

### Fatia 2: configuração e painel dos extras

18. `config.ts`: `ExtraCodigo` passa a ter `"capa_lista"`. `EXTRAS` na ordem `home_principal`, `home_log`, `capa_lista`, `lateral`, `botao`,
    com nomes, descrições (as da tabela "Extras"), opções e centavos da tabela, `capacidade` (1, 1, 1, 3, null), `intervaloHoras` (24, 0,
    24, 0, 0) e `capaMin: CAPA_MIN_DESTAQUE` em `home_principal` e `capa_lista`. `curto`: "Destaque", "Card", "Capa", "Lateral", "Botão".
    Descrições:
    - Destaque do dia: "Sua matéria no cartão grande do topo da home."
    - Card na home: "Um cartão entre as notícias ou os artigos da home."
    - Matéria de capa: "O cartão grande do topo da Central de notícias (página 1)."
    - Destaque na lateral: "Cartão no topo da lateral das matérias e da Central de notícias."
    - Botão de ação: "Botão grande no fim da sua matéria, levando ao seu link."
19. Painel `/admin/patrocinado` (port da lógica do respawnou, visual com o kit do painel): Preços com a parte "Destaques (extras)"
    (`ea_<código>`, `e_<código>_<opção>`, mínimo R$ 1,00), tirar o comentário da linha 110 e fazer o "Voltar ao padrão" manter os
    `extrasAtivos` atuais (já faz). Quadro **Agenda dos destaques** (`agendaDosExtras`, `proximasVagas`) para os extras com período.
20. Painel do pedido: caixas `extra_ok` na aprovação (`extrasMantidos`), cartão **Destaques** com `boostsDoPedido`, `estadoDoBoost` e as
    intents `extra_adiar`/`extra_cancelar` (`adiarExtra`, `cancelarExtra`).
21. Teste em `tests/patrocinado-db.test.ts`: tabela gravada sem `capa_lista` → `carregarPrecos().extrasAtivos.capa_lista === false`.

Verificar: em `/admin/patrocinado`, os 5 extras aparecem **desligados**; ligar e desligar um, salvar e recarregar mantém; a agenda mostra
"Nenhum destaque agendado" e "Próxima vaga livre: agora".

### Fatia 3: leitura dos destaques ativos + home (Destaque do dia e Card na home)

22. `app/server/content/posts.server.ts`: nova `export async function postsComExtra(kind: string, limit: number): Promise<PostCard[]>`
    (com `hasDatabase()`):
    ```sql
    SELECT ${CARD_COLUMNS} FROM posts p
      JOIN sponsored_boosts b ON b.order_id = p.sponsor_order_id
      LEFT JOIN post_authors a ON a.id = p.author_id
     WHERE ${VISIBLE} AND b.kind = ? AND b.status = 'agendado'
       AND b.starts_at <= UTC_TIMESTAMP() AND (b.ends_at IS NULL OR b.ends_at > UTC_TIMESTAMP())
     ORDER BY b.starts_at, b.id LIMIT ?
    ```
    (`sponsored_boosts` grava em UTC, como `sqlData`.)
23. Criar `app/server/content/destaques-pagos.server.ts`:
    `export interface DestaquesPagos { principal: PostCard | null; home: PostCard | null; capa: PostCard | null; laterais: PostCard[]; leiaTambem: PostCard[] }`
    e `destaquesPagos()` com `cached("destaques-pagos", 60_000, ...)` (de `~/server/cache.server`): consulta os tipos em paralelo,
    `home` nunca igual a `principal` (mesmo `id`), `laterais` sem repetidos e no máximo 3; `leiaTambem` só se o código existir em `EXTRAS`.
    Erro → objeto vazio e `console.error("[destaques] ...")`. Mais `sortear<T>(lista: T[], tirarId?: string): T | null`.
24. `app/components/posts.tsx`: `Publicidade` vira `export function SeloPublicidade({ tamanho = "sm" }: { tamanho?: "sm" | "md" })`;
    `PostCard` passa a mostrar `SeloPublicidade` + ` · {nome}` (design); `PostOverlay` ganha `publi?: boolean` (design do lugar 4).
    `app/components/base.tsx`: `export const BOTAO_PUBLI = "..."` (design).
25. `app/routes/home.tsx`, loader: chamar `destaquesPagos()` junto com o resto. Se `principal`: `featured = [principal, ...editoriais]
    .slice(0, 3)` (os `exclude` das notícias continuam sendo só os editoriais). Se `home` for notícia: inserir no índice 2 de `news` e
    cortar em 8; se for artigo: inserir no índice 1 de `articles.slice(1)` (o `moreArticles`) e cortar em 4 (mudar o loader para devolver
    `moreArticles` já pronto). Nunca colocar o `home` se ele já for o `principal`.
26. `HeroGrid`: se `grande.patrocinador`, o cartão pago do design (pílula no canto, "Conteúdo pago por", `h2`, `BOTAO_PUBLI`,
    `line-clamp-3`), e um `<h1 className="sr-only">` com `SITE.homeTitle`. Sem patrocinado, o código de hoje sem mudança.
27. Teste `tests/destaques-pagos.test.ts` (banco de verdade, como os outros testes de banco): boost ativo aparece; vencido, futuro ou
    cancelado não; matéria paga vencida (`sponsored_until` no passado) não aparece mesmo com boost ativo; `home` nunca igual a `principal`.

Verificar (banco local): com uma matéria paga publicada no banco local, inserir **só no banco local**
`INSERT INTO sponsored_boosts (order_id, kind, opcao, price_cents, starts_at, ends_at) VALUES (<order_id>, 'home_principal', '24h', 0,
UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL 1 DAY);` (e depois `home_log`), esperar 1 minuto (cache) ou reiniciar, e conferir o critério 1
de pronto em 390/1100/1440, claro e escuro. Apagar as linhas de teste. Sem boost, a home igual a antes.

### Fatia 4: Matéria de capa (`/noticias`, `/artigos`)

28. `app/routes/posts-list.tsx`, loader: na página 1, `const { capa } = await destaquesPagos()`; usar só se o tipo bate (`cfg.type`
    vazio = Todos, ou `capa.type === cfg.type`). Devolver `capaPaga`.
29. Tela: `lead = capaPaga ?? list.items.find((p) => !p.patrocinador)`; `rest` sem o `lead` **e** sem a `capaPaga` (pelo `id`). Cartão do
    lead com as trocas do design quando `lead.patrocinador`.

Verificar: critério 2 de pronto, com um boost `capa_lista` de teste no banco local (uma notícia: aparece em Todos e Notícias, não em Artigos).

### Fatia 5: Destaque na lateral (matéria e Central)

30. `app/lib/sidebar.ts`: novo tipo de bloco `{ kind: "publi"; post: PostCard }` em `SideBlockData`. `app/components/sidebar.tsx`: caso
    `publi` → `<PostOverlay post={b.post} publi className="min-h-[260px]" titleClass="text-[1.15rem]" />`.
31. `app/routes/post.tsx`, loader: se `!post.patrocinio`, `const pago = sortear((await destaquesPagos()).laterais, post.id)`; se houver,
    trocar o bloco de `key === "destaque"` por `{ key: "destaque", kind: "publi", post: pago, sticky: undefined, mobile: undefined }`; se não
    houver bloco "destaque", inserir depois do bloco `anime` (ou em 1º).
32. `app/routes/posts-list.tsx`, loader: se houver lateral paga sorteada, inserir em 1º na lateral da Central.

Verificar: critério 3 de pronto, com 2 boosts `lateral` de teste (recarregar alterna); matéria paga sem o bloco pago.

### Fatia 6: formulário do cliente, compra depois e `/anuncie`

33. Criar `app/components/patrocinado/ExtrasPedido.tsx` (port do respawnou com o visual do design: `Opcao`, `inputCls`, `Esquema` do
    animeprofile, textos em minúsculas normais, sem `font-mono`). Exportar `ItemCatalogo`, `totalExtras` e `CAPA_MIN` (= `CAPA_MIN_DESTAQUE`).
34. `routes/patrocinado-pedido.tsx`:
    - loader: `extras: p.extras`, `catalogo` (só extras com `extrasAtivos`; função `catalogoDe(precos)` como a do respawnou), `vagas:
      await proximasVagas(agora)`, `agora`, `boosts` (com `estadoDoBoost`), `aceitaExtras`, `jaTemBotao`;
    - formulário: grupo **06 Destaques (opcional)** controlado (`useState<ExtraPedido[]>(d.extras)`), resumo com as linhas dos extras e
      `precoCentavos(pacote, duracao, d.precos, selecionados)`;
    - action do envio: `lerExtras(f)` (copiar do respawnou), `extrasValidos(..., pacote, tabela)`, erros do botão com `errosDoBotao`,
      e passar os extras para `validarEnvio` e `salvarEnvio` (no lugar de `extras: []`); tirar o comentário "sem extras" da linha 2;
    - intent `extras` (compra depois) igual ao respawnou (`iniciarExtras` → `redirect` para o checkout), aceita antes da trava de envio;
    - estado "No ar": bloco "Destaques" do design (lista + `ExtrasPedido modo="depois"`). A volta do checkout já chama
      `conciliarPagamentosAvulsos` (linha 72).
35. `routes/anuncie.tsx` e `components/PacotesPatrocinado.tsx`: tabela "Destaques extras" só com os extras ligados (nome, onde aparece,
    opções com preço, vagas: "1 anunciante por vez" / "até 3 ao mesmo tempo"), com a frase "Períodos curtos, sempre com o selo
    Publicidade. Começam quando a matéria entra no ar ou, se o lugar estiver ocupado, na próxima vaga livre." Sem extra ligado, a seção
    não aparece. FAQ do link: "Posso aparecer na home?" → "Sim, com os destaques extras (Destaque do dia, Card na home, Matéria de capa e
    Lateral). Cada um dura pouco e leva o selo Publicidade.".
36. Em `docs/plano-anuncie.md`, nota em D4 e D10: "extras ligados em 2026-12-xx, ver plano-extras-patrocinado".

Verificar: com 1 extra ligado no painel, o link de um pedido de teste mostra o grupo 06, soma no total, mostra "Próxima vaga"; enviar com
Destaque do dia e capa de 800 px dá o erro de capa; aprovar com o extra marcado mostra o preço somado.

### Fatia 7 (opcional, só com o "ok" do dono): Botão de ação e "Leia também"

37. Botão: `getPost` passa a ler `p.sponsor_meta` e devolver `patrocinio.botao` (`{ url, label }` quando existir); criar
    `BotaoAnunciante.tsx` (design do lugar 5) e mostrar em `post.tsx` depois do texto pago. Conferir o `rel="sponsored noopener"`.
38. Leia também: `ExtraCodigo` ganha `"leia_tambem"`; em `EXTRAS`, depois de `lateral`: nome "No “Leia também”", opções `7d`/`15d`/`30d`
    (590/990/1490), `capacidade: 3`, `intervaloHoras: 0`. Em `post.tsx`, matéria da redação: sortear 1 de `leiaTambem` (sem a própria) e
    pôr como 4º de `related` (cortar em 4). Esquema no `ExtrasPedido`.

Verificar: botão com `target="_blank" rel="sponsored noopener"`; "Leia também" com 1 pago no fim, nunca em matéria paga.

### Fatia 8: teste real e ligar

39. Deploy das fatias e conferência do log do Coolify (migration 062).
40. Roteiro do dono (vai para "Pendências suas"): em `/admin/patrocinado`, ligar "Oferecer" no Destaque do dia; criar um pedido com o
    próprio e-mail, enviar com capa ≥ 1200 px e Destaque do dia 24 h, aprovar com valor combinado R$ 1,00, pagar por Pix; ver a home
    (computador e celular); cancelar o destaque no painel; conferir que a home voltou ao normal em até 1 minuto. Depois, ligar os outros
    extras que quiser vender.
41. Docs: status em `docs/README.md`, decisões, e o `app/patrocinado/README.md` (seção "No animeprofile": quais extras e onde aparecem).

## Riscos e cuidados

- **Núcleo nos dois sites:** a fatia 0 muda arquivos de núcleo; aplicar à mão nos dois repositórios, typecheck, teste e build em cada um,
  e um commit em cada. Nunca localizar-e-substituir global entre os sites.
- **Extra novo ligado sem querer:** sem o passo 5, o `capa_lista` nasceria ligado (o padrão do código é ligado) e apareceria para o
  cliente sem preço revisto. Conferir o teste do passo 21.
- **Loaders com `routePath`:** `posts-list.tsx` e `post.tsx` já usam `routePath(request)`; não trocar por `new URL(request.url).pathname`
  (com `.data` na navegação do cliente quebra). Rodar `npm run build` antes do push.
- **SEO da home:** o `h1` não pode virar o título do anúncio (passo 26). Links para a própria matéria paga são internos (sem `rel`); todo
  link externo pago com `rel="sponsored"`.
- **Cache de 60 s** nos destaques: aceitar a demora de até 1 minuto; não tirar o cache (a home é a página mais vista).
- **Horário:** `sponsored_boosts` em UTC; comparar com `UTC_TIMESTAMP()`, nunca `NOW()`.
- **Vencimento:** `postsComExtra` usa `VISIBLE`, então matéria paga vencida nunca aparece, mesmo com boost ativo.
- **Comentários:** o portão fica no servidor (`comentar`), não só na tela. A API com o sistema "Comentários" desligado continua 404.
  Comentário em paga não paga missão (D6 do plano-anuncie).
- **Banco de teste:** os `INSERT` de boost de teste são só no banco local; na produção o teste é o pedido de R$ 1 (fatia 8).
- **Testes no Windows:** Vitest a partir de `C:\` maiúsculo.
- **AdSense:** nada muda (a paga continua sem o anúncio do meio do texto).

## Como verificar (geral)

- `npm run typecheck`, `npm run build`, `npx tsx --tsconfig tsconfig.json app/patrocinado/patrocinado.teste.ts` (nos dois sites na fatia 0).
- `npx vitest run tests/patrocinado-db.test.ts tests/destaques-pagos.test.ts tests/missoes-chamadas.test.ts` (de `C:\`).
- Navegador: critério de pronto do design (390/1100/1440, claro e escuro), e as 3 páginas sem extra iguais às capturas de antes.
- Produção: log do Coolify com a 062 aplicada; roteiro da fatia 8.

## Perguntas em aberto (nenhuma bloqueia; sem resposta, vale a recomendação)

1. **Preços e vagas da tabela "Extras"** (Destaque do dia 12,90/19,90/26,90; Card 4,90/11,90/22,90; Capa 9,90/15,90/21,90; Lateral
   7,90/12,90/19,90 com até 3). **Recomendação:** começar com estes, editáveis no painel.
2. **Comentários grátis?** **Recomendação:** sim, grátis e fechados por padrão (é escolha, não espaço vendido).
3. **Ao fechar os comentários, os já escritos somem da página?** **Recomendação:** somem da página, ficam guardados e voltam se reabrir
   (dá controle ao anunciante sem apagar nada).
4. **Opcionais:** Botão de ação (R$ 4,90) e "No Leia também". **Recomendação:** os dois sim (o botão já existe no núcleo; o "Leia também"
   é pouco invasivo). O combo fica para depois.
5. **Destaque na lateral também na Central** (`/noticias`, `/artigos`), pelo mesmo preço. **Recomendação:** sim.
