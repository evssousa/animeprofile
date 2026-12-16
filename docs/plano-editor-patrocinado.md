# Plano: editor visual na seção "04 · A matéria" do link do cliente (animeprofile e respawnou)

Plano temporário de 2026-12-16 (planejador Opus). Executor: chat Sonnet, **uma fatia por commit**, na ordem.
Vale para os dois sites: o código novo é núcleo do módulo `app/patrocinado/` (igual nos dois), com um arquivo de tema por site.

## Objetivo

Trocar o `textarea` com marcas da seção "04 · A matéria" do link do cliente (`/pedido-patrocinado/:token`) por um editor
visual enxuto, com a **mesma barra de ferramentas do editor de Posts do painel do animeprofile** (mesmos ícones, ordem,
tamanhos e comportamento no celular), só com o que o cliente pode usar: título/subtítulo, negrito, itálico, lista,
citação, **link, imagem no meio do texto e vídeo do YouTube**, respeitando os limites do pacote. O que fica guardado no banco
continua sendo o mesmo texto com marcas de hoje (sem migration), e o servidor continua sem confiar em nada do navegador.

## Contexto

### Por que o dono não vê a ferramenta de imagem no meio do texto (animeprofile)

A ferramenta **existe, mas está escondida**. Confirmado no código:

1. Em `app/routes/patrocinado-pedido.tsx` (animeprofile), o botão "Colocar no texto" fica na seção **03 · Imagens**, não
   na 04, e só aparece para a 2ª imagem em diante: `{i > 0 && (<button ...>Colocar no texto</button>)}` (linha ~608). A
   1ª imagem é sempre a capa.
2. O pacote padrão é a "Matéria pequena" (`maxImagens: 2` em `app/patrocinado/config.ts`). Quem envia só a capa nunca vê
   o botão; não há nada na seção 04 que diga que dá para pôr imagem no texto.
3. O respawnou tem a mesma função **e** um atalho na barra da seção de texto (miniaturas "+ IMG 1", "+ IMG 2", linhas
   927–937 de `respawnou/app/routes/patrocinado-pedido.tsx`); esse atalho **não foi copiado** para o animeprofile na
   instalação de 2026-12-14. A marca `[imagem:ID]` (`formato.ts`) e o servidor funcionam nos dois sites.

Ou seja: não é limite do pacote nem falta de código no servidor; é a tela.

### Como funciona hoje (os dois sites)

- **Texto do cliente:** `textarea name="texto"` com marcas: parágrafos separados por linha em branco, `## `, `### `, `- `,
  `> `, `**negrito**`, `*itálico*`, `[imagem:ID]` sozinho numa linha. Guardado em `sponsored_orders.body_text`.
  A barra atual só insere essas marcas (`FERRAMENTAS` + `aplicar()` na rota).
- **Links:** campo separado "Links e vídeo" (seção 05), `link_url[]`/`link_label[]`, guardado em `sponsored_orders.links`.
  No servidor, `ligar()` (em `rascunho.server.ts`) põe o link na 1ª vez que o "texto do link" aparece num parágrafo,
  lista ou citação; se não achar, vai para o fim em "Saiba mais". `limparTexto()` (`formato.ts`) apaga qualquer
  `[x](url)` digitado no texto.
- **Vídeo:** campo `video` (URL), guardado em `video_url`; entra sempre depois do 1º parágrafo (`montarCorpo`).
- **Imagens:** sobem na hora pelo `useFetcher` (`intent=imagem`, `guardarImagem` + `adicionarImagem`, teto
  `MAX_IMAGENS_GUARDADAS = 8`); a 1ª (ou a escolhida) é a capa; as que o texto não posiciona são distribuídas sozinhas
  depois dos parágrafos 2, 4, 6... (`textoParaBlocos`).
- **Limites:** `validarEnvio()` (`checagem.ts`) na action: título 10–90, palavras do pacote (`contarPalavras`), links,
  imagens, HTML proibido (`/<[a-z][^>]*>/`), vídeo só YouTube. `checar()` é a checagem só do dono.
- **Rascunho automático:** a cada envio, `montarRascunho()` monta o corpo (`montarCorpo` → blocos) e grava na tabela
  `posts`:
  - animeprofile: `blocosParaHtml` (`app/patrocinado/blocos.ts`) + `sanitizePostHtml` → `posts.content_html`;
  - respawnou: blocos JSON → `posts.body`.
  Na página pública, todo link externo do corpo pago recebe `rel="sponsored noopener noreferrer"`
  (animeprofile: `app/lib/patrocinio.ts`; respawnou: `BodyBlock sponsored`).
- **Editor do painel do animeprofile:** `app/components/admin/EditorTexto.tsx` (Tiptap 3 + StarterKit, ícones
  `lucide-react`, botões `size-11` no celular e `size-9` a partir de `sm`, divisores, barra que gruda no topo, "Mais" no
  celular com `max-sm:hidden`). Grava HTML. Já tem um `modo="usuario"` (blog), mas ele grava HTML livre, envia imagem
  para outro lugar e não conhece os limites do pacote: **não serve direto** para o cliente.
- **Editor do painel do respawnou:** `app/editor/` (Tiptap 3 sem StarterKit, `Block[]` ⇄ documento em `converter.ts`).
  O `docs/editor-visual.md` do respawnou previa uma "fase 2" (EDC1–EDC6) para o link do cliente; o dono aprovou em
  2026-11-29 **links dentro do texto do cliente, com o limite do pacote**. Este plano **substitui** a fase 2 e mantém
  essa decisão.

### Abordagem escolhida (e por quê)

1. **Formato guardado continua o texto com marcas**, com duas marcas novas compatíveis:
   - `[texto](https://...)` passa a valer **dentro do texto** (só `https://`; o resto continua virando texto simples);
   - `[video]` sozinho numa linha = lugar do vídeo (sem a marca, o vídeo continua depois do 1º parágrafo, como hoje).
   Pedidos antigos continuam iguais: o campo `links` continua sendo lido e ligado por `ligar()`; o vídeo sem marca
   continua depois do 1º parágrafo. Sem migration.
2. **Editor novo e pequeno dentro do módulo** (`app/patrocinado/editor/`), com Tiptap 3 por pacotes avulsos (sem
   StarterKit), copiando a lógica testada do `respawnou/app/editor/` (conversor de texto rico, nós atômicos, mover bloco) e
   **o desenho da barra do `EditorTexto` do animeprofile**. Ele lê e devolve o mesmo texto com marcas; o servidor recebe
   texto, não HTML.
3. **Carregado com `lazy`** só no formulário do link do cliente: nenhuma página pública baixa o Tiptap. Se o pedaço não
   carregar, cai no `textarea` de hoje ("modo simples").
4. **Núcleo × site:** tudo igual nos dois sites, menos `app/patrocinado/editor/tema.ts` (classes e cores) e os pontos que já
   são do site no módulo (`blocos.ts`/`textToBlocks`, `rascunho.server.ts`).

## Arquivos afetados

Animeprofile (`C:\Users\evsli\OneDrive\Área de Trabalho\projetos\animeprofile`), depois os mesmos no respawnou:

| Arquivo | Núcleo / site | O que muda |
|---|---|---|
| `app/patrocinado/formato.ts` | núcleo* | `limparTexto` mantém links https e apaga link de título; marca `[video]`; `linksDoTexto`; `aplicarLinksAntigos`; `garantirMarcaVideo`; `corpoDoPedido` (parte pura do `montarCorpo`) |
| `app/patrocinado/precos.ts` | núcleo | `contarPalavras` ignora a URL dos links e a linha `[video]` |
| `app/patrocinado/checagem.ts` | núcleo | links do texto contam no limite e nas checagens; teto de 40.000 caracteres |
| `app/patrocinado/rascunho.server.ts` | site | `montarCorpo` passa a chamar `corpoDoPedido`; `resumo` ignora `[video]` e tira a marcação dos links |
| `app/patrocinado/patrocinado.teste.ts` | núcleo | casos novos (ver fatia 1) |
| `app/patrocinado/editor/converter.ts` | núcleo (novo) | texto com marcas ⇄ documento do editor (TS puro) |
| `app/patrocinado/editor/extensoes.ts` | núcleo (novo) | esquema Tiptap mínimo + nós `imagemPedido` e `video` + mover bloco |
| `app/patrocinado/editor/nos.tsx` | núcleo (novo) | desenho dos nós de imagem e vídeo |
| `app/patrocinado/editor/icones.tsx` | núcleo (novo) | ícones SVG (desenhos do lucide, licença ISC) |
| `app/patrocinado/editor/EditorPedido.tsx` | núcleo (novo) | o editor: barra, painéis (link, imagem, vídeo), folha, barra de status |
| `app/patrocinado/editor/CampoMateria.tsx` | núcleo (novo) | casca sem Tiptap: `lazy`, esqueleto, modo simples, campos ocultos do formulário |
| `app/patrocinado/editor/editor.css` | núcleo (novo) | placeholder, seleção, cursor de soltar, entrada dos painéis |
| `app/patrocinado/editor/editor.teste.ts` | núcleo (novo) | testes do conversor |
| `app/patrocinado/editor/tema.ts` | **site** (novo) | classes e variáveis de cor do site |
| `app/routes/patrocinado-pedido.tsx` | site | seção 04 usa `CampoMateria`; seção "Links e vídeo" sai; seção 03 com selos e "Colocar no texto" pelo editor; prévia com `corpoDoPedido`; teto de caracteres na action |
| `app/routes/admin/patrocinado-pedido.tsx` | site | cartão "Links" mostra também os links do texto |
| `app/patrocinado/README.md` | núcleo | seção "Editor do cliente" |
| `package.json` | site | animeprofile: pacotes avulsos do Tiptap (o respawnou já tem) |
| `app/routes/anuncie.tsx`, `app/patrocinado/modelos.ts`, `textos.ts` | site | só se citarem o campo "Links" (procurar) |

\* `formato.ts` já difere entre os sites só na linha que importa `textToBlocks`/`Block` (animeprofile: `./blocos`;
respawnou: `~/lib/admin/body-text` e `~/lib/types`). Manter essa diferença e nada mais.

---

## Passos

Regras de toda fatia: `type="button"` em todo botão do editor (ele fica dentro do `<Form>`); Enter dentro de campo de
painel com `preventDefault` (senão envia o pedido); campos dos painéis e dos nós **sem `name`**; typecheck, testes e
`npm run build` antes do push; testes do Vitest rodados a partir de `C:\` maiúsculo; commit e push ao fim de cada fatia.

### Fatia 1 (M) — Regras no servidor: links no texto, marca de vídeo e corpo puro (animeprofile)

Sem mudança visível para o cliente, a não ser que um link `[x](https://...)` digitado no `textarea` agora funciona.

1. **Antes de mexer**, acrescentar em `patrocinado.teste.ts` um teste de "não mudou": 3 pedidos de exemplo (texto com
   imagem marcada e não marcada, 1 link do campo que aparece no texto, 1 que não aparece, vídeo sem marca) passados por
   `montarCorpo(p, f => "/x/" + f)` e comparados com o resultado **gravado agora** (cole o JSON esperado no teste). Rodar:
   `npx tsx --tsconfig tsconfig.json app/patrocinado/patrocinado.teste.ts` → passa.
2. `formato.ts`:
   - `const LINK_TEXTO = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;` e `const MARCA_VIDEO = /^\[video\]$/i;`.
   - `limparTexto`: em vez de apagar todo `[x](url)`, troca por `x` só quando a URL **não** casa com
     `/^https:\/\/[^\s/$.?#][^\s]*$/i` (a mesma regra do `validarEnvio`); em linhas que começam com `#` (títulos) troca
     sempre por `x`. Continua apagando `![..](..)` e `@video(`.
   - `export function linksDoTexto(texto: string): LinkPedido[]` → links https que sobram depois de `limparTexto`
     (`{ url, label }`), na ordem.
   - `textoParaBlocos(texto, ids, imagem, video?: Block | null)`: parágrafo que é só `[video]` vira o bloco de vídeo
     (uma vez; as outras marcas somem); sem `video`, a marca some.
   - `export function aplicarLinksAntigos(texto: string, links: LinkPedido[]): { texto: string; sobra: LinkPedido[] }`:
     mesma regra do `ligar()`: para cada link com rótulo, procura a 1ª ocorrência do rótulo num trecho que **não** é
     título (`#`), `[imagem:...]` nem `[video]`, e que ainda não está dentro de `[...](...)`; troca por
     `[rótulo](url)`. O que não achar (ou sem rótulo) vai para `sobra`.
   - `export function garantirMarcaVideo(texto: string, videoUrl: string | null): string`: se há vídeo válido
     (`youtubeId`) e o texto não tem `[video]`, insere `[video]` depois do 1º parágrafo comum (mesma regra do
     `montarCorpo`: 1º bloco `p`; sem parágrafo, no começo).
   - `export function corpoDoPedido(e: { texto: string; ids: string[]; imagem: (id: string) => Block | null; links:
     LinkPedido[]; videoUrl: string | null; titulo: string | null; advertiser: string | null }): Block[]` = o miolo do
     `montarCorpo` de hoje: `textoParaBlocos` (com o vídeo pela marca), `ligar` dos links do campo, "Saiba mais", vídeo
     depois do 1º parágrafo **só se** o texto não tinha `[video]`, e o parágrafo final "Este conteúdo é publicidade de
     ... [Saiba como funciona](ROTA_TERMOS)". Mover `ligar` para cá (puro).
3. `rascunho.server.ts`: `montarCorpo(p, src)` vira uma linha que monta o `imagem()` e chama `corpoDoPedido`. `resumo()`:
   pular trechos que começam com `[video]` e trocar `[x](url)` por `x`.
4. `precos.ts` `contarPalavras`: antes de contar, apagar linhas `[video]` e trocar `[x](url)` por `x`.
5. `checagem.ts`:
   - `export const MAX_CARACTERES_TEXTO = 40_000;` e erro "O texto passou de 40 mil caracteres." em `validarEnvio`.
   - Em `validarEnvio` e `checar`, `const todos = [...c.links, ...linksDoTexto(c.texto)]` para: limite de links, regra
     https, encurtador, domínio repetido, lista de recusa (os rótulos e URLs entram no `tudo`).
6. Rota `patrocinado-pedido.tsx`, action: recusar `texto.length > MAX_CARACTERES_TEXTO` antes de tudo (mesma mensagem).
7. `app/routes/admin/patrocinado-pedido.tsx`: o cartão "Links" lista `[...p.links, ...linksDoTexto(p.bodyText ?? "")]`
   (com selo "no texto" para os do texto); o cartão aparece se a soma for maior que zero.
8. Testes novos em `patrocinado.teste.ts`: (a) o teste do passo 1 continua passando; (b) `limparTexto` mantém
   `[loja](https://a.com)`, apaga `[x](http://a.com)`, `[x](javascript:alert(1))`, `[x](/rel)` e link em `## título`;
   (c) `validarEnvio` com 2 links no texto na pequena → erro de limite; 1 no texto + 1 no campo na pequena → erro;
   (d) `contarPalavras("Veja [a loja](https://www.exemplo.com.br/x)\n\n[video]")` = 3; (e) `[video]` no meio põe o vídeo
   ali; sem marca, depois do 1º parágrafo; marca sem URL some; (f) `aplicarLinksAntigos` igual ao `ligar` (rótulo em
   título não conta; rótulo ausente vai para `sobra`); (g) `garantirMarcaVideo` + `corpoDoPedido` dá o mesmo resultado
   que o vídeo sem marca.
9. `npm run typecheck`, os testes, `npm run build`; commit "patrocinado: links no texto, marca de vídeo e corpo puro".

### Fatia 2 (M) — Conversor e esquema do editor, sem tela (animeprofile)

10. Dependências: conferir a versão instalada com `npm ls @tiptap/react` e instalar **na mesma versão exata** os pacotes
    avulsos que o núcleo importa: `@tiptap/core @tiptap/extension-document @tiptap/extension-paragraph
    @tiptap/extension-text @tiptap/extension-bold @tiptap/extension-italic @tiptap/extension-heading
    @tiptap/extension-link @tiptap/extension-list @tiptap/extensions` (o `@tiptap/pm` e o `@tiptap/react` já estão).
    `npm ls @tiptap/core` deve mostrar **uma** versão só (duas versões quebram o editor do painel).
11. `app/patrocinado/editor/converter.ts` (TS puro, sem importar Tiptap; copiar a lógica de
    `respawnou/app/editor/converter.ts`):
    - Tipos `Doc`, `No`, `Marca` (bold, italic, link).
    - Regexes **próprias do núcleo** (iguais às do respawnou `app/lib/rich-text.ts`): `LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g`,
      `ESTILO = /\*\*([^*\n]+?)\*\*|(?<![\w*])\*(?!\s)([^*\n]+?)(?<!\s)\*(?![\w*])/g`. Usar `matchAll`, nunca
      `lastIndex`.
    - `textoParaDoc(texto: string): Doc`: aplica `limparTexto`, quebra em trechos por linha em branco e monta: trecho com
      todas as linhas em `- ` → `bulletList` (cada item um `listItem` > `paragraph`); `### ` → `heading` nível 3; `## ` →
      nível 2 (texto puro, sem marcas); `> ` → `citacao`; `[imagem:ID]` → `imagemPedido { id }` (ID em minúsculas);
      `[video]` → `video { }`; resto → `paragraph` com as linhas juntadas por espaço. Inline: `inlineParaNos` do
      respawnou (link só se a URL for https; senão vira texto).
    - `docParaTexto(doc: Doc): string`: o inverso, trechos unidos por `\n\n`; inline por `nosParaInline` do respawnou
      (juntar vizinhos, itálico só quando não está colado em letra/número/`*`); link sem https cai como texto; imagem
      repetida (mesmo id) e o 2º vídeo são descartados.
    - `export const contarNoDoc = (doc) => ({ links, imagens: string[], video: boolean })` para a barra de status.
    - `prepararInicial(texto, links, videoUrl) => { texto, sobra }` = `aplicarLinksAntigos` + `garantirMarcaVideo`.
12. `app/patrocinado/editor/editor.teste.ts` (rodar com `npx tsx --tsconfig tsconfig.json app/patrocinado/editor/editor.teste.ts`):
    ida e volta `docParaTexto(textoParaDoc(t)) === limparTexto(t)` para 10 textos: parágrafos; `##`/`###`; lista;
    citação com negrito; negrito e itálico no meio da palavra (`super*legal*` fica literal); link no parágrafo, na lista e
    na citação; link http (vira texto); `[imagem:abc]` entre parágrafos; `[video]`; marca de imagem repetida (sai a 2ª);
    texto com `# ` (vira `## `). E `contarPalavras` do texto de volta = do texto de ida.
13. `app/patrocinado/editor/extensoes.ts` (copiar de `respawnou/app/editor/extensoes.ts` e enxugar):
    `Document, Paragraph, Text`, `Bold.extend({ excludes: "italic" })`, `Italic.extend({ excludes: "bold" })`,
    `Link.configure({ openOnClick: false, autolink: false, linkOnPaste: false, HTMLAttributes: { target: null, rel: null },
    isAllowedUri: (u) => /^https:\/\//i.test(u) }).extend({ excludes: "bold italic" })`, `Heading` com `marks: ""` e
    níveis 2 e 3 (h1→2, h4–h6→3 ao colar), `BulletList` (ul e ol viram lista), `ListItem` com `content: "paragraph"`,
    `Citacao` (do respawnou, com regra `> `), nós atômicos `imagemPedido` (atributo `id`) e `video` (atributo
    `youtubeId`), `MoverBloco` (Alt+↑/↓, do respawnou), `UndoRedo`, `Dropcursor.configure({ color: "var(--pe-acc)",
    width: 2 })`, `Gapcursor`, `TrailingNode`, `Placeholder` (só no parágrafo). **Sem** HardBreak, sublinhado, tachado,
    lista numerada, tabela, imagem livre, HTML.
14. `app/patrocinado/editor/icones.tsx`: componente `Icone({ n })` com SVG 24×24, `stroke="currentColor"`,
    `strokeWidth={2}`, `fill="none"`, `className="size-4"`, `aria-hidden`. Copiar o desenho (os `<path>`) de
    `node_modules/lucide-react/dist/esm/icons/<nome>.js` do animeprofile para: `undo`, `redo`, `heading-2`, `heading-3`,
    `bold`, `italic`, `list`, `quote`, `link`, `image`, `video`, `ellipsis` (MoreHorizontal), `eye`, `x`, `trash-2`,
    `arrow-up`, `arrow-down`, `image-plus`, `loader-circle`, `external-link`. Comentário no topo: "Desenhos do Lucide
    (ISC)". Assim os ícones são os mesmos do painel e o respawnou não ganha dependência.
15. typecheck, testes, build; commit "patrocinado: conversor e esquema do editor do cliente".

### Fatia 3 (G) — O editor na seção 04: texto, links e prévia (animeprofile)

16. `app/patrocinado/editor/tema.ts` **[SITE]** com o objeto `TEMA` (classes exatas na seção "Tokens" abaixo).
17. `app/patrocinado/editor/editor.css` (núcleo, ver "Tokens").
18. `app/patrocinado/editor/EditorPedido.tsx` (único arquivo que importa `@tiptap/react` além de `nos.tsx`;
    `export default`), com `forwardRef<EditorPedidoRef, Props>`:
    - Props: `textoInicial: string`, `imagens: { id: string; src: string; credito: string; capa: boolean }[]`,
      `limites: { minPalavras, maxPalavras, maxImagens, maxLinks }`, `nImagens: number` (todas, com a capa),
      `rotuloVideo: string` ("Vídeo do YouTube" ou, na Vitrine do respawnou, "Trailer do YouTube"),
      `aoMudar(r: { texto: string; videoUrl: string })`, `aoEnviarImagem(f: File): void`, `enviandoImagens: number`,
      `erroImagem?: string`, `previa: ReactNode | null` (a página monta), `aoPrevia(): void`, `mostrandoPrevia: boolean`.
    - Ref: `inserirImagem(id)`, `tirarImagem(id)` (apaga os nós com esse id), `focar()`.
    - `useEditor({ immediatelyRender: false, shouldRerenderOnTransaction: false, content: textoParaDoc(textoInicial) })`,
      `onUpdate` → `docParaTexto` + id do vídeo → `aoMudar`. Barra com `useEditorState` (como no respawnou).
    - Colar: `transformPastedHTML` tira `<a>` (fica o texto), `<img>`, `<figure>`, `<iframe>`, `style` e `class` (usar o
      `limparColado` do `EditorTexto` + essas tags); se havia link ou imagem, aviso de 6 s: "Os links e imagens colados
      foram tirados. Use os botões Link e Imagem (seu pacote permite N links)." `handlePaste` com arquivo de imagem →
      passa para `aoEnviarImagem` (mesma fila da seção 03) e insere quando chegar (ver fatia 4). `handleDrop` igual.
    - Teclas: Ctrl+K abre o painel de link; Esc fecha painel; setas ←/→ andam na barra (roving, como no respawnou).
19. Barra (desenho em "Componentes"), nesta ordem: Desfazer · Refazer* | Título (H2) · Subtítulo (H3)* | Negrito ·
    Itálico | Lista · Citação* | Link · Imagem · Vídeo* | (empurra para a direita) Mais (só celular) · Ver como fica.
    `*` = escondido no celular até tocar em "Mais" (`max-sm:hidden`, igual ao `EditorTexto`). Todo botão com
    `title` e `aria-label` iguais (ex.: "Negrito (Ctrl+B)"), `aria-pressed` nos que ligam/desligam, `onMouseDown
    preventDefault` (mantém a seleção). Negrito, itálico e link ficam `disabled` dentro de título e com um nó atômico
    selecionado.
20. Painel de link (abre **abaixo da barra**, empurrando a folha; não é janela flutuante):
    - Campos: "Endereço" (`https://...`, `inputMode="url"`, foco automático) e, só se não houver texto selecionado,
      "Texto do link". Botões "Aplicar" (principal), "Tirar link" (se o cursor já está num link), fechar (X).
    - Validação na hora: endereço que não começa com `https://` → erro abaixo do campo "Use um endereço completo que
      comece com https://"; domínio na lista `ENCURTADORES` → alerta (não bloqueia) "Links encurtados costumam ser
      recusados na análise. Use o endereço final."; texto do link igual ao de outro link → erro "Use um texto diferente
      para cada link".
    - Limite: se `links >= maxLinks` e o cursor não está num link, o painel abre só com a mensagem "Seu pacote permite
      {N} link(s) e {ele já está/eles já estão} no texto. Tire um link ou escolha a Matéria maior." + "Fechar".
    - Linha fixa no pé do painel, em texto pequeno: "Todo link entra marcado como publicidade (patrocinado) para o
      Google."
    - Com o cursor dentro de um link e nenhum painel aberto: faixa fina abaixo da barra com a URL (cortada com
      reticências), "Editar", "Tirar" e "Abrir" (`target="_blank" rel="noopener noreferrer"`), como a `LinhaLink` do
      respawnou.
21. Barra de status (pé do editor), atualizada a cada mudança, contando sobre `docParaTexto` com as funções do servidor:
    `{palavras} / {max} palavras` (+ "· mínimo {min}" quando abaixo) · `{nImagens} / {maxImagens} imagens` ·
    `{links} / {maxLinks} links` · `vídeo` (se houver). Cada número fica `TEMA.ok` dentro do limite e `TEMA.alerta`
    fora. Com imagens enviadas fora do texto (sem contar a capa): texto suave "· {n} imagem(ns) vão entrar sozinhas no
    texto". `aria-live="polite"` só no número de palavras.
22. `app/patrocinado/editor/CampoMateria.tsx` (sem Tiptap; importa `EditorPedido` com `lazy(() => import("./EditorPedido"))`):
    - Estado `texto`, `videoUrl`, `sobra` (de `prepararInicial(d.texto, d.links, d.videoUrl)`, calculado **uma vez**).
    - Campos do formulário: `<input type="hidden" name="texto" value={texto}>`, `<input type="hidden" name="video"
      value={videoUrl}>` e, para cada link de `sobra`, `link_url`/`link_label` ocultos.
    - Antes de montar (SSR e 1º render): **Esqueleto** = caixa do editor com a barra cinza (9 quadrados `TEMA.botao` vazios
      com `animate-pulse motion-reduce:animate-none`) e a folha com o texto renderizado (`blocosParaHtml(textoParaBlocos(...))`
      no animeprofile; `BodyBlock` no respawnou; isso é do site: passar por prop `renderizar(texto)`), `aria-busy="true"`.
    - `Limite` (error boundary, copiar do `respawnou/app/editor/Corpo.tsx`): se o pedaço falhar, mostra aviso
      `TEMA.aviso` "O editor não carregou. Continue no modo simples abaixo (o que você escreveu está aqui)." e cai no
      **modo simples**.
    - **Modo simples** = o `textarea` + barra de marcas de hoje (mover `FERRAMENTAS`/`aplicar` da rota para cá), com a
      dica: "**negrito**, *itálico*, ## título, - lista, > citação, [texto do link](https://...), [video] numa linha =
      lugar do vídeo, e o campo de vídeo abaixo". No modo simples aparece também o campo "Vídeo do YouTube (opcional)" de
      hoje. Link discreto no pé do editor visual: "Prefere escrever com marcas? Usar modo simples" e, no simples,
      "Voltar ao editor" (troca preservando o texto; ao voltar, remonta o editor com `key`).
    - Aviso de sair sem enviar: `beforeunload` quando o texto mudou e o pedido ainda não foi enviado.
23. Rota `patrocinado-pedido.tsx` (animeprofile):
    - Seção 04 "A matéria": título (como hoje) + rótulo "Texto" + `<CampoMateria ...>`. Tirar o contador de palavras do
      cabeçalho (foi para a barra de status), a barra `FERRAMENTAS` e o `textarea`.
    - Seção 05 "Links e vídeo" **sai**; "Quando publicar" vira `n={5}`. O estado `links` da página sai (fica no
      `CampoMateria` como `sobra`).
    - Prévia "Ver como fica": a página monta com `corpoDoPedido` (mesma regra do servidor) → `blocosParaHtml` e mostra capa
      + título + corpo, no mesmo quadro de hoje (`rounded-xl border border-line bg-paper p-4 sm:p-6`, `prose-ap`). Ao abrir
      a prévia a folha do editor some (a barra fica, com só "Desfazer" e "Ver como fica" ativos); o botão vira "Voltar a
      editar".
    - Remover texto de ajuda que fala do campo "Links" e o que fala de `Não cole HTML` (o editor não deixa).
24. typecheck, testes, build. Conferir o pedaço (ver "Como verificar", item 4). Commit "patrocinado: editor visual na
    seção A matéria".

### Fatia 4 (M) — Imagens e vídeo dentro do editor (animeprofile)

25. Nó `imagemPedido` (`nos.tsx`, `ReactNodeViewRenderer`): lê `src` e `crédito` pelo id num **contexto React**
    (`ImagensPedidoContexto`, provido em volta do `EditorContent`; se o contexto não chegar ao NodeView, usar
    `editor.storage` + `tr.setMeta("pe-imagens", true)` a cada mudança da lista). Desenho em "Componentes". Imagem com
    id que não está mais no pedido: quadro "Imagem removida · ela sai do texto ao enviar" (e o `docParaTexto` já a
    descarta).
26. Botão Imagem → **painel de imagem** abaixo da barra (desenho em "Componentes"):
    - grade com as imagens do pedido **menos a capa**; a que já está no texto fica apagada com "Já está no texto";
      tocar numa livre insere **depois do bloco onde está o cursor** (função `depoisDoBloco` do respawnou) e fecha o painel;
    - último quadro "Enviar imagem": abre o seletor de arquivo (1 arquivo, `image/jpeg,image/png,image/webp`), chama
      `aoEnviarImagem(f)` e guarda "inserir a próxima imagem que chegar nesta posição"; quando `imagens` (prop) ganha um
      id novo, insere e limpa a espera. Enquanto envia: quadro com o ícone girando e "Enviando…";
    - limite: com `nImagens >= maxImagens`, o quadro "Enviar imagem" vira texto "Limite do pacote: {max} imagens (a capa
      conta). Remova uma na seção 03 ou escolha a Matéria maior.";
    - sem nenhuma imagem no pedido: o quadro diz "Enviar imagem · a 1ª vira a capa" e não insere no texto;
    - pé do painel: "A capa aparece no topo da matéria e não entra no meio do texto."; erro do envio (`erroImagem`) em
      `TEMA.alerta`, `role="alert"`.
27. Botão Vídeo → **painel de vídeo**: campo "Link do YouTube" (aceita watch, youtu.be, shorts, embed; `idDoYoutube` do
    respawnou copiado no conversor) + "Inserir". Link inválido: "Isso não parece um link do YouTube.". Já tem vídeo:
    painel só com "Já há um vídeo no texto. Tire o atual para trocar." Inserir também por colar um link do YouTube
    sozinho numa linha vazia (como no respawnou).
28. Nó `video`: miniatura `https://i.ytimg.com/vi/{id}/hqdefault.jpg` 16:9 com o selo de "play" no meio e a faixa
    "YouTube" (desenho em "Componentes").
29. Menu dos nós (imagem e vídeo, só quando selecionados): Subir · Descer · Tirar do texto (`moverBloco` e
    `deleteNode`). "Tirar do texto" não apaga a imagem do pedido.
30. Rota, seção 03 "Imagens":
    - selo em cada miniatura (como no respawnou): "Capa" / "No texto" / "Automática" (`idsNoTexto(texto, ids)` sobre o
      texto atual que o `CampoMateria` devolve por `onTexto`);
    - "Colocar no texto" (só nas que não são capa e não estão no texto) chama `editorRef.current?.inserirImagem(id)` e
      rola até a seção 04 (`scrollIntoView({ block: "center" })`); no modo simples, a função de hoje;
    - "Remover" chama também `editorRef.current?.tirarImagem(id)` (no simples, `tirarMarca` de hoje);
    - o texto de ajuda da seção 03 passa a ser: "As imagens sobem na hora. Escolha a capa; as outras você coloca no
      texto pelo botão Imagem do editor (ou em "Colocar no texto"). As que ficarem fora entram sozinhas no texto.".
31. typecheck, testes, build; commit "patrocinado: imagens e vídeo no editor do cliente".

### Fatia 5 (P) — Textos, documentação e conferência (animeprofile)

32. Procurar e ajustar textos que citam o campo "Links" ou "Não cole HTML": `rg -n "Links e vídeo|campo “Links”|Texto do
    link|Colocar no texto|Não cole HTML" app` (rota, `/anuncie`, `modelos.ts`, `textos.ts`, FAQ da rota). O FAQ ganha a
    pergunta "Posso pôr imagem e link no meio do texto?" → "Sim. Use os botões Imagem e Link do editor. O limite do pacote
    vale para os dois e todo link sai marcado como publicidade."
33. `app/patrocinado/README.md`: seção "Editor do cliente (2026-12)": formato com `[texto](https://...)` e `[video]`, o que
    é núcleo e o que é `tema.ts`, dependências do Tiptap, modo simples, como copiar.
34. Conferência visual (ver "Critério de pronto") em 390 e 1440 px, claro e escuro, com um pedido de teste criado em
    `/admin/patrocinado` para o e-mail do dono. Atualizar `docs/README.md` (status, próximos passos), `docs/decisoes.md`,
    este plano. Commit e push; acompanhar o deploy.

### Fatia 6 (M) — Levar para o respawnou

35. Copiar `app/patrocinado/editor/` inteiro para `respawnou/app/patrocinado/editor/` e escrever o `tema.ts` do respawnou
    (ver "Tokens"). Medir a altura do cabeçalho fixo (`document.querySelector("header").offsetHeight` no navegador) e usar
    no `top-[..px]` da barra.
36. Copiar as mudanças da fatia 1 em `formato.ts` (mantendo os imports do site), `precos.ts`, `checagem.ts`; ajustar
    `rascunho.server.ts` do respawnou (`montarCorpo` chama `corpoDoPedido`; o título do vídeo continua
    `p.title ?? p.game?.nome ?? "Vídeo"`: passar `titulo` assim) e o mesmo teste "não mudou" **antes** (passo 1, com um
    pedido Vitrine também). `read_minutes` continua por `contarPalavras`.
37. Rota `respawnou/app/routes/patrocinado-pedido.tsx`: mesmas mudanças das fatias 3 e 4: seção "A matéria" com
    `CampoMateria` (`rotuloVideo` "Trailer do YouTube" no pacote Vitrine), a seção de links sai do `num(...)`
    (`["quem","pacote",(jogo),"imagens","materia","extras","quando"]`), barra antiga e miniaturas "+ IMG" saem, prévia com
    `corpoDoPedido` + `BodyBlock sponsored`, selos da seção de imagens continuam, "Colocar no texto" pelo editor. O link
    do extra "Botão de ação" (seção Extras) não muda.
38. Página do pedido no painel do respawnou (procurar `p.links` em `app/routes/admin`): mesma lista do passo 7.
39. `respawnou/docs/editor-visual.md`: no topo da "fase 2", nota "Substituída por
    `animeprofile/docs/plano-editor-patrocinado.md` (editor do cliente no módulo patrocinado), feita em <data>".
    `respawnou/docs/README.md`: status e próximos passos. typecheck, `npx tsx ... patrocinado.teste.ts`,
    `npx tsx ... app/patrocinado/editor/editor.teste.ts`, `npm run test:editor` (o editor do painel não pode quebrar),
    build; commit e push.

### Fatia 7 (P, recomendada) — Cópia no navegador (os dois sites)

40. `CampoMateria`: a cada 3 s com mudança, guarda `{ titulo, texto, videoUrl, quando: Date.now() }` em
    `localStorage["pedido-patrocinado:" + id]`; apaga ao enviar com sucesso (`actionData` sem erros) e quando o status
    sai de envio. Ao abrir, se a cópia é mais nova que `submittedAt` e diferente do texto do servidor: faixa
    `TEMA.aviso` no alto da seção 04 "Há um texto que você não enviou, de {quandoBR}. [Recuperar] [Descartar]".
    Sem dado pessoal além do texto da própria pessoa; nada vai para o servidor. Commit em cada site.

---

## Design

### Direção visual

O editor tem que parecer **o editor de Posts do painel do animeprofile em miniatura**: a mesma caixa com borda fina, a
barra de ícones cinza que acende na cor da marca quando o recurso está ativo, a folha com a mesma tipografia da matéria
publicada (o cliente vê como vai ficar enquanto escreve). Nada de cartões coloridos, gradientes ou mais de uma linha de
ícones no computador. No respawnou, **a mesma disposição e os mesmos ícones**, vestidos com o tema dele (preto, verde-limão,
cantos retos, rótulos em mono maiúsculo). Evitar: rótulos longos nos botões, janelas flutuantes (popovers) que saem da
tela no celular, e qualquer coisa que pareça "HTML livre".

Hierarquia: (1) a folha de texto (é o que o cliente veio fazer); (2) a barra de ícones grudada no topo; (3) a barra de
status com palavras, imagens e links do pacote; (4) por último, o link "Usar modo simples" e as dicas.

### Estrutura da seção 04 (de cima para baixo)

1. Cabeçalho do `Grupo` ("04 · A MATÉRIA"), como hoje.
2. Campo **Título** com contador "N / 90", como hoje.
3. Rótulo **Texto** (sem contador; o contador vai para o pé do editor).
4. **Caixa do editor** (largura toda da coluna do formulário; no computador a coluna tem ~760 px, no celular a tela menos
   o respiro do cartão):
   - **Barra de ferramentas** grudada no topo ao rolar (abaixo do cabeçalho do site).
   - **Painel** (link, imagem ou vídeo) quando aberto, entre a barra e a folha, com uma entrada curta (ver CSS).
   - **Faixa do link** (quando o cursor está num link e nenhum painel está aberto).
   - **Folha**: altura mínima 360 px, tipografia da matéria (`prose-ap` / `article-body`).
   - **Aviso** temporário (colagem limpa), quando houver.
   - **Barra de status**.
5. Dica em uma linha (texto pequeno): "Selecione um trecho e use os botões. Imagens, links e vídeo contam no limite do
   pacote." + botão-link "Usar modo simples".

Celular (390 px): tudo em uma coluna; a barra quebra em até 2 linhas (nunca rola de lado); botões de 44 × 44 px; os
painéis ocupam a largura toda e os campos ficam um embaixo do outro; a grade de imagens do painel em 2 colunas.
Tela larga (≥1024 px): a barra cabe em 1 linha (Mais escondido); grade de imagens em 4 colunas; o resumo continua à
direita, grudado, como hoje.

### Tokens

**Animeprofile** (os nomes já existem no `app/app.css`; claro / escuro vêm do próprio tema):

| Uso | Classe | Claro | Escuro |
|---|---|---|---|
| Fundo da caixa e da barra | `bg-surface` (barra `bg-surface/95 backdrop-blur`) | `#ffffff` | `#181818` |
| Borda | `border-line` | `#e5dede` | `rgb(46 46 46 / .6)` |
| Ícone parado | `text-ink-soft` | `#5f5354` | `#a4a4a4` |
| Hover do botão / fundo dos painéis | `bg-sunken` (painel `bg-sunken/60`) | `#f3f0f0` | `#262626` |
| Ativo | `bg-brand-soft text-brand` / escuro `dark:text-glow` | `#fbedec` / `#c2352b` | `#2c1917` / `#ef7d73` |
| Foco | `ring-2 ring-link/40` (botões `ring-link/60`) | `#c2352b` | `#ef7d73` |
| Dentro do limite / fora | `text-ok` / `text-warn font-semibold` | `#1f7a4d` / `#8a5a00` | `#4cc98f` / `#f0b04a` |

Tipografia: Inter (a do site). Barra de status e dicas `text-xs` (12 px); rótulos de painel `text-xs font-bold
tracking-wider uppercase`; campos `text-base` no celular (evita o zoom do iPhone) e `sm:text-sm`. Raios: caixa `rounded-xl`
(12 px), botões e campos `rounded-lg` (8 px), miniaturas `rounded-lg`. Sombra só no menu do nó:
`shadow-[0_8px_24px_-12px_rgba(0,0,0,.35)]`. Espaços: barra `px-2 py-1.5 gap-x-0.5 gap-y-1`; painéis `px-3 py-3 gap-3`;
folha `px-4 py-4 sm:px-6 sm:py-5`.

`tema.ts` do animeprofile (copiar assim):

```ts
// Tema do editor do cliente [SITE]: animeprofile (claro e escuro pelos tokens do app.css).
export const TEMA = {
  vars: { "--pe-acc": "var(--brand)", "--pe-suave": "var(--ink-soft)", "--pe-sel": "var(--brand-soft)" } as Record<string, string>,
  caixa: "rounded-xl border border-line bg-surface transition-shadow focus-within:ring-2 focus-within:ring-link/40",
  barra: "sticky top-[var(--altura-topo)] z-10 flex flex-wrap items-center gap-x-0.5 gap-y-1 rounded-t-xl border-b border-line bg-surface/95 px-2 py-1.5 backdrop-blur",
  botao: (ativo: boolean) =>
    `grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors duration-100 hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-link/60 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35 sm:size-9 ${ativo ? "bg-brand-soft !text-brand dark:!text-glow" : ""}`,
  divisor: "mx-1 h-5 w-px shrink-0 bg-line max-sm:hidden",
  previa: (ativo: boolean) =>
    `ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors sm:min-h-9 ${ativo ? "border-brand bg-brand text-white" : "border-brand text-brand hover:bg-brand-soft dark:text-glow"}`,
  painel: "pe-entra flex flex-col gap-3 border-b border-line bg-sunken/60 px-3 py-3",
  rotuloPainel: "text-xs font-bold tracking-wider text-ink-soft uppercase",
  campo: "h-11 w-full rounded-lg border border-line bg-surface px-3 text-base focus:ring-2 focus:ring-link/40 focus:outline-none sm:h-9 sm:text-sm",
  acao: "inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:brightness-110 sm:min-h-9",
  acaoSec: "inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-3 text-sm font-semibold hover:bg-sunken sm:min-h-9",
  faixaLink: "flex flex-wrap items-center gap-2 border-b border-line bg-sunken/40 px-3 py-1.5 text-xs",
  folha: "prose-ap min-h-[360px] max-w-none px-4 py-4 focus:outline-none sm:px-6 sm:py-5",
  status: "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-b-xl border-t border-line bg-sunken/50 px-3 py-2 text-xs text-ink-soft tabular-nums",
  ok: "text-ok",
  alerta: "font-semibold text-warn",
  aviso: "border-t border-line bg-warn-soft px-3 py-2 text-sm text-warn",
  miniatura: "relative overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-brand/60 focus-visible:ring-2 focus-visible:ring-link/60 focus-visible:outline-none",
  selo: "absolute top-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white",
  menuNo: "absolute top-2 right-2 z-10 flex gap-0.5 rounded-lg border border-line bg-surface/95 p-1 shadow-[0_8px_24px_-12px_rgba(0,0,0,.35)]",
  legenda: "mt-1.5 text-[0.8rem] text-ink-soft",
  dica: "text-xs text-ink-soft",
  linkDica: "font-semibold text-brand underline underline-offset-4 dark:text-glow",
};
```

**Respawnou** (só escuro; tokens do `@theme` em `app/app.css`): fundo `#060807` (`bg-ink`), barra e status `#0c110c`
(`bg-ink-2`), painéis `#111611` (`bg-ink-3`), texto `#eef3ea` (`text-paper`), suave `#8a9787` (`text-muted`), bordas
`#1c241a` / `#243022` (`border-line` / `border-line-soft`), destaque `#c8ff2e` (`acc`), alerta `#ffb020` (`warn`).
Cantos retos (o chanfro `chs` só no botão principal dos painéis); rótulos de texto em `font-mono text-[11px] font-bold
uppercase`; folha com `article-body` (Inter). `tema.ts` do respawnou: mesmas chaves, com estes valores:

```ts
vars: { "--pe-acc": "var(--color-acc)", "--pe-suave": "var(--color-muted)", "--pe-sel": "var(--color-ink-3)" },
caixa: "border border-line-soft bg-ink transition-colors focus-within:border-acc",
barra: "sticky top-[69px] z-10 flex flex-wrap items-center gap-1 border-b border-line bg-ink-2 px-2 py-1.5", // 69 = altura medida do cabeçalho
botao: (a) => `inline-flex size-11 shrink-0 items-center justify-center border border-transparent text-paper transition-colors duration-100 hover:border-acc hover:text-acc disabled:pointer-events-none disabled:opacity-35 sm:size-9 ${a ? "bg-acc !text-ink" : ""}`,
divisor: "mx-1 h-6 w-px shrink-0 bg-line-soft max-sm:hidden",
previa: (a) => `ml-auto inline-flex min-h-11 items-center gap-1.5 px-3 font-mono text-[11px] font-bold uppercase sm:min-h-9 ${a ? "bg-acc text-ink" : "border border-acc text-acc hover:bg-acc hover:text-ink"}`,
painel: "pe-entra flex flex-col gap-3 border-b border-line bg-ink-3 px-3 py-3",
rotuloPainel: "font-mono text-[11px] font-bold uppercase text-muted",
campo: "h-11 w-full border border-line-soft bg-ink px-3 text-base text-paper focus:border-acc focus:outline-none sm:h-9 sm:text-sm",
acao: "chs inline-flex min-h-11 items-center justify-center bg-acc px-4 font-mono text-[11px] font-bold uppercase text-ink sm:min-h-9",
acaoSec: "inline-flex min-h-11 items-center justify-center border border-line-soft px-3 font-mono text-[11px] font-bold uppercase text-paper hover:border-acc hover:text-acc sm:min-h-9",
faixaLink: "flex flex-wrap items-center gap-2 border-b border-line bg-ink-3 px-3 py-1.5 font-mono text-[11px]",
folha: "article-body min-h-[360px] px-4 py-5 focus:outline-none sm:px-6",
status: "flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line bg-ink-2 px-3 py-2 font-mono text-[11px] uppercase text-muted",
ok: "text-acc", alerta: "text-warn",
aviso: "border-t border-line bg-ink-2 px-3 py-2 text-sm text-warn",
miniatura: "relative overflow-hidden border border-line-soft bg-ink text-left hover:border-acc",
selo: "absolute top-1 left-1 bg-ink/90 px-2 font-mono text-[10px] font-bold text-paper",
menuNo: "chs absolute top-2 right-2 z-10 flex gap-px bg-ink/90 p-1",
legenda: "mt-1.5 font-mono text-[11px] text-muted",
dica: "text-xs text-muted",
linkDica: "font-mono text-[11px] font-bold uppercase text-acc underline",
```

`editor.css` (núcleo; usa só as variáveis `--pe-*`, postas no `style` da caixa com `TEMA.vars`):

```css
.pe-folha p.is-editor-empty:first-child::before { content: attr(data-placeholder); float: left; height: 0; pointer-events: none; color: var(--pe-suave); }
.pe-folha .ProseMirror-selectednode, .pe-no-sel { outline: 2px solid var(--pe-acc); outline-offset: 3px; }
.pe-folha a { text-decoration: underline; text-decoration-color: var(--pe-acc); text-underline-offset: 3px; cursor: text; }
.pe-folha .ProseMirror-gapcursor:after { border-top-color: var(--pe-acc); }
@keyframes pe-entra { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.pe-entra { animation: pe-entra 120ms ease-out; }
@media (prefers-reduced-motion: reduce) { .pe-entra { animation: none; } }
```

A folha recebe as duas classes: `TEMA.folha + " pe-folha"`. O `import "./editor.css"` fica no `EditorPedido.tsx` (vai junto
com o pedaço do editor, não com o site).

### Componentes

**Caixa do editor** — normal: borda fina; foco dentro: anel (animeprofile) / borda verde (respawnou). Carregando:
esqueleto (barra com quadrados pulsando + texto renderizado a 60 % de opacidade, `pointer-events-none`). Erro do pedaço:
aviso + modo simples. Vazio: placeholder "Escreva a matéria aqui. Use os botões acima para títulos, negrito, listas,
links, imagens e vídeo." Prévia aberta: folha some, quadro de prévia aparece no lugar.

**Botão da barra** — ícone 16 px centralizado; parado: cor suave; hover: fundo `sunken` e ícone forte (respawnou: borda e
ícone verdes); ativo (`aria-pressed=true`): fundo da marca suave e ícone na cor da marca (respawnou: fundo verde, ícone
preto); foco de teclado: anel; desativado: 35 % de opacidade, sem clique. "Mais" (só celular, ícone de reticências) fica
ativo enquanto a 2ª fileira está aberta. "Ver como fica": botão com contorno na cor da marca, ícone de olho + texto
("Ver como fica" ≥ sm; "Prévia" no celular); ativo vira cheio e o texto "Voltar a editar".

**Painel de link** — rótulo "LINK" à esquerda; campo do endereço (largura que sobra) e "Aplicar" na mesma linha no
computador, um embaixo do outro no celular; "Texto do link" só sem seleção; erro em `TEMA.alerta` logo abaixo do campo
(`aria-describedby`); limite: só a mensagem e "Fechar"; pé: aviso de publicidade em `TEMA.dica`. Enter aplica, Esc fecha
e devolve o foco à folha.

**Faixa do link** — "LINK" (suave) · URL (cortada, `max-w-[40ch] truncate`) · à direita "Editar", "Tirar" (cor de
alerta), "Abrir" com ícone de seta para fora.

**Painel de imagem** — rótulo "IMAGEM NO TEXTO"; grade `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2`; cada quadro é um
botão com a miniatura 16:9 (`object-cover`), número da imagem no selo e, abaixo, "Inserir aqui" (ou "Já está no texto",
com o quadro a 50 % e sem clique); quadro "Enviar imagem": borda tracejada, ícone `image-plus`, texto em 2 linhas; enviando:
ícone `loader-circle` girando (`animate-spin motion-reduce:animate-none`) e "Enviando…"; limite: quadro sem borda
tracejada, só o texto do limite. Pé com a frase da capa e o erro do envio.

**Painel de vídeo** — rótulo "VÍDEO DO YOUTUBE" (ou "TRAILER DO YOUTUBE"); campo + "Inserir"; erro abaixo; com vídeo já no
texto, só a mensagem.

**Nó de imagem na folha** — `figure` com a imagem na largura da folha (`rounded-xl` no animeprofile, reta no respawnou),
legenda = crédito informado na seção 03 (`TEMA.legenda`) ou, sem crédito, "Sem crédito · preencha na seção 03" em itálico
suave. Selecionado: contorno de 2 px na cor da marca + menu no canto superior direito com 3 botões de ícone (seta para
cima "Subir", seta para baixo "Descer", lixeira "Tirar do texto"; no computador o rótulo aparece ao lado do ícone, no
celular só o ícone com 44 px). Imagem quebrada/removida: quadro tracejado 16:9 com o aviso.

**Nó de vídeo na folha** — miniatura 16:9 a 70 % de opacidade, círculo/quadrado de "play" de 56 px na cor da marca no
centro (ícone branco no animeprofile, preto no respawnou), faixa embaixo à esquerda "YouTube · youtu.be/{id}". Selecionado:
contorno + o mesmo menu (Subir, Descer, Tirar).

**Barra de status** — itens separados por "·"; números em `tabular-nums`; o que está fora do pacote fica em alerta com o
porquê ("acima do limite", "mínimo 150"); "N imagens vão entrar sozinhas" em suave. Não quebra a página no celular
(`flex-wrap`).

**Aviso temporário** (colagem, envio de imagem) — faixa acima da barra de status por 6 s, `aria-live="polite"`.

### Reuso (caminhos)

- Desenho e comportamento da barra: `animeprofile/app/components/admin/EditorTexto.tsx` (classes `botao`, `divisor`,
  "Mais" com `max-sm:hidden`, `limparColado`).
- Conversor, citação, nós atômicos, mover bloco, roving da barra, painel de link, `idDoYoutube`, `depoisDoBloco`,
  `Limite`, esqueleto: `respawnou/app/editor/` (`converter.ts`, `extensoes.ts`, `nos.tsx`, `EditorVisual.tsx`, `Corpo.tsx`).
- Regras e limites: `app/patrocinado/formato.ts`, `checagem.ts`, `precos.ts`, `config.ts` (`PACOTES`, `ENCURTADORES`),
  `vitrine.ts` (`youtubeId`).
- Formulário: `app/components/patrocinado/form-ui.tsx` (`Grupo`, `inputCls`, `rotulo`) nos dois sites; prévia:
  `blocosParaHtml` + `prose-ap` (animeprofile), `BodyBlock sponsored` + `article-body` (respawnou).
- Ícones: desenhos do `lucide-react` (já no animeprofile), copiados como SVG.

### Critério de pronto (olhar na tela)

- **1440 px, animeprofile claro e escuro:** a barra cabe em 1 linha, com os mesmos ícones e espaçamentos do editor de
  `/admin/posts/novo` (abrir lado a lado); "Mais" não aparece; ao rolar, a barra gruda logo abaixo do topo do site; B, I,
  Título, Lista e Link acendem conforme o cursor; a folha tem a fonte e os espaços da matéria publicada; imagem selecionada
  com contorno vermelho (claro) / salmão (escuro) e o menu no canto.
- **390 px:** a página não rola de lado; a barra tem no máximo 2 linhas com botões de 44 px; "Mais" mostra Refazer,
  Subtítulo, Citação e Vídeo; os painéis ocupam a largura toda; a grade do painel de imagem tem 2 colunas; a barra de
  status quebra sem cortar texto; campos não dão zoom ao tocar.
- **Respawnou 1440 e 390 px:** mesma disposição, botões retos, ativo em verde-limão com ícone preto, rótulos mono
  maiúsculos, a folha igual a uma matéria do site.
- Com só a capa e pacote pequena: o botão Imagem abre o painel com "Enviar imagem"; depois de enviar, a imagem aparece no
  ponto do cursor e a status mostra "2 / 2 imagens"; o quadro de envio vira o texto do limite.
- O pedaço do editor só aparece no carregamento do link do cliente (aba Rede), nunca na home ou numa matéria.

---

## Riscos e cuidados

- **Duas versões do `@tiptap/core`** no animeprofile quebram o editor do painel e o do cliente. Instalar os avulsos na
  versão exata do `@tiptap/react` instalado e conferir `npm ls @tiptap/core`. Testar `/admin/posts/novo` depois da fatia 2.
- **Perda de texto na conversão** (o maior risco): o conversor só entra na tela depois dos testes de ida e volta (fatia 2).
  Na fatia 3, abrir 3 pedidos reais/de teste e enviar sem mexer: o `body_text` gravado tem que ser igual ao de antes (fora
  a troca dos links do campo pelos links no texto, nos pedidos antigos) e o `content_html`/`body` do rascunho igual
  (comparar no banco antes e depois).
- **Botões e Enter dentro do `<Form>`**: `type="button"` sempre; Enter nos campos dos painéis com `preventDefault`;
  campos dos nós/painéis sem `name`.
- **SSR e hidratação**: nada de `@tiptap/*` importado fora de `EditorPedido.tsx`, `extensoes.ts` e `nos.tsx` (e esses só
  pelo `lazy`). `converter.ts`, `CampoMateria.tsx` e `tema.ts` sem Tiptap. Esqueleto igual no servidor e no 1º render.
- **Servidor nunca confia no navegador**: ele recebe só texto; continua valendo `validarEnvio` (palavras, links do texto +
  campo, https, imagens do próprio pedido por id, vídeo só YouTube, HTML recusado, teto de 40 mil caracteres);
  `limparTexto` transforma link não https em texto; a página pública põe `rel="sponsored"` em todo link externo (não
  depende do editor). Nenhuma rota nova.
- **Pedidos antigos**: o campo `links` continua lido no servidor; o editor converte os achados em link no texto e manda os
  não achados como campos ocultos (vão para "Saiba mais", como hoje). Vídeo sem marca: o editor põe depois do 1º parágrafo,
  o mesmo lugar do servidor.
- **Mesmo rótulo duas vezes**: o editor bloqueia dois links com o mesmo texto; o servidor usa o link do texto (exato) e só
  o campo antigo depende de "1ª ocorrência".
- **React Router**: a action e o loader não mudam de forma; `npm run build` antes do push (rota com `lazy` dentro do
  componente, não no `routes.ts`).
- **Tailwind v4**: as classes do `tema.ts` são lidas por estarem em arquivo do projeto; não montar classe por pedaço de
  texto (`"bg-" + cor`).
- **Vitest no Windows**: rodar a partir de `C:\` maiúsculo.
- **Sem migration**. Se parecer necessária, parar e perguntar.

## Como verificar

1. `npx tsx --tsconfig tsconfig.json app/patrocinado/patrocinado.teste.ts` e
   `npx tsx --tsconfig tsconfig.json app/patrocinado/editor/editor.teste.ts` → sem erro (nos dois sites).
2. `npm run typecheck`; animeprofile: Vitest a partir de `C:\` (o conjunto todo); respawnou: `npm run test:editor`.
3. `npm run build` verde.
4. Pedaço do editor: depois do build, `Get-ChildItem build/client/assets -Filter "EditorPedido*"` existe, e
   `Select-String -Path build/client/assets/*patrocinado-pedido*.js -Pattern "ProseMirror"` **não** acha nada (o Tiptap
   está só no pedaço lazy). No navegador, aba Rede: home e uma matéria não baixam `EditorPedido-*.js`.
5. Roteiro em `npm run dev` com um pedido de teste (criar em `/admin/patrocinado`):
   1. pacote pequena, só a capa → Imagem → "Enviar imagem" → entra no cursor; tentar uma 3ª → mensagem de limite;
   2. selecionar uma palavra → Link → `http://x.com` dá erro; `https://exemplo.com.br` aplica; 2º link → mensagem de limite;
   3. Vídeo com `https://youtu.be/<id>` → nó no cursor; Subir/Descer; 2º vídeo → mensagem;
   4. colar um trecho do Google Docs com link, imagem, cor e tabela → só texto, títulos e listas; aviso dos links/imagens;
   5. "Ver como fica" → capa, título, imagem e vídeo no lugar, link, "Este conteúdo é publicidade de ...";
   6. enviar → página "em análise"; no painel do pedido, o link aparece "no texto"; o rascunho (`/admin/posts/<id>`) tem o
      link, a imagem e o vídeo no lugar; na matéria publicada (teste de R$ 1 ou prévia), o link sai com `rel="sponsored"`;
   7. um pedido criado **antes** do deploy (com link no campo e vídeo) em "ajuste" → abre com o link marcado e o vídeo
      depois do 1º parágrafo; reenviar sem mexer → `content_html` do rascunho igual ao anterior;
   8. "Usar modo simples" e voltar: o texto continua igual;
   9. 390 px e 1440 px, claro e escuro (animeprofile), e respawnou; teclado: Tab chega na barra, setas andam, Ctrl+B/I/K.
6. Depois do deploy, repetir o item 5.1, 5.2 e 5.6 em produção com o e-mail do dono.

## Perguntas em aberto (nenhuma bloqueia; sem resposta, vale a recomendação)

1. **Botões só com ícone (igual ao painel) ou ícone + palavra em Link/Imagem/Vídeo?** Recomendo **só ícone**, como o dono
   pediu ("no mesmo formato"), com dica ao passar o mouse e a frase de ajuda embaixo do editor.
2. **A capa pode ir para o meio do texto?** Recomendo **não**: ela já aparece no topo da matéria; repetir pesa a página.
3. **Cópia no navegador do texto não enviado (fatia 7)?** Recomendo **sim** (pequena e evita perder texto longo).
4. **Salvar rascunho no servidor sem mandar para análise** (para continuar em outro aparelho)? Recomendo **depois**, só se
   algum cliente pedir: exige um estado novo no pedido.
5. **Ordem:** animeprofile primeiro (é onde o dono viu o problema e é a referência visual), respawnou logo depois.
   Recomendo assim.
