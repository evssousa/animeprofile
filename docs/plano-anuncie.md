# Plano: Anuncie e matérias patrocinadas no Anime Profile

Plano de 2026-12-14, escrito pelo `planejador` a partir do pedido do dono: "Precisamos adicionar ao animeprofile o Anunciar que
temos também no respawnou. Vez ou outra recebemos e-mails sobre pessoas, empresas e sites que querem fazer algum anúncio, postagem
ou publicação no nosso site". Executor: chat Sonnet, **uma fatia por commit**, na ordem dos passos.

Fontes (respawnou, piloto no ar com pagamento real desde 2026-11-28): `respawnou/app/patrocinado/README.md` (checklist "Instalar em
outro site", 13 passos, seguido aqui), `app/midia-kit/README.md`, `docs/patrocinado.md`, `docs/patrocinado-v2.md`,
`docs/patrocinado-decisoes.md`, `docs/anuncie-midia-kit.md`, `docs/decisoes.md` (2026-12-03: preço de lançamento).

Marcadores: **[NÚCLEO]** = copiar do respawnou sem mexer (só os caminhos de import indicados) · **[SITE]** = do animeprofile.

---

## Objetivo

1. Pôr no ar, já na 1ª fatia, uma página **`/anuncie`** com preços, regras e como pedir, para o dono responder quem manda e-mail.
2. Instalar o módulo `app/patrocinado/` do respawnou: link pessoal do cliente, aprovação no `/admin`, pagamento por Pix ou cartão
   (Mercado Pago, só depois da aprovação), publicação automática com o selo "Publicidade" e saída automática quando vence.
   Depois, o pedido pelo próprio site (`/anuncie/pedir`) e o mídia kit (`/midia-kit`, desligado por padrão).

## Contexto

**O que existe hoje no animeprofile**
- Não há `/anuncie`. O `/contato` (`app/routes/contato.tsx`) tem o canal "Parceria e imprensa" ("...patrocínios e
  publicidade"), que só abre um e-mail. O rodapé (`app/components/layout/Footer.tsx`, listas em `app/lib/nav.ts`) não tem "Anuncie".
- `docs/README.md`, "Próximos passos", item 5, já pedia "Mídia kit em uma página Anuncie"; este plano substitui esse item.
- Padrões editoriais (`app/content/paginas/legal-padroes-editoriais.md`, §1) já prometem: "Parcerias comerciais, quando existirem,
  serão sempre marcadas de forma inequívoca no início do conteúdo".
- **E-mail funciona** (`app/server/mail.server.ts`, Zoho, `SMTP_*` e `MAIL_FROM` conferidos na VPS em 2026-12-12) e há registro em
  `email_log` (`registrarEmail` de `app/server/auth/emails.server.ts`). `SESSION_SECRET` e o `tick` a cada 5 min (Coolify) existem.
- **Mercado Pago:** `/api/public/payments/webhook` e `/api/public/payments/mercado-pago` (`app/routes/api.mp-webhook.ts`, herdados do
  site antigo) só gravam o aviso em `inbox` (`saveInbox`). **Não mexer neles.** `docs/arquitetura.md` reserva
  `MERCADO_PAGO_ACCESS_TOKEN`/`MERCADO_PAGO_WEBHOOK_SECRET` para Rubis/Premium (etapa 3, ainda 💤).
- AdSense ligado (`app/lib/ads.ts`): cada página põe os próprios `<AdSlot>`; na matéria, `textoComAnuncios` põe o do meio do texto.
- Próxima migration: **060** (a última é `059_nakamas_perfil.sql`). Banco: **MariaDB 11.8** (os testes rodam em **MySQL 8.4**, sem `ADD COLUMN IF NOT EXISTS`;
  nada de `CAST(? AS JSON)`). As migrations do animeprofile **não** gravam `schema_migrations` (o runner grava).

**Diferenças do animeprofile que mudam a instalação** (por isso não dá para copiar tudo às cegas):

| Ponto | Respawnou | Animeprofile |
|---|---|---|
| Matérias | `posts.id` INT, `section`, `body` em blocos JSON, `image_url`, `author` texto, `featured` | `posts.id` **CHAR(36) ascii (UUID)**, `post_type` news/article, **`content_html`** (limpo por `sanitizePostHtml`), `featured_image` + `image_width/height`, `author_id` → `post_authors`, categorias em `post_categories`, **slug único no site todo**, sem `featured` |
| "Publicada" | `PUBLISHED` em `mysql.server.ts` | `VISIBLE` em `app/server/content/posts.server.ts` (linha 38), usado em listas, matéria, sitemap, Otaku TV, topo, comentários |
| Chaves de config | tabela `settings` | tabela **`system_config`** (`name`, `value` JSON) |
| Banco | `~/lib/db.server` | `~/server/db.server` (`db`, `query`, `exec` → `{affected, insertId}`, `json`, `iso`) |
| E-mail | `~/lib/mail.server` → `sendMail({to?, replyTo?, ...}) => boolean` (sem `to` = caixa do site) | `~/server/mail.server` → `sendMail({to, ...}) => {ok, erro}` (`to` obrigatório, sem `replyTo`) + `email_log` |
| IP, origem, segredo | `~/lib/admin/auth.server` (`clientIp`, `sameOrigin`, `adminConfig().secret`) | `~/server/http.server` (`clientIp`, `sameOrigin`) + `process.env.SESSION_SECRET` |
| Admin | `requireAdmin` de `~/lib/admin/auth.server`, `~/components/admin-ui` | `requireAdmin` de `~/server/auth/viewer.server`; kit `~/components/admin/ui` (`Cabecalho`, `Cartao`, `Selo`, `Numero`, `Botao`, `Aviso`, `Tabela`, `Abas`, `Confirmar`) e `CAMPO` de `~/components/admin/campos` |
| Imagens públicas | `storeUpload()` | `saveOwnMedia(pasta, chave24hex, webp, miniatura)` de `app/server/content/media-import.server.ts` |
| Visual | "Central de Comando": só escuro, Anton, mono, verde-limão, cantos chanfrados | Visual do antigo (Lovable): **escuro padrão + claro**, Outfit + Inter, vermelho `brand`, cartões `rounded-2xl`, botões em pílula com degradê |
| Logo | `/logo-512.png` | só **`/logo-192.png`** |

---

## Decisões deste plano (com o porquê)

| # | Assunto | Decisão | Por quê |
|---|---|---|---|
| D1 | Ordem | Fatia 1 = só a página `/anuncie` (sem banco, sem pagamento) e o link no rodapé/Contato. O resto vem em 7 fatias. | O dono responde os e-mails hoje com um link de preços e regras; o fluxo pago entra sem pressa e testado. |
| D2 | Editorias | O cliente escolhe **Notícias** ou **Artigos** (padrão: Artigos). **Nunca** quiz, nota, ranking, Top 10, temporada, figurinhas, blog da comunidade. | São as duas únicas editorias de matéria. Patrocínio não compra lugar em lista nem nota (regra do dono). |
| D3 | Categoria | Toda patrocinada entra na categoria nova **"Publicidade"** (`/categoria/publicidade`, criada na migration). Autor = nenhum (`author_id NULL`); a página mostra "Publicidade · {anunciante}". | O card e o caminho "Início / Artigos / Publicidade" já dizem o que é; a página da categoria vira a "vitrine honesta" das patrocinadas. Autor de IA ou da redação assinando texto pago seria enganoso. |
| D4 | Onde aparece | Só na lista da editoria (`/noticias`, `/artigos`), na busca, na categoria/tag, na própria página e no sitemap de matérias. **Fora** de: home, "mais lidas", "em alta", relacionadas, laterais, RSS, sitemap do Google News, Otaku TV, ficha de anime, topo ("Agora"), links internos do robô, missões e comentários. Na lista, **nunca** vira a "Matéria de capa". | Mesma regra do respawnou (destaque só como extra pago, que fica para depois). Google News não aceita conteúdo pago. **Atualização 2026-12-16: os destaques pagos agora aparecem na home e nas laterais (plano-extras-patrocinado.md).** |
| D5 | Comentários | **Fechados** na patrocinada (o bloco nem aparece; a API recusa). | Evita spam e brigas no texto do anunciante e missão de "comentar" em conteúdo pago. **Atualização 2026-12-16: o anunciante pode abrir os comentários.** |
| D6 | Missões | **Sem missão nova** e a patrocinada **não conta** para "ler matéria". | Exceção à regra das missões, registrada em `decisoes.md`: o recurso não é ação de usuário logado, e pagar AP para ler anúncio fere as regras do AdSense e a ética do conteúdo pago. |
| D7 | AdSense | A patrocinada perde o anúncio do **meio do texto**; mantém o do fim e o da lateral. As páginas novas (`/anuncie`, `/anuncie/pedir`, link do cliente, `/midia-kit`) **não** têm `<AdSlot>`. | Igual ao respawnou (D11 do v2). |
| D8 | Pacotes | **Matéria pequena** e **Matéria maior**, com os limites do respawnou (150–600 palavras, 1–2 imagens, 1 link · 300–3.000 palavras, 1–6 imagens, 3 links). Vídeo do YouTube incluído em todos. | Limites já testados com clientes reais. |
| D9 | Preços | Recomendados: pequena **R$ 19,90**, maior **R$ 39,90**; 12 meses **+ R$ 9,90**; permanente **+ R$ 19,90**; prorrogação +6m R$ 9,90 · +12m R$ 14,90 · permanente R$ 19,90. Aviso "preço de lançamento" ligado. Editáveis no painel. | Ver "Preços" abaixo. Pergunta 1. |
| D10 | Vitrine e extras | **Depois.** O código e as tabelas vêm junto (o núcleo precisa), mas a Vitrine não é vendida e os 4 extras nascem **desligados**. | Primeiro um cliente pago com o básico; a Vitrine do anime pede uma ficha diferente da de jogos (mudança de núcleo). Ver seção própria. **Atualização 2026-12-16: os extras foram implementados.** |
| D11 | Pedido pelo site | `/anuncie/pedir` **ligado** quando a fatia 6 entrar (SMTP e `SESSION_SECRET` já existem). | Tira do dono o trabalho de criar cada pedido à mão. |
| D12 | Mídia kit | Construído na fatia 7, **desligado por padrão** (`system_config.media_kit_ativo = false`), como no respawnou. | Números ainda modestos; o dono liga quando quiser. |
| D13 | Mercado Pago | **Aplicação nova** "Anime Profile" na mesma conta (Checkout Pro, **API de Orders**), webhook `https://animeprofile.com.br/api/patrocinado/mp`, evento **Order (Mercado Pago)**. Prefixo `anp-`. A aplicação antiga e as rotas `/api/public/payments/*` ficam como estão. | Uma aplicação por site (regra do módulo). Sem ela, o aviso vai para outro site e só a conferência na volta do checkout e a varredura publicam. |
| D14 | Ponte com o site | As diferenças de import ficam em **dois arquivos [SITE]**: `app/patrocinado/db.ts` (já existe no respawnou) e um novo `app/patrocinado/site.server.ts` (e-mail, IP, origem, segredo, slug, imagem pública). Os arquivos de núcleo trocam só a linha de import. | Mantém o núcleo idêntico em tudo, menos nos imports, e vira o modelo para vibecoin/criasite (anotar no README do módulo). |
| D15 | Onde fica o "Anuncie" | Rodapé (coluna "Anime Profile"), `/contato` (canal "Parceria e imprensa" + linha embaixo), `/sobre` e padrões editoriais. **Não** no menu lateral nem no topo. Linha "Anime Profile faz parte da Rede Kest" no rodapé. | Quem procura anunciar olha rodapé e contato; o menu é do leitor. |

## O que se copia × o que é do animeprofile (arquivo por arquivo)

Origem: `respawnou/app/...` → destino `animeprofile/app/...` (mesmo caminho, salvo indicação).

| Arquivo | Tipo | O que fazer no animeprofile |
|---|---|---|
| `patrocinado/tipos.ts` | NÚCLEO* | Copiar. Única mudança: `postId: number \| null` → **`postId: string \| null`** (UUID). |
| `patrocinado/config.ts` | SITE | Reescrever com os valores da seção "Configuração" abaixo. |
| `patrocinado/db.ts` | SITE | Copiar e trocar `~/lib/db.server` por `~/server/db.server`; acrescentar `export const TABELA_CONFIG = "system_config";`. |
| `patrocinado/site.server.ts` | SITE (novo) | Ponte, ver passo 9. |
| `patrocinado/blocos.ts` | SITE (novo) | Tipo `Block`, `textToBlocks` (copiado de `respawnou/app/lib/admin/body-text.ts` + `Block` de `respawnou/app/lib/types.ts`) e `blocosParaHtml`. Ver passo 10. |
| `patrocinado/precos.ts`, `checagem.ts`, `referencia.ts`, `enderecos.ts`, `extras.ts`, `vitrine.ts`, `textos.ts` | NÚCLEO | Copiar sem mexer. |
| `patrocinado/formato.ts` | NÚCLEO* | Copiar; imports `~/lib/admin/body-text` e `~/lib/types` → `./blocos`. |
| `patrocinado/precos.server.ts`, `autoatendimento.server.ts` | NÚCLEO* | Copiar; `settings` → `system_config` nas consultas (3 e 2 lugares); imports `~/lib/...` → `./site.server`. |
| `patrocinado/pedidos.server.ts` | NÚCLEO* | Copiar; import `~/lib/site` fica; `postId: n(r.post_id)` → `postId: r.post_id ? String(r.post_id) : null`. |
| `patrocinado/mercadopago.server.ts` | NÚCLEO* | Copiar; `picture_url: absoluteUrl("/logo-512.png")` → `"/logo-192.png"`. |
| `patrocinado/avisos.server.ts` | NÚCLEO* | Copiar; imports de e-mail → `./site.server`; a consulta `SELECT section, slug FROM posts` → `SELECT post_type, slug` e a URL por `postUrl(post_type, slug)` (de `~/server/content/posts.server`). |
| `patrocinado/email-modelo.ts` | SITE (só `MARCA`) | Copiar; `MARCA` nova e 2 cores trocadas (passo 11). |
| `patrocinado/arquivos.server.ts` | NÚCLEO* | Copiar; `storeUpload` → `publicarNoMedia` de `./site.server`; caminho `../../server-paths.mjs` igual. |
| `patrocinado/rascunho.server.ts` | SITE (reescrito) | Grava em `posts` do animeprofile (passo 12). |
| `patrocinado/publicar.server.ts` | NÚCLEO* | Copiar; 4 SQLs de `posts` adaptados (passo 13); `sendMail` → `./site.server`. |
| `patrocinado/prorrogacao.server.ts`, `extras.server.ts` | NÚCLEO | Copiar sem mexer (só usam colunas que a migration cria). |
| `patrocinado/modelos.ts` | SITE | Reescrever os modelos de resposta para anime (passo 31). |
| `patrocinado/ui.tsx` | NÚCLEO* | Copiar; `Button`/`inputCls` → `Botao` (`~/components/admin/ui`) e `CAMPO` (`~/components/admin/campos`). |
| `patrocinado/patrocinado.teste.ts` | NÚCLEO* | Copiar; trocar os valores de preço esperados pelos do animeprofile e acrescentar 3 casos de recusa de anime (passo 14). |
| `patrocinado/README.md` | NÚCLEO* | Copiar; acrescentar "No animeprofile: ponte em `site.server.ts` e `blocos.ts`". |
| `components/patrocinado/form-ui.tsx` | SITE | Reescrever no tema (seção Design). |
| `components/PacotesPatrocinado.tsx` | SITE | Reescrever no tema. |
| `components/patrocinado/ExtrasPedido.tsx`, `FichaVitrine.tsx`, `PublicidadeLateral.tsx`, `BotaoAnunciante.tsx` | SITE | **Não copiar agora** (extras e Vitrine depois). |
| `routes/advertise.tsx` → `routes/anuncie.tsx` | SITE | Reescrever (Tela 1). |
| `routes/patrocinado-inicio.tsx` | SITE | Lógica igual, visual novo (Tela 2). |
| `routes/patrocinado-pedido.tsx` (1.147 linhas) | SITE | Lógica igual, visual novo com a tabela de troca de classes; sem Vitrine/extras (Tela 3). |
| `routes/patrocinado-imagem.ts`, `routes/admin/patrocinado-arquivo.ts`, `routes/api.patrocinado-mp.ts` | NÚCLEO* | Copiar; trocar imports de admin/db. |
| `routes/admin/patrocinado.tsx`, `routes/admin/patrocinado-pedido.tsx` | SITE | Lógica igual (loaders/actions), visual com o kit do painel (Tela 5). |
| `routes/sponsored-terms.tsx` → `routes/conteudo-patrocinado.ts` | SITE | Só `redirect("/anuncie", 301)`. |
| `midia-kit/regras.ts`, `rede.ts`, `midia-kit.teste.ts` | NÚCLEO | Copiar (`rede.ts`: `ESTE_SITE = "animeprofile"` e `patrocinado: true` no animeprofile). |
| `midia-kit/manual.server.ts` | NÚCLEO* | Copiar; `~/lib/db.server` → `~/server/db.server`; `settings` → `system_config`. |
| `midia-kit/config.ts`, `dados.server.ts`, `ui/midia-kit.css`, `ui/MidiaKit.tsx`, `routes/midia-kit.tsx` | SITE | Textos e números de anime, visual do tema (Tela 6). |

\* NÚCLEO com troca só de import/SQL indicada. **Nunca** fazer localizar-e-substituir global entre os dois sites.

## Configuração do animeprofile (`app/patrocinado/config.ts`)

Copiar a estrutura do respawnou e trocar só estes valores:

- `PREFIXO = "anp"` · `MARCA_FATURA = "ANIMEPROFILE"` (12 letras) · `REDE = "REDE KEST"` · `SITE_NOME = "Anime Profile"`.
- `SECAO_DESTINO = "artigos"` · `EDITORIAS`:
  - `{ slug: "noticias", nome: "Notícias", dica: "Anúncio, estreia, lançamento, evento ou novidade de um produto." }`
  - `{ slug: "artigos", nome: "Artigos", dica: "Texto mais longo: apresentação, bastidores, guia, história ou opinião." }`
- **Novas [SITE]:** `export const PACOTES_A_VENDA: Pacote[] = ["pequena", "maior"];` (a Vitrine não é vendida) ·
  `export const CATEGORIA_SLUG = "publicidade";` · `export const ORIGEM_POST = "publi";` (cabe em `posts.origin VARCHAR(10)`) ·
  `export const TIPO_DO_POST: Record<string, "news" | "article"> = { noticias: "news", artigos: "article" };`
- `TAG = "Publicidade"`, `AUTOR = "Publicidade"` (ficam; não viram autor de verdade).
- `TEMA_SITE = "anime, mangá, cultura pop japonesa ou algo ligado a quem acompanha"`.
- `ROTA_TERMOS = "/anuncie#como-funciona"`, `ROTA_PEDIDO`, `ROTA_AVISO`, `ROTA_INICIO` iguais.
- `PACOTES` (centavos): `pequena: 1990` (150–600 palavras, 1–2 imagens, 1 link) · `maior: 3990` (300–3.000, 1–6, 3 links) ·
  `vitrine: 2990` (fica só porque o tipo exige; não aparece em tela nenhuma).
- `DURACOES`: `6m` 0 · `12m` 990 · `perm` 1990. `PRECO_LANCAMENTO = true`.
- `EXTRAS`, `AUTO`, `CAPA_MIN_DESTAQUE`, `PLATAFORMAS_VITRINE`, `ENCURTADORES`, prazos: **iguais ao respawnou** (extras desligados pela tabela de preços).
- `MOTIVOS_AJUSTE`: os 10 do respawnou + `{ code: "spoiler", text: "O texto tem spoiler sem aviso. Avise antes do trecho ou tire." }`.
- `MOTIVOS_RECUSA`: os do respawnou, com 3 trocas/inclusões:
  `noticias` → "Divulgação de outro site de notícias de anime." · `review` → "Pedido de nota, ranking, Top 10, quiz ou lugar em
  lista (não vendemos isso)." · **novo** `pirataria` → "Site ou app não oficial de anime ou mangá (pirataria)." · **novo**
  `publico` → "Produto impróprio para o público jovem do site (bebida alcoólica, tabaco, vape, conteúdo +18)."
- `LISTA_RECUSA`: a do respawnou **+** `"hentai", "nsfw", "porn*", "nude*", "nft*", "vape", "cigarro*", "bebida alcoolica",
  "cerveja", "vodka", "anime gratis", "animes gratis", "assistir anime online", "manga online", "mangas online", "scan", "scans",
  "torrent", "iptv", "apk mod*"`. (O resultado só vai para o dono; falso positivo custa só um clique.)

## Preços (partindo do respawnou)

| Item | Respawnou hoje (lançamento) | Animeprofile (recomendado) | Original do dono (2026-11-27) |
|---|---|---|---|
| Matéria pequena | R$ 14,90 | **R$ 19,90** | R$ 49,90 |
| Matéria maior | R$ 29,90 | **R$ 39,90** | R$ 89,90 |
| 12 meses no ar | + R$ 7,90 | **+ R$ 9,90** | + R$ 19,90 |
| Permanente | + R$ 14,90 | **+ R$ 19,90** | + R$ 39,90 |
| Prorrogar +6m / +12m / permanente | R$ 7,90 / 12,90 / 14,90 | **R$ 9,90 / 14,90 / 19,90** | — |

Por que um pouco acima do respawnou: o animeprofile tem domínio antigo, comunidade e páginas no Google, e é de onde vem a maior
parte dos e-mails; o público jovem pede revisão mais cuidadosa (mais tempo por pedido). Por que bem abaixo do original: no
respawnou, quem escreveu achou R$ 49,90 caro e não houve cliente até baixar (decisão de 2026-12-03). Tudo editável no painel
(Preços) sem deploy; o aviso "preço de lançamento" sai quando subir.

## Vitrine e extras: o que seriam aqui e por que ficam para depois

- **Vitrine de criadores** (anime/mangá): editoria só de publicidade para quem faz e quer mostrar o próprio trabalho: mangá, webtoon
  ou HQ autoral; jogo independente com pegada anime; canal, VTuber ou podcast; arte, cosplay e comissões; loja geek; evento ou
  convenção. Ficha: nome do projeto, criador, tipo, situação (lançado, em andamento, financiamento coletivo, em breve), preço
  (grátis, pago, apoio), "onde encontrar" (Webtoon, Tapas, Amazon, Catarse/Apoia.se, itch.io/Steam, YouTube/Twitch, Instagram, loja
  própria) e botão "Ver no Webtoon →". **Depois** porque a ficha do núcleo (`FichaJogo`, `vitrine.ts`) é de jogo: exige mudar o núcleo
  nos 2 sites. Fazer quando chegarem 2+ pedidos de criadores.
- **Extras** (no mesmo modelo do respawnou, quando ligar): destaque principal = 1º slide do carrossel "Destaques" da home (24/48/72 h,
  com selo); Log = 3º item da lista "Notícias" da home; lateral = bloco "Publicidade em destaque" na lateral das matérias (até 4,
  sorteio); botão de ação no fim da matéria. **Depois** do 1º pedido pago e do "ok" do dono, numa fatia própria (componentes
  [SITE] + `findBoosted` + ligar em Preços).

## Onde a matéria patrocinada aparece e onde não (o código precisa garantir)

| Lugar | Arquivo | Patrocinada? | Como |
|---|---|---|---|
| Página da matéria | `routes/post.tsx` → `getPost` | sim | `VISIBLE` (com vencimento) |
| `/noticias`, `/artigos` | `routes/posts-list.tsx` | sim, **nunca** como "Matéria de capa" | `patrocinadas: "incluir"`; `lead` = 1º item sem `patrocinador` |
| Busca | `routes/busca.tsx` | sim | `patrocinadas: "incluir"` |
| Categoria e tag | `routes/taxonomia.tsx` (tipo `categoria`/`tag`) | sim | `patrocinadas: "incluir"` (autor: não) |
| Sitemap de matérias | `feeds.server.ts` ~86 | sim | `VISIBLE` |
| Sitemap do Google News | `feeds.server.ts` ~96 | não | `AND p.sponsor_order_id IS NULL` |
| RSS | `feeds.server.ts` ~193 (`latestPosts`) | não | padrão do `where()` |
| Home (todos os blocos), laterais, relacionadas, "mais lidas", "em alta", "mais comentadas", ficha de anime | `home.tsx`, `sidebar.server.ts`, `posts.server.ts`, `anime.tsx` | não | padrão do `where()` |
| Topo ("Agora": contagem de hoje) | `topo.server.ts` ~64 | não | `AND p.sponsor_order_id IS NULL` |
| Otaku TV | `tv.server.ts` ~30 (`rebuildPostVideos`), ~70, ~92, ~111, ~162 | não | `AND sponsor_order_id IS NULL` / `AND p.sponsor_order_id IS NULL` |
| Robô (links internos e imagens reaproveitadas) | `robot/artigos/pedidos.server.ts` ~290, ~291, ~346, ~376; `robot/quizzes/pedidos-quiz.server.ts` ~125 | não | `AND sponsor_order_id IS NULL` (com o alias da consulta) |
| Comentários | `comentarios/escrita.server.ts` ~58; `post.tsx` | não | condição na consulta + não renderizar `<Comentarios>` |
| Missões | `missoes/progresso.server.ts` ~94; `post.tsx` (`useCronometroMissao`) | não | condição + 3º argumento `!post.patrocinio` |
| Card "Sobre o anime" automático | `post.tsx` | não | pular quando patrocinada |
| Vencida | todos | some sozinha | `VISIBLE` com `sponsored_until` |

---

## Design

### Direção visual

As páginas de publicidade usam a **mesma cara do resto do site** (visual do antigo: escuro padrão com claro como opção, Outfit nos
títulos, Inter no texto, vermelho da marca, cartões arredondados com sombra suave). Clima: "tabela de preços séria de um site de
anime", confiável e direta. Nada de banner chamativo, mascote, ilustração, contagem regressiva, selo "mais vendido" ou ícone
decorativo em título (regra do site: sem emoji/ícone no título). Vermelho só no que é ação ou destaque de preço; a palavra
"Publicidade" usa um rótulo **neutro invertido** (preto no claro, branco no escuro) para nunca parecer conteúdo da redação.

### Tokens (todos já existem em `app/app.css`; não criar cor nova)

| Token | Claro | Escuro | Uso aqui |
|---|---|---|---|
| `paper` | `#fcfafa` | `#0d0d0d` | fundo; fundo dos campos e das opções |
| `surface` | `#ffffff` | `#181818` | cartões |
| `sunken` | `#f3f0f0` | `#262626` | hover, faixa "tempo no ar" |
| `ink` | `#1a1314` | `#f5f5f5` | texto forte; fundo do rótulo "Publicidade" |
| `ink-soft` | `#5f5354` | `#a4a4a4` | texto de apoio |
| `line` | `#e5dede` | `rgb(46 46 46 / .6)` | bordas |
| `brand` / `gradient-brand` | `#c2352b` → `#a32b22` | `#c94a40` → `#a8362d` | botão principal, opção marcada, preço em destaque |
| `brand-soft` | `#fbedec` | `#2c1917` | fundo da opção marcada |
| `glow` | `#ff9a90` | `#ef7d73` | rótulos vermelhos no escuro (`dark:text-glow`) |
| `ok` / `ok-soft` | `#1f7a4d` / `#e8f5ee` | `#4cc98f` / `#15291f` | "Sempre", situação boa |
| `warn` / `warn-soft` | `#8a5a00` / `#fdf3dc` | `#f0b04a` / `#2e2412` | erro de campo, ajuste, "Nunca" no chip |
| `coin` / `coin-soft` | `#946200` / `#fdf3dc` | `#ffb330` / `rgb(255 179 48 / .1)` | pílula "Preço de lançamento" |

Fontes: títulos `font-display font-bold` (Outfit) com `text-balance`; texto `font-sans` (Inter) 15–17 px; preços em
`font-display font-bold tabular-nums`; rótulos pequenos = `Eyebrow` de `~/components/base` (`text-[11px] font-bold
tracking-[0.22em] uppercase text-brand dark:text-glow`). Raios: cartões `rounded-2xl`, campos e opções `rounded-xl`, botões e
pílulas `rounded-full`. Sombras: `shadow-card` nos cartões, `shadow-glow` só no botão principal. Espaços: `gap-10`/`gap-12` entre
seções, `gap-4`/`gap-5` dentro, `p-5 sm:p-6` nos cartões. Alvos de toque `min-h-11`. Foco: o anel azul padrão do site
(`#2b5bd7`) já vale; nos `label` de opção usar `has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/50`.
Contêiner: **sempre** `PAGINA` / `PAGINA_SEM_TOPO` de `~/lib/layout` (o teste `tests/layout-conteiner.test.ts` reprova `mx-auto
max-w-[1180px]`). Animações: só `transition-colors` em hover/borda, com `motion-reduce:transition-none`.

### Reuso obrigatório

`PageHeader` (`~/components/PageHeader`), `Cartao`, `Eyebrow`, `Pilula`, `BOTAO_MARCA`, `BOTAO_MARCA_QUADRADO`, `BOTAO_SECUNDARIO`,
`BotaoMarca` (com `carregando`) de `~/components/base`; `Honeypot`/`Notice` de `~/components/form` se servirem; no painel,
`Cabecalho`, `Cartao`, `Selo`, `Numero`, `Botao`, `Aviso`, `Tabela`, `Abas`, `Confirmar` de `~/components/admin/ui` e `CAMPO` de
`~/components/admin/campos`; `seo()` de `~/lib/seo`; `SITE`, `absoluteUrl` de `~/lib/site`; ícones só do `lucide-react` (já usado).

### Tabela de troca ao refazer uma tela do respawnou (fazer à mão, arquivo por arquivo)

| Respawnou | Animeprofile |
|---|---|
| `bg-ink` (fundo) | `bg-paper` |
| `bg-ink-2` (cartão) | `bg-surface` (ou o componente `Cartao`) |
| `bg-ink-3` (marcado / hover) | marcado `bg-brand-soft` · hover `bg-sunken` |
| `text-paper` | `text-ink` |
| `text-body`, `text-muted` | `text-ink-soft` |
| `border-line`, `border-line-soft` | `border-line` |
| `text-acc` | `text-brand dark:text-glow` |
| `border-acc` | `border-brand` |
| `bg-acc text-ink` (botão) | `BOTAO_MARCA` / `BOTAO_MARCA_QUADRADO` (degradê, texto branco) |
| `text-warn`, `border-warn` | iguais (o token existe com outra cor) |
| `.ch` | `rounded-2xl` · `.chs` → `rounded-xl` (botão: `rounded-full`) |
| `font-display` + `uppercase` (Anton) | `font-display font-bold`, **sem** caixa alta |
| `font-mono text-xs font-bold` com `>` | `Eyebrow` (sem `>`) |
| Textos em CAIXA ALTA ("ENVIAR PARA ANÁLISE →") | frase normal ("Enviar para análise") |
| `mx-auto max-w-[1180px] px-4 ... sm:px-6` | `PAGINA` |

Atenção: no respawnou `ink` é **fundo**; no animeprofile `ink` é **texto**. Por isso a troca é manual.

### Componente `PacotesPatrocinado` (`app/components/PacotesPatrocinado.tsx`) [SITE]

Props: `precos: TabelaPrecos`, `variante?: "tela" | "kit"`. Mostra só `PACOTES_A_VENDA`.
- `div.grid.gap-4.sm:grid-cols-2`; cada pacote num `Cartao` com `className="flex flex-col gap-4"`.
  - `Eyebrow` com o nome ("Matéria pequena").
  - Preço: `p.font-display.font-bold.leading-none.tabular-nums` com `span.mr-1.align-top.text-xl.text-ink-soft` "R$",
    `span.text-[3.5rem]` (kit: `text-[2.75rem]`) "19" e `span.text-2xl` ",90". Sempre por `formatarReais` (separar inteiro e centavos).
  - `p.text-sm.text-ink-soft` "6 meses no ar incluídos".
  - `ul.flex.flex-col.gap-1.5.text-sm.font-semibold`: cada item com uma bolinha `span.size-1.5.rounded-full.bg-brand` (`aria-hidden`):
    "150 a 600 palavras", "1 a 2 imagens" ("1 imagem" quando o máximo for 1), "1 link" / "Até 3 links", "Vídeo do YouTube (opcional)".
  - Sem hover (não é link), sem "mais vendido".
- Abaixo, `div.flex.flex-wrap.gap-x-4.gap-y-1.rounded-xl.border.border-line.bg-sunken.px-4.py-3.text-sm.text-ink-soft`:
  "Tempo no ar:" + "6 meses · incluído", "12 meses · + R$ 9,90", "Permanente · + R$ 19,90" (valores `font-bold text-ink`).

### Componentes de formulário (`app/components/patrocinado/form-ui.tsx`) [SITE]

- `CAMPO_PUB` = `"min-h-11 w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[0.95rem] text-ink placeholder:text-ink-soft/70 transition-colors focus:border-brand focus:outline-none aria-[invalid=true]:border-warn motion-reduce:transition-none"`.
- `Rotulo` (`label`/`span`): `text-sm font-semibold text-ink`; dica embaixo `text-xs text-ink-soft`; erro `text-xs font-semibold text-warn` com `id` para `aria-describedby`.
- `Opcao` (rádio ou caixa em cartão): `label` = `"relative flex cursor-pointer flex-col gap-1 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-brand/50 has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/50 motion-reduce:transition-none"`; `input` `sr-only`; marcador no canto superior direito: `span.absolute.top-3.right-3.grid.size-5.place-items-center.rounded-full.border-2.border-line` que, marcado (`peer-checked` ou `group-has-[:checked]`), vira `border-brand bg-brand` com um ponto branco `size-2 rounded-full bg-white`.
- `Faixa` (situação): `div.rounded-2xl.border.border-line.border-l-4.bg-surface.px-5.py-4.shadow-card` com `border-l-ok` (bom) ou `border-l-warn` (ajuste, recusa, expirado); título `p.text-[11px].font-bold.tracking-[0.18em].uppercase` (`text-ok` ou `text-warn`) + frase `p.mt-1.text-[0.95rem].text-ink`; lista de motivos com "•".
- `Grupo` (`fieldset`): `Cartao` com `legend` = `Eyebrow` "01 · Quem anuncia" (numeração calculada, sem buracos).
- Caixa de erros do topo: `div[role=alert][tabIndex=-1].rounded-2xl.border.border-warn/40.bg-warn-soft.p-4` com título `font-bold text-warn` "Confira os campos" e lista de links âncora; recebe o foco quando o servidor devolve erros.

### Tela 1 — `/anuncie` (`app/routes/anuncie.tsx`, fatia 1; indexável)

Hierarquia: **1º** título e os dois preços · **2º** botão "Pedir uma matéria" · **3º** "Como funciona" (lateral no PC) e
"Sempre / Nunca" · **por último** o aviso dos banners e os termos.

1. `PageHeader label="Publicidade" title="Anuncie no" destaque="Anime Profile" intro="Matéria patrocinada com preço fechado para
   falar com quem acompanha anime e mangá em português. Sempre marcada como publicidade e revisada pela redação antes de ir ao ar."`
2. `div` com `${PAGINA_SEM_TOPO} grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12`:
   - **Coluna principal** `div.flex.min-w-0.flex-col.gap-12`:
     - `section#patrocinado` (`aria-labelledby`): `Eyebrow` "Formato 01 · Preço fechado"; `h2` `font-display text-2xl md:text-3xl
       font-bold` "Matéria patrocinada"; `p.max-w-[62ch].text-[1.05rem].leading-relaxed.text-ink-soft` "Você envia o texto, as
       imagens e os links; a redação revisa e, se aprovar, você paga e a matéria entra no ar marcada como publicidade, em Notícias
       ou Artigos."; se `PRECO_LANCAMENTO`: `Pilula tom="coin"` "Preço de lançamento"; `div#pacotes` com `<PacotesPatrocinado>`;
       linha de chips: `span.text-xs.font-bold.uppercase.tracking-wider.text-ink-soft` "Editorias" + chips
       `rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-bold` "Notícias", "Artigos" + chip
       `rounded-full border border-warn/40 bg-warn-soft px-3 py-1.5 text-xs font-bold text-warn` "Quiz, notas e rankings: nunca";
       ações `flex flex-col gap-3 sm:flex-row sm:items-center`: botão `${BOTAO_MARCA} min-h-12 w-full text-base sm:w-auto`
       "Pedir uma matéria" (fatia 1: `<a href={mailto}>`; a partir da fatia 6, `<Link to="/anuncie/pedir">` quando o pedido pelo
       site estiver aberto, senão o `mailto`) + link `inline-flex min-h-11 items-center text-sm font-semibold text-link underline
       underline-offset-4` "Como funciona" (`#como-funciona`).
     - `section#midia-kit` **só com o kit ligado** (fatia 7): `Cartao` em `grid gap-5 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-center`:
       `Eyebrow` "Mídia kit · DEZ/2026", `h2` `font-display text-xl md:text-2xl font-bold` "Números, público e preços numa página",
       texto; à direita `BOTAO_MARCA_QUADRADO` "Ver mídia kit" (`/midia-kit`) e `BOTAO_SECUNDARIO` "Baixar PDF" com ícone `Download`
       16 px (`<a href="/midia-kit?pdf=1">`).
     - `section#regras-resumo` `grid gap-4 sm:grid-cols-2`: `Cartao` "Sempre" (`h3` `font-display text-lg font-bold text-ok`;
       itens `text-[0.95rem]` com "✓" `text-ok`): selo "Publicidade" no topo, nos cards e no fim do texto, com o nome de quem pagou ·
       links pagos marcados como patrocinados para o Google · revisão da redação antes de publicar · sai do site e do Google quando
       vence. `Cartao` "Nunca" (`text-brand dark:text-glow`, "✕"): nota, ranking, Top 10, quiz ou lugar em lista · entrar na home, nas
       "mais lidas", no RSS ou nas redes do site · apostas, cripto/NFT, remédios, conteúdo +18, bebida, vape ou tabaco · pirataria de
       anime ou mangá.
     - `aside#banners`: `div.rounded-2xl.border.border-dashed.border-line.p-5` com `Eyebrow` "Banners · Google AdSense" e
       `p.text-[0.95rem].text-ink-soft`: "Os banners do site são do Google AdSense: o Google escolhe e vende esses anúncios. Não
       vendemos espaço de banner direto nem mudamos onde eles aparecem."
     - **Termos** `article.prose-ap.max-w-[72ch]` com `h2` e estes `id` (texto do `advertise.tsx` do respawnou, adaptado: editorias
       Notícias/Artigos, nunca quiz/nota/ranking, sem extras, pirataria e público jovem na recusa, link para `/legal/padroes-editoriais`):
       `como-funciona` · `regras` ("Como a matéria aparece") · `nao-aceitamos` · `independencia` · `pagamento` (com `FRASE_FATURA`) ·
       `tempo-no-ar` · `reembolso` · `relatorio` · `contato`. Na fatia 1, "Como funciona" diz "Escreva para contato@... com o assunto
       Publicidade; respondemos com um link pessoal"; na fatia 6 passa a citar também "Pedir uma matéria" (`/anuncie/pedir`).
   - **Lateral** `aside.hidden.lg:block` com `Cartao` `sticky top-24 flex flex-col gap-4`: `Eyebrow` "Como funciona"; `ol` de 4
     passos (número em `span.grid.size-8.place-items-center.rounded-full.bg-brand-soft.font-bold.text-brand.dark:text-glow` + texto
     `text-sm`): "Você pede o link pessoal" · "Monta a matéria: texto, imagens, pacote e data" · "A redação revisa em até 2 dias úteis"
     · "Aprovada, você paga por Pix ou cartão e ela entra no ar"; divisória `border-t border-dashed border-line`; `p.text-xs.font-bold.uppercase.tracking-wider.text-ink-soft`
     "A partir de" + `p.font-display.text-4xl.font-bold.tabular-nums` `aPartirDe(precos)`; `p.text-sm.text-ink-soft` "Você só paga
     depois da aprovação. Se não aprovarmos, nada é cobrado."; o mesmo botão principal `w-full`. (No celular a lateral some: o botão
     e "Como funciona" já estão na coluna.)

Estados: preços do painel indisponíveis → `carregarPrecos` cai no `config.ts` (a tela não muda). Sem banco → idem.
SEO: título "Anuncie: matéria patrocinada, preços e regras"; descrição "Anuncie no Anime Profile: matéria patrocinada a partir de
R$ 19,90 (preço de lançamento), sempre marcada como publicidade. Preços, regras e como pedir." (valor vindo de `aPartirDe`);
`path: "/anuncie"`; entra no `sitemap-static` (`feeds.server.ts`, perto de `/contato`).

**Critério de pronto (Tela 1):** em 390 px, sem rolagem lateral, os 2 pacotes empilham, o preço "R$ 19,90" cabe numa linha, o botão
ocupa a largura toda com 48 px de altura e a lateral não aparece; em 1100 e 1440 px os pacotes ficam lado a lado e a lateral fica
parada ao rolar; claro e escuro legíveis (o chip "nunca" e o rótulo "Preço de lançamento" com contraste); `/anuncie#pagamento`
rola até "Pagamento"; nenhum `<ins class="adsbygoogle">` no HTML.

### Tela 2 — `/anuncie/pedir` (`app/routes/patrocinado-inicio.tsx`, fatia 6; `noindex, follow`)

Hierarquia: **1º** título e a promessa "o link chega no seu e-mail" · **2º** o formulário curto e o botão · **3º** "Como funciona"
e "só paga depois da aprovação" · **último** o caminho por e-mail.

1. `PageHeader label="Publicidade · Pedir uma matéria" title="Divulgue no" destaque="Anime Profile" intro="Informe seu nome e
   e-mail. Mandamos na hora um link pessoal para você montar a matéria, escolher o pacote e ver o preço. Você só paga depois da aprovação."`
2. `div` `${PAGINA_SEM_TOPO} grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10`:
   - Esquerda: `Form method="post"` dentro de um `Cartao` `relative flex flex-col gap-5`:
     - "Seu nome" (`name="nome"`, `autoComplete="name"`, 2–60), "Seu e-mail" (`type="email"`, até 190) + dica "O link pessoal chega
       neste e-mail. Abrir o link confirma que o e-mail é seu."
     - "O que você quer divulgar?" `role="radiogroup"` com 4 `Opcao` em `grid gap-2 sm:grid-cols-2` (os **valores** do núcleo não
       mudam): `jogo` "Jogo ou app" / "Jogo com pegada anime, app ou ferramenta." · `loja` "Loja, produto ou serviço" / "Produtos
       geek, mangás, figures, cursos, serviços." · `evento` "Evento ou convenção" / "Convenções, encontros, campeonatos, lives
       especiais." · `outro` "Obra, canal ou outro" / "Mangá ou webtoon autoral, canal, VTuber, arte. Conte no link." Nenhuma marcada
       por padrão; obrigatório.
     - "Link (opcional)" `type="url"` "https://..." dica "Página do projeto, loja ou rede social."
     - Isca (campo `empresa`) escondida como no respawnou (ou `Honeypot` de `~/components/form`, se tiver o mesmo nome de campo que o
       `autoatendimento.server.ts` espera; senão manter o do respawnou) e o `input hidden name="t"` com o carimbo.
     - Caixa obrigatória: "Li o que [não aceitamos](/anuncie#nao-aceitamos) (apostas, cripto, +18, pirataria...)."
     - `BotaoMarca quadrado carregando={enviando} className="min-h-14 w-full text-base"` "Receber meu link".
   - Direita (`aside` `self-start lg:sticky lg:top-24`): `Cartao` "Como funciona" igual ao da Tela 1, com "A partir de" e o link
     "Ver pacotes e regras" (`/anuncie#patrocinado`). No celular vem **depois** do formulário (aqui não some).
3. `p.text-sm.text-ink-soft` "Prefere por e-mail? Escreva para contato@animeprofile.com.br com o assunto “Publicidade”."

Estados: **enviado** → o cartão vira `Faixa` boa grande: título "Confira seu e-mail", `h2` `font-display text-2xl font-bold` "O link
está a caminho", texto "Se o endereço **{email}** estiver certo, o link chega em até 5 minutos. Procure também em Spam e Promoções.
O link vale 7 dias; se não abrir em 48 horas, ele é cancelado." e "Não chegou? Escreva para contato@..."; foco no título.
**Limite** → `Faixa` aviso "Muitos pedidos" (formulário desabilitado). **Desligado ou sem SMTP** → `Faixa` aviso "Pedidos por e-mail"
+ `BOTAO_MARCA` "Escrever para contato@" (`mailto`). **Isca preenchida** → mesmo "O link está a caminho", sem criar nada.
`Cache-Control: private, no-store` no loader e na action. Visitas e GA contam (é página do funil).

**Critério de pronto (Tela 2):** 390 px sem rolagem lateral, 4 opções empilhadas, botão de 56 px; Tab percorre os campos com anel
visível e pula a isca; enviar com a isca preenchida mostra "O link está a caminho" e não cria pedido.

### Tela 3 — Link do cliente `/pedido-patrocinado/:token` (`app/routes/patrocinado-pedido.tsx`, fatia 4)

Mesma lógica do respawnou (loader, action, estados, régua, resumo, perguntas). Mudanças:
- Visual pela tabela de troca e pelos componentes de `form-ui.tsx`. Topo: `PageHeader label="Pedido de publicidade · #12"
  title="Sua matéria no" destaque="Anime Profile" intro="Envie o texto, as imagens e os links. A gente revisa e, se aprovar, você paga
  e a matéria entra no ar marcada como publicidade."` + `p.mt-3.text-xs.font-bold.uppercase.tracking-wider.text-ink-soft` "Link
  pessoal · válido até 21/12 às 14:00 · não compartilhe".
- **Régua de etapas** `ol.grid.grid-cols-4.gap-2`: item `rounded-full px-2 py-2 text-center text-[11px] font-bold uppercase
  tracking-wider`; feito `bg-gradient-brand text-white` com "✓ "; atual `border-2 border-brand text-brand dark:text-glow`
  (`aria-current="step"`); futuro `border border-line text-ink-soft`. Textos: "1 Envio", "2 Análise", "3 Pagamento", "4 No ar"
  (em ajuste: "1 Ajuste").
- Corpo `grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]`; resumo à direita `lg:sticky lg:top-24 self-start` (`Cartao`):
  `Eyebrow` "Resumo"; `dl` Pacote/Tempo no ar/Editoria/Publicação (`text-sm`, `dt` `text-ink-soft`, `dd` `font-semibold`);
  divisória tracejada; "Total" + `p.font-display.text-5xl.font-bold.tabular-nums`; texto "Você só paga depois da aprovação. Pix
  ou cartão, pelo Mercado Pago."; `BotaoMarca quadrado className="min-h-14 w-full text-base"` "Enviar para análise" (desabilitado
  com palavras fora da faixa; "Enviando…" enquanto envia).
- Grupos: 01 Quem anuncia · 02 O pacote (só `PACOTES_A_VENDA`, 2 `Opcao` lado a lado com nome, preço `font-display text-3xl`, limites
  em `ul.text-xs`) + tempo no ar (3 `Opcao` menores, `grid-cols-3`) + editoria (2 `Opcao`: Notícias, Artigos) · 03 Imagens · 04 A
  matéria (contador de palavras à direita do rótulo: `text-ok` dentro da faixa, `text-warn` fora) · 05 Links e vídeo · 06 Quando
  publicar. **Sem** "O jogo" (Vitrine) e **sem** "Extras" (`ExtrasPedido` só entra quando houver extra ligado; hoje nenhum).
- Área de envio de imagens: `label.flex.min-h-36.flex-col.items-center.justify-center.gap-2.rounded-2xl.border-2.border-dashed.border-line.bg-paper.p-6.text-center.transition-colors.hover:border-brand/60`
  com ícone `ImagePlus` 24 px `text-ink-soft`, "Escolher imagens" `font-semibold` e "JPG, PNG ou WebP · até 5 MB cada · a 1ª vira
  a capa" `text-xs text-ink-soft`; prévias `grid grid-cols-2 sm:grid-cols-4 gap-3`, cada uma `rounded-xl aspect-video object-cover`
  com `Pilula` "Capa" na primeira.
- Estados (aprovado/pago/no ar/encerrado/recusado/expirado/cancelado): `Faixa` + `Cartao`. Aprovado: `Cartao` com `border-brand`,
  `Eyebrow` "Aprovado", valor `font-display text-6xl font-bold tabular-nums`, `<a>` `${BOTAO_MARCA_QUADRADO} min-h-14 w-full text-base`
  "Pagar com Pix ou cartão" (`mp_init_point`, mesma aba), "Pagamento seguro pelo Mercado Pago. O cartão não passa pelo nosso site.",
  prazo e `FRASE_FATURA` ("ANIMEPROFILE ou REDE KEST").
- Perguntas frequentes: `details` em `div.divide-y.divide-line.rounded-2xl.border.border-line.bg-surface`, `summary`
  `flex min-h-12 cursor-pointer items-center justify-between px-5 py-3 font-semibold` com `ChevronDown` que gira
  (`group-open:rotate-180`, `motion-reduce:transition-none`); textos do respawnou trocando "Artigos" por "Notícias ou Artigos" e
  "Reviews" por "quiz, notas e rankings".
- Action: recusar `pacote` fora de `PACOTES_A_VENDA` (volta para "pequena" com erro) e ignorar `extra*`. Nunca parsear `request.url`
  para o caminho; usar `params.token`.

**Critério de pronto (Tela 3):** 390 px sem rolagem lateral, régua numa linha, pacotes empilhados e resumo depois do formulário;
1440 px com resumo parado ao rolar; enviar a pequena com 601 palavras mostra erro no campo e na caixa do topo (que recebe o foco);
cada estado aparece (forçar `status` no banco); `curl -sI` mostra `X-Robots-Tag: noindex, nofollow` e `Cache-Control: private, no-store`.

### Tela 4 — A matéria patrocinada (`app/routes/post.tsx`, fatia 3)

- **Selo** (1ª coisa dentro do `CONTEINER` do cabeçalho, antes do `nav` "Você está em"):
  `div.mb-4.flex.flex-wrap.items-center.gap-x-3.gap-y-2.rounded-xl.border.border-line.bg-surface/85.px-4.py-3.text-sm.backdrop-blur`
  com `span.rounded-full.bg-ink.px-2.5.py-1.text-[10px].font-bold.tracking-[0.18em].text-paper.uppercase` "Publicidade" +
  `span.text-ink` "Conteúdo pago por **{anunciante}**" + `Link` `ml-auto inline-flex min-h-11 items-center font-semibold text-link
  hover:underline` "Como funciona" (`/anuncie#como-funciona`).
- **Autor:** no lugar do link do autor, `span.font-semibold.text-ink` "Publicidade · {anunciante}"; o cartão "Escrito por" some.
- **Fim do texto:** o último parágrafo vem do rascunho ("Este conteúdo é publicidade de X. Saiba como funciona."); depois dele
  nada de card "Sobre o anime", tags normais, **sem** `<Comentarios>`.
- **Links:** todo `<a>` externo do corpo ganha `rel="sponsored noopener noreferrer"` (função `marcarLinksPatrocinados(html)` no
  loader, só quando patrocinada).
- **AdSense:** sem `AdSlot inArticle` (o corpo vai inteiro: `[{ html }]` em vez de `textoComAnuncios`); fim e lateral continuam.
- **JSON-LD:** `"@type": "Article"` (nunca `NewsArticle`) e `author: { "@type": "Organization", name: anunciante }`.
- **Cards** (`PostCard`, `PostHorizontal`, `PostRow` em `app/components/posts.tsx`): quando `post.patrocinador`, o rótulo da
  categoria vira a pílula invertida `rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold tracking-wider text-paper uppercase`
  "Publicidade".

**Critério de pronto (Tela 4):** na prévia de um rascunho patrocinado e numa publicada, em 390 e 1440 px, claro e escuro: o selo é a
1ª coisa legível do cabeçalho; não há bloco de comentários nem "Escrito por"; no HTML todo link externo do corpo tem
`rel="sponsored noopener noreferrer"`; não há AdSense no meio do texto; em `/artigos` o card mostra "Publicidade" e ela não é a
"Matéria de capa".

### Tela 5 — Painel `/admin/patrocinado` e `/admin/patrocinado/:id` (fatia 5)

Item novo na barra: grupo **Economia**, depois de "Receita": `{ label: "Publicidade", href: "/admin/patrocinado", icon: Megaphone,
desc: "Matérias patrocinadas: pedidos, aprovação, pagamento, preços e mídia kit.", papeis: ADMIN, pronto: true }`.

`/admin/patrocinado` (de cima para baixo, `flex flex-col gap-6`):
1. `Cabecalho titulo="Publicidade" desc="Pedidos de matéria patrocinada: o cliente envia pelo link, você aprova, ele paga e a
   matéria entra e sai do ar sozinha."` com ações `Botao href="/anuncie"` "Ver a página" e (com o kit ligado) "Mídia kit".
2. Números `grid grid-cols-2 gap-3 lg:grid-cols-4`: `Numero escuro` "Para analisar" (em análise) · "Esperando pagamento" · "No ar"
   · "Recebido no mês" (`formatarReais`, de `sponsored_payments` pagos no mês de Brasília).
3. `Cartao titulo="Novo pedido"`: e-mail, nome (opcional), observação interna, `Botao variante="primario"` "Criar e mandar o link";
   depois de criar, `Aviso tom="ok"` com o link e o botão Copiar (`ui.tsx`).
4. Lista: `Abas` (Para analisar · Em andamento · No ar · Encerrados · Todos, com contagem) + `Tabela` (colunas: #, Anunciante /
   e-mail, Pacote, Situação, Atualizado) com `Selo` por situação: `em_analise` aviso · `ajuste` info · `aguardando_pagamento` info ·
   `pago`/`no_ar` ok · `recusado`/`cancelado`/`expirado`/`encerrado` neutro; pedido do site com `Selo` neutro "Site" antes do nome.
   Vazio: `Vazio titulo="Nenhum pedido aqui"`. Linha inteira é link para `/admin/patrocinado/:id`.
5. `Cartao titulo="Pedidos pelo site"` (fatia 6): caixa "Aceitar pedidos pelo site (/anuncie/pedir)" + Salvar; 3 números pequenos
   (pedidos hoje, abertos hoje, barrados hoje).
6. `Cartao titulo="Preços"`: os campos do respawnou (pacotes **só os de `PACOTES_A_VENDA`**, tempo no ar, prorrogação); a seção
   "Extras" aparece recolhida em `details` "Extras (desligados)" com as caixas "Oferecer".
7. `Cartao titulo="Modelos de resposta (e-mails que chegam)"`: os modelos de `modelos.ts` com "Copiar".
8. `Cartao titulo="Mídia kit"` (fatia 7): interruptor "Mídia kit no ar" (desligado) + números manuais (Instagram, páginas no Google).

`/admin/patrocinado/:id`: grade `grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]`; esquerda: "Conteúdo enviado" (título, texto em
`prose-ap`, anunciante, pacote, editoria, data), "Imagens" (miniaturas da rota privada), "Links", "Histórico" (linha do tempo dos
eventos, `text-sm`, hora de Brasília); direita: "Situação" (`Selo` grande + prazos), "Checagem" (itens `bloqueio` em `Aviso tom="erro"`,
`alerta` em `Aviso tom="aviso"`, `ok` em `Aviso tom="ok"`), "Decisão" (Aprovar com "Valor combinado" opcional, Pedir ajuste e
Recusar com os motivos em caixas e nota livre; `Confirmar` antes de recusar), "Pagamento" ("Conferir pagamento agora"), "Publicação"
(link da matéria, vencimento, "Tirar do ar agora" e "Antecipar o fim" com `Confirmar tom="perigo"`), "Rascunho" (link
`/admin/posts/<uuid>` para editar e `/admin/posts/<uuid>/previa`).

**Critério de pronto (Tela 5):** 390 px: números em 2 colunas, tabela rola na horizontal dentro do cartão (como as outras telas do
painel), ações ao alcance; 1440 px: duas colunas no detalhe; `tests/admin-nav.test.ts` passa com o item novo.

### Tela 6 — `/midia-kit` (fatia 7; `noindex, follow`; desligado por padrão)

Estrutura e regras do respawnou (`docs/anuncie-midia-kit.md`, Parte C), com o visual do tema: página `PAGINA` com um
`article.mk-sheet.mx-auto.max-w-[1000px]` (`rounded-2xl border border-line bg-surface shadow-card overflow-hidden`); capa
`header.mk-cover` em `bg-night text-night-ink` com o `Logo` do site, `Eyebrow` "Mídia kit · DEZ/2026" e `h1` `font-display
text-[40px] sm:text-[72px] font-bold leading-[0.95]` "Fale com quem **vive anime** em português" (destaque em `text-gradient-brand`)
e um fio de 4 px `bg-gradient-brand` na base; seções numeradas com `span.font-display.text-brand.dark:text-glow` "01" + `h2`; tiles de
números em `dl.grid.grid-cols-2.sm:grid-cols-4` com bordas `border-line` e o 1º número em `text-brand dark:text-glow`; regras
Sempre/Nunca como na Tela 1; Rede Kest com 4 cartões (o atual `border-brand bg-brand-soft` + "Este site"); contato em bloco
`bg-gradient-brand text-white rounded-2xl p-6`. Impressão A4 (`midia-kit.css`): papel `#ffffff`, texto `#1a1314`, apoio `#5f5354`,
bordas `#e5dede`, destaque de texto `#a32b22` (≈ 7:1 no branco), faixas cheias `#c2352b` com texto `#ffffff` e
`print-color-adjust: exact`; capa impressa em branco com o fio vermelho.
Números: os do respawnou, trocando "Jogos no Arcade" por **"Animes no catálogo"** (`COUNT(*)` da tabela de animes, "Hoje · base do
site") e as matérias por `post_type` (sem patrocinadas). Textos do `config.ts` do kit: `lead` "O Anime Profile é um site brasileiro de
anime e mangá: notícias todo dia, temporada, calendário, Otaku TV, quiz e uma comunidade com figurinhas e quarto otaku. Publicidade
aqui é sempre marcada e nunca muda a cobertura." · `publico.intro` "Quem lê o Anime Profile acompanha anime e mangá e quer saber, em
português, o que estreia, onde assistir legalmente e o que vale a pena." · `procura`: "o que estreia na temporada e onde assistir" ·
"notícias de anime e mangá traduzidas e com fonte" · "guias de ordem para maratonar e listas" · "quiz, figurinhas e comunidade".
Desligado: `/midia-kit` → 302 para `/anuncie` (admin logado vê com aviso, sem cache público).

---

## Banco: migration `db/migrations/060_patrocinado.sql` (fatia 2)

```sql
-- 060: Anuncie e matérias patrocinadas (docs/plano-anuncie.md). Junta a 018+019+020+022 do respawnou, adaptadas:
-- posts.id é CHAR(36) ascii (UUID); chaves em system_config; categoria "Publicidade".
SET NAMES utf8mb4;

ALTER TABLE posts
  ADD COLUMN sponsor_order_id INT UNSIGNED NULL AFTER origin,
  ADD COLUMN sponsor_name     VARCHAR(120) NULL AFTER sponsor_order_id,   -- "Publicidade · <nome>"
  ADD COLUMN sponsored_until  DATETIME     NULL AFTER sponsor_name,       -- UTC; NULL = permanente
  ADD COLUMN sponsor_meta     JSON         NULL AFTER sponsored_until,    -- botão de ação / ficha (extras, depois)
  ADD KEY ix_posts_sponsor (sponsor_order_id);

CREATE TABLE IF NOT EXISTS sponsored_orders (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  token              CHAR(43)     NOT NULL,
  origin             ENUM('painel','site') NOT NULL DEFAULT 'painel',
  status             ENUM('aguardando_envio','em_analise','ajuste','aguardando_pagamento','pago','no_ar',
                          'encerrado','recusado','expirado','cancelado') NOT NULL DEFAULT 'aguardando_envio',
  contact_name       VARCHAR(120) NULL,
  contact_email      VARCHAR(190) NOT NULL,
  email_confirmed_at DATETIME     NULL,
  ip_hash            CHAR(64)     NULL,
  `lead`             JSON         NULL,
  admin_note         VARCHAR(1000) NULL,
  advertiser         VARCHAR(120) NULL,
  package            ENUM('pequena','maior','vitrine') NULL,
  duration           ENUM('6m','12m','perm') NULL,
  section            VARCHAR(20)  NULL,                  -- noticias | artigos
  publish_at         DATETIME     NULL,
  title              VARCHAR(200) NULL,
  body_text          MEDIUMTEXT   NULL,
  links              JSON         NULL,
  game               JSON         NULL,
  video_url          VARCHAR(300) NULL,
  extras             JSON         NULL,
  images             JSON         NULL,
  rights_ok          TINYINT(1)   NOT NULL DEFAULT 0,
  terms_at           DATETIME     NULL,
  submissions        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  submitted_at       DATETIME     NULL,
  check_result       JSON         NULL,
  decision_reasons   JSON         NULL,
  decision_note      VARCHAR(1000) NULL,
  decided_at         DATETIME     NULL,
  price_cents        INT UNSIGNED NULL,
  mp_preference_id   VARCHAR(80)  NULL,
  mp_init_point      VARCHAR(600) NULL,
  mp_pref_expires_at DATETIME     NULL,
  mp_payment_id      VARCHAR(40)  NULL,
  mp_status          VARCHAR(30)  NULL,
  paid_cents         INT UNSIGNED NULL,
  fee_cents          INT UNSIGNED NULL,
  paid_at            DATETIME     NULL,
  post_id            CHAR(36) CHARACTER SET ascii NULL,  -- mesmo tipo de posts.id
  live_until         DATETIME     NULL,
  reminded_at        DATETIME     NULL,
  link_expires_at    DATETIME     NOT NULL,
  closed_at          DATETIME     NULL,
  created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sponsored_token (token),
  UNIQUE KEY uq_sponsored_payment (mp_payment_id),
  KEY ix_sponsored_status (status, updated_at),
  KEY ix_sponsored_origin (origin, created_at),
  KEY ix_sponsored_email (contact_email, created_at),
  KEY ix_sponsored_ip (ip_hash, created_at),
  CONSTRAINT fk_sponsored_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sponsored_events (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id   INT UNSIGNED NULL,
  kind       VARCHAR(40)  NOT NULL,
  detail     JSON         NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_sponsored_events_order (order_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sponsored_payments (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id     INT UNSIGNED NOT NULL,
  kind         ENUM('inicial','prorrogacao','extra') NOT NULL,
  opcao        VARCHAR(10)  NULL,
  itens        JSON         NULL,
  price_cents  INT UNSIGNED NOT NULL,
  mp_order_id  VARCHAR(64)  NULL,
  checkout_url VARCHAR(600) NULL,
  expires_at   DATETIME     NULL,
  status       ENUM('pendente','pago','cancelado') NOT NULL DEFAULT 'pendente',
  paid_cents   INT UNSIGNED NULL,
  paid_at      DATETIME     NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sponsored_payments_mp (mp_order_id),
  KEY ix_sponsored_payments_order (order_id),
  KEY ix_sponsored_payments_paid (status, paid_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sponsored_boosts (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  payment_id  INT UNSIGNED NULL,
  kind        VARCHAR(20)  NOT NULL,
  opcao       VARCHAR(10)  NOT NULL,
  price_cents INT UNSIGNED NOT NULL,
  starts_at   DATETIME     NOT NULL,
  ends_at     DATETIME     NULL,
  status      ENUM('agendado','cancelado') NOT NULL DEFAULT 'agendado',
  data        JSON         NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_boost_janela (kind, status, starts_at, ends_at),
  KEY ix_boost_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Categoria das patrocinadas (/categoria/publicidade). UUID fixo para o código achar pelo slug.
INSERT IGNORE INTO categories (id, name, slug, kind, description)
VALUES ('5e0a1d2c-7b3f-4c60-9a1e-0d6f2b8c4e60', 'Publicidade', 'publicidade', 'publi',
        'Conteúdo pago por parceiros, sempre marcado como publicidade e revisado pela redação.');

-- Preços recomendados (docs/plano-anuncie.md, D9) e extras desligados; pedido pelo site ligado; mídia kit desligado.
INSERT IGNORE INTO system_config (name, value) VALUES
  ('sponsored_prices', '{"pacotes":{"pequena":1990,"maior":3990,"vitrine":2990},"duracoes":{"6m":0,"12m":990,"perm":1990},"prorrogacao":{"6m":990,"12m":1490,"perm":1990},"extrasAtivos":{"home_principal":false,"home_log":false,"lateral":false,"botao":false}}'),
  ('sponsored_selfservice', 'true'),
  ('media_kit_ativo', 'false');
```

Antes de gravar a migration, conferir no código do respawnou os **nomes exatos** das chaves usadas por `autoatendimento.server.ts`
(`CHAVE_LIGA`) e por `midia-kit/manual.server.ts` (chave do interruptor do kit) e usar os mesmos nomes aqui. Atualizar
`docs/banco-de-dados.md` (tabelas novas e colunas de `posts`).

---

## Passos

Regras de toda fatia: `npm run typecheck` limpo · testes de `C:\` com C maiúsculo (`npm test`) · `npm run build` antes do push ·
commit + push no fim da fatia · atualizar este plano (marcar ✅) e o `docs/README.md` (status, Próximos passos, Pendências suas).
Loaders: caminho por `routePath(request)` e parâmetros por `params` (nunca `request.url` cru: na navegação vem com `.data`).

### Fatia 1 — `/anuncie` no ar (sem banco novo; responde quem manda e-mail) ✅ 2026-12-14

Feita. A tabela de prorrogação em `precos.ts` é fixa no código: ajustada lá (marcada `[SITE]`).

1. Criar `app/patrocinado/` só com `tipos.ts` (com `postId: string | null`), `config.ts` (seção Configuração), `precos.ts`, `db.ts`
   e `precos.server.ts` (`settings` → `system_config`). Copiar `app/midia-kit/regras.ts` (puro) para ter `mailtoKit`.
   Verificar: `npm run typecheck`.
2. Criar `app/components/PacotesPatrocinado.tsx` (Design).
3. Criar `app/routes/anuncie.tsx` (Tela 1) com loader `carregarPrecos()` e CTA por `mailtoKit(SITE.email, "Publicidade", corpo)`,
   corpo: "Olá, equipe Anime Profile." / "" / "Marca, produto ou projeto:" / "Site ou rede social:" / "Pacote (matéria pequena ou
   maior):" / "Sobre o que é a matéria:" / "Quando gostaria de publicar:". Registrar `route("anuncie", "routes/anuncie.tsx")` em
   `app/routes.ts` (perto de `contato`).
4. Criar `app/routes/conteudo-patrocinado.ts` (`loader = () => redirect("/anuncie", 301)`) e registrar `route("conteudo-patrocinado", ...)`.
5. Links: `app/lib/nav.ts` → `INSTITUTIONAL` ganha `{ label: "Anuncie", to: "/anuncie" }` depois de Contato. `Footer.tsx`: na barra de
   baixo, antes do e-mail, `span` "Anime Profile faz parte da Rede Kest". `contato.tsx`: canal "Parceria e imprensa" com texto
   "Lançamentos, press kits e convites para eventos. Para anunciar ou publicar matéria paga, veja Anuncie." e, abaixo do botão de
   e-mail, `Link` `text-sm font-semibold text-link underline` "Preços e regras para anunciar" → `/anuncie`; e no parágrafo final,
   "Quer anunciar? Veja [Anuncie](/anuncie)."
6. Textos legais: `legal-padroes-editoriais.md` §1 troca "serão sempre marcadas..." por "são sempre marcadas como **Publicidade** no
   início do conteúdo, nos cards e no fim do texto; as regras estão em [Anuncie](/anuncie#como-funciona)." e ganha §6.1
   "Conteúdo patrocinado": quem paga não compra nota, ranking, Top 10, quiz nem lugar em lista; a redação revisa e pode recusar; links
   pagos marcados `rel="sponsored"`; sem relatório de visitas; vencido sai do ar. `updated` = data do deploy. `sobre.md`: uma linha
   "Para anunciar, veja [Anuncie](/anuncie)."
7. `feeds.server.ts`: `/anuncie` no sitemap estático (`monthly`, `0.4`). `app/visitas/config.ts` → `fixos`: `"/anuncie": "Anuncie"`.
8. Verificar (Tela 1, critério de pronto) e commit "Anuncie: página /anuncie (fatia 1)". **Avisar o dono** que já pode responder os
   e-mails com o modelo abaixo.

Modelo de resposta para o dono usar a partir da fatia 1 (também vai para `modelos.ts` na fatia 5):
> Olá, [nome]! Obrigado pelo contato. O Anime Profile publica conteúdo de parceiros como publicidade: a matéria sai marcada como
> "Publicidade", revisada pela redação, e os links ficam marcados como patrocinados. Preços (a partir de R$ 19,90), regras e o que não
> aceitamos estão aqui: https://animeprofile.com.br/anuncie. Se quiser seguir, responda com o que quer divulgar e o pacote, que eu
> mando um link pessoal para você enviar o texto e as imagens. Você só paga depois da aprovação. Abraço, Equipe Anime Profile.

### Fatia 2 — Banco e núcleo (sem tela nova) ✅ 2026-12-14

Feita, com `tests/patrocinado-db.test.ts` (envio, publicação, vencimento, recusa). Na migration: `ADD COLUMN` simples e `` `lead` `` entre crases (MySQL 8 dos testes).

9. Criar `app/patrocinado/site.server.ts` [SITE] exportando:
   - `mailConfigured` (reexporta de `~/server/mail.server`);
   - `sendMail({ to, replyTo, subject, text, html }): Promise<boolean>` → chama o `sendMail` do site com `to: to ?? (process.env.MAIL_TO
     || SITE.email)`, repassa `replyTo` (acrescentar `replyTo?: string` em `MailPara` de `app/server/mail.server.ts` e passar ao
     `transporte().sendMail`), grava `registrarEmail(null, destino, "patrocinado", ok ? "enviado" : "falhou", erro)` e devolve `ok`;
   - `clientIp`, `sameOrigin` (reexportados de `~/server/http.server`); `adminConfig = () => ({ secret: process.env.SESSION_SECRET ?? null })`;
   - `slugLivre(titulo, ignorarId?)` → `slugify` de `~/lib/post-editor`, conferindo `SELECT 1 FROM posts WHERE slug = ? AND id <> ?` e
     acrescentando `-2`, `-3`... (até 200 caracteres);
   - `publicarNoMedia(buf: Buffer): Promise<{ src: string; w: number; h: number }>` → `sharp` gera a miniatura de 640 px, chave =
     `sha1(buf).slice(0, 24)`, grava com `saveOwnMedia("patrocinado", chave, buf, miniatura)` (acrescentar `"patrocinado"` à união
     de pastas em `media-import.server.ts`).
10. Criar `app/patrocinado/blocos.ts`: tipo `Block` e `textToBlocks` copiados do respawnou; `blocosParaHtml(blocos)` → `p` (com
    `**negrito**`→`<strong>`, `*itálico*`→`<em>`, `[texto](url)`→`<a href>`; escapar `<>&"` antes), `h2`, `h3`, `ul/li`,
    `blockquote`, `img` → `<figure><img src alt width height loading="lazy"><figcaption>crédito</figcaption></figure>`, `video` →
    `<div class="aspect-video"><iframe src="https://www.youtube-nocookie.com/embed/ID" title loading="lazy" allowfullscreen></iframe></div>`
    (o mesmo formato que o `post.tsx` reconhece como vídeo do topo). O resultado passa por `sanitizePostHtml`.
11. Copiar os arquivos de núcleo conforme a tabela (imports para `./site.server`, `./blocos`, `~/server/db.server`; `settings` →
    `system_config`; `postId` como texto; logo `/logo-192.png`). `email-modelo.ts`: `MARCA = { nome: SITE_NOME, fundo: "#111111",
    destaque: "#c2352b", textoBotao: "#ffffff", rotulo: "#ff9a90", texto: "#1a1314", apoio: "#5f5354", linha: "#e5dede", url:
    "https://animeprofile.com.br" }`; no botão, `color:${MARCA.fundo}` → `color:${MARCA.textoBotao}`; no "> PUBLICIDADE" do topo,
    `color:${MARCA.destaque}` → `color:${MARCA.rotulo}` (vermelho sobre `#111` não passa de contraste).
12. Reescrever `rascunho.server.ts` [SITE] para o `posts` do animeprofile: `montarCorpo` igual (blocos) → `content_html =
    sanitizePostHtml(blocosParaHtml(corpo))`; novo post com `id = randomUUID()`, `post_type = TIPO_DO_POST[secao]`, `status 'draft'`,
    `origin = ORIGEM_POST`, `title`, `slug = slugLivre(...)`, `excerpt` (o `resumo` do respawnou), `featured_image` = URL de admin da
    capa, `image_width/height` da capa, `author_id NULL`, `is_ai_generated 0`, `reading_minutes`, `sponsor_order_id`, `sponsor_name`,
    `sponsor_meta`; `INSERT INTO post_categories` com a categoria `CATEGORIA_SLUG`; grava `sponsored_orders.post_id`. Atualização só se
    `published_at IS NULL` (como no respawnou). `apagarRascunho` apaga também `post_categories`.
13. `publicar.server.ts`, só os SQLs de `posts`: ler `content_html` e `featured_image` (não `body`/`image_url`); trocar as URLs de
    admin pelas de `publicarNoMedia(...).src` em `content_html` e na capa (e gravar `image_width/height`); `UPDATE posts SET status =
    'published', published_at = ?, sponsored_until = ..., content_html = ?, featured_image = ?, updated_at = UTC_TIMESTAMP(3)` (**sem**
    `featured` e **sem** `updated_at = NULL`); `retirar` grava `status = 'archived'`. Depois de publicar, retirar ou antecipar,
    chamar `clearCache()` de `~/server/cache.server`.
14. `patrocinado.teste.ts`: preços esperados do animeprofile (`precoCentavos("pequena","6m") === 1990`, `("maior","12m") === 4980`),
    mais 3 casos: "hentai" = bloqueio, "assistir anime online" = bloqueio, "nft" = bloqueio. Copiar `midia-kit.teste.ts` não (fatia 7).
15. Criar a migration 060 (SQL acima, com as chaves conferidas) e atualizar `docs/banco-de-dados.md`.
16. Verificar: `npm run typecheck`; `npx tsx --tsconfig tsconfig.json app/patrocinado/patrocinado.teste.ts`; `npm test`; `npm run build`.
    Deploy e conferir no log do Coolify o `[migrate]` com `060_patrocinado` (permissão do dono para aplicar e conferir sozinho; SSH
    autorizado para `DESCRIBE posts` e `SELECT name FROM system_config WHERE name LIKE 'sponsored%'`).

### Fatia 3 — Visibilidade, exclusões e a página da matéria

✅ Feita em 2026-12-14. Os testes ficaram em `tests/patrocinado-db.test.ts`; o aviso no editor não tem o link do pedido (o painel é a fatia 5).

17. `posts.server.ts`: `VISIBLE` ganha `AND (p.sponsored_until IS NULL OR p.sponsored_until > UTC_TIMESTAMP(3))`. `ListFilter` ganha
    `patrocinadas?: "incluir"`; em `where()`, sem ele, acrescentar `p.sponsor_order_id IS NULL`. `CARD_COLUMNS` ganha
    `p.sponsor_name`; `PostCard` ganha `patrocinador: string | null`. `getPost` lê também `sponsor_order_id`, `sponsored_until`,
    `sponsor_meta`; `PostFull` ganha `patrocinio: { nome: string; ate: string | null } | null`.
18. Passar `patrocinadas: "incluir"` em `posts-list.tsx`, `busca.tsx` e `taxonomia.tsx` (só nos tipos `categoria` e `tag`). Em
    `posts-list.tsx`, escolher como `lead` o 1º item sem `patrocinador` (e tirá-lo da lista).
19. Exclusões diretas da tabela "Onde aparece": `feeds.server.ts` (~96), `topo.server.ts` (~64), `tv.server.ts` (~30, ~70, ~92, ~111,
    ~162), `robot/artigos/pedidos.server.ts` (~290, ~291, ~346, ~376), `robot/quizzes/pedidos-quiz.server.ts` (~125),
    `comentarios/escrita.server.ts` (~58), `missoes/progresso.server.ts` (~94), `perfil/salvos.server.ts` (acrescentar o vencimento
    `sponsored_until` nas 3 consultas, para não listar link vencido).
20. `post.tsx` (Tela 4): selo, autor, `marcarLinksPatrocinados` (função pura em `app/lib/patrocinio.ts`: troca o `rel` de todo `<a
    href="http...">` que não seja do `animeprofile.com.br` por `rel="sponsored noopener noreferrer"`), corpo sem anúncio do meio,
    sem `<Comentarios>`, sem card automático de anime, `useCronometroMissao("ler_materia", post.id, !post.patrocinio)`, JSON-LD.
    Cards em `components/posts.tsx` com a pílula "Publicidade".
21. Painel de matérias: `posts-edit.server.ts` → em `salvarPost`, se o post tem `sponsor_order_id`, recusar `publish`, `schedule` e
    `unpublish` com "Matéria patrocinada: quem publica e tira do ar é o pagamento (Publicidade → pedido #N)." (`draft` e `keep`
    continuam, para corrigir texto). `admin/posts.server.ts` (~146 e ~153): exclusão em massa só de `sponsor_order_id IS NULL`. Na
    lista `/admin/posts`, `Selo tom="info"` "Publicidade" ao lado do status; no editor, `Aviso tom="info"` no topo com o link do pedido.
22. Testes novos em `tests/patrocinio.test.ts`: `marcarLinksPatrocinados` (externo ganha `sponsored`, interno não), `blocosParaHtml`
    (negrito, link, figura com crédito, vídeo), `VISIBLE` contém `sponsored_until`. Verificar Tela 4 com um rascunho criado à mão no
    banco local ou na produção (prévia `/admin/posts/<id>/previa`). Commit.

### Fatia 4 — Link do cliente, imagens privadas, aviso do Mercado Pago e varredura

✅ Feita em 2026-12-14. Uma diferença da Tela 3: o botão de enviar não trava com palavras fora da faixa; o envio mostra o motivo na caixa do topo.

23. `server-app.js`: antes do `express.static` de `/media`, `app.use("/media/_pedidos", (_req, res) => res.status(404).end());`. Na
    regex de `noindex`/`no-store` (linha ~55) acrescentar `pedido-patrocinado`; na regex do cache público (linha ~81) acrescentar
    `anuncie\/pedir|pedido-patrocinado`.
24. `robots.ts`: `Disallow: /pedido-patrocinado/`. `VisitBeacon.tsx` (2 lugares) e `visitas/core/caminho.ts`: `admin|api|pedido-patrocinado`.
    `analytics/config.ts` → `SEM_ANALYTICS = /^\/(admin|login|sair|api|pedido-patrocinado)(\/|$)/`.
25. Criar as rotas `pedido-patrocinado/:token` (Tela 3), `pedido-patrocinado/:token/imagem/:file` e `api/patrocinado/mp`; registrar
    em `routes.ts` antes das rotas coringa. As rotas `/api/public/payments/*` **não mudam**.
26. Tarefa agendada em `jobs.server.ts`: `{ name: "patrocinado", schedule: "7,37 * * * *", leaseMinutes: 10, run: async () => { await varrer(); return { ok: true }; } }`.
27. Privacidade (`legal-privacidade.md`): na tabela de operadores, linha "Mercado Pago | Pagamento de matérias patrocinadas (Pix e
    cartão) | Identificação do pagador e dados da transação | Brasil"; nova seção curta "Anunciantes": guardamos nome, e-mail, o
    conteúdo e as imagens enviadas e um código do IP (não o IP) para limitar abusos; imagens não publicadas são apagadas 90 dias
    depois do pedido fechado; dados de pagamento ficam com o Mercado Pago. `legal-termos.md`: uma linha na parte de pagamentos
    "Matérias patrocinadas seguem as regras de [Anuncie](/anuncie#como-funciona)." `updated` nas duas.
28. Verificar Tela 3 (critério de pronto) com um pedido criado direto no banco (`INSERT` com token de teste) e `curl -sI
    https://animeprofile.com.br/media/_pedidos/1/x.webp` → 404. Commit.

### Fatia 5 — Painel

✅ Feita em 2026-12-14. Sem o quadro de extras (o site não vende extras; ficam desligados como estão no banco) e sem os quadros das fatias 6 e 7. Os modelos de resposta não citam `/anuncie/pedir` (fatia 6): pedem para a pessoa responder o e-mail.

29. `app/lib/admin-nav.ts`: item "Publicidade" (Tela 5), ícone `Megaphone`. `tests/admin-nav.test.ts`: lista de prontos com
    "Publicidade" depois de "Receita", total 25, Economia com o item novo.
30. Criar `routes/admin/patrocinado.tsx`, `routes/admin/patrocinado-pedido.tsx` e `routes/admin/patrocinado-arquivo.ts`, registrar
    como filhas do `admin` (antes do `"*"`): `route("patrocinado", ...)`, `route("patrocinado/:id", ...)`,
    `route("patrocinado/arquivo/:id/:file", ...)`. `requireAdmin` de `~/server/auth/viewer.server`. Redirecionamentos das actions com
    caminho montado à mão (`/admin/patrocinado/${id}`), nunca `request.url`.
31. `modelos.ts` [SITE]: modelos "Pedido de publicação (geral)" (o texto da fatia 1), "Criador independente (mangá, webtoon, canal,
    arte)", "Release de estúdio ou distribuidora" (pauta grátis, sem garantia de data ou opinião), "Troca de links / guest post" (não
    vendemos link dofollow; todo conteúdo pago sai como Publicidade), "Pedido de nota, ranking ou Top 10" (não está à venda), "Voltar
    a quem achou caro" e "Mídia kit". Adaptar os textos do respawnou trocando jogo por anime/mangá; assinatura "Equipe Anime Profile".
32. Contador do menu (`app/server/admin/contadores-menu.server.ts`): `"/admin/patrocinado": { tipo: "acao", n, texto: "pedidos para
    analisar" }` com `n = COUNT(*) WHERE status = 'em_analise'` + pedidos do site confirmados ainda em `aguardando_envio` (com
    `try/catch` como os outros).
33. Verificar Tela 5 e o fluxo sem pagamento: criar pedido para o e-mail do dono → e-mail chega (ver `/admin/emails`) → enviar pelo
    link com 2 imagens → aparece "Para analisar" → pedir ajuste → reenviar → recusar um 2º pedido de teste. Commit.

### Fatia 6 — `/anuncie/pedir` (pedido pelo próprio site)

✅ Feita em 2026-12-14. Uma regra a mais que o plano: a página só abre com SMTP **e** Mercado Pago configurados (sem ele ninguém conseguiria pagar), mesmo com a chave ligada; até lá mostra o caminho por e-mail e `/anuncie` continua apontando para o e-mail. Os modelos de resposta passam a citar `/anuncie/pedir` quando a página está aberta.

34. Criar `routes/patrocinado-inicio.tsx` (Tela 2) e `route("anuncie/pedir", ...)`. `visitas/config.ts` → `fixos`:
    `"/anuncie/pedir": "Pedir uma matéria"`.
35. `/anuncie`: botão principal e "Como funciona" passam a apontar para `/anuncie/pedir` quando `autoAberto()` (do
    `autoatendimento.server.ts`); senão continuam no `mailto`. Card "Pedidos pelo site" no painel.
36. Verificar: pedido pelo site com o e-mail do dono → e-mail do link → abrir confirma e avisa o dono → isca preenchida não cria nada →
    4 pedidos seguidos do mesmo IP mostram "Muitos pedidos". Commit.

### Fatia 7 — Mídia kit (nasce desligado)

✅ Feita em 2026-12-14, no ar e desligada. As regras Sempre/Nunca agora ficam em `app/midia-kit/config.ts` e o `/anuncie` as importa de lá. O quadro "Plataformas" do respawnou saiu (não se aplica).

37. Copiar `app/midia-kit/` (tabela), com `rede.ts` (`ESTE_SITE = "animeprofile"`, `patrocinado: true` no animeprofile),
    `config.ts` (textos da Tela 6; `ARQUIVO = "Anime Profile - Midia kit"`; `PARCERIAS_ATIVAS = false`), `dados.server.ts` (visitas de
    `visit_daily`/`visit_dims`, matérias por `post_type` sem patrocinadas, "Animes no catálogo", manuais) e `ui/` no tema.
38. Rota `midia-kit` (`noindex, follow`, `Cache-Control: public, max-age=600`; desligado → 302 para `/anuncie`, admin vê com aviso e
    `private, no-store`). Card "Mídia kit" no painel e no `/anuncie` (só ligado). `fixos`: `"/midia-kit": "Mídia kit"`.
39. Verificar: `npx tsx --tsconfig tsconfig.json app/midia-kit/midia-kit.teste.ts`; ligar no painel, abrir em 390/1440 px, "Baixar
    PDF" gera 2 páginas A4 legíveis; desligar e conferir o 302. Commit.

### Fatia 8 — Mercado Pago e teste real de R$ 1 (precisa do dono)

40. Conferir por SSH se `MERCADO_PAGO_ACCESS_TOKEN` já existe no app do Coolify (pode ser o token **antigo** do site Lovable). Se
    existir e não for da aplicação nova, avisar o dono para trocar (passo do dono abaixo).
41. Com as variáveis novas no ar: pedido para o e-mail do dono → enviar com 2 ou 3 imagens → aprovar com **Valor combinado 1,00** →
    pagar por Pix no celular → conferir: matéria no ar com selo, `rel="sponsored..."`, fora da home/RSS/Otaku TV, e-mails de
    aprovação e de publicação, histórico com o evento `mp_aviso` vindo do aviso (prova de que o webhook certo está ligado), nome do
    recebedor no app do banco → "Tirar do ar agora" → a página dá 404 e some do sitemap.
42. Atualizar `app/patrocinado/README.md`, este plano (✅), `docs/README.md` e `docs/decisoes.md`. Avisar o respawnou (próximo passo
    de lá): `rede.ts` com `animeprofile: patrocinado: true`.

---

## Riscos e cuidados

- **`ink` troca de papel entre os sites** (fundo no respawnou, texto aqui): refazer as telas à mão pela tabela, nunca com
  localizar-e-substituir. O teste `layout-conteiner` reprova `mx-auto max-w-[1180px]`.
- **Vencimento mora no `VISIBLE`**: é a garantia de "link pago vencido nunca fica no ar", mesmo se a varredura falhar. A CDN segura a
  página por até ~60 s (aceitável). Não criar consulta nova de matéria pública sem `VISIBLE`.
- **`where()` passa a esconder patrocinadas por padrão**: qualquer lista nova que deva mostrá-las precisa de `patrocinadas: "incluir"`.
  Conferir a "Matéria de capa" de `/noticias` e `/artigos`.
- **UUID**: `sponsored_orders.post_id` é `CHAR(36) CHARACTER SET ascii`, igual a `posts.id`; se a FK falhar na migration, tirar só a
  `CONSTRAINT` (o código não depende dela) e anotar.
- **`posts.updated_at` é NOT NULL** no animeprofile (o respawnou grava `NULL`): usar `UTC_TIMESTAMP(3)`.
- **Slug é único no site todo** (não por editoria): usar `slugLivre`.
- **Editor do painel**: sem a trava do passo 21, o dono publicaria uma patrocinada sem pagamento.
- **Mercado Pago**: nunca confiar no corpo do aviso (sempre `GET /v1/orders/{id}`); order de outro prefixo (`rsp-`, `vbc-`) responde
  200 e é ignorada; não mexer nas rotas `/api/public/payments/*`.
- **Imagens do cliente** ficam privadas em `/media/_pedidos/<id>` até o pagamento (404 no servidor) e vão para `/media/patrocinado/`
  na publicação.
- **E-mail**: `sendMail` do animeprofile não lança erro; falha vira linha em `email_log` (`/admin/emails`). Sem SMTP, a fatia 6 mostra
  só o caminho por e-mail.
- **Build antes do push**; loaders com `routePath`/`params`; migration aplicada no deploy e conferida no log do Coolify.
- **Testes de `C:\`** com C maiúsculo (com `c:\` o Vitest falha com "reading 'config'").

## Como verificar (resumo)

- `npm run typecheck` · `npm test` (de `C:\...`) · `npx tsx --tsconfig tsconfig.json app/patrocinado/patrocinado.teste.ts` ·
  `npx tsx --tsconfig tsconfig.json app/midia-kit/midia-kit.teste.ts` (fatia 7) · `npm run build`.
- Navegador, claro e escuro, 390/1100/1440 px: critérios de pronto das Telas 1 a 6.
- `curl -sI https://animeprofile.com.br/anuncie` (200, cache público) · `/conteudo-patrocinado` (301) · `/pedido-patrocinado/<token>`
  (`noindex`, `private, no-store`) · `/media/_pedidos/...` (404) · `/robots.txt` (Disallow novo).
- Banco: `SELECT status, COUNT(*) FROM sponsored_orders GROUP BY status`; `SELECT kind, COUNT(*) FROM sponsored_events GROUP BY kind`.

## Variáveis de ambiente e o que é só do dono

| O quê | Quem | Quando |
|---|---|---|
| `SMTP_*`, `MAIL_FROM` (`contato@animeprofile.com.br`), `SESSION_SECRET`, `CRON_TOKEN` | já existem | — |
| Criar a aplicação **"Anime Profile"** no Mercado Pago (mesma conta, Checkout Pro, **API de Orders**), credenciais de **produção** | dono | antes da fatia 8 |
| Webhook da aplicação: `https://animeprofile.com.br/api/patrocinado/mp`, evento **Order (Mercado Pago)**; copiar a "assinatura secreta" | dono | antes da fatia 8 |
| Coolify (app animeprofile, **só Runtime**, não Build): `MERCADO_PAGO_ACCESS_TOKEN` (da aplicação nova) e `MERCADO_PAGO_WEBHOOK_SECRET`; reiniciar | dono (ou o executor por SSH, com o valor passado pelo dono) | antes da fatia 8 |
| Pagar o teste de **R$ 1** por Pix e conferir no app do banco como aparece o recebedor; depois, se quiser, estornar pelo app do Mercado Pago | dono | fatia 8 |
| Responder os e-mails de quem quer anunciar com o link `/anuncie` (modelo da fatia 1) | dono | a partir da fatia 1 |

## Perguntas em aberto (nenhuma bloqueia; sem resposta, vale a recomendada)

1. **Preços.** Recomendado: pequena R$ 19,90, maior R$ 39,90, 12 meses + R$ 9,90, permanente + R$ 19,90 (um pouco acima do
   respawnou). Alternativa: os mesmos do respawnou (R$ 14,90 / 29,90 / + 7,90 / + 14,90).
2. **Categoria "Publicidade" pública** (`/categoria/publicidade` listando as patrocinadas). Recomendado: sim.
3. **Comentários fechados** nas patrocinadas. Recomendado: sim.
4. **Editoria padrão** quando o cliente não escolhe. Recomendado: Artigos (deixa o fluxo de Notícias só com a redação).
5. **Pedido pelo site (`/anuncie/pedir`) ligado** quando a fatia 6 entrar. Recomendado: sim.
6. **Lista de recusa extra** (NFT, bebida, vape/tabaco, pirataria de anime, +18). Recomendado: sim.
7. **Vitrine de criadores e extras** só depois do 1º pedido pago. Recomendado: sim.
8. **"Anuncie" fora do menu lateral** (só rodapé, Contato, Sobre e padrões editoriais). Recomendado: sim.
9. **Mídia kit** nasce desligado. Recomendado: sim; ligar quando as visitas de 30 dias forem um número que você queira mostrar.

## Depois deste plano (não entra agora)

- Vitrine de criadores (mudança de núcleo nos 2 sites) e extras (home, lateral, botão).
- Receita (`/admin/finances`) com um bloco "Publicidade" lendo `sponsored_payments`.
- Levar a ponte `site.server.ts` de volta ao respawnou (núcleo idêntico nos dois) e instalar em vibecoin/criasite.
