# Plano: amizades e motivos para voltar (Quarto Otaku)

Criado em 2026-12-12 pelo planejador. Status: **fatias 1 a 8 implementadas em 2026-12-12** (o baú ganhou a migration 057, a vitrine é a 058 e os Nakamas a 059). Continua o
[plano-quarto-otaku-social.md](plano-quarto-otaku-social.md) e o [plano-quarto-lacos-loja.md](plano-quarto-lacos-loja.md).

Pedido do dono (literal): "é verdade, ainda falta um motivo ainda mais forte para que as pessoas possam voltar. Ainda mais, deve
ter algo sobre fazer interações com amigos (seguidor e seguindo) e usuários que não são amigos ainda (seguidores mútuos)."

## Objetivo

Dar ao Quarto Otaku **um motivo diário, um semanal e uma meta longa** para voltar, e ligar tudo a uma rede de **seguir e amigos**.
Cada relação (desconhecido, seguidor, seguindo, amigo) libera coisas diferentes, e as interações levam a pessoa de "desconhecido" a "amigo".

## Como li o pedido (leitura recomendada e a alternativa)

A segunda frase é ambígua. O plano cobre as duas leituras.

- **Leitura A (recomendada): relações diferentes.**
  - *Seguindo:* eu sigo a pessoa, ela não me segue.
  - *Seguidor:* ela me segue, eu não sigo ("Te segue").
  - *Amigos:* os dois se seguem. É a mesma regra do site antigo: lá a função `are_mutual_friends` dizia que amigos são os
    que se seguem um ao outro, e entre amigos mútuos a ajuda no quarto valia o dobro.
  - *Ainda não amigos:* todo o resto.
  - As interações e os prêmios mudam conforme a relação, e interagir é o caminho de desconhecido até amigo.
- **Leitura B: "seguidores mútuos" = conexões em comum** (amigos de amigos). Ela entra na **descoberta de gente nova**:
  "3 amigos em comum" no perfil e na lista "Pessoas para conhecer". As duas leituras convivem sem conflito.
- Pergunta 1 confirma a leitura com o dono. Sem resposta, vale a A, com a B usada na descoberta.

## Contexto (o que existe hoje)

- **Laços por par** (`room_bonds`, migration 053; regras em `app/lib/mundo/lacos.ts`; servidor em
  `app/server/mundo/interacoes.server.ts`):
  - níveis Conhecidos (0) → Colegas (5) → Parceiros (15; chamava-se Amigos) → Melhores amigos (35) → Nakama (70);
  - prêmio de AP para os dois a cada nível (5/15/30/60), com teto de 100 AP de laço por semana;
  - dança libera em Colegas, batalha em Amigos e coração em Melhores amigos;
  - sequência diária a dois (dia de Brasília, virada à meia-noite) e retribuir vale 2 pontos;
  - limites: 30 interações por dia e 3 por pessoa por dia, sem texto livre.
- **Hub** `/quarto` (`app/components/mundo/social/HubQuarto.tsx`): foto do quarto, "Hoje no seu quarto", interações recebidas,
  "Quem pode visitar", "Seus laços" (os em risco primeiro), quartos em alta e "Como funciona".
- **Fraquezas apontadas ao dono:**
  - a sequência não dá prêmio;
  - depois de Nakama não há mais meta;
  - quem não entra no site não é chamado de volta (o sino só aparece para quem já entrou).
- **Seguidores:**
  - A tabela `user_follows` (migration 017) tem ~253 linhas importadas do antigo e **só é lida para contar**
    (`app/server/perfil/perfil.server.ts`, `app/server/admin/usuarios.server.ts`, exportação LGPD e exclusão em `privacidade.server.ts`).
  - **Confirmado: não existe ação de seguir nem de deixar de seguir no site novo.** Os números "seguidores · seguindo" do
    `CabecalhoPerfil.tsx` são texto parado.
  - `blog_author_followers` é outra coisa (leitores de um autor do blog) e não muda.
- **No site antigo** (`../animeprofile-old`):
  - `use-follows.tsx`: seguir/deixar de seguir com toast e listas em diálogo (seguidores, seguindo, leitores);
  - `use-room.tsx`: "quartos de quem você segue";
  - `room_economy.sql` e `room_v3.sql`: ajuda diária ao quarto (1 por quarto por dia, até 10 por dia) com bônus ×2 entre amigos
    mútuos, sequência de amizade e a trava anti-conta-falsa `_room_reward_ok` (conta com 3+ dias e nível 3+ para gerar prêmio);
    também rotação da loja (4 itens a cada 7 dias) e concurso semanal.
  - Este plano reaproveita essas três ideias: amigo = mútuo, conta apta e vitrine rotativa.
- **Bloqueio:** não há tabela `user_blocks` no banco novo (o docs a cita, mas nenhuma migration a cria). Ela nasce aqui.
- **E-mail:**
  - `app/server/mail.server.ts` (`sendMail`, SMTP; sem as variáveis não envia e não quebra);
  - `app/server/auth/emails.server.ts` (`registrarEmail` grava em `email_log` com o endereço mascarado);
  - consentimento de novidades em `profiles.marketing_opt_in`, com histórico em `user_consents` (`definirMarketing` em
    `privacidade.server.ts`);
  - descadastro por `/unsubscribe?token=` com `email_unsubscribe_tokens` (só tokens importados do antigo; não há gerador de token novo);
  - não há push no navegador.
- **Economia (para calibrar):**
  - check-in: 50 AP + 10 por dia de sequência;
  - missões: teto de 150 AP por dia (diárias em 140) e 400 por semana (semanais em 400, **sem espaço**);
  - móveis custam de 90 a 700 AP;
  - carteira só por `operacao()` em `app/server/economia/carteira.server.ts`, com chave única;
  - chaves editáveis em `economy_config`, registradas em `app/lib/economia/config-chaves.ts`.

## Decisões de produto (recomendadas)

### 1. Os motivos para voltar (poucos e fortes)

| Ritmo | Motivo | Por que segura | Custo na economia |
|---|---|---|---|
| **Todo dia** | **Sequência que paga + aviso de risco**. Marcos da sequência a dois pagam AP aos dois (3, 7, 14 e 30 dias) e o sino avisa às 19h quando uma sequência acaba hoje | Perder a "chama" dói mais do que ganhar. O aviso chega na hora de agir | Baixo: os marcos são uma vez por par, entram no teto social |
| **Todo dia** | **Rodada dos amigos**: interagir com 3 amigos diferentes no dia abre o **Baú da amizade** (15 AP) | Uma tarefa curta e clara, que puxa os amigos de volta (eles recebem a interação) | 15 AP por dia, no máximo, dentro do teto social |
| **Toda semana** | **Vitrine da semana**: 4 móveis que só ficam à venda de segunda a domingo | Novidade com prazo: volta para ver e compra antes de sumir | **Retira AP** da economia (é um ralo, não uma fonte) |
| **Meta longa** | **Depois de Nakama**: estrelas do laço (+1★ a cada 30 dias de sequência, até 5★) e até 3 **Nakamas fixados no perfil** | Status visível, sem AP. A meta nunca acaba | Zero |
| **Chamar de volta** | **E-mail opt-in**: resumo semanal (domingo 18h) e aviso de sequência longa em risco (7+ dias) | Único canal que alcança quem não abre o site | Zero (SMTP já existe) |

- **Teto social único:** laço (níveis), marcos e baú somam no máximo **150 AP por semana por pessoa**
  (chave `social.teto_semana_ap`). Ele substitui o teto de 100 só do laço.
  - Acima do teto, tudo continua subindo sem pagar AP, com o aviso "teto da semana atingido".
  - Comparação: quem faz tudo ganha ~420 AP de check-in + ~1.000 de missões por semana, então 150 é um complemento (~10%).
- **Conta apta a gerar prêmio**, igual ao `_room_reward_ok` do antigo, para não haver fazenda de contas falsas:
  - conta `ativo`, com **3+ dias** e **nível 3+** (`wallets.level`);
  - chaves `social.apto_dias = 3` e `social.apto_nivel = 3`;
  - **os dois** do par precisam ser aptos para o par gerar AP (níveis, marcos e baú). Conta não apta interage, sobe laço e
    faz amigos normalmente; só não gera AP;
  - a missão "faça seu 1º amigo" só conta com os dois aptos.

### 2. Seguir, seguidores e amigos

- **Relações** (função pura `relacaoEntre`, em `app/lib/social/relacoes.ts`): `eu` | `nenhuma` | `seguindo` | `te_segue` | `amigos` | `bloqueado`.
- **Seguir é um clique, sem pedido de aceite** (como no antigo). Amizade = seguir de volta. Não há perfil privado nesta etapa.
- **Notificações:**
  - "Ana começou a te seguir. Siga de volta para virarem amigos." (link para o perfil dela). Vai **uma por par a cada 30 dias**,
    para que seguir e deixar de seguir em sequência não vire spam;
  - "Você e Ana agora são amigos!" para os dois, quando fica mútuo;
  - deixar de seguir **não avisa ninguém**.
- **Limites:** 60 seguidas por dia por conta (`social.seguir_limite_dia`). Não segue a si mesmo, nem conta inativa, nem quem bloqueou.
- **Bloqueio** (tabela nova `user_blocks`). Quando A bloqueia B:
  - os dois deixam de se seguir (as duas linhas saem);
  - B não consegue seguir A nem interagir com ele;
  - A não vê mais B nas recebidas, nos laços e nas sugestões, e B não vê A nas sugestões;
  - o laço fica guardado, mas escondido e congelado;
  - B **não é avisado**: para B, o botão diz "Indisponível" e a interação recusa com a mensagem genérica "Essa pessoa não pode
    receber interações agora."
  - Desbloquear é feito em `/configuracoes` → Privacidade → "Pessoas bloqueadas". O follow não volta sozinho.
- **"Remover seguidor":** o dono tira alguém da lista de quem o segue, em silêncio.
- **Privacidade da interação** (coluna nova `profiles.interact_privacy`), com 3 opções: **Todos** (padrão) | **Quem eu sigo** | **Só amigos**.
  Fica em Privacidade e no cartão "Quem pode visitar" do hub, que muda para "Quem pode visitar e interagir".
- **Listas** de seguidores, seguindo e amigos:
  - visíveis só para quem está logado, sempre carregadas pela API (o HTML do perfil continua cacheável e sem listas para robôs);
  - cada uma é paginada de 30 em 30.
- **Sistema novo "amigos"** ("Seguir e amigos", grupo Comunidade, `conta: "sim"`):
  - nasce **desligado**, com "Para mim" para o dono testar;
  - fechado: os números do perfil continuam como texto, como hoje, e as APIs respondem 404 por `exigirSistemaApi`.

### 3. O que muda entre amigo e não amigo

| | Ainda não amigos (nenhuma, seguindo, te segue) | Amigos (mútuos) |
|---|---|---|
| Interações | Oi, abraço, toca aqui, cutucar, reverência; dança a partir de Colegas | Todas: batalha (laço Parceiros) e coração (Melhores amigos) só existem entre amigos |
| Nível do laço | **Para em Colegas**. Os pontos continuam somando, guardados | Sobe até Nakama. Ao virar amigos, o laço salta para o nível dos pontos guardados e paga cada nível pulado |
| Sequência a dois | Conta e aparece | Conta, aparece e **os marcos pagam AP** (com os dois aptos) |
| Baú da amizade | Não conta | Conta (3 amigos diferentes no dia) |
| Limite por pessoa por dia | 3 | 3 (igual: mais que isso vira fazenda) |
| Sugestão na tela | "Siga de volta para virarem amigos" / "Sigam um ao outro para destravar Parceiros" | "Faltam N pontos para Melhores amigos" |

- **Por quê:** o nível "Amigos" do laço passa a exigir amizade de verdade, o que deixa o nome coerente. O caminho fica natural:
  interagir → Colegas → seguir um ao outro → Parceiros → Nakama.
- **Retribuir continua valendo 2 pontos** para todos (é o melhor gancho com desconhecidos).

### 4. Descoberta de gente nova ("Pessoas para conhecer")

Esta seção fica no hub e numa aba da página nova `/quarto/amigos`. A ordem das fontes é fixa, sem duplicados, até 12 pessoas.

1. **Te seguem e você não segue** ("Seguir de volta"): o caminho mais curto para um amigo.
2. **Interagiram com você nos últimos 14 dias** e ainda não são amigos.
3. **Amigos de amigos** (leitura B), com o rótulo "N amigos em comum", ordenados pela contagem.
4. **Gosto parecido:** 2 ou mais animes em comum em `anime_favorites`, com o rótulo "Também ama Frieren".
5. **Quartos ativos:** quartos públicos com foto, de quem entrou nos últimos 7 dias (`sessions.last_seen_at`).

Filtros em todas as fontes:
- tem @ e a conta está `ativo`;
- não é você, não está bloqueado (nos dois sentidos) e você ainda não segue;
- a pessoa aceita interação de "Todos" (quem escolheu "Só amigos" não aparece em sugestão, exceto na fonte 1).

"Agora não" esconde a pessoa por 30 dias no `localStorage`, sem tabela nova. Cache de 10 min por usuário em memória.

### 5. E-mail de retorno (LGPD)

- **Opt-in separado das novidades.** Finalidade nova `email_social` em `user_consents`, coluna `profiles.social_email_opt_in`
  (padrão 0) e nenhum envio sem consentimento.
- **Onde ligar:**
  - em `/configuracoes` → Privacidade: "Avisos do Quarto e dos amigos por e-mail";
  - convite discreto no hub depois do 1º amigo: "Quer saber por e-mail quando uma sequência estiver para acabar?" com [Quero] [Agora não].
- **O que vai** (no máximo 2 e-mails por semana por pessoa):
  1. **Resumo semanal** (domingo 18h): interações recebidas, novos seguidores e amigos, sequências vivas e a vitrine da semana.
     Só vai se houver pelo menos 1 novidade.
  2. **Sequência longa em risco** (19h): só para sequência de 7+ dias, no máximo 1 por semana.
- **Descadastro em um clique em todo e-mail:**
  - link `/unsubscribe?token=` com um token novo por conta, em tabela nova `email_tokens` (`user_id`, `token`, `purpose`);
  - os tokens antigos continuam como estão;
  - o descadastro desliga só `social_email_opt_in` e registra a recusa em `user_consents`;
  - os e-mails levam o cabeçalho `List-Unsubscribe`.
- **Registro:** cada envio entra em `email_log` (`kind` = `social_resumo` | `social_risco`), com o endereço mascarado.
- Conta suspensa, excluída ou com pedido de exclusão não recebe nada. Sem SMTP configurado, a tarefa não faz nada e registra o motivo.

## Arquivos afetados

**Novos**
- `db/migrations/054_social_marcos.sql`, `055_amigos_bloqueio.sql`, `056_email_social.sql`, `057_vitrine_semana.sql`, `058_nakamas_perfil.sql`
- `app/lib/social/relacoes.ts` (puro: relação, o que cada relação libera, teto do laço)
- `app/lib/social/sugestoes.ts` (puro: junta as fontes, tira duplicados, ordena, rotula)
- `app/server/social/seguir.server.ts` (seguir, deixar, remover seguidor, relação, listas, amigos em comum)
- `app/server/social/bloqueio.server.ts` (bloquear, desbloquear, `bloqueados(userId)`, `haBloqueio(a, b)`)
- `app/server/social/apto.server.ts` (`contaApta`, `parApto`)
- `app/server/social/sugestoes.server.ts`
- `app/server/social/email-social.server.ts` (resumo, aviso de risco, tokens)
- `app/server/mundo/rodada.server.ts` (baú da amizade)
- `app/server/mundo/marcos.server.ts` (marcos e estrelas da sequência; aviso de risco no sino)
- `app/routes/api.eu-seguir.ts` (`/api/eu/seguir`)
- `app/routes/api.perfil-seguidores.ts` (`/api/perfil/:username/seguidores?aba=seguidores|seguindo|amigos&pagina=`)
- `app/routes/quarto-amigos.tsx` (`/quarto/amigos`)
- Componentes em `app/components/social/`: `BotaoSeguir.tsx`, `ChipRelacao.tsx`, `ListaPessoas.tsx`, `JanelaSeguidores.tsx`,
  `MenuPerfilMais.tsx`, `PessoasParaConhecer.tsx`
- Componentes em `app/components/mundo/social/`: `RodadaAmigos.tsx`, `VitrineSemana.tsx`, `EstrelasLaco.tsx`, `NakamasPerfil.tsx`
- Testes em `tests/`: `social-relacoes.test.ts`, `social-seguir-db.test.ts`, `social-bloqueio-db.test.ts`,
  `lacos-marcos.test.ts`, `lacos-amizade-db.test.ts`, `rodada-db.test.ts`, `sugestoes.test.ts`, `email-social-db.test.ts`,
  `vitrine-semana.test.ts`

**Alterados**
- `app/lib/mundo/lacos.ts` (marcos, estrelas, teto do nível sem amizade)
- `app/server/mundo/interacoes.server.ts` (amizade, bloqueio, privacidade, teto social, marcos)
- `app/server/mundo/loja-quarto.server.ts` (vitrine da semana)
- `app/lib/sistemas.ts` (sistema `amigos`)
- `app/lib/missoes/eventos.ts` (`fazer_amigo`, `sequencia_laco`)
- `app/lib/economia/config-chaves.ts` (chaves `social.*`)
- `app/server/cron/jobs.server.ts` (tarefas `lacos-risco` e `email-social`)
- `app/components/perfil/CabecalhoPerfil.tsx` (números clicáveis e um slot `acoesVisitante`)
- A rota do perfil `/u/:username` (achar em `app/routes.ts`) e o cartão/aba do quarto em
  `app/components/mundo/social/QuartoPerfil.tsx`
- `app/components/mundo/social/HubQuarto.tsx`, `JanelaInteracao.tsx`, `Laco.tsx`, `apoio.tsx`
- `app/components/mundo/CabecalhoMundo` (achar com Grep; aba "Amigos")
- `app/server/perfil/privacidade.server.ts` (bloqueados, privacidade da interação, e-mail social; a exclusão apaga `user_blocks` e `email_tokens`)
- `app/server/perfil/perfil.server.ts` (exportação LGPD: bloqueados e consentimento social)
- A tela de Privacidade em `/configuracoes` (achar com Grep "Privacidade")
- `app/routes/unsubscribe.tsx`
- `app/routes.ts` e `server-app.js` (rotas novas que leem a sessão: `no-store`, igual a `/quarto`)

## Design

### Direção visual

- A mesma linguagem do hub do quarto: cartões `CARTAO`, `Eyebrow`, palco escuro só na foto do quarto, rostos dos bonecos (`Rosto`)
  como avatar. O social fica **quente e legível**, com cor por relação e a chama como protagonista.
- Evitar: contadores para todo lado, confete, pilha de badges e listas sem rosto.
- **Hierarquia no hub:** primeiro o que pede ação **hoje** (sequências em risco e Rodada dos amigos), depois quem te procurou
  (recebidas, novos seguidores), por último descoberta e vitrine.

### Tokens (os que já existem em `app/app.css`; nada de cor nova fora da tabela)

| Uso | Claro | Escuro | Classe |
|---|---|---|---|
| Amigos (relação), chama viva | `--ok` #1f7a4d | #4cc98f | `bg-ok-soft text-ok` |
| Te segue / Seguir de volta | `--info` #2558b8 | #6f9cf0 | `bg-info-soft text-info` |
| Seguindo (neutro) | `--line` #e5dede, texto `--ink` | rgb(46 46 46/.6), #f5f5f5 | `border border-line` |
| Risco (acaba hoje) | `--warn` #8a5a00 | #f0b04a | `bg-warn-soft text-warn` |
| AP, baú, marcos | `--coin` #946200 | #ffb330 | `bg-coin-soft text-coin` |
| Ação principal | `--brand` #c2352b | #c94a40 | `bg-gradient-brand shadow-glow` (ou `BOTAO_MARCA`) |
| Estrelas do laço | `#ffd166` (o mesmo amarelo do hub) | igual | `text-[#ffd166]` |

- **Fontes:** títulos em `font-display` (Outfit), corpo Inter.
  - títulos de cartão `text-lg font-bold`;
  - linhas de pessoa `text-[0.88rem]`;
  - legendas `text-[0.72rem] text-ink-soft`;
  - números `font-display text-2xl tabular-nums`.
- **Espaços:** cartões `p-5` (`p-4` no celular), entre seções `gap-8`, entre cartões da coluna `gap-4`, linhas de pessoa `py-2.5`.
- **Raios e sombras:** cartões `rounded-2xl shadow-card`, botões `rounded-full`, pílulas `rounded-full px-2.5 py-0.5`.
- **Movimento:** transições de 150 ms em hover/foco e o "pulso" da chama em risco (`animate-pulse` só no ícone). Tudo com
  `motion-reduce:animate-none`.

### Componentes

**`BotaoSeguir`** (perfil, janela de interação, listas e sugestões). Altura `h-10`, ícone lucide de 16 px à esquerda.

| Estado | Texto | Estilo | Ícone |
|---|---|---|---|
| nenhuma | Seguir | `bg-gradient-brand text-white shadow-glow` | `UserPlus` |
| te_segue | Seguir de volta | `bg-info text-white` | `UserPlus` |
| seguindo | Seguindo | `border border-line`; no hover/foco vira "Deixar de seguir" em `text-brand` | `UserCheck` |
| amigos | Amigos | `bg-ok-soft text-ok border border-ok/30`; no hover vira "Deixar de seguir" | `Users` |
| bloqueado (eu bloqueei) | Desbloquear | `border border-line text-ink-soft` | `Ban` |
| bloqueado (me bloquearam) | Indisponível | desabilitado `opacity-50` | nenhum |
| carregando | (o mesmo texto) | `opacity-70`, giro de 14 px no lugar do ícone | `Loader2` |
| erro | volta ao estado anterior | toast com a mensagem do servidor | |
| visitante sem conta | Seguir | leva a `/login?redirect=<perfil>` | `UserPlus` |

- A troca é otimista, com rollback no erro.
- Ao virar amigos, toca uma microanimação de 400 ms (`scale-105` e volta) e mostra o toast "Vocês agora são amigos!".
- Deixar de seguir quando já são amigos pede confirmação: "Vocês deixam de ser amigos. O laço fica em Colegas até seguirem de novo."

**`ChipRelacao`:** pílula pequena (`text-[0.72rem] font-semibold`), uma por pessoa:
- "Amigos" (ok), "Te segue" (info) ou "Seguindo" (neutro);
- nada para "nenhuma".

**Perfil `/u/:username` (`CabecalhoPerfil`)**
- Ao lado de `BotaoCompartilhar`: `BotaoSeguir` + botão "…" (`MenuPerfilMais`: Bloquear, Remover seguidor quando ela te segue,
  Denunciar perfil se existir).
- Tudo montado no navegador por `/api/eu/seguir?de=<@>`. O HTML do perfil não muda e o cache segue.
- Abaixo do @ (só logado e só com contagem ≥ 1): "Seguida por **Ana**, **Beto** e mais 2 que você conhece", com até 3 rostos
  sobrepostos de 20 px. É a leitura B no perfil.
- "Te segue" aparece como `ChipRelacao` ao lado do @ quando for o caso.
- Os números "seguidores · seguindo" viram botões que abrem a `JanelaSeguidores`:
  - abas Seguidores | Seguindo | Amigos;
  - lista com rosto, nome, @, `ChipRelacao` e `BotaoSeguir` compacto (`h-8`);
  - "Carregar mais" no fim;
  - estado vazio "Ninguém aqui ainda";
  - esqueleto de 6 linhas (`Esqueleto`) enquanto carrega;
  - visitante sem conta vê "Entre para ver quem segue quem".
- No celular a janela vem em folha de baixo (altura máxima de 85vh, rolagem interna); no computador é uma janela de 480 px centrada.

**Hub `/quarto`: ordem nova**
```
┌ MeuQuartoDestaque (igual) ─────────────────────────────────────────────────────────────┐
┌ Seu dia no quarto (cartão largo, NOVO) ─────────────────────────────────────────────────┐
│ [Rodada dos amigos: ○○○ → 3 rostos que preenchem]  [Baú 15 AP: fechado/pronto/aberto]   │
│ Sequências que acabam hoje: (rosto) Ana · 12 dias  [Interagir]   (até 3, o resto "+2")  │
│ Teto social: 85/150 AP nesta semana (barra fina, coin)                                  │
└─────────────────────────────────────────────────────────────────────────────────────────┘
┌ Interações recebidas + "Novos seguidores" (abas) ─┐ ┌ Quem pode visitar e interagir ┐
│                                                    │ │ Seus laços (Amigos | Outros)  │
└────────────────────────────────────────────────────┘ └───────────────────────────────┘
┌ Pessoas para conhecer (carrossel no celular, grade de 4 no computador) ── Ver todas → ┐
┌ Vitrine da semana (4 móveis, "acaba em 3 d 4 h") ─────────────────── Ir à loja →       ┐
┌ Quartos em alta ┐  ┌ Como funciona (5 passos: + "Faça amigos") ┐
```

- **"Seu dia no quarto"** fica em 2 colunas no computador (`lg:grid-cols-[1.2fr_1fr]`) e empilhado no celular. Estados:
  - **vazio** (nenhum amigo ainda): "Siga de volta quem te segue ou mande um oi: com 3 amigos, o baú do dia abre." com o botão
    "Pessoas para conhecer";
  - **em andamento**: 3 círculos de 44 px; os preenchidos levam o rosto e um anel `ring-2 ring-ok`, os vazios são tracejados
    `border-dashed border-line`;
  - **pronto**: o baú (ícone `Gift` 28 px em `bg-coin-soft`) pulsa uma vez e mostra o botão "Abrir baú (+15 AP)" em `BOTAO_MARCA`;
  - **aberto**: "Baú de hoje aberto. Renova à meia-noite." com o relógio;
  - **sem AP** (teto da semana atingido ou conta não apta): "Baú aberto (teto da semana atingido)" ou "Prêmios liberam quando sua
    conta tiver 3 dias e nível 3";
  - **erro** ao abrir: toast e o botão de volta.
- **Sequências em risco:** linha com `Flame` em `text-warn` pulsando, nome, "12 dias · acaba à meia-noite" e "Interagir"
  (`bg-gradient-brand`) quando falto eu. Quando falta o outro: "Esperando a Ana" em texto, sem botão.
- **Seus laços:** abas pequenas "Amigos (n)" | "Outros (n)".
  - Cada linha ganha `ChipRelacao`.
  - Laço travado em Colegas por falta de amizade mostra cadeado de 12 px e "Sigam um ao outro para destravar Parceiros", com um
    `BotaoSeguir` compacto.
  - O nível mostra `EstrelasLaco` quando houver (até 5 ★ de 12 px).
- A lista "Novos seguidores" tem a mesma linha das recebidas, com "Seguir de volta".

**`/quarto/amigos`** (aba nova "Amigos" no `CabecalhoMundo`: Início · Amigos · Decorar · Avatar)
- Abas `Abas` (componente base): Amigos | Te seguem | Seguindo | Descobrir. Busca por nome ou @ no topo (filtra a lista carregada).
- Grade de cartões de pessoa:
  - no celular, 1 coluna em linha (rosto 48 px, nome, chip, botões);
  - a partir de `md`, 3 colunas em cartão vertical: rosto 64 px, nome, @, motivo da sugestão em `text-ink-soft`
    ("3 amigos em comum", "Te segue", "Também ama Frieren"), laço e sequência, e os botões [Seguir] [Interagir] [Visitar quarto].
- "Agora não" é um X de 32 px no canto do cartão (só em Descobrir).
- Vazio por aba:
  - Amigos: "Amizade aqui é seguir um ao outro. Comece pelo Descobrir.";
  - Te seguem: "Ninguém te segue ainda. Interagir e decorar o quarto ajuda.";
  - Seguindo: "Você ainda não segue ninguém."

**Janela de interação (`JanelaInteracao`)**
- Embaixo dos nomes: `ChipRelacao` e um `BotaoSeguir` compacto (some quando já são amigos).
- Interação travada por amizade: cadeado e o texto "Só entre amigos (sigam um ao outro)". A prévia continua tocando, como hoje.
- Faixa nova quando um marco é atingido: "7 dias seguidos! +15 AP para os dois", com `Flame` em `text-coin`, por 3 s.

**Perfil: "Nakamas"** (fatia 8)
- Cartão na coluna da direita da Visão geral, abaixo do cartão do quarto.
- Até 3 pares: o rosto do dono e o do Nakama encostados, o nome, "Nakama · ★★★" e "128 dias seguidos".
- O dono vê "Escolher" (lista dos seus Nakamas, até 3).
- Sem Nakama: o cartão não aparece para o visitante; o dono vê "Seus Nakamas aparecem aqui".

**Vitrine da semana**
- 4 cartões de móvel (miniatura existente do móvel, nome, preço em `text-coin` com o ícone de AP) e o selo "Só esta semana" em
  `bg-warn-soft text-warn`.
- Relógio "acaba em 3 d 4 h". Comprado: selo "Seu" em `bg-ok-soft`.
- Na gaveta Loja do Decorar, a vitrine vem primeiro, como um bloco "Da semana", acima do catálogo fixo.

### Reuso

- `CARTAO`, `Eyebrow`, `Vazio`, `Abas`, `Pilula`, `Barra`, `Esqueleto`, `BOTAO_MARCA` (`app/components/base.tsx`).
- `Rosto`, `iconeInteracao` e `useMeuQuarto` (`app/components/mundo/social/apoio.tsx`).
- `SeloLaco`, `ChamaSequencia`, `BarraLaco` e `dicaLaco` (`Laco.tsx`).
- `CartaoQuarto`, `JanelaInteracao`, `PainelInteragir`.
- As miniaturas e o preço dos móveis vêm de `loja-quarto.server.ts`.
- O padrão "estado do logado pelo navegador" vem de `/api/eu/quarto` e `useMeuQuarto`.
- O padrão de seguir com toast e invalidação vem de `../animeprofile-old/src/hooks/use-follows.tsx` (só a ideia; o código é novo).

### Critério de pronto (visual)

- **390 px:**
  - o perfil mostra o `BotaoSeguir` e o "…" na mesma linha do compartilhar, sem quebrar;
  - a `JanelaSeguidores` abre em folha de baixo;
  - "Seu dia no quarto" vem empilhado, com os 3 círculos numa linha;
  - `/quarto/amigos` mostra os cartões em linha.
- **1100 e 1440 px:** o hub segue a ordem do desenho, "Seu dia no quarto" em 2 colunas e Pessoas para conhecer em grade de 4.
- **Claro e escuro:** chips legíveis (contraste AA) e a chama em risco visível nos dois.
- **Teclado:** foco visível em todos os botões, a janela fecha no Esc e o foco volta ao botão que abriu.

## Banco (migrations)

Uma migration por fatia, aplicada no deploy (o dono deu permissão para aplicar; conferir no log do Coolify).
Banco MariaDB: JSON gravado como texto, sem `CAST(? AS JSON)`.

- **054_social_marcos.sql** (fatia 1)
  - `ALTER TABLE room_bonds ADD COLUMN stars TINYINT UNSIGNED NOT NULL DEFAULT 0;`
  - `economy_config` (INSERT IGNORE):
    - `social.teto_semana_ap` 150, `social.apto_dias` 3, `social.apto_nivel` 3;
    - `social.marco_3` 5, `social.marco_7` 15, `social.marco_14` 25, `social.marco_30` 50;
    - `social.bau_ap` 15 e `social.bau_amigos` 3 (usadas só na fatia 5, mas já entram aqui para não precisar de outra migration).
  - Missão única `u_seq_7`: evento `sequencia_laco`, alvo 7, 60 AP, "Mantenha 7 dias seguidos com alguém". Nasce com o
    `is_active` da regra das missões do quarto (sistema ainda fechado = escondida).
- **055_amigos_bloqueio.sql** (fatia 2)
  - Tabela `user_blocks`: `blocker_id`, `blocked_id` (CHAR(36) ascii), `created_at`, PK (`blocker_id`, `blocked_id`),
    KEY (`blocked_id`), FKs `ON DELETE CASCADE` para `users`.
  - `ALTER TABLE profiles ADD COLUMN interact_privacy VARCHAR(10) NOT NULL DEFAULT 'todos';` (valores: todos, seguindo, amigos).
  - `economy_config`: `social.seguir_limite_dia` 60.
  - Missões únicas: `u_amigo_1` (evento `fazer_amigo`, alvo 1, 30 AP, "Faça seu primeiro amigo") e `u_amigos_5` (alvo 5, 80 AP).
  - Sem linha em `system_config`: o padrão do catálogo é desligado.
- **056_email_social.sql** (fatia 4)
  - `ALTER TABLE profiles ADD COLUMN social_email_opt_in TINYINT(1) NOT NULL DEFAULT 0;`
  - Tabela `email_tokens`: `id` BIGINT AI, `user_id` CHAR(36) ascii FK cascade, `purpose` VARCHAR(20), `token` VARCHAR(64)
    UNIQUE, `created_at`; UNIQUE (`user_id`, `purpose`).
- **057_vitrine_semana.sql** (fatia 7)
  - `ALTER TABLE world_items ADD COLUMN weekly_only TINYINT(1) NOT NULL DEFAULT 0;` (fora da loja fixa; só aparece quando sorteado).
  - `economy_config`: `quarto.vitrine_qtd` 4.
- **058_nakamas_perfil.sql** (fatia 8)
  - `ALTER TABLE profiles ADD COLUMN pinned_bonds TEXT NULL;` (JSON em texto com até 3 user ids).

**Orçamento:**
- diárias: nenhuma diária nova (seguem em 140 de 150);
- semanais: nenhuma (seguem em 400 de 400);
- únicas novas: 30 + 80 + 60 = 170 AP, uma vez na vida;
- teto social: 150 por semana.

## Passos (fatias em ordem; uma fatia por commit; typecheck, testes rodando de `C:\` maiúsculo e `npm run build` antes do push)

### Fatia 1 (P): a sequência passa a pagar e o sino avisa do risco. **Maior efeito, menor esforço**

Por que primeiro: corrige duas das três fraquezas sem tela nova, sem tabela nova e sem depender de seguir. Usa a sequência que já
existe e o sino que já existe.

1. Migration 054 (seção Banco). Registrar as chaves `social.*` em `app/lib/economia/config-chaves.ts` (grupo "Quarto e amigos"),
   para aparecerem em Custos.
2. `lacos.ts`:
   - `MARCOS_SEQUENCIA = [3, 7, 14, 30]`;
   - `marcoAtingido(seqAntes, seqDepois): number | null`;
   - `estrelasPara(seq)` = `Math.min(5, Math.floor(seq / 30))`; `stars` guarda o máximo já alcançado (não cai quando a
     sequência quebra);
   - Testes em `tests/lacos-marcos.test.ts`: a virada do dia, o buraco que zera, o marco detectado só na passagem
     (6→7 sim, 7→7 não) e as estrelas.
3. `app/server/social/apto.server.ts`: `contaApta(userId)` (ativo, `users.created_at` ≤ agora − `apto_dias`, `wallets.level` ≥
   `apto_nivel`) e `parApto(a, b)`.
4. `app/server/mundo/marcos.server.ts`, `pagarMarco(a, b, dias)`:
   - para cada um dos dois, `operacao(user, "laco_marco", "laco_marco:<user>:<outro>:<dias>")`;
   - **cada marco (3, 7, 14, 30) paga uma vez na vida por par.** Quebrar e recomeçar a sequência não paga de novo, porque a chave
     não muda;
   - 60, 90... dias não pagam AP: só somam estrela (`stars`);
   - credita `min(valor, teto social restante)` (pode ser 0: a operação roda mesmo assim, para a chave ficar gasta e o aviso sair);
   - notifica "7 dias seguidos com Ana! +15 AP" (sem o "+N AP" quando 0);
   - `registrarEvento(user, "sequencia_laco", ...)` com o valor da sequência (sempre, mesmo sem AP).
   - Na fatia 1 o par precisa estar apto. A exigência de amizade entra na fatia 3.
   - Par não apto: não chama `operacao`, para que o marco ainda possa pagar quando os dois ficarem aptos (só se a sequência
     cruzar o marco de novo).
5. Teto social:
   - trocar `TETO_PREMIO_LACO_SEMANA` pela chave `social.teto_semana_ap`;
   - a soma da semana passa a ler `source IN ('laco','laco_marco','laco_bau')` em `wallet_ledger`;
   - uma função `apSocialRestante(userId)` em `marcos.server.ts`, usada por `premiarLaco` também;
   - o prêmio de nível do laço passa a exigir `parApto`.
6. Em `enviarInteracao`: depois da transação, se `e.seq` subiu e cruzou um marco, chamar `pagarMarco`. Atualizar `stars`
   na mesma transação do UPDATE. A resposta ganha `marco: number | null`.
7. `app/lib/missoes/eventos.ts`: evento `sequencia_laco` (`modo: "valor"`, sistema `quarto`, ícone `Flame`). O teste
   `missoes-chamadas` cobra a chamada.
8. Tarefa de cron `lacos-risco` (`"0 19 * * *"`, horário de Brasília):
   - pegar os pares com `streak_day` = ontem e `streak` ≥ 2;
   - para cada pessoa que ainda não mandou hoje, **um aviso por pessoa por dia** que junta os nomes ("Suas sequências com Ana
     (12 dias) e Beto (4) acabam à meia-noite"), com link `/quarto#lacos`;
   - idempotência por `operacao`/chave `risco:<user>:<dia>` ou checando `notifications` do tipo `quarto_risco:<dia>`;
   - só com o sistema "quarto" aberto para todos, ou para o admin em "Para mim".
9. Janela e hub: faixa do marco na `JanelaInteracao`; `EstrelasLaco` ao lado do `SeloLaco`; "Como funciona" com o passo 4 dizendo
   "sequências de 3, 7, 14 e 30 dias pagam AP aos dois".
10. **Verificar:** testes novos verdes; em "Para mim", com duas contas de teste, forçar `streak_day`/`last_*` por SQL e conferir
    o marco pago uma vez só e o aviso das 19h (rodar a tarefa por `/admin` "rodar agora").

### Fatia 2 (M): seguir, amigos e bloqueio

11. Migration 055. Sistema `amigos` em `app/lib/sistemas.ts` (padrão desligado, grupo Comunidade). O teste dos sistemas confere catálogo × banco.
12. `app/lib/social/relacoes.ts` (puro): `relacaoEntre({ eu, outro, euSigo, meSegue, euBloqueei, meBloqueou })`,
    `podeInteragir(relacao, privacidadeDoOutro)` e os rótulos. Testes em `tests/social-relacoes.test.ts` (todas as combinações).
13. `bloqueio.server.ts`:
    - `bloquear(eu, @)`: numa transação, INSERT IGNORE em `user_blocks` e DELETE dos dois follows;
    - `desbloquear`, `bloqueados(userId)` e `haBloqueio(a, b)`.
14. `seguir.server.ts`:
    - `seguir(eu, @)`: limite do dia contando os `user_follows.created_at` de hoje; bloqueio; conta ativa com @;
      INSERT IGNORE; notifica (deduplicado 30 dias pelo tipo `seguiu:<eu>`); se ficou mútuo, notifica os dois "agora são
      amigos" e `registrarEvento(..., "fazer_amigo", { ref: outroId })` nos dois, só se `parApto`;
    - `deixarDeSeguir`, `removerSeguidor`;
    - `relacao(eu, @)` com `amigosEmComum` (contagem e até 3 rostos);
    - `listar(@, aba, pagina)`.
    - Testes em `tests/social-seguir-db.test.ts` e `tests/social-bloqueio-db.test.ts`.
15. Evento `fazer_amigo` em `eventos.ts` (sistema `amigos`, `ref_sempre`, `limiteDia` 10, ícone `Users`).
16. `/api/eu/seguir`:
    - GET `?de=@` devolve relação, amigos em comum e se a pessoa me segue;
    - POST com intents `seguir`, `deixar`, `remover`, `bloquear`, `desbloquear`, `privacidade`;
    - `sameOrigin`, zod e `exigirSistemaApi(request, "amigos")`, como em `api.eu-quarto.ts`.
    `/api/perfil/:username/seguidores`: só logado, paginado, `no-store`.
17. Componentes `BotaoSeguir`, `ChipRelacao`, `JanelaSeguidores`, `MenuPerfilMais` e `ListaPessoas`. Encaixe no `CabecalhoPerfil`
    por um slot novo `acoesVisitante` (cliente). Números clicáveis só com o sistema aberto.
18. Privacidade em `/configuracoes`:
    - "Quem pode interagir comigo" (3 opções);
    - "Pessoas bloqueadas" (lista com Desbloquear);
    - a exportação LGPD inclui os bloqueados (só @);
    - a exclusão de conta apaga `user_blocks` nos dois sentidos.
19. **Verificar:** seguir e deixar de seguir com duas contas de teste; aviso no sino uma vez só; virar amigos avisa os dois;
    bloquear desfaz os follows e some das listas; contagens do perfil batem.

### Fatia 3 (M): amigo × não amigo nas interações

20. `relacoes.ts`: `NIVEL_MAX_SEM_AMIZADE = 1` (Colegas) e `nivelEfetivo(pontos, amigos)`. Testes.
21. `enviarInteracao`:
    - recusar se há bloqueio (mensagem genérica) ou se a privacidade do alvo não permite ("Essa pessoa só recebe interações de amigos");
    - o nível gravado passa a ser `nivelEfetivo`;
    - marcos só pagam se `amigos && parApto`.
22. Em `seguir()`, ao ficar mútuo: recalcular o laço do par (`nivelEfetivo` com os pontos guardados) e pagar os níveis pulados com
    `premiarLaco`, que já é idempotente por chave. Ao deixar de ser mútuo: **o nível gravado não cai** (não se tira prêmio). Só as
    interações de amigo travam até seguirem de novo.
23. Hub e janela: abas Amigos/Outros em "Seus laços", cadeado de amizade, `BotaoSeguir` compacto na janela e o texto das travas.
    `meusLacos` esconde os pares com bloqueio.
24. **Verificar** (`tests/lacos-amizade-db.test.ts`): o não amigo para em Colegas com 40 pontos; ao virar amigos salta para
    Melhores amigos e paga 15 + 30 (dentro do teto); deixar de seguir não reduz o nível; a privacidade "Só amigos" recusa um não amigo.

### Fatia 4 (M): e-mail de retorno (opt-in)

25. Migration 056. `email-social.server.ts`:
    - `definirEmailSocial(user, aceita)`: coluna mais `user_consents` com a finalidade `email_social`;
    - `tokenDe(user, "social")`: cria se não existir, `crypto.randomBytes(24)` em base64url.
26. `/unsubscribe`: aceitar também os tokens de `email_tokens`. O descadastro desliga só o que o token diz e registra em
    `user_consents`. A página mostra "Pronto, você não recebe mais avisos do Quarto e dos amigos".
27. Textos (texto puro + HTML no estilo de `textoLinkSenha`; botão `#c2352b`):
    - resumo semanal: assunto "Sua semana no Anime Profile: 4 interações e 1 amigo novo";
    - risco: assunto "Sua sequência de 12 dias com Ana acaba hoje".
    - Rodapé com o porquê ("você ligou estes avisos em Privacidade") e o link de descadastro.
    - Cabeçalho `List-Unsubscribe`: incluir um campo opcional `headers` em `sendMail`.
28. Tarefas de cron:
    - `email-social`: domingo 18h, até 200 envios por rodada;
    - aviso de risco junto da `lacos-risco` das 19h: só sequência de 7+ dias, 1 por semana por pessoa (conferir `email_log`).
    - Sem SMTP, não faz nada. Cada envio vai para `email_log`.
29. Telas:
    - interruptor em Privacidade;
    - convite no hub depois do 1º amigo, dispensável e lembrado em `localStorage`;
    - texto na Política de Privacidade: a finalidade nova, base legal consentimento e como desligar (achar a página legal com Grep "marketing").
30. **Verificar** (`tests/email-social-db.test.ts`): sem consentimento não envia; descadastro desliga; o limite semanal vale; o
    resumo vazio não vai. Teste real: ligar na conta do dono e rodar a tarefa por "rodar agora".

### Fatia 5 (M): Rodada dos amigos (Baú da amizade)

31. As chaves `social.bau_ap` e `social.bau_amigos` já vieram na migration 054. Conferir que aparecem em Custos.
32. `rodada.server.ts`:
    - `estadoRodada(user)`: amigos distintos com quem **eu** interagi hoje (dia de Brasília), contando só amigos mútuos e sem bloqueio;
    - `abrirBau(user)`: confere ≥ 3, `contaApta(user)` e teto social; `operacao(user, "laco_bau", "laco_bau:<user>:<dia>")`.
    - Os amigos contados não precisam ser aptos para a contagem, mas o AP só sai se **pelo menos 3 deles** forem aptos (evita o
      baú com 3 contas falsas).
33. `/api/eu/quarto` ganha `rodada` no GET e o intent `abrir_bau`.
34. `RodadaAmigos.tsx` e o cartão "Seu dia no quarto" no hub (os estados da seção Design).
35. **Verificar** (`tests/rodada-db.test.ts`): 2 amigos não abre; 3 abre uma vez por dia; amigos não aptos não pagam; o teto respeitado.

### Fatia 6 (M): descoberta de gente nova

36. `sugestoes.ts` (puro): juntar as fontes na ordem, tirar duplicados, cortar em 12, rotular o motivo. Testes.
37. `sugestoes.server.ts`: as 5 consultas (seção Descoberta), cada uma com `LIMIT 30` e os filtros comuns. Amigos de amigos
    por SQL: os mútuos dos meus mútuos, contados, sem mim, sem os que já sigo. Cache em memória de 10 min por usuário.
38. Rota `/quarto/amigos` (portão do sistema `quarto` **e** `amigos`; `no-store` no `server-app.js`), aba no `CabecalhoMundo` e a
    seção "Pessoas para conhecer" no hub (4 primeiras + "Ver todas").
39. **Verificar:** com dados de teste, cada fonte aparece com o rótulo certo; bloqueado não aparece; "Agora não" esconde.

### Fatia 7 (P/M): Vitrine da semana

40. Migration 057. Em `loja-quarto.server.ts`, `vitrineDaSemana(semana)`:
    - sorteio determinístico entre `world_items` ativos com `weekly_only = 1` e preço > 0;
    - semente = início da semana (segunda 12h, a mesma virada das missões semanais, por `inicioSemana`);
    - escolhe `quarto.vitrine_qtd`.
    - Comprar um item da vitrine fora da semana dele é recusado no servidor.
41. `/admin/quarto`: caixa "Só na vitrine da semana" no móvel e uma prévia "Vitrine desta semana e da próxima".
42. Bloco "Da semana" na Loja do Decorar e o cartão no hub (`VitrineSemana.tsx`).
43. **Verificar** (`tests/vitrine-semana.test.ts`): a mesma semana sorteia os mesmos itens; a semana seguinte troca; comprar
    fora da semana dá erro.
    **Precisa do dono:** marcar pelo menos 8 móveis como "Só na vitrine" (os novos que chegarem ao catálogo).

### Fatia 8 (P): depois de Nakama

44. Migration 058. Escolher até 3 Nakamas: intent `fixar_nakamas` (só pares com nível 4 e sem bloqueio). O cartão
    `NakamasPerfil` no perfil lê por dado público (os 3 pares, as estrelas, a sequência), cacheável.
45. "Como funciona" e "Seus laços": quem está em Nakama vê "Próxima estrela em N dias".
46. **Verificar:** fixar, desfixar, bloquear tira do perfil e o cartão some sem Nakama.

### Fecho (cada fatia)

47. Atualizar `docs/README.md` (status, Próximos passos, Pendências suas), `docs/decisoes.md` e `docs/banco-de-dados.md`
    (tabelas e colunas novas). Commit e push. Conferir o deploy e o log do Coolify (a migration aplicou).

## Riscos e cuidados

- **Cache do perfil:** `/u/:username` continua cacheável. Seguir, a relação, os amigos em comum e as listas vêm **só** do
  navegador (`/api/eu/seguir`, `no-store`). Nada de sessão no loader do perfil (existe teste "sem sessão no loader").
- **React Router 7:** loaders usam `routePath` (sufixo `.data` ao navegar). Rodar `npm run build` antes do push. Rotas novas que
  leem a sessão entram no regex `no-store` do `server-app.js`.
- **Carteira:** todo AP por `operacao()` com chave única. Nunca crédito direto. Marcos, baú e níveis usam fontes distintas
  (`laco_marco`, `laco_bau`, `laco`) para o teto social somar certo.
- **Virada do dia:**
  - laços, sequência e baú viram à **meia-noite de Brasília** (já é assim nos laços);
  - missões e check-in viram ao **meio-dia**;
  - a vitrine vira na segunda ao meio-dia, como as semanais.
  - A tela escreve sempre a hora ("renova à meia-noite"). Não unificar agora: mudaria a sequência já gravada.
- **Fazenda de contas:**
  - conta apta nos dois lados;
  - teto social semanal;
  - cada marco paga uma vez na vida por par;
  - baú com 3 amigos aptos;
  - seguir limitado por dia;
  - o aviso de novo seguidor deduplicado.
  - Acompanhar em `/admin`: se aparecerem muitos pares novos entre contas novas, ajustar `social.apto_*` em Custos.
- **Bloqueio em todo lugar:** `haBloqueio` precisa entrar em `enviarInteracao`, `seguir`, sugestões, `meusLacos`, recebidas,
  listas e Nakamas. O teste de bloqueio cobre cada um.
- **LGPD:**
  - e-mail só com opt-in próprio, registro em `user_consents`, descadastro em 1 clique, `email_log` mascarado;
  - exportação e exclusão de conta incluem as tabelas novas;
  - as listas de seguidores só para logados.
- **Sistemas:** `amigos` nasce desligado. As missões novas seguem a regra "sistema fechado = escondida e não conta".
  Ligar "Para mim" para testar; segunda conta comum só funciona com o sistema aberto para todos (limitação já conhecida do quarto).
- **Migrations:** aplicadas no deploy (permissão do dono de 2026-11-28); conferir o log do Coolify. Próximo número livre: **054**
  (confirmar com `Glob db/migrations/05*.sql` antes de criar).
- **Testes:** rodar de `C:\` maiúsculo (com `c:\` falham com "reading 'config'").

## Como verificar

- `npm run typecheck` e `npx vitest run` (de `C:\...`): os testes novos de cada fatia e `missoes-chamadas` verdes.
- `npm run build` sem erro antes de cada push.
- No navegador, com "Para mim" em `quarto` e `amigos`:
  - perfil de outra conta em 390/1100/1440 px: seguir, deixar de seguir, "…" → bloquear, listas;
  - `/quarto`: "Seu dia no quarto", laços com abas, sequência em risco;
  - `/quarto/amigos`: as 4 abas e "Agora não";
  - `/configuracoes` → Privacidade: privacidade da interação, bloqueados e e-mail social.
- `/admin` → tarefas: rodar `lacos-risco` e `email-social` e conferir o sino e o `email_log`.
- `/admin` → Custos: as chaves `social.*` aparecem e editam. `/admin/missoes`: orçamento sem estourar.

## Perguntas em aberto (cada uma com a recomendada; sem resposta, vale a recomendada)

1. **Leitura do pedido:** "amigos" = os dois se seguem, e "ainda não amigos" = o resto (com "amigos em comum" usado só para
   sugerir gente)? **Recomendado: sim (leitura A + B na descoberta).** A outra opção seria um "pedido de amizade" com aceite,
   separado de seguir. Seria mais trabalho e duplicaria o seguir.
2. **Laço trava em Colegas sem amizade?** **Recomendado: sim.** Os pontos ficam guardados e, ao virar amigos, o laço salta e paga.
   A alternativa (não travar e só dar bônus ×2 entre amigos, como no antigo) deixa a amizade com menos peso.
3. **Valores:** marcos 5/15/25/50 AP, baú de 15 AP com 3 amigos, teto social de 150 AP por semana e conta apta com 3 dias e nível 3.
   **Recomendado: esses**, todos editáveis em Custos.
4. **E-mail de retorno** (resumo de domingo + sequência de 7+ dias em risco, só com opt-in): pode? **Recomendado: sim, na fatia 4.**
   Depende do SMTP configurado na VPS (confirmar se `SMTP_*` está no Coolify).
5. **Listas de seguidores:** visíveis para qualquer logado? **Recomendado: sim** (como no antigo, mas sem visitante anônimo).
   A opção "esconder minhas listas" fica para depois.
6. **Vitrine da semana:** você marca os móveis "só da vitrine" (pelo menos 8) ou o sistema sorteia entre os da loja fixa?
   **Recomendado: você marca.** Itens exclusivos dão o motivo de voltar; sortear da loja fixa não traz nada novo.

## Ideias para depois (não entram agora)

- Push no navegador (PWA) para a sequência em risco: o canal mais forte depois do e-mail, mas exige chaves VAPID e service worker.
- Interação exclusiva de Nakama (kamehameha, cafuné), já perguntada no plano social.
- "Presente" de um móvel para um amigo. Abre caminho para passar AP entre contas falsas; só com o item marcado "não vende".
- "Laços da semana" na vitrine (quem mais trocou interações), só com status, sem AP.
- Visitar juntos: ver o quarto de um amigo com os dois bonecos.
