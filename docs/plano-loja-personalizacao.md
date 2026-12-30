# Plano: Loja de personalização (perfil e conta)

Plano temporário, escrito em 2026-12-08 pelo planejador, a pedido do dono. Continua o [plano-loja-coins.md](plano-loja-coins.md)
(fatias 0 a 5 feitas: `/loja` com molduras, cores do nome e emblemas, migrations 035 e 036). Próxima migration livre: **037**
(conferir `db/migrations/` antes de cada fatia; se o número já existir, usar o próximo e corrigir aqui).

**Escopo fechado pelo dono:** só formas de PERSONALIZAR o perfil e a conta. O dono aprovou (2026-12-08) os 4 tipos do pedido inicial
(título, capa, efeito do nome, estilo do comentário) e mais 15 ideias (forma do avatar, aura, mascote, cor de destaque, fundo, modelos de
perfil, efeito de visita, fonte da bio, favoritos extras, status do dia, pílula do nome, ícone da curtida, assinatura, cor da marca do site,
cartão para compartilhar). **Requisito central:** cada recurso liga e desliga sozinho no painel (`/admin/sistemas`), com "Para mim" e
"Para todos", nascendo DESLIGADO, para o dono testar um por um e tirar o que não gostar.

## Objetivo

Transformar a Loja numa loja de personalização com ~20 recursos, cada um um "sistema" próprio com os dois interruptores já existentes, todos
pelo mesmo fluxo (provar, comprar pela porta única `operacao`, posse, equipar) e mostrados no perfil, nos comentários e na conta só quando o
recurso está aberto para quem vê. Desligar esconde; nunca apaga posse nem escolha.

## Contexto (o que existe hoje)

| Peça | Situação | Onde |
|---|---|---|
| Catálogo | `profile_frames` (molduras) e `cosmetic_items` (`kind` `cor`/`emblema`, `VARCHAR(8)`, `value`, `value_light`, `tint`, promo, sem período de venda) | migrations 020, 035, 036 |
| Posse | uma tabela por tipo (`user_profile_frames`, `user_name_colors`, `user_nick_emblems`), importadas | migration 020 |
| Equipado | `user_equipped`, uma coluna por slot (moldura, cor, emblema, especiais) | migration 020 |
| Regras puras | `TipoLoja`, `grupoDe`, `ROTULO_GRUPO`, `aVenda`, `precoFinal`, `estadoItem` | `app/lib/loja/regras.ts` |
| Estilos | `estiloMoldura`, `estiloCor`, `ICONES_EMBLEMA` (lucide) | `app/lib/visual.ts` |
| Servidor | `catalogoLoja` (cache 60 s), `itemLoja`; `estadoLoja`, `comprarItem`, `equipar` (mapa `TABELA` por tipo); `visuaisDe` (cache 60 s **por conta**, até 5 consultas por conta) | `app/server/loja/*.server.ts` |
| Tela | `/loja`: `Abas` com 3 tipos, `FiltrosLoja` (grupos + "Tudo/Cabe/Meus"), `CartaoItem` (`Previa` por tipo), `PainelVisual`, `ConfirmarCompra`, `EmblemasEspeciais` | `app/routes/loja.tsx`, `app/components/loja/*` |
| Onde aparece | `CabecalhoPerfil` (moldura, cor, emblemas), `ItemComentario` (cor, emblemas; `AutorExibido.visual`), Editar perfil (seção "Visual" com link) | `app/components/perfil/CabecalhoPerfil.tsx`, `app/components/comentarios/ItemComentario.tsx`, `app/server/comentarios/leitura.server.ts`, `app/routes/configuracoes.tsx` |
| Quando aparece | só com o sistema **Loja** aberto para quem pede (`sistemaAbertoPara(request, "loja")`) | `app/routes/perfil-publico.tsx` linha 27, `app/routes/post.tsx` linha 53, `app/routes/api.comentarios.ts` linha 21 |
| Interruptores | `app/lib/sistemas.ts` (17 sistemas, `GRUPOS_SISTEMA` com 6 grupos, campo `grupo`), `system_config` `sistema.<id>`, `lerSistemas` (cache 30 s), `sistemaAbertoPara`, `portaoSistema`, `useSistemas` no cliente; tela `/admin/sistemas` lista **um `Cartao` por grupo** com `LinhaSistema` e 3 números no topo (No ar, Só você, Desligados) | `app/server/sistemas/sistemas.server.ts`, `app/routes/admin/sistemas.tsx` |
| Testes que travam o catálogo | `tests/sistemas.test.ts` (arquivos listados chamam o portão; `!telaExiste` ⇒ `todos = false`), `tests/sistemas-db.test.ts` (espera **17** linhas `sistema.%`) | `tests/` |
| Animação reduzida | regra global em `app/app.css` (`animation-duration: 0.01ms`) — com `infinite` isso pisca; o `.ap-emblema-animado` depende dela | `app/app.css` linhas 382-393 |
| Tokens da marca | `--brand`, `--brand-soft`, `--link`, `--glow`, `--gradient-brand`, `--shadow-glow` em `:root` e `[data-theme="dark"]`; `@theme inline` (`bg-brand` vira `var(--brand)` direto, então **sobrescrever a variável num trecho da página funciona**) | `app/app.css` linhas 16-78 e 115 |
| Favoritos | `anime_favorites` (`pinned_position`), lidos até 12; a seção Top animes saiu do perfil (componente `AnimesFavoritos` sem uso) | `app/server/perfil/perfil.server.ts` linhas 81 e 138 |

**Dados de produção para os preços** (AP Coins, 49 contas): a maioria tem 2–3 mil; 30 têm ≥ 300; 20 têm ≥ 900; só 4 têm ≥ 15.000. O check-in
rende ~6.000 por ciclo de 30 dias. Regra deste plano: **quase tudo novo cabe em 300–3.000**; prestígio até 6.000.

## Decisões deste plano (recomendadas; as que são do dono estão em "Perguntas")

| Ponto | Decisão | Por quê |
|---|---|---|
| Interruptor por recurso | Cada recurso vira um sistema `p-<recurso>` em `app/lib/sistemas.ts`, grupo novo **"Personalização"**, `requer: ["loja"]`, sem rotas próprias (`rotas: []`, `arquivos: []`), padrão **DESLIGADO**. Molduras, cores e emblemas ganham `p-moldura`, `p-cor`, `p-emblema` com padrão **LIGADO** (nada muda no ar) | Reusa os dois interruptores, o cache de 30 s, o histórico e a prévia do admin; nada novo para aprender |
| Regra de visibilidade | Recurso visível para quem pede = **Loja aberta E `p-<recurso>` aberto** para essa pessoa (mesma regra "todos sem cookie / admin com cookie") | Uma regra só, já testada |
| Desligar | Esconde de todos os lugares (Loja, perfil, comentários, cartão, API), **filtrando na saída**; não toca em `user_cosmetics`, `user_slots` nem `user_equipped` | Religar traz tudo de volta; o cache `visuaisDe` guarda o visual completo e o filtro é por pedido |
| Catálogo | Todos os tipos novos em `cosmetic_items` (novo `kind`, `kind` vai para `VARCHAR(12)`), com período de venda (`available_from/until`) | Mesmo formato, mesmo painel, mesma regra de preço |
| Posse dos tipos novos | **Uma tabela genérica** `user_cosmetics (user_id, kind, item_id, price_paid, unlocked_at)` | 18 tabelas iguais seriam ruído; as 3 antigas ficam porque têm posse importada |
| Equipado dos tipos novos | **Uma tabela genérica** `user_slots (user_id, slot, item_id, expires_at)` em vez de 18 colunas em `user_equipped` | Recurso novo não exige `ALTER TABLE`; uma consulta traz tudo |
| Valores visuais | `cosmetic_items.value` guarda **uma chave** de um registro no código (capa, efeito, forma, aura, fundo, modelo...), nunca CSS cru; cores extras (`tint`, `value_light`) só `#rrggbb` validado | Nada do banco vira CSS sem passar por lista fechada; chave desconhecida = não vende e não aparece |
| Textos | Título e status vêm só do catálogo (`label`), saem como texto do React; a assinatura (único texto livre) só aparece depois de aprovada | Nada de texto do usuário fora da assinatura moderada |
| Loja com ~20 tipos | Navegação em **áreas** (Foto · Nome · Perfil · Comentários · Conta), cada área com chips de tipo; grupos (Simples · destaque · De recompensa) ficam como uma linha de links menor | 20 abas não cabem; área = "onde aparece" |
| Grupo sem itens | Chip de grupo com 0 itens some (menos "Simples") | Quase nenhum tipo novo tem item de recompensa agora |
| `visuaisDe` | Passa a carregar **em lote** (uma consulta por tabela para todas as contas pedidas) e guarda cada conta no cache de 60 s | Página de matéria com 40 autores fazia até 200 consultas |
| Animação | Toda animação nova tem versão "parada" (classe `ap-parado`) usada em `prefers-reduced-motion` e nos comentários | Acessibilidade e página leve |
| Cartão para compartilhar | Gerado **no navegador** (`<canvas>`), sem dependência nova | Sem custo no servidor; `sharp` fica de fora |

## Arquivos afetados (visão geral; cada fatia lista os seus)

**Novos**
- `db/migrations/037_personalizacao_sistemas.sql`, `038_loja_mais_itens.sql`, `039_personalizacao_base.sql` e uma migration de itens por recurso (040 em diante)
- `app/lib/loja/recursos.ts` (puro: `RECURSOS`, `AREAS`, `filtrarVisual`, `recursoDoTipo`)
- `app/lib/visual-registro.ts` (puro, sem lucide: `TONS_TITULO`, `CAPAS`, `EFEITOS_NOME`, `FORMAS_COMENTARIO`, `FORMAS_AVATAR`, `AURAS`, `PALETAS`, `FUNDOS`, `MODELOS`, `VISITAS`, `FONTES_BIO`, `PILULAS`, `MODELOS_CARTAO`, `HEX`, `chaveValida`, `combinarNome`, `contraste`)
- `app/server/loja/recursos.server.ts` (`recursosAbertos(request)`)
- `app/components/visual/TituloPerfil.tsx`, `CapaPerfil.tsx`, `AuraAvatar.tsx`, `EfeitoVisita.tsx`, `StatusPerfil.tsx`, `ComentarioExemplo.tsx`
- `app/components/perfil/CartaoCompartilhar.tsx` (+ `app/lib/cartao-canvas.ts`)
- `app/components/loja/NavLoja.tsx` (áreas + tipos)
- `tests/loja-recursos.test.ts`, `tests/visual-registro.test.ts`

**Alterados** (ao longo das fatias)
- `app/lib/sistemas.ts`, `app/routes/admin/sistemas.tsx`, `tests/sistemas.test.ts`, `tests/sistemas-db.test.ts`
- `app/lib/loja/regras.ts`, `app/lib/visual.ts`, `app/server/loja/catalogo.server.ts`, `loja.server.ts`, `visual.server.ts`
- `app/routes/loja.tsx`, `app/components/loja/CartaoItem.tsx`, `PainelVisual.tsx`, `FiltrosLoja.tsx`, `tipos.ts`
- `app/components/visual/AvatarMoldura.tsx`, `NomeVisual.tsx`, `app/components/perfil/CabecalhoPerfil.tsx`, `app/routes/perfil-publico.tsx`
- `app/components/comentarios/ItemComentario.tsx`, `app/server/comentarios/leitura.server.ts`, `app/lib/comentarios-regras.ts`, `app/routes/post.tsx`, `app/routes/api.comentarios.ts`
- `app/routes/api.eu.ts`, `app/root.tsx` (só a fatia da cor da marca), `app/app.css`
- `app/server/admin/usuarios.server.ts` (ficha do usuário lista a posse nova)
- Docs: `README.md`, `decisoes.md`, `banco-de-dados.md`, `design.md`

---

## Mecanismo de liga/desliga (fatia 0, a base de tudo)

### Catálogo (`app/lib/sistemas.ts`)
- `GRUPOS_SISTEMA` ganha **"Personalização"** (último).
- `Sistema` ganha o campo opcional `recurso?: Recurso` (o tipo da Loja que ele controla).
- 21 sistemas novos (ids com prefixo `p-`), todos `grupo: "Personalização"`, `icone: Palette` (um só ícone para o grupo), `conta: "sim"`,
  `rotas: []`, `arquivos: []`, `requer: ["loja"]`, `telaExiste: false` até a fatia do recurso ir ao ar (aí vira `true`):

| id | nome na tela | desc | padrão |
|---|---|---|---|
| `p-moldura` | Molduras | Moldura em volta da foto. | LIGADO |
| `p-cor` | Cor do nome | Cor sólida ou degradê no nome. | LIGADO |
| `p-emblema` | Emblemas | Ícone ao lado do nome (e os especiais). | LIGADO |
| `p-forma` | Forma do avatar | Foto quadrada, hexágono, estrela... | DESLIGADO |
| `p-destaque` | Cor de destaque | Botões, links e bordas do perfil público. | DESLIGADO |
| `p-visita` | Efeito de visita | Pétalas, neve ou estrelas ao abrir o perfil. | DESLIGADO |
| `p-cartao` | Cartão para compartilhar | Imagem do perfil para Instagram. | DESLIGADO |
| `p-titulo` | Título | Frase curta abaixo do nome. | DESLIGADO |
| `p-comentario` | Estilo do comentário | Borda ou realce nos comentários. | DESLIGADO |
| `p-capa` | Capa da Loja | Capas em degradê e padrões. | DESLIGADO |
| `p-efeito` | Efeito do nome | Brilho, neon, arco-íris, glitch. | DESLIGADO |
| `p-aura` | Aura do avatar | Brilho colorido atrás da foto. | DESLIGADO |
| `p-pilula` | Pílula do nome | Fundo colorido atrás do nome. | DESLIGADO |
| `p-curtida` | Ícone da curtida | Estrela, flor ou raio no lugar do coração. | DESLIGADO |
| `p-fundo` | Fundo do perfil | Textura sutil atrás do perfil. | DESLIGADO |
| `p-fonte` | Fonte da bio | Manuscrita, pixel, serifada ou display. | DESLIGADO |
| `p-status` | Status do dia | Frase de uma lista, vale 24 h. | DESLIGADO |
| `p-favoritos` | Favoritos extras | Mais vagas de animes favoritos. | DESLIGADO |
| `p-modelo` | Modelo do perfil | Clássico, Mangá ou Cinema. | DESLIGADO |
| `p-assinatura` | Assinatura | Frase própria nos comentários (moderada). | DESLIGADO |
| `p-marca` | Cor do site | A cor da marca do site só para a pessoa. | DESLIGADO |

(O mascote, que precisa de arte, **não** entra no catálogo agora.)

### Tela `/admin/sistemas` (aguenta as 21 linhas)
- Hoje é um `Cartao` por grupo com `divide-y`; 21 linhas num cartão cabem, mas empurram o resto. Mudança: o grupo "Personalização" vira
  `<details open>` dentro do `Cartao` (o `summary` com o texto `text-sm text-ink-soft` "N de 21 para todos · M só para você"), o resto da
  tela igual. Sem busca (21 linhas com nome claro não pedem).
- Os 3 números do topo (No ar, Só você, Desligados) passam a contar **só os grupos que não são "Personalização"** (senão 18 desligados
  dominam o número). O resumo da Personalização fica no `summary`.
- `LinhaSistema` já mostra o aviso de dependência ("Precisa de Loja ligado..."): nada a mudar.

### Servidor (`app/server/loja/recursos.server.ts`)
```ts
// Quais recursos de personalização quem pede enxerga. Lê os interruptores UMA vez e a sessão do admin no máximo uma vez.
export async function recursosAbertos(request: Request): Promise<Set<Recurso>>
```
- `const e = await lerSistemas()`; Loja fechada para todos e sem prévia → conjunto vazio.
- `precisaAdmin` = algum entre `loja` e os `p-*` está com `admin && !todos`; só então `temCookieAdmin(request) && await isAdmin(request)`.
- Recurso entra se (`loja` aberto) E (`p-<recurso>` aberto) para essa pessoa. Não lança.
- Página pública continua sem ler sessão de usuário (só o cookie do admin, como `sistemaAbertoPara`).

### Filtro (puro, `app/lib/loja/recursos.ts`)
- `filtrarVisual(v: VisualConta, abertos: Set<Recurso>): VisualConta` apaga os campos dos recursos fechados (`moldura`, `cor`, `emblema`
  e `especiais`, `titulo`, `capa`, `efeito`, ...). Testado campo a campo.
- Usado em: `perfil-publico.tsx` (troca o `sistemaAbertoPara(request, "loja")` por `recursosAbertos` + `filtrarVisual`), `leitura.server.ts`
  (recebe o conjunto no lugar do booleano `comVisual`), `api.comentarios.ts`, `post.tsx`, `/api/eu`, `/loja`.
- `/loja`: o loader devolve `abertos` e o catálogo **só dos tipos abertos**; a `action` recusa comprar/equipar tipo fechado com
  `ErroEconomia("indisponivel", "Este item não está disponível agora.", 404)`.
- Cliente: o que só existe no navegador (botão do cartão, cor do site) usa `useSistemas()` com `sistema("loja").visivel && sistema("p-x").visivel`.

### Desligar, religar e remover
- **Desligar** ("Para todos" e "Para mim" desligados): o recurso some da Loja (aba e itens), do perfil, dos comentários, da API e do cartão
  em até ~3 min (cache dos sistemas 30 s + cache das páginas). Nenhuma linha é apagada; o que estava equipado continua gravado.
- **Religar:** volta exatamente como estava (mesma posse, mesmo equipado).
- **Remover de vez** (tirar o código do recurso): ver pergunta 1. Recomendado: reembolso integral em AP Coins do `price_paid` pela porta
  única (`operacao(userId, "reembolso", "reembolso:<kind>:<item>:<user>", ...)`, `wallet_ledger.source = 'reembolso'`), aviso no sino,
  posse mantida (não apaga linhas) e os itens com `active = 0`. Isso é um script/tela de painel **só quando o dono decidir remover algo**;
  enquanto o recurso está em teste só "Para mim", ninguém comprou.

---

## Modelo de dados (fatia 2)

```sql
-- 039: base da personalização (docs/plano-loja-personalizacao.md). Tipos novos no mesmo catálogo; posse e equipado genéricos.
ALTER TABLE cosmetic_items
  MODIFY kind VARCHAR(12) CHARACTER SET ascii NOT NULL,
  ADD COLUMN available_from DATETIME(3) NULL AFTER promo_until,   -- venda sazonal (efeito de visita "Neve" etc.)
  ADD COLUMN available_until DATETIME(3) NULL AFTER available_from;

CREATE TABLE IF NOT EXISTS user_cosmetics (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  kind VARCHAR(12) CHARACTER SET ascii NOT NULL,
  item_id VARCHAR(64) CHARACTER SET ascii NOT NULL,
  price_paid INT NOT NULL DEFAULT 0,
  unlocked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, kind, item_id),
  KEY user_cosmetics_item (kind, item_id),
  CONSTRAINT user_cosmetics_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_slots (
  user_id CHAR(36) CHARACTER SET ascii NOT NULL,
  slot VARCHAR(12) CHARACTER SET ascii NOT NULL,          -- = kind do item (titulo, capa, efeito, ...)
  item_id VARCHAR(64) CHARACTER SET ascii NOT NULL,
  expires_at DATETIME(3) NULL,                            -- só o status do dia (24 h)
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, slot),
  CONSTRAINT user_slots_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```
- Nada de `ADD COLUMN IF NOT EXISTS` (os testes usam MySQL 8.4).
- `economy_ops.kind = 'loja'` continua; o `wallet_ledger.source` continua `loja`.
- Tirar um item = `DELETE FROM user_slots WHERE user_id = ? AND slot = ?`.
- `favoritos` (vagas extras) é **só posse** (não tem slot): o total de vagas = 5 + soma de `value` dos itens `favoritos` que a conta tem.

### Tipos (`app/lib/loja/regras.ts`)
```ts
export type TipoLoja = "moldura" | "cor" | "emblema" | "titulo" | "capa" | "efeito" | "comentario" | "forma" | "aura" | "destaque"
  | "fundo" | "modelo" | "visita" | "fonte" | "favoritos" | "status" | "pilula" | "curtida" | "assinatura" | "marca" | "cartao";
export const TIPOS_ANTIGOS = ["moldura", "cor", "emblema"] as const; // posse e equipado nas tabelas importadas
```
- `ItemLoja.visual` ganha `chave?: string` (a chave do registro), `tom?: string` (já existe), `corClara?: string | null` (já existe),
  `qtd?: number` (favoritos). `ItemLoja.categoria` aceita também `"especial"` para os tipos novos (é o "destaque").
- `grupoDe`: tipos novos → recompensa se `nivel != null || categoria === "evento"`; destaque se `categoria` é `especial` ou `animada`;
  senão simples.
- `ROTULO_GRUPO` (primeiro é sempre "Simples", último sempre "De recompensa"): titulo "Raros"; capa "Estampadas"; efeito "Intensos";
  comentario "Com realce"; forma "Especiais"; aura "Pulsantes"; destaque "Especiais"; fundo "Temáticos"; modelo "Especiais";
  visita "Sazonais"; fonte "Especiais"; favoritos "Grandes"; status "Raros"; pilula "Especiais"; curtida "Especiais";
  assinatura "Especiais"; marca "Especiais"; cartao "Especiais".
- `aVenda` ganha: `chaveValida(tipo, visual.chave, visual)` do registro (chave desconhecida, `tint`/`value_light` fora de `^#[0-9a-f]{6}$`
  quando o tipo exige cor → **não vende**). O teste de moldura com `/media/` continua.
- `estadoItem`: igual. `favoritos` comprado vira `tem` (não tem "Usar"; o botão vira texto "Ativo").

### Servidor
- `catalogo.server.ts`: `deCosmetico` aceita qualquer `kind` de `TIPOS` (kind desconhecido é ignorado); `sub` por tipo (tabela "Subtítulo"
  abaixo); `de`/`ate` de `available_from/until`.
- `loja.server.ts`: `TABELA` vira função `posse(tipo)`: antigos → tabelas de hoje; novos → `user_cosmetics` com `AND kind = ?`. `equipar`
  para tipos novos grava/apaga em `user_slots`; `estadoLoja` lê `user_cosmetics` e `user_slots` numa consulta cada e devolve
  `tem: Record<TipoLoja, string[]>` e `equipado: Record<TipoLoja, string | null> & { especiais: string[] }`.
- `visual.server.ts`: `visuaisDe(ids)` em lote: separa os ids que não estão no cache, faz **uma** consulta por fonte com `user_id IN (...)`
  (`user_equipped`; molduras; cores; emblemas; especiais; `user_slots JOIN cosmetic_items` com `user_cosmetics` para conferir posse;
  status com `expires_at > NOW(3)`), monta e grava cada conta no cache (`cached` não serve para gravar em lote: acrescentar
  `guardar(key, ttl, valor)` em `app/server/cache.server.ts`). `VisualConta` ganha os campos abaixo (todos opcionais):

```ts
titulo?: { texto: string; tom: string; raro: boolean };
capa?: { chave: string };                       // chave de CAPAS (ou "/media/cosmeticos/capas/..." no futuro)
efeito?: { chave: string; tom: string | null };
comentario?: { forma: string; cor: string; corClara: string | null };
forma?: { chave: string };
aura?: { chave: string; cor: string };
destaque?: { chave: string };                   // chave de PALETAS
fundo?: { chave: string };
modelo?: { chave: string };
visita?: { chave: string };
fonte?: { chave: string };
favoritos?: { vagas: number };
status?: { texto: string; ate: string };
pilula?: { cor: string; corClara: string | null };
curtida?: { chave: string };
assinatura?: { texto: string };                 // só aprovada
marca?: { chave: string };
cartao?: { chave: string };
```

---

## Loja com áreas (fatia 2, junto da base)

**Direção visual:** a mesma vitrine calma de hoje (`PageHeader` + `CARTAO`, sem ícones decorativos nos títulos, sem emojis, sem degradês
na casca). O que muda é só a navegação. Hierarquia: (1) "Seu visual" e o saldo; (2) a grade; (3) navegação e filtros.

- **Áreas** (componente `Abas` de `~/components/base`, links reais): Foto · Nome · Perfil · Comentários · Conta. Área sem nenhum tipo
  aberto não aparece. URL: `?area=foto|nome|perfil|comentarios|conta` (padrão: a primeira com tipo aberto).

| Área | Tipos (nesta ordem) |
|---|---|
| Foto | Molduras, Formas, Auras |
| Nome | Títulos, Cores, Efeitos, Emblemas, Pílulas |
| Perfil | Capas, Destaque, Fundos, Modelos, Efeitos de visita, Fontes da bio, Status, Favoritos |
| Comentários | Estilos, Curtida, Assinatura |
| Conta | Cor do site, Cartões |

- **Tipos da área** (novo `NavLoja`, logo abaixo das `Abas`, `mt-3`): fila de pílulas `inline-flex min-h-10 items-center rounded-full border
  px-3.5 text-sm font-semibold` (ativa `border-brand/60 bg-brand-soft text-brand dark:text-glow`, outras `border-line bg-surface text-ink-soft
  hover:text-ink`), com rolagem horizontal no celular (`flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]`). Uma área com 1 tipo não
  mostra a fila. URL `?tipo=<plural>` (ex.: `titulos`). **Compatibilidade:** `?aba=molduras|cores|emblemas` continua funcionando (vira
  área + tipo).
- **Grupos** (o que hoje são as pílulas do `FiltrosLoja`): passam a links de texto `text-sm font-semibold` separados por "·", ativo
  `text-ink underline underline-offset-4`, outros `text-ink-soft hover:text-ink`; com a contagem `tabular-nums opacity-70`. Grupo vazio some
  (menos Simples). O seletor "Tudo · Cabe no saldo · Meus itens" fica igual, à direita.
- **`PainelVisual`** vira um **mini perfil**: faixa `h-20 rounded-xl` com a capa (equipada ou provada; sem capa, o fundo padrão do perfil
  `bg-night` com o radial da marca), avatar 104 px (`AvatarMoldura`, com forma e aura) `-mt-12` centralizado, `NomeVisual` (cor, efeito,
  pílula, emblemas), `TituloPerfil` e `StatusPerfil` abaixo. Com a área Comentários ativa ou um item de comentário em prova: um
  `ComentarioExemplo` (avatar 28 px + nome + texto "Esse episódio foi incrível!" com o estilo, o ícone de curtida e a assinatura).
  A lista "o que você usa" mostra **só os encaixes com item** (rótulo · nome · "Tirar"), máximo 8 linhas e o link "ver tudo em Meus itens";
  sem nada: "Você ainda não usa nada. Toque numa prévia para provar."
  Celular: uma linha (avatar 48 + nome + título) e, se houver capa provada/equipada, uma faixa `h-14 rounded-xl` acima.
- **`CartaoItem` → `Previa`** por tipo: ver cada fatia.

**Critério de pronto da navegação:** 1440 px escuro: áreas, fila de tipos e links de grupo em três linhas leves, sem aparência de "três
menus de botões"; 390 px: a fila de tipos rola de lado sem barra visível, nenhuma rolagem lateral da página, toques de 44 px.

---

## Registro visual (`app/lib/visual-registro.ts`) — valores fechados

Tudo literal (Tailwind só gera classe escrita por inteiro no código; **nunca** montar classe por concatenação). Hex de tema claro sempre com
contraste ≥ 4,5 contra `#ffffff`; o teste `tests/visual-registro.test.ts` calcula com `contraste()` e falha se não bater.

### Tons do título (`TONS_TITULO`; o título sempre numa pílula escura `bg-night`, então um tom só vale nos dois temas)
`neutro #e5e5e5` · `sakura #f9a8d4` · `ceu #7dd3fc` · `menta #6ee7b7` · `lilas #c4b5fd` · `rubi #ff9a90` · `ouro #ffb330`.

### Capas (`CAPAS`: `{ imagem, tamanho?, cor }`, aplicadas em `style`)
| chave | `background-image` | `background-size` |
|---|---|---|
| `crepusculo` | `linear-gradient(135deg,#1e1b4b 0%,#6d28d9 55%,#db2777 100%)` | — |
| `oceano-noturno` | `linear-gradient(160deg,#0c1e3e 0%,#0e5a8a 60%,#14b8a6 100%)` | — |
| `floresta` | `linear-gradient(150deg,#052e16 0%,#166534 60%,#65a30d 100%)` | — |
| `brasa` | `linear-gradient(140deg,#1c0a05 0%,#9a3412 55%,#f59e0b 100%)` | — |
| `grafite` | `linear-gradient(180deg,#262626 0%,#0d0d0d 100%)` | — |
| `aurora` | `radial-gradient(80% 120% at 20% 0%,rgba(45,212,191,.55),transparent 60%),radial-gradient(70% 120% at 85% 10%,rgba(168,85,247,.55),transparent 60%),linear-gradient(180deg,#0b1026,#050816)` | — |
| `reticula` | `radial-gradient(circle,rgba(255,255,255,.22) 1.2px,transparent 1.6px),linear-gradient(135deg,#262626,#0d0d0d)` | `10px 10px,100% 100%` |
| `listras` | `repeating-linear-gradient(135deg,rgba(255,255,255,.06) 0 14px,transparent 14px 28px),linear-gradient(135deg,#7f1d1d,#1c1917)` | — |
| `xadrez` | `linear-gradient(90deg,rgba(255,255,255,.07) 50%,transparent 50%),linear-gradient(rgba(255,255,255,.07) 50%,transparent 50%),linear-gradient(135deg,#1e3a8a,#0f172a)` | `32px 32px,32px 32px,100% 100%` |
| `grade-neon` | `linear-gradient(rgba(236,72,153,.35) 1px,transparent 1px),linear-gradient(90deg,rgba(236,72,153,.35) 1px,transparent 1px),linear-gradient(180deg,#120428,#2e1065)` | `28px 28px,28px 28px,100% 100%` |
| `ceu-estrelado` | `radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 20%,#fff,transparent),radial-gradient(1.2px 1.2px at 40% 70%,#fff,transparent),radial-gradient(1px 1px at 85% 60%,#fff,transparent),radial-gradient(1.5px 1.5px at 55% 40%,#fde68a,transparent),linear-gradient(180deg,#0b1026,#1e1b4b)` | `200px 120px` (×5) `,100% 100%` |
| `linhas-de-acao` | `repeating-conic-gradient(from 0deg at 50% 120%,rgba(255,255,255,.10) 0deg 2deg,transparent 2deg 9deg),radial-gradient(60% 90% at 50% 120%,#c2352b,#2a0d0b 70%)` | — |

Todas são escuras/médias de propósito: a capa fica igual nos dois temas e o nome branco do perfil (em `lg`) continua legível com a sombra
de baixo que já existe. Futuro: capa com imagem = `value` começando com `/media/cosmeticos/capas/` (`background: url() center/cover`).

### Efeitos do nome (`EFEITOS_NOME`: `brilho`, `neon`, `arco-iris`, `glitch`) e a regra com a cor
| Efeito | Como é feito | Com cor sólida | Com degradê | Parado (reduzir movimento e comentários) |
|---|---|---|---|---|
| `brilho` (tom = cor da faixa) | camada `aria-hidden` por cima do nome, mesmo texto, `background-clip:text` com faixa `linear-gradient(110deg,transparent 35%,var(--ef-tom) 50%,transparent 65%)`, `background-size:250%`, anima `background-position` 3,2 s | faixa passa sobre a cor | idem | faixa parada no meio, `opacity:.5` |
| `neon` (tom = cor do brilho) | `filter: drop-shadow(0 0 2px var(--ef-tom)) drop-shadow(0 0 6px var(--ef-tom))` pulsando 2,8 s | texto na cor + halo | idem (o `drop-shadow` funciona com `background-clip:text`) | halo fixo |
| `arco-iris` | o próprio nome com `linear-gradient(90deg,#f87171,#fbbf24,#a3e635,#22d3ee,#818cf8,#e879f9,#f87171)` (claro: `#b91c1c,#b45309,#4d7c0f,#0e7490,#4338ca,#a21caf,#b91c1c`) `background-size:200%`, anima 6 s linear | **substitui a cor** (a cor segue equipada e volta ao tirar) | substitui | degradê parado |
| `glitch` | duas camadas `aria-hidden` atrás do texto (pai `relative isolate`, camadas `-z-10`), `#ff2a6d` e `#05d9e8`, `clip-path: inset(...)` + `translate(±2px)` em `steps(1)`, ativas só ~12% de um ciclo de 3,5 s | texto na cor | idem | as duas camadas paradas, deslocadas 1 px, `opacity:.6` |

- Pura e testada: `combinarNome({ cor, efeito }) → { usarCor: boolean }` (`false` só com `arco-iris`). Na Loja, com cor equipada e
  arco-íris em prova/uso, linha `text-xs text-ink-soft` "O arco-íris fica no lugar da cor do nome."
- CSS em `app/app.css` (classes `ap-ef-brilho-camada`, `ap-ef-neon`, `ap-ef-arco`, `ap-ef-glitch-a`, `ap-ef-glitch-b` e `@keyframes`), tema
  claro pelo seletor que o arquivo já usa (`[data-theme="dark"]`). Bloco único:
  `@media (prefers-reduced-motion: reduce) { ... }` e `.ap-parado ...` com as mesmas regras "paradas" (`animation: none !important`).
  **Corrigir junto:** `.ap-emblema-animado` também ganha `animation: none` nesse bloco (hoje depende da regra global de 0,01 ms, que pisca).
- Camadas com `truncate` e `absolute inset-0` iguais às do nome, para cortar no mesmo lugar.

### Estilos de comentário (`FORMAS_COMENTARIO`; cor em `--com` = `tint` e `--com-claro` = `value_light`)
| forma | classes do invólucro (literal) |
|---|---|
| `barra` | `-mx-3 px-3 py-2.5 rounded-r-xl border-l-[3px] border-[var(--com-claro)] dark:border-[var(--com)]` |
| `contorno` | `-mx-3 px-3 py-2.5 rounded-xl border border-[color-mix(in_oklab,var(--com-claro)_55%,transparent)] dark:border-[color-mix(in_oklab,var(--com)_55%,transparent)]` |
| `realce` | `barra` + `bg-[color-mix(in_oklab,var(--com-claro)_7%,transparent)] dark:bg-[color-mix(in_oklab,var(--com)_9%,transparent)]` |

O `-mx-3 px-3` mantém o texto alinhado com os outros comentários. O destaque de âncora (`bg-brand-soft/60`) vence o fundo enquanto dura.

### Forma do avatar (`FORMAS_AVATAR`: `clip-path`)
`quadrado` `inset(0 round 28%)` · `losango` `polygon(50% 0,100% 50%,50% 100%,0 50%)` · `hexagono` `polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)` ·
`estrela` `polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)` ·
`coracao` `path()` não é seguro em todo navegador: usar `polygon(50% 92%,10% 52%,4% 30%,12% 12%,30% 6%,50% 20%,70% 6%,88% 12%,96% 30%,90% 52%)`.
Contorno: o `ring-4 ring-surface` some com `clip-path`; em vez dele, o `AvatarMoldura` com forma desenha um invólucro com a mesma forma,
`bg-surface p-1` (4 px), e a foto dentro com a forma. **Regra:** com moldura equipada, a forma não vale (foto redonda; a arte da moldura é
redonda). Pura: `formaEfetiva(visual)`. Na Loja: "Com moldura, a foto fica redonda."

### Auras (`AURAS`: `parada` | `pulso`; cor no `tint`)
Elemento `aria-hidden absolute -inset-[16%] -z-10 rounded-full` com `background: radial-gradient(closest-side, color-mix(in oklab, var(--aura) 60%, transparent), transparent)`;
`pulso` anima `transform: scale(.92→1.06)` + `opacity(.7→1)` em 2,6 s. Parado: sem animação. Fica atrás da moldura (moldura `z-10`). Só no
perfil e na Loja (não nos comentários).

### Paletas (`PALETAS`, usadas pela cor de destaque do perfil **e** pela cor do site)
Cada paleta: `{ claro: { brand, brandSoft, link, glow }, escuro: { brand, brandSoft, link, glow } }`; `brand-ink` continua `#ffffff`.
| chave | claro brand / soft / link / glow | escuro brand / soft / link / glow |
|---|---|---|
| `sakura` | `#be185d` / `#fce7f3` / `#be185d` / `#f9a8d4` | `#db2777` / `#2a1220` / `#f472b6` / `#f472b6` |
| `oceano` | `#1d5fc2` / `#e8f0fc` / `#1d5fc2` / `#7fb0f5` | `#3b7ae0` / `#17233a` / `#79a8f2` / `#79a8f2` |
| `esmeralda` | `#047857` / `#e6f6ef` / `#047857` / `#6ee7b7` | `#059669` / `#10261d` / `#34d399` / `#34d399` |
| `ametista` | `#6d28d9` / `#f1eafd` / `#6d28d9` / `#c4b5fd` | `#7c3aed` / `#1f1733` / `#a78bfa` / `#a78bfa` |
| `ambar` | `#b45309` / `#fdf3dc` / `#9a4a08` / `#fcd34d` | `#c2620c` / `#2e2412` / `#f0b04a` / `#f0b04a` |
| `turquesa` | `#0f766e` / `#e6f7f5` / `#0f766e` / `#5eead4` | `#0d9488` / `#102826` / `#2dd4bf` / `#2dd4bf` |
| `grafite` | `#374151` / `#eef0f3` / `#374151` / `#9ca3af` | `#4b5563` / `#1f2329` / `#cbd5e1` / `#cbd5e1` |

Teste: `brand` claro e escuro contra `#ffffff` ≥ 4,5 (texto branco nos botões); `link` claro contra `#ffffff` e `#fcfafa` ≥ 4,5; `link`
escuro contra `#181818` e `#0d0d0d` ≥ 4,5. Se algum valor falhar, escurecer/clarear o hex até passar (anotar a troca aqui).
Aplicação genérica em `app/app.css`:
```css
[data-paleta] { --brand: var(--p-brand-c); --brand-soft: var(--p-soft-c); --link: var(--p-link-c); --glow: var(--p-glow-c);
  --gradient-brand: linear-gradient(135deg, var(--p-brand-c), color-mix(in oklab, var(--p-brand-c) 80%, black)); }
[data-theme="dark"] [data-paleta], [data-theme="dark"][data-paleta] { --brand: var(--p-brand-e); --brand-soft: var(--p-soft-e); --link: var(--p-link-e); --glow: var(--p-glow-e);
  --gradient-brand: linear-gradient(135deg, var(--p-brand-e), color-mix(in oklab, var(--p-brand-e) 80%, black)); }
```
O componente põe `data-paleta={chave}` e as 8 variáveis `--p-*` em `style` (valores do registro).

### Fundos do perfil (`FUNDOS`; desenhados com `var(--ink)` em baixa opacidade, valem nos dois temas)
`pontilhado` `radial-gradient(color-mix(in oklab,var(--ink) 9%,transparent) 1px,transparent 1.4px)` / `18px 18px` ·
`ondas` `radial-gradient(circle at 50% 100%,transparent 14px,color-mix(in oklab,var(--ink) 6%,transparent) 15px 16px,transparent 17px)` / `32px 18px` ·
`grade` `linear-gradient(color-mix(in oklab,var(--ink) 5%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in oklab,var(--ink) 5%,transparent) 1px,transparent 1px)` / `24px 24px` ·
`sakura` `radial-gradient(ellipse 5px 3px at 30% 40%,rgba(244,114,182,.22),transparent),radial-gradient(ellipse 4px 6px at 75% 70%,rgba(244,114,182,.18),transparent)` / `64px 64px` ·
`estrelinhas` `radial-gradient(1px 1px at 20% 30%,color-mix(in oklab,var(--ink) 25%,transparent),transparent),radial-gradient(1px 1px at 70% 80%,color-mix(in oklab,var(--ink) 20%,transparent),transparent)` / `90px 90px`.
Aplicado num invólucro do perfil inteiro (atrás dos cartões, que continuam `bg-surface`).

### Cenas de visita (`CENAS`, 21 chaves, 2026-12-30)
Animação de 2 a 4 s por cima do perfil, uma vez por abertura. Aprovada pelo dono em protótipo; ele pediu só a animação, sem marca que fica no perfil.
- **Itens:** migration 090, `kind = 'visita'`, 3.000 a 5.000 AP. 9 à venda já e 3 levas de 4 por `available_from`: 15/01, 29/01 e 12/02/2027, à meia-noite de Brasília. Na Loja, as seções são Luta, Magia e Aventura (`CENAS[chave].tipo`).
- **Código:** `components/visual/CenaVisita.tsx` (perfil, espelho e cartão) e `components/visual/cenas/` (`motor.ts`, `base.ts`, `pecas.ts` e os desenhos por tipo). Canvas; o pacote (20 KB) só baixa quando há uma cena.
- **Marcas no HTML:** treme `[data-cena]`; reage `[data-foto-perfil]`; a foto é `[data-foto]`; `[data-moldura]` abre mais espaço para a moldura.
- **Cuidados:** no máximo 3 golpes por segundo (não pisca). Com "reduzir movimento", nada no perfil e quadro parado na Loja. Aparelho lento desenha com menos pontos.
- **Cena nova:** chave em `CENAS`, desenho no arquivo do tipo, item em migration. `tests/cenas-visita.test.ts` cobra o par e roda o desenho inteiro em 3 telas.
- **Regra:** pode lembrar golpes de anime, nunca usar nome, símbolo ou personagem.

### Efeitos que caem (`QUEDAS`: `petalas`, `neve`, `estrelas`, `confete`)
Componente `EfeitoVisita`: só no navegador (`useEffect`), uma vez por abertura do perfil, 18 partículas `<span aria-hidden>` numa camada
`fixed inset-0 z-40 pointer-events-none overflow-hidden`, posições e atrasos de uma semente fixa (sem `Math.random` no SSR), queda 3,5–5 s
com balanço lateral (`@keyframes ap-cair`), removida aos 6 s. Não roda com `prefers-reduced-motion: reduce` (não renderiza), nem com a aba em
segundo plano (roda também para o próprio dono, para ele ver o que comprou). Formas: pétala `size-2.5 rounded-[100%_0] bg-[#f9a8d4]`,
neve `size-1.5 rounded-full bg-white/90 blur-[0.5px]`, estrela `size-2 bg-[#fde68a]` com o `clip-path` da estrela, confete
`w-1.5 h-2.5` em 4 cores alternadas. Sazonal pelo `available_from/until` (ex.: Neve só de 1/12 a 31/1).

### Fontes da bio (`FONTES_BIO`)
`serifada` `Georgia, "Times New Roman", serif` (sem arquivo) · `display` a Outfit do site (sem arquivo) · `manuscrita` **Caveat** e `pixel`
**Pixelify Sans** (ambas licença OFL; baixar woff2 só latin para `public/fonts/`, `@font-face` com `font-display: swap`; o navegador só baixa
quando a fonte é usada). Ajustes: manuscrita `text-[1.15em] leading-snug`; pixel `text-[0.92em] leading-relaxed`. Só no bloco "Sobre mim".

### Pílulas do nome (`tint` + `value_light`)
Invólucro do nome `rounded-full px-3 py-0.5 bg-[color-mix(in_oklab,var(--pl-claro)_16%,transparent)] dark:bg-[color-mix(in_oklab,var(--pl)_22%,transparent)]
ring-1 ring-[color-mix(in_oklab,var(--pl-claro)_45%,transparent)] dark:ring-[color-mix(in_oklab,var(--pl)_45%,transparent)]`. Combina com cor,
efeito e emblema (o emblema fica fora da pílula).

### Ícones de curtida (`ICONES_CURTIDA` em `app/lib/visual.ts`, lucide)
`coracao` Heart (padrão) · `estrela` Star · `flor` Flower2 · `raio` Zap · `fogo` Flame. Vale no botão de curtir **dos comentários dessa
pessoa** (quem vê o comentário dela vê o ícone dela). Preenchido (`fill-current`) quando curtido, como hoje.

### Modelos de perfil (`MODELOS`: `classico` padrão, `manga`, `cinema`)
- `manga`: cartões do perfil com `rounded-none border-2 border-ink shadow-[4px_4px_0_var(--ink)]`, `gap-5` entre painéis, título das seções
  `font-display uppercase tracking-wide`; cabeçalho com a capa num painel com a mesma borda.
- `cinema`: capa `h-56 sm:h-80 lg:h-96`, avatar centralizado (`mx-auto -mt-16`), nome e @ centralizados abaixo da capa (fora dela, então
  sem texto branco), números centralizados.
- Feito como **variações dentro de `CabecalhoPerfil` e do invólucro das seções** (`classeCartao(modelo)`), sem duplicar componentes.

### Modelos do cartão para compartilhar (`MODELOS_CARTAO`: `simples` grátis, `manga`, `neon`, `poster`)
Canvas 1080×1350 (feed) e 1080×1920 (story). Conteúdo: capa (ou fundo do modelo), avatar com moldura/forma, nome com a cor (degradê vira
`createLinearGradient`), título, nível, "animeprofile.com.br/u/<@>". Fontes Outfit/Inter já carregadas (`document.fonts.ready`).
Imagens do mesmo domínio (`/media/...`), então o canvas não "suja". Botões: "Baixar imagem" (`canvas.toBlob` + link) e "Compartilhar"
(`navigator.share({ files })` quando `navigator.canShare` aceitar). Visuais dos modelos: `simples` fundo `#0d0d0d` + faixa da capa;
`manga` fundo branco com retícula e bordas pretas grossas; `neon` fundo `#120428` com grade rosa e nome com sombra rosa; `poster` capa em
tela cheia com o nome grande embaixo.

---

## Itens e preços (sementes das migrations; preço editável depois pelo painel)

**Títulos** (`kind='titulo'`, `value` = tom; raros `category='especial'`; texto até 24 caracteres, teste confere)
| id | texto | tom | preço |
|---|---|---|---|
| `maratonista` | Maratonista | ceu | 300 |
| `leitor-de-manga` | Leitor de Mangá | neutro | 300 |
| `cacador-de-spoilers` | Caçador de Spoilers | rubi | 400 |
| `otaku-de-carteirinha` | Otaku de Carteirinha | sakura | 400 |
| `sobrevivente-de-filler` | Sobrevivente de Filler | menta | 500 |
| `critico-da-temporada` | Crítico da Temporada | lilas | 500 |
| `viajante-de-isekai` | Viajante de Isekai | ceu | 500 |
| `so-mais-um-episodio` | Só Mais Um Episódio | sakura | 600 |
| `nakama` (raro) | Nakama | ouro | 1.000 |
| `senpai` (raro) | Senpai | sakura | 1.000 |
| `protagonista` (raro) | Protagonista | ouro | 1.200 |
| `vilao-carismatico` (raro) | Vilão Carismático | rubi | 1.200 |
| `sensei` (raro) | Sensei | ouro | 1.500 |
| `lenda-da-comunidade` (raro) | Lenda da Comunidade | lilas | 1.500 |

**Capas** (`kind='capa'`): `grafite` 1.200; `crepusculo`, `oceano-noturno`, `floresta`, `brasa` 1.500; `aurora` 2.000 (todas `comum`);
`reticula`, `listras`, `xadrez` 3.000; `grade-neon` 4.000; `ceu-estrelado` 5.000; `linhas-de-acao` 6.000 (todas `especial`).
Nomes: Grafite, Crepúsculo, Oceano Noturno, Floresta, Brasa, Aurora, Retícula de Mangá, Listras, Xadrez, Grade Neon, Céu Estrelado, Linhas de Ação.

**Efeitos do nome** (`kind='efeito'`, `value` = chave, `tint` = tom): Brilho (`brilho`, `#ffffff`) 2.000 e Brilho Dourado (`brilho`,
`#fde68a`) 2.500 `comum`; Neon Rosa (`neon`, `#ec4899`) 3.000, Neon Ciano (`neon`, `#22d3ee`) 3.000, Arco-íris 4.500, Glitch 5.000 `especial`.

**Estilos do comentário** (`kind='comentario'`, `value` = forma, `tint` escuro / `value_light` claro): Barra Sakura `#f472b6/#be185d` 600,
Barra Céu `#38bdf8/#0369a1` 600, Barra Menta `#34d399/#047857` 600, Barra Ouro `#ffb330/#946200` 800, Contorno Lavanda `#a78bfa/#6d28d9`
900 (`comum`); Realce Sakura 1.200, Realce Céu 1.200, Realce Ouro 1.500, Realce Ciano `#22d3ee/#0e7490` 1.800 (`especial`).

**Formas:** Quadrado 800, Losango 1.000 (`comum`); Hexágono 1.200, Coração 1.500, Estrela 2.000 (`especial`).
**Auras:** paradas Rubi `#ef4444`, Céu `#38bdf8`, Menta `#34d399`, Ouro `#fbbf24` 1.500 (`comum`); pulsantes Sakura `#f472b6`, Ciano
`#22d3ee`, Ouro `#fbbf24` 3.000 (`especial`).
**Cor de destaque:** as 7 paletas a 1.000 (`comum`).
**Fundos:** Pontilhado, Grade 800; Ondas, Estrelinhas 1.000 (`comum`); Sakura 1.500 (`especial`).
**Modelos:** Mangá 4.000, Cinema 4.000 (`especial`). Clássico não é item (é o padrão; "Tirar" volta a ele).
**Efeitos de visita:** Pétalas 2.500, Estrelas 2.500 (`comum`); Confete 3.000 e Neve 2.500 com venda de 1/12 a 31/1 (`especial`).
**Fontes da bio:** Serifada, Display 500 (`comum`); Manuscrita, Pixel 1.000 (`especial`).
**Status do dia** (`value` = tom do texto; frase = `label`): Maratonando, Lendo mangá, Esperando o próximo episódio, Sem spoilers por favor,
Em hiato, Vendo dublado, Vendo legendado, Caçando figurinhas 150 (`comum`); Modo protagonista, Arco de treinamento, Fase vilão 400 (`especial`).
**Favoritos extras** (`value` = vagas): +3 vagas 1.500 (`comum`); +4 vagas 3.000 (`especial`) → máximo 5 + 7 = 12 (o limite de leitura já é 12).
**Pílulas:** Sakura, Céu, Menta, Lavanda 600 (`comum`); Ouro, Rubi 1.200 (`especial`) (pares `tint/value_light` iguais aos dos estilos de comentário).
**Curtida:** Estrela, Flor 400 (`comum`); Raio, Fogo 600 (`especial`).
**Assinatura:** "Direito à assinatura" 1.500 (único item; `especial`).
**Cor do site:** as 7 paletas a 2.000 (`especial`).
**Cartões:** Mangá, Neon 800 (`comum`); Pôster 1.200 (`especial`). O Simples é grátis e não é item.

**Mais itens dos tipos atuais (pedido B2, só código, AP Coins)** — migration 038:
- 12 cores sólidas (`comum`), `value` / `value_light`: Coral `#ff8f73/#b4361f` 500 · Pêssego `#fdba74/#9a3412` 500 · Laranja `#fb923c/#c2410c` 500 ·
  Limão `#a3e635/#4d7c0f` 500 · Menta `#6ee7b7/#047857` 500 · Turquesa `#2dd4bf/#0f766e` 600 · Gelo `#bae6fd/#0369a1` 600 · Azul Royal
  `#818cf8/#4338ca` 700 · Lavanda `#c4b5fd/#6d28d9` 700 · Magenta `#e879f9/#a21caf` 700 · Cereja `#f43f5e/#9f1239` 800 · Prata `#cbd5e1/#475569` 900.
  `sort_order` 81 a 92. ids: `coral`, `pessego`, `laranja`, `limao`, `menta`, `turquesa`, `gelo`, `royal`, `lavanda`, `magenta`, `cereja`, `prata`.
- 8 degradês (`especial`, grupo "Coloridas"), `linear-gradient(90deg,...)` escuro / claro: Algodão-doce `#f9a8d4,#c4b5fd,#93c5fd` / `#be185d,#6d28d9,#1d4ed8` 1.500 ·
  Menta e Limão `#6ee7b7,#bef264` / `#047857,#4d7c0f` 1.500 · Pêssego e Rosa `#fdba74,#fda4af` / `#c2410c,#be123c` 1.500 · Lagoa `#2dd4bf,#38bdf8` /
  `#0f766e,#0369a1` 1.800 · Crepúsculo `#fb923c,#a855f7` / `#c2410c,#7e22ce` 2.000 · Sakura e Céu `#f472b6,#38bdf8` / `#be185d,#0369a1` 2.000 ·
  Cereja e Ouro `#f43f5e,#facc15` / `#9f1239,#a16207` 2.500 · Gelo e Prata `#e0f2fe,#94a3b8` / `#0369a1,#475569` 2.500. ids `grad-algodao`,
  `grad-menta-limao`, `grad-pessego-rosa`, `grad-lagoa`, `grad-crepusculo`, `grad-sakura-ceu`, `grad-cereja-ouro`, `grad-gelo-prata`; `sort_order` 171 a 178.
- 10 emblemas simples (`comum`), `value` = chave do ícone, `tint`: Flor `flower` `#f9a8d4` 300 · Nota Musical `music` `#93c5fd` 300 · Café `coffee`
  `#d6a77a` 300 · Nuvem `cloud` `#e0f2fe` 300 · Pena `feather` `#fde68a` 300 · Patinha `paw` `#fdba74` 300 · Controle `gamepad` `#a5b4fc` 400 ·
  Trevo `clover` `#86efac` 400 · Guarda-chuva `umbrella` `#7dd3fc` 400 · Livro `book` `#fca5a5` 400; `sort_order` 91 a 100. Em `ICONES_EMBLEMA`:
  `flower: Flower2, music: Music, coffee: Coffee, cloud: Cloud, feather: Feather, paw: PawPrint, gamepad: Gamepad2, clover: Clover, umbrella: Umbrella, book: BookOpen`
  (conferir cada nome em `node_modules/lucide-react`; se algum não existir, trocar por um que exista e corrigir aqui).

**Subtítulo do cartão (`sub`) por tipo:** titulo "Abaixo do seu nome" · capa "Capa do perfil" · efeito "Efeito no nome" · comentario "Nos seus
comentários" · forma "Forma da foto" · aura "Atrás da foto" · destaque "Cor do seu perfil" · fundo "Fundo do perfil" · modelo "Layout do
perfil" · visita "Ao abrir seu perfil" · fonte "Fonte do Sobre mim" · favoritos "Vagas de favoritos" · status "Vale por 24 horas" · pilula
"Atrás do seu nome" · curtida "Curtir nos seus comentários" · assinatura "Abaixo dos seus comentários" · marca "Cor do site para você" ·
cartao "Imagem para compartilhar".

---

## Fatias (na ordem; uma por commit)

Cada fatia: `npm run typecheck`; testes dos arquivos tocados **a partir de `C:\` maiúsculo**; `npm run build` antes do push; commit e push.
Migration roda no deploy; o Claude confere `schema_migrations` e o log do Coolify. Toda fatia de recurso termina com o recurso
**DESLIGADO** (o dono liga "Para mim" e testa) e com `telaExiste: true` no sistema dele.

**Molde de uma fatia de recurso** (vale para as fatias 3 a 20; cada uma lista só o que é próprio):
1. Migration `0NN_p_<recurso>.sql` com o `INSERT IGNORE INTO cosmetic_items` dos itens da tabela "Itens e preços".
2. Registro em `app/lib/visual-registro.ts` (se ainda não existir) + `chaveValida`.
3. Peça visual (componente) e onde ela aparece (perfil, comentários, conta).
4. Loja: tipo na área certa (`AREAS`), `Previa` no `CartaoItem`, linha no `PainelVisual`.
5. `visuaisDe` devolve o campo; `filtrarVisual` o apaga quando fechado.
6. `app/lib/sistemas.ts`: `telaExiste: true` no `p-<recurso>`.
7. Testes: registro (chaves das sementes existem; contraste), regras (`grupoDe`, `aVenda` com chave ruim → falso), banco (comprar →
   `user_cosmetics`; equipar → `user_slots`; equipar sem posse → 403; `visuaisDe` traz o campo; recurso fechado → `filtrarVisual` apaga e a
   `action` responde 404 `indisponivel`).
8. Critério de pronto: com Loja e `p-<recurso>` "Para mim", o admin prova, compra, usa e vê no lugar certo; numa janela anônima nada muda;
   desligar `p-<recurso>` some tudo e religar volta igual.

### Fatia 0 — Interruptores da personalização (P, sem visual novo)
- Migration `037_personalizacao_sistemas.sql`: `INSERT IGNORE INTO system_config (name, value)` das 21 linhas `sistema.p-*` com o padrão da tabela
  (`p-moldura`, `p-cor`, `p-emblema` `{"admin":true,"todos":true}`; os outros `{"admin":false,"todos":false}`).
- `app/lib/sistemas.ts`: `SISTEMA_IDS` + 21 ids; grupo "Personalização"; campo `recurso`; `Palette` importado.
- `app/routes/admin/sistemas.tsx`: grupo "Personalização" em `<details open>` com o resumo; números do topo sem esse grupo.
- `app/lib/loja/recursos.ts` (`RECURSOS`, `filtrarVisual`, por enquanto com moldura/cor/emblema/especiais) e `app/server/loja/recursos.server.ts`.
- Trocar `sistemaAbertoPara(request, "loja")` por `recursosAbertos` + `filtrarVisual` em `perfil-publico.tsx`, `post.tsx`, `api.comentarios.ts`
  e `leitura.server.ts` (parâmetro vira `abertos: Set<Recurso>`).
- `/loja`: só tipos abertos; `action` recusa tipo fechado.
- Testes: `tests/sistemas.test.ts` (todo `p-*` tem `recurso`, `requer` contém `loja`, padrão conforme tabela); `tests/sistemas-db.test.ts`
  (17 → `SISTEMAS.length`); `tests/loja-recursos.test.ts` (filtro; `recursosAbertos` com Loja fechada = vazio; com `p-cor` desligado a cor some).
- *Pronto:* `/admin/sistemas` em 1440 e 390 px mostra o grupo novo recolhível com 21 linhas; com a Loja "Para mim", desligar `p-cor` tira a cor
  do nome no perfil e nos comentários do admin (até 30 s) e a aba Cores da Loja; religar volta igual; `SELECT COUNT(*) FROM user_name_colors`
  não muda.

### Fatia 1 — Mais cores, degradês e emblemas (P)
- Migration `038_loja_mais_itens.sql` (B2 acima) e `ICONES_EMBLEMA` com as 10 chaves novas.
- Teste: toda chave `emblema` das migrations 035 e 038 existe em `ICONES_EMBLEMA`; `value_light` de cada cor sólida com contraste ≥ 4,5 em `#ffffff`.
- *Pronto:* Loja: Cores → Simples com 20 cores, Coloridas com 8 degradês à venda; Emblemas → Simples com 19.

### Fatia 2 — Base dos tipos novos e Loja em áreas (G, Sonnet com este plano)
- Migration `039_personalizacao_base.sql` (acima). `regras.ts`, `catalogo.server.ts`, `loja.server.ts`, `visual.server.ts` (em lote, com
  `guardar` em `cache.server.ts`), `tipos.ts` (`ROTULO_TIPO`, `PLURAL_TIPO` dos 21), `zod` da `action` usando `TIPOS`.
- `NavLoja` (áreas + tipos), `FiltrosLoja` (grupos em texto), `PainelVisual` mini perfil (sem as peças novas ainda).
- `app/server/admin/usuarios.server.ts`: a ficha do usuário lista também `user_cosmetics` (tipo · nome · preço pago).
- Testes de banco: compra e equipar de um item de tipo novo semeado no próprio teste (ex.: `kind='titulo'`); `visuaisDe` em lote com 3 contas
  faz 1 consulta por fonte (contar com um espião em `query`) e devolve o mesmo que contas isoladas.
- *Pronto:* nada novo à venda (sem sementes); a Loja mostra as áreas Foto e Nome; `?aba=cores` ainda abre Cores.

### Fatia 3 — Forma do avatar (M) · `p-forma`
- `AvatarMoldura` ganha `forma?: string` (`formaEfetiva`); perfil, Loja e **comentários** (o `Avatar` de `~/components/sidebar` usado em
  `ItemComentario` recebe `style={{ clipPath }}` e perde o `rounded-full` quando há forma).
- `Previa`: a foto da pessoa 64 px com a forma. *Pronto:* hexágono no perfil com contorno de 4 px da cor do cartão; com moldura, foto redonda e o aviso na Loja.

### Fatia 4 — Cor de destaque do perfil (M) · `p-destaque`
- `PALETAS` + CSS `[data-paleta]`; `perfil-publico.tsx` envolve a página do perfil (abaixo do topo do site) com `data-paleta` e as variáveis.
- `Previa`: mini cartão com um botão `BotaoMarca` "Seguir", um link e uma borda na paleta. Teste de contraste das 7 paletas.
- *Pronto:* perfil com "Oceano": botões, links, selo "Nv." e bordas de hover azuis, nos dois temas; o topo e o menu do site continuam vermelhos.

### Fatia 5 — Efeito de visita (M) · `p-visita`
- `EfeitoVisita` no `perfil-publico.tsx` (só cliente), `@keyframes ap-cair`, venda sazonal pelo período.
- *Pronto:* abrir o perfil mostra ~5 s de pétalas e para; com "reduzir movimento" do sistema ligado, nada cai; o resto da página continua clicável durante o efeito.

### Fatia 6 — Cartão para compartilhar (M) · `p-cartao`
- `app/lib/cartao-canvas.ts` (desenho puro sobre um `CanvasRenderingContext2D`, testável com dados) + `CartaoCompartilhar.tsx` (diálogo nativo
  como `DialogoReportar`: escolha do formato Feed/Story, do modelo que a pessoa tem, prévia, "Baixar imagem", "Compartilhar").
- Entrada: botão "Cartão para compartilhar" na `FaixaDono` (só o dono, só com o recurso visível) e a área Conta da Loja (os modelos pagos).
- Teste: `desenharCartao` chama `fillText` com nome, @ e o endereço; nome longo é cortado com "…".
- *Pronto:* no celular, "Compartilhar" abre a folha do sistema com a imagem; no computador, "Baixar imagem" salva um PNG 1080×1350 nítido.

### Fatia 7 — Painel dos itens de personalização (M)
- Reusa o que a fatia 6 do [plano-loja-coins.md](plano-loja-coins.md) previa para `/admin/emblemas`, generalizado: `/admin/personalizacao`
  com abas por tipo (só os 18 novos + cores e emblemas), tabela de `cosmetic_items` (prévia, nome, preço, moeda, ativo, ordem, nível,
  período, promoção; `value` escolhido numa lista fechada do registro; `tint`/`value_light` com campo `#hex` e aviso de contraste), "N têm · M usam".
  `requireAdmin`, `admin_log` (`loja_item`), `limparCatalogo()`. Não apaga item com dono (só "À venda" desligado).
- *Pronto:* mudar o preço de um título → em até 60 s a Loja mostra o novo preço; desativar → some da vitrine e continua com quem tem.

### Fatia 8 — Títulos (M) · `p-titulo`
- `TituloPerfil({ texto, tom, raro, tamanho: "perfil" | "comentario" })`: pílula `inline-flex rounded-full bg-night px-2.5 py-0.5 font-bold
  ring-1` (`ring-white/10`; raro: `ring` na cor do tom a 50% por `style`), texto no tom. Perfil: `text-[0.8rem]` logo abaixo da linha do nome,
  antes do "@usuário"; comentários: `text-[0.7rem]` depois do nome, antes do "@", quebra de linha natural no celular.
- `Previa`: o nome da pessoa `text-sm font-bold` e o título abaixo.
- Segurança: o texto vem de `cosmetic_items.label` lido no servidor; nunca do formulário.
- *Pronto:* "Caçador de Spoilers" no perfil e nos comentários do admin, legível em claro, escuro e sobre a capa em 1440 px.

### Fatia 9 — Estilo do comentário (M) · `p-comentario`
- `ItemComentario`: invólucro com as classes da forma e as variáveis `--com`/`--com-claro` só quando há estilo. `ComentarioExemplo` na Loja.
- Limite conhecido: o comentário recém-publicado (otimista, `comentarioPorId`) aparece sem estilo até recarregar; aceitável.
- *Pronto:* lista com e sem estilo, o texto alinhado na mesma coluna; contraste do texto igual ao dos outros.

### Fatia 10 — Capas (M) · `p-capa`
- `CapaPerfil` (estilo do registro) no `CabecalhoPerfil`: **ordem de prioridade conforme a pergunta 2** (recomendado: capa da Loja equipada >
  foto enviada > fundo padrão). A sombra de baixo e a figurinha do canto continuam. `PreviaPerfil` (Editar perfil): com capa da Loja equipada,
  nota `text-xs text-ink-soft` "Você está usando a capa Aurora da Loja; ela aparece no lugar desta foto." + link "Trocar na Loja".
- `Previa`: a área inteira (`h-28`) vira a capa, com a sombra de baixo.
- *Pronto:* as 12 capas em 1440 e 390 px, nome branco legível em `lg`.

### Fatia 11 — Efeito do nome (M) · `p-efeito`
- `NomeVisual` ganha `efeito` e `animar` (padrão `true`; `ItemComentario` passa `false` conforme a pergunta 3); camadas `aria-hidden`; CSS acima;
  `combinarNome`. **Corrigir** o `.ap-emblema-animado` no bloco de movimento reduzido.
- *Pronto:* os 6 efeitos com e sem cor, com e sem degradê, em claro e escuro; com "reduzir movimento", tudo parado e ainda distinto; leitor de
  tela lê o nome uma vez só.

### Fatia 12 — Aura (P) · `p-aura`
- `AuraAvatar` dentro do `AvatarMoldura` (atrás da foto e da moldura). Só perfil e Loja.
- *Pronto:* aura pulsando atrás de uma moldura sem cortar a arte; parada com movimento reduzido.

### Fatia 13 — Pílula do nome (P) · `p-pilula`
- `NomeVisual` envolve o nome; perfil e comentários.
- *Pronto:* pílula + efeito + emblema juntos sem desalinhar; `truncate` continua funcionando com nome longo.

### Fatia 14 — Ícone da curtida (P) · `p-curtida`
- `ItemComentario`: `Heart` vira `ICONES_CURTIDA[a.visual?.curtida?.chave ?? "coracao"]` (botão e contagem estática).
- *Pronto:* comentário do admin com estrela; os dos outros com coração.

### Fatia 15 — Fundo do perfil (P) · `p-fundo`
- Invólucro do perfil com o fundo do registro (junto do `data-paleta` da fatia 4).
- *Pronto:* textura visível mas discreta em claro e escuro; cartões continuam lisos.

### Fatia 16 — Fonte da bio (P) · `p-fonte`
- Baixar Caveat e Pixelify Sans (woff2, latin) para `public/fonts/`, `@font-face` no `app.css`, classe no bloco "Sobre mim".
- *Pronto:* a fonte só é baixada (aba Rede) por quem abre um perfil que a usa; acentos aparecem.

### Fatia 17 — Status do dia (P) · `p-status`
- Equipar status grava `user_slots.expires_at = NOW(3) + INTERVAL 24 HOUR`; `visuaisDe` ignora vencido; `StatusPerfil` (texto
  `text-sm text-ink-soft`, sem ícone, com "há 3 h" em `title`) abaixo do título no perfil. Na Loja, o item de status mostra "Usar hoje".
- *Pronto:* status aparece e some sozinho depois de 24 h (teste de banco com `expires_at` no passado).

### Fatia 18 — Favoritos extras (M) · `p-favoritos`
- Volta a seção de animes favoritos no perfil (`AnimesFavoritos`, hoje sem uso) mostrando **5 + vagas compradas** (máx. 12); Editar perfil
  respeita o limite novo ao fixar. Sem o recurso visível, o limite volta a 5 (as fixações acima de 5 ficam guardadas e não aparecem).
- *Pronto:* com "+3 vagas", 8 animes fixados aparecem; desligar o recurso mostra 5; religar mostra 8.
- Atenção: a seção de favoritos saiu do perfil por decisão anterior (2026-12-07); ver pergunta 9.

### Fatia 19 — Modelos de perfil (G) · `p-modelo`
- Variações `manga` e `cinema` em `CabecalhoPerfil` e no invólucro das seções. Nenhuma informação some em nenhum modelo.
- *Pronto:* os 3 modelos em 390, 1100 e 1440 px, claro e escuro, com e sem capa, com e sem moldura.

### Fatia 20 — Promoção de lançamento (P, sem migration) — pedido B3
- No dia em que a Loja for "Para todos" (ou quando o dono pedir), rodar na produção (SSH, `mysql`):
  `UPDATE profile_frames SET promo_price = ROUND(price * 0.7 / 100) * 100, promo_until = NOW(3) + INTERVAL 14 DAY WHERE currency = 'coins' AND active = 1 AND level_required IS NULL AND price >= 15000 AND image_url LIKE '/media/%';`
  e conferir com `SELECT id, price, promo_price, promo_until FROM profile_frames WHERE promo_price IS NOT NULL;`. Limpar o cache (reinício do app ou esperar 60 s).
- `CartaoItem`: com promoção valendo, abaixo do preço riscado, `text-[11px] font-semibold text-ok` "−30% até 22/12" (data de `promo.ate`).
- Realidade dos números: 30% de 15.000 = 10.500; com ~4 contas acima de 15.000 a promoção sozinha ainda vende pouco (ver pergunta 5).

### Fatia 21 — Assinatura nos comentários (G, a mais arriscada) · `p-assinatura`
- Tabela `user_signatures (user_id PK, text VARCHAR(40), status ENUM('pendente','aprovada','recusada'), reviewed_by, reviewed_at, updated_at)`
  (migration própria). Comprar o "Direito à assinatura" libera o campo em Editar perfil → aba Perfil → seção Visual.
- Filtro ao salvar (servidor): 3 a 40 caracteres; sem link, sem "www", sem "@", sem números de telefone, sem palavras da lista de bloqueio
  (`app/lib/assinatura-filtro.ts`, a mesma normalização de acentos dos comentários); 1 mudança por dia. Toda mudança volta para `pendente`.
- Moderação: aba "Assinaturas" em `/admin/comentarios` (aprovar, recusar com motivo, bloquear a pessoa de ter assinatura). Só a `aprovada`
  aparece, abaixo do texto do comentário, `text-xs italic text-ink-soft`, precedida de "— ".
- Testes: filtro (casos de link disfarçado, acento, maiúsculas), só aprovada sai no `visuaisDe`, editar volta a pendente.
- *Pronto:* assinatura pendente não aparece para ninguém (nem para o dono, que vê "Em análise" em Editar perfil).

### Fatia 22 — Cor do site (M, por último) · `p-marca`
- Reusa `PALETAS`. `/api/eu` devolve `marca` da própria conta (filtrada); o cliente grava `localStorage["ap-marca"]` e põe `data-paleta`
  + variáveis em `<html>`; um script curto no `<head>` (no `root.tsx`, junto do script do tema, com o mapa das paletas embutido) aplica antes da
  pintura para não piscar vermelho. Não vale em `/admin` (o script ignora caminhos `/admin`). Sair da conta limpa a chave.
- Checagem de contraste em **todo** o site: home, matéria, Loja, check-in, perfil, menus, botões `BotaoMarca`, `text-link`, `bg-brand-soft`,
  `FaixaPrevia`, em claro e escuro com as 7 paletas (lista de telas no "Como verificar").
- *Pronto:* trocar para "Esmeralda" muda botões e links do site inteiro só para essa conta, sem piscar ao recarregar; HTML público e cache iguais para todos.

### Depois (não entra agora; só desenho)
- **Mascote ao lado do avatar** (precisa de arte): `kind='mascote'`, imagem PNG 96×96 em `/media/cosmeticos/mascotes/`, posicionado
  `absolute -right-6 bottom-0` no `CabecalhoPerfil`, só perfil e Loja; sistema `p-mascote` criado quando a primeira arte existir.
- **Kits temáticos** (pedido B4): `cosmetic_kits (id, label, price, items JSON [{kind,id}], active, available_from/until)`. Cartão largo no topo da
  área correspondente; preço = soma dos itens que a pessoa **ainda não tem** × (1 − desconto do kit, ex.: 20%); tendo tudo, não vende. Compra =
  uma `operacao` só (`loja:<user>:<pedido>`) que grava a posse de cada item (`INSERT IGNORE`) e equipa todos se "Usar agora". Exemplo: "Kit
  Sakura" = Barra Sakura + cor Rosa Sakura + emblema Flor + fundo Sakura.
- **Títulos e outros itens de recompensa por nível:** `level_rewards` ganha `grant_cosmetic_kind` + `grant_cosmetic_id` e `pagarNiveisPendentes`
  grava em `user_cosmetics`. Hoje os grupos "De recompensa" dos tipos novos ficam vazios (e somem).
- **Itens em Rubis passando para AP Coins (pedido B1) — PENDENTE DE CONFIRMAÇÃO.** A decisão do dono de 2026-12-08 está valendo: itens em Rubis
  ficam fora da Loja até os Rubis voltarem. Se ele mudar de ideia, a proposta é (migration própria, `UPDATE ... SET currency = 'coins', price = ?`):
  emblemas animados Chama/Raio/Espada (20 R) 1.500, Caveira/Escudo/Foguete (30 R) 2.000, Varinha (40 R) 2.500, Gema (50 R) 2.800, Coroa (60 R)
  3.000; degradês Pôr do Sol/Oceano (30 R) 2.000, Neon/Fogo Vivo (40 R) 3.000, Galáxia/Ouro Real (60 R) 4.000 (o pedido fala em 5 degradês e o
  seed tem 6: conferir no banco); molduras em Rubis por ordem de preço em Rubis: 4 R → 6.000, 7 R → 9.000, 10 R → 12.000, animadas → 15.000
  (14 molduras; conferir com `SELECT id, label, price, category FROM profile_frames WHERE currency = 'rubis' ORDER BY price`).
  **Atenção:** assim as molduras de anime ficariam mais baratas que as "fofas" de AP (15.000–37.500); ver pergunta 5.

## O que NÃO entra (decisão do dono)

Troca de username, sorteios, presentes entre contas, itens do Quarto Otaku, proteção de sequência, vender em Rubis, mascote (precisa de arte),
kits (só desenho), recompensas de nível novas (só desenho), capas com imagem (só o formato do `value` fica pronto), seletor de cor livre
(só paletas fechadas).

## Riscos e cuidados

- **Cache público:** perfil e matéria são públicos; `recursosAbertos` lê só o cookie do admin (pedido já `no-store`), nunca a sessão do usuário.
  A cor do site é aplicada no navegador (o HTML é o mesmo para todos).
- **Desligar não apaga:** nenhum `DELETE` em posse/equipado ao desligar; o filtro é na saída. Um teste garante que `filtrarVisual` não muda o banco.
- **Tailwind:** classes só literais (registro com strings inteiras); variáveis CSS para as cores que vêm do banco.
- **Valores do banco no CSS:** só chaves de registro e `#rrggbb` validado; nada de `linear-gradient` novo vindo do banco nos tipos novos.
- **Texto do usuário:** só a assinatura, moderada antes de aparecer.
- **Movimento:** toda animação tem versão parada; nada de animação infinita nos comentários; efeito de visita não roda com movimento reduzido.
- **Contraste:** título, curtida e emblema em pastilha escura; paletas e cores claras com teste automático; cor do site conferida tela a tela.
- **Peso:** `visuaisDe` em lote; fontes novas só baixam quando usadas; canvas só no navegador e só quando o diálogo abre.
- **MySQL/MariaDB:** JSON como texto (`JSON.stringify`), sem `CAST(? AS JSON)`; sem `ADD COLUMN IF NOT EXISTS`.
- **Testes que travam o catálogo de sistemas:** atualizar `tests/sistemas-db.test.ts` (número de linhas) na fatia 0.
- **React Router:** `npm run build` antes de cada push; loaders que precisam do caminho usam `routePath(request)` (`.data` ao clicar).
- **Vitest:** rodar a partir de `C:\` maiúsculo.
- **Nada de e-mail real** em testes e docs (repo público).

## Como verificar

- Por fatia: `npm run typecheck`; testes (`tests/loja-regras.test.ts`, `tests/loja-db.test.ts`, `tests/loja-recursos.test.ts`, `tests/visual-registro.test.ts`,
  `tests/sistemas.test.ts`, `tests/sistemas-db.test.ts`) a partir de `C:\`; `npm run build`.
- Produção depois de cada migration: `SELECT * FROM schema_migrations ORDER BY 1 DESC LIMIT 3;`; `SELECT kind, COUNT(*) FROM cosmetic_items GROUP BY kind;`;
  `SELECT name, value FROM system_config WHERE name LIKE 'sistema.p-%';` (21 linhas depois da fatia 0).
- Liga/desliga (a cada recurso): Loja "Para mim" + `p-<recurso>` "Para mim" → comprar, usar, ver no perfil `/u/<@>` e num comentário; desligar
  `p-<recurso>` → some da Loja, do perfil e do comentário em até ~3 min; religar → volta igual; janela anônima nunca vê nada em prévia.
- Navegador: 1440 e 390 px, claro e escuro; com "reduzir movimento" ligado no sistema operacional para as fatias 5, 11 e 12.
- Cor do site (fatia 22): home, `/noticias`, uma matéria, `/loja`, `/check-in`, `/u/<@>`, menu do usuário e gaveta no celular, nas 7 paletas.

## Cabe no Sonnet?

| Fatia | Tamanho | Modelo |
|---|---|---|
| 0 Interruptores · 1 Mais itens | P | Sonnet |
| 2 Base + Loja em áreas | G | Sonnet com este plano |
| 3 a 6 (forma, destaque, visita, cartão) | M | Sonnet; o cartão (6) pode pedir Opus se o dono quiser mudar os modelos |
| 7 Painel | M | Sonnet |
| 8 a 18 | P/M | Sonnet |
| 19 Modelos de perfil | G | Opus para revisar o visual dos modelos antes; Sonnet executa |
| 20 Promoção | P | Sonnet |
| 21 Assinatura | G | Sonnet com este plano; revisão de segurança no fim |
| 22 Cor do site | M | Sonnet; conferência visual tela a tela |

## Perguntas ao dono (bloqueiam só a fatia indicada; sem resposta, vale a recomendada)

1. **Recurso removido de vez: o que acontece com quem comprou?** (bloqueia só a remoção, não os testes)
   **Recomendado:** desligar só esconde (posse e escolha guardadas; religar traz de volta). Remover de vez = **reembolso integral em AP Coins**
   do que cada um pagou, pela porta única, com aviso no sino; a posse fica arquivada. Alternativas: manter a posse sem reembolso (se puder voltar
   um dia) ou crédito parcial.
2. **Capa da Loja x foto de capa enviada** (fatia 10). **Recomendado:** a da Loja vence enquanto estiver em uso; "Tirar" volta para a foto.
   Alternativa: a foto enviada sempre vence (a capa da Loja só aparece em quem não enviou foto).
3. **Efeito do nome nos comentários** (fatia 11). **Recomendado:** aparece parado nos comentários e animado só no perfil e na Loja (página com
   30 nomes piscando cansa). Alternativa: animado em todo lugar.
4. **Forma do avatar com moldura** (fatia 3). **Recomendado:** a moldura vence (foto redonda). Alternativa: a forma vence e a moldura some.
5. **Preços** (todas as fatias de recurso). **Recomendado:** a tabela "Itens e preços" (quase tudo entre 300 e 3.000). Sobre as molduras de AP
   (15.000–37.500, quase ninguém compra): **recomendado** rodar a promoção de 30% por 2 semanas e, se ninguém comprar, baixar o preço cheio
   para 6.000–15.000 pelo painel. Se os itens de Rubis passarem para AP (B1), baixar as molduras fofas na mesma escala, senão as de anime ficam mais baratas.
6. **Cor do site e cor de destaque só com paletas fechadas** (fatias 4 e 22). **Recomendado:** sim (contraste garantido). Alternativa: seletor
   livre de cor (exige conferência automática de contraste e pode deixar o site ilegível).
7. **Assinatura com aprovação antes de aparecer** (fatia 21). **Recomendado:** sim, e ela fica por último. Alternativa: aparece na hora e a
   moderação age depois (mais risco de ofensa e spam).
8. **Cartão para compartilhar gerado no navegador** (fatia 6). **Recomendado:** sim, sem dependência nova. Alternativa: gerar no servidor
   com `sharp` (imagem igual em todo aparelho, mas mais código e uso da VPS).
9. **Favoritos extras trazem de volta a seção de animes favoritos no perfil** (fatia 18), que saiu em 2026-12-07. **Recomendado:** sim, só
   quando o recurso estiver ligado. Alternativa: pular esta fatia.
10. **Fontes Caveat e Pixelify Sans hospedadas no site** (fatia 16, licença OFL). **Recomendado:** sim.
11. **Itens em Rubis para AP Coins (B1).** **Recomendado:** manter a decisão de 2026-12-08 (ficam fora até os Rubis voltarem).
12. **Ordem** (não bloqueia). **Recomendado:** a das fatias (forma, destaque, visita e cartão primeiro por darem resultado visível; assinatura e
    cor do site por último).

## Conferência (preencher durante as fatias)

_(vazio)_

## Conferência — fatia 0 (2026-12-08)
Feita: migration 037 (21 linhas `sistema.p-*`), catálogo em `app/lib/sistemas.ts` (grupo "Personalização", campo `recurso`), `app/lib/loja/recursos.ts` (`RECURSOS`, `filtrarVisual`), `app/server/loja/recursos.server.ts` (`recursosAbertos`), perfil, comentários (post e API) e `/loja` (abas e `action` só dos recursos abertos) usando o conjunto, `/admin/sistemas` com o grupo recolhível e fora dos números do topo.
Desvio do plano: `p-moldura`, `p-cor` e `p-emblema` ficam **sem `requer: loja`** (senão o admin mostraria 3 avisos fixos enquanto a Loja não abre); a Loja continua sendo exigida em `recursosAbertos`.
Falta conferir no navegador: `/admin/sistemas` em 1440 e 390 px; com a Loja "Para mim", desligar `p-cor` tira a cor do nome e a aba Cores.

## Conferência — fatia 1 (2026-12-08)
Feita: migration 038 (12 cores sólidas 500–900 AP, 8 degradês 1.500–2.500 AP, 10 emblemas simples 300–400 AP, tudo em AP Coins) e 10 ícones novos em `ICONES_EMBLEMA`; teste confere ids únicos, chaves de ícone e contraste (sólidas >= 4,5 em branco no tema claro; degradês >= 3 por parada, `grad-gold` do site antigo fora da conta).
Resultado esperado na Loja (com ela aberta): Cores → Simples com 20 cores, Coloridas com 8 degradês à venda; Emblemas → Simples com 19. Estes itens aparecem de imediato para quem tem a Loja aberta (hoje só você).

## Conferência — fatia 2 (2026-12-08)
Feita: migration 039 (`user_cosmetics`, `user_slots`, `kind` até 12 caracteres, `available_from/until`); `TipoLoja` = os 21 recursos; `grupoDe` e `ROTULO_GRUPO` para todos os tipos; catálogo aceita qualquer `kind` conhecido (`sub` por tipo); `loja.server.ts` com posse e escolha genéricas (favoritos só posse; status vale 24 h); `visuaisDe` em lote (uma consulta por fonte; `lido`/`guardar` em `cache.server.ts`); Loja em áreas (Foto · Nome · Perfil · Comentários · Conta), fila de tipos (`NavLoja`), grupos em texto (vazios somem, menos Simples) e painel "Seu visual" listando só o que a pessoa usa; as 2 tabelas novas entram na exclusão de conta; a ficha do usuário no admin lista a posse nova.
Compatibilidade: `?aba=molduras|cores|emblemas` continua abrindo o tipo certo; `?tipo=<slug>` e `?area=<id>` são os endereços novos.
Fica para as fatias de cada recurso: `chaveValida` em `aVenda` (precisa do registro visual), o mini perfil com capa/aura/forma no painel e a `Previa` de cada tipo.
Falta conferir no navegador: a Loja em 1440 e 390 px (áreas, fila de tipos rolando de lado, grupos em texto).

## Decisão (2026-12-08): forma do avatar RETIRADA
O dono testou a fatia 3 e decidiu tirar o recurso: com moldura equipada a forma não vale (quem tem moldura não via nada) e as formas mais divertidas (estrela, coração, losango) cortavam demais a foto. Foi tudo revertido: sai `p-forma`, as 5 formas do catálogo e o código (`AvatarMoldura`, perfil, comentários, painel).
- Migration 041 apaga as formas do catálogo, as escolhas (`user_slots`) e a linha `sistema.p-forma`. As linhas de posse ficam em `user_cosmetics` (kind `forma`) só para o reembolso.
- Compra de teste a reembolsar: conta "animeprofile" comprou **Quadrado por 800 AP** em 2026-12-08 (reembolso integral, como a decisão 1 deste plano). Pendente de autorização para gravar em produção.
- A fatia 3 vira a antiga 4 (cor de destaque). A lista de recursos passa a ter 20. A área Foto fica com Molduras e Auras.
- O registro visual (`visual-registro.ts`) volta a ser criado na primeira fatia que precisar dele.

## Decisão (2026-12-08): cor de destaque RETIRADA
O dono testou e achou a mudança pouco perceptível. Saem `p-destaque`, as 7 paletas, o registro `visual-registro.ts` e o CSS `[data-paleta]`; a migration 043 apaga o catálogo, as escolhas e a linha `sistema.p-destaque` (a posse em `user_cosmetics` fica para reembolso). A lista de recursos passa a ter 19; a área Perfil começa em Capa. O registro visual volta a ser criado na primeira fatia que precisar dele (a próxima com chave de código).

## Conferência — fatia 5: efeito de visita (2026-12-08)
Migrations 037 a 043 conferidas em produção (tabelas novas existem; destaque e forma sumiram; sistemas `p-*` presentes).
Feita: migration 044 (Pétalas e Estrelas 2.500; Confete 3.000 e Neve 2.500 vendidos só de 1/12/2026 a 31/1/2027); `visual-registro.ts` volta com `VISITAS` e `chaveValida` (e `aVenda` volta a exigir chave conhecida); `visuaisDe` lê `user_slots` e devolve `visita`; `EfeitoVisita` (18 partículas, ~6,5 s, sem clique, sem `Math.random`, não roda com "reduzir movimento") no perfil público; na Loja a prévia do cartão é uma amostra parada e provar o item toca o efeito no painel, com "Ver o efeito de novo"; `p-visita` com tela pronta e **desligado**.
Falta conferir no navegador: o efeito no perfil (computador e celular), o desempenho no celular, a prévia na Loja.
Como testar: ligar "Efeito de visita" em "Para mim" (`/admin/sistemas`, Personalização) → `/loja`, área Perfil → Efeitos de visita → tocar num cartão → comprar e usar → abrir o próprio perfil.

## Conferência — fatia 6: cartão para compartilhar (2026-12-08)
Feita: migration 045 (Mangá e Neon 800 AP, Pôster 1.200 AP; o Simples é grátis e não é item); `app/lib/cartao-canvas.ts` (desenho puro, 4 modelos × Feed 1080×1350 e Story 1080×1920; nome com a cor comprada, degradê esticado no texto, foto com moldura no mesmo encaixe do site, nome cortado com "…"); `CartaoCompartilhar.tsx` (janela com formato, modelo, prévia, "Baixar imagem" e "Compartilhar" quando o aparelho aceita arquivo); `GET /api/eu/cartao` (modelos que a pessoa tem; 404 com o recurso fechado); botão "Cartão para compartilhar" na faixa do dono; tipos "só posse" (`SO_POSSE`: favoritos e cartão) aparecem como "Comprado" na Loja, sem "Usar"; `p-cartao` com tela pronta e **desligado**.
Decisão: o modelo é escolhido na hora de gerar o cartão (não há "modelo equipado").
Falta conferir no navegador: o cartão nos 4 modelos, a foto/moldura/capa carregando, "Compartilhar" no celular (folha do sistema) e "Baixar imagem" no computador, texto longo.
Como testar: ligar "Cartão para compartilhar" em "Para mim" (`/admin/sistemas`) → seu perfil → botão na faixa do topo; para ver os outros modelos, comprar em `/loja`, área Conta.


## Conferência — fatia 8: títulos (2026-12-09)
Feita: migration 046 (14 títulos, 300 a 1.500 AP; os 6 raros são `especial`, com anel na cor do tom); `TONS_TITULO` no registro (cada tom com contraste ≥ 4,5 sobre a pílula escura, testado); `TituloPerfil` (pílula `bg-night`, texto do catálogo); aparece no perfil (abaixo do nome), nos comentários (depois do nome, antes do @), no "Seu visual" e na prévia do cartão da Loja; `filtrarVisual` esconde com `p-titulo` fechado; `p-titulo` com tela pronta e **desligado**.
Limite conhecido: o comentário recém-publicado (otimista) aparece sem título até recarregar.
Falta conferir no navegador: perfil sobre capa em 1440 px, comentários no celular, nome longo + título quebrando linha.

## Conferência — fatia 9: estilo do comentário (2026-12-10)
Feita: migration 047 (9 estilos: 5 comuns de 600 a 900 AP, 4 especiais de 1.200 a 1.800 AP; cor escura em `tint`, clara em `value_light`, contraste ≥ 4,5 testado); `FORMAS_COMENTARIO` no registro e `estilo-comentario.ts` (classes por forma); `ItemComentario` põe o estilo no invólucro; `ComentarioExemplo` na prévia do item e no "Seu visual"; `filtrarVisual` esconde com `p-comentario` fechado; `p-comentario` com tela pronta e **desligado**. Cor fora do formato `#rrggbb` não vale.
Limite conhecido: o comentário recém-publicado (otimista) aparece sem estilo até recarregar.
Falta conferir no navegador: lista com e sem estilo (texto alinhado na mesma coluna), tema claro e escuro, o destaque de âncora sobre o realce, celular.
Acréscimo (2026-12-10, a pedido do dono: "muito simples"): migration 048 com 13 estilos ricos — Pontilhado, Névoa (degradê lateral), Mangá (borda grossa e sombra dura), Aspas (aspas grandes ao fundo), Neon (brilho) e Neon Pulsante (animado, parado com "reduzir movimento"); 900 a 2.800 AP. Classes em `estilo-comentario.ts`, `--b` e a animação em `app.css`.
Acréscimo 2 (2026-12-10, "mais variedade e categorias"): migration 049 com 23 estilos novos, total de 45. Na Loja o tipo Estilos se divide em grupos por jeito (`GRUPO_DA_FORMA` em `regras.ts`): Simples (barra, contorno, pontilhado) · Elegantes (realce, névoa, aspas, dupla, fita, cantos, vidro) · Mangá e anime (mangá, balão, retícula, linhas de ação, kawaii) · Neon (6 cores) · Animados (neon pulsante, brilho, estrelado, arco-íris) · De recompensa. As formas novas estão em `app.css` (`ap-com-*`); os animados param com "reduzir movimento". O arco-íris ignora a cor do item.
