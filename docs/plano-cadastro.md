# Plano: abrir o cadastro de contas novas (2026-12-17)

Plano temporário, escrito em 2026-12-17 pelo planejador, a pedido do dono:

> "Agora precisamos abrir para criação de contas, no momento só dá para logar para quem já tem contas, agora precisamos
> abrir para novos usuários."

É a entrega **B6** da Parte B do [plano-contas-fase2.md](plano-contas-fase2.md) ("Cadastro novo + Segurança + Turnstile"),
detalhada aqui. O Google (B7) **não** entra (ver "Google").

## Objetivo

Qualquer pessoa com 16 anos ou mais cria uma conta em `/cadastro` (e-mail, @usuário e senha), confirma o e-mail por um link
e já entra com perfil, carteira e quarto prontos. O cadastro liga e desliga em `/admin/sistemas` (sem deploy) e é protegido
contra robôs mesmo sem as chaves do Turnstile.

## Contexto

**O que existe (conferido no código em 2026-12-17):**
- Login de todos (`app/server/auth/entrar.server.ts`), sessão no banco (`sessao.server.ts`, cookie `ap_session` 60 dias),
  limites por `login_attempts` (`senha.server.ts`: 10 por IP e 8 por identificador em 15 min, IP só como `hash16`),
  "Esqueceu sua senha?" (`link-senha.server.ts`, `tokens.server.ts`, `emails.server.ts`), SMTP do Zoho (`mail.server.ts`),
  aceite em `/aceite` (`TERMOS_VERSAO = "2026-12"` em `app/lib/legal.ts`), chave `contas.abertura` (`fechado`/`lista`/`todos`,
  `abertura.server.ts`). O e-mail de reabertura começou a sair em 2026-12-13, então a abertura deve estar em **`todos`**
  (a fatia 0 confere).
- `/cadastro`, `/convite/:code` e `/w/:code` estão em `ACCOUNT_PENDING` (`app/routes.ts` linha 20) e caem em
  `routes/contas-em-breve.tsx` ("Login e contas voltam em breve").
- **No site antigo, `/convite/:code` era convite para grupo do chat** (não indicação) e **`/w/:code` era o link curto do
  grupo do WhatsApp** (redireciona para uma matéria ou página com utm). A indicação usava `/cadastro?ref=CODIGO`
  (`animeprofile-old/src/routes/cadastro.tsx`). As tabelas `referral_codes` e `referrals` foram importadas (migration 019);
  o sistema **Indicações** existe no catálogo, desligado, sem tela.
- Regras do @ em `app/lib/username.ts` (3 a 20, `[a-z0-9_.]`, sem `..`, reservados). "@ disponível?" para logado em
  `routes/configuracoes-username.ts` + `conferirUsername` (`app/server/perfil/perfil.server.ts`).
- `blocked_email_domains` importada (128 domínios descartáveis), sem uso no código novo. **Turnstile: não existe código**
  (só citado na Privacidade). **Login com Google: não existe** (o e-mail de reabertura diz "O botão do Google não existe mais").
- Conta nova sem carteira já funciona: `carteira.server.ts` faz `INSERT IGNORE INTO wallets`; o check-in trata "sem carteira"
  como conta nova e congela a sequência até o 1º resgate; o quarto cria o 1º quarto na primeira visita; o pacote grátis de 10
  figurinhas (`primeiroGratisDisponivel`) vale para qualquer conta; AP social exige conta com 3 dias e nível 3 (`apto.server.ts`);
  comentários exigem @, termos, e-mail confirmado e têm limite de 5 para conta com menos de 24 h.
- Referência visual: `animeprofile-old/src/routes/cadastro.tsx` (Google no topo, "Ou use seu e-mail", e-mail com "Seu apelido
  será @x", senha com barra de força, "Tenho um código de convite", Turnstile, letra miúda dos 16 anos; tela "Confirme seu
  e-mail" com ícone, botão do webmail, reenviar com contagem e "Explorar o site enquanto isso"). Segurança do antigo em
  `animeprofile-old/docs/seguranca-cadastro.md`.

**Onde o código hoje supõe conta importada (precisa mudar):**
1. `app/server/auth/aviso-contas.server.ts` (`PODE_RECEBER`): pega qualquer conta ativa com e-mail confirmado. **Conta nova
   receberia "Sua conta no Anime Profile está de volta".** Falta `AND u.origin = 'supabase'`.
2. `app/routes/aceite.tsx`: "Mesma conta e mesma senha" e "O que você tinha em 15/11". Conta nova aceita no cadastro e não
   passa pelo aceite agora, mas passaria numa troca futura de `TERMOS_VERSAO`.
3. `app/components/ContasEmBreveConteudo.tsx` (variante recurso): "O que você tinha em 15/11 está guardado".
4. Textos de "contas em breve": `routes/login.tsx` linha 92, `routes/home.tsx` linhas 257 e 260, `content/paginas/site-novo.md`
   (linhas 4, 21 a 28), `routes/admin/seguranca.tsx` linha 41, `routes/admin/metricas.tsx` (funil "começa quando o cadastro abrir").
5. Chamadas para visitante que só oferecem "Entrar": `LojaPacotes.tsx` (linha 270), `figurinhas.tsx` (352), `figurinha-album.tsx`
   (134), `comentarios/Comentarios.tsx` (110), `economia/checkin/HeroHoje.tsx` (245), `missoes/MissoesTela.tsx` (141),
   `mundo/social/HubQuarto.tsx` (`HubVisitante`), `loja.tsx` (163).

## Decisões deste plano (o dono pode mudar; ver "Perguntas em aberto")

| Ponto | Decisão | Por quê |
|---|---|---|
| Confirmação de e-mail | **Obrigatória antes de entrar.** O pedido fica em `signup_requests`; a conta só nasce em `users` quando o link é confirmado (botão, POST) | É a principal barreira contra robôs; `users` não se enche de lixo; um invasor não "reserva" o e-mail de ninguém |
| Campos | E-mail, @usuário (pré-preenchido a partir do e-mail, editável, checagem ao vivo), senha (8+), caixa "16 anos e Termos" (obrigatória), caixa "Novidades por e-mail" (opcional, desmarcada) | Comentários exigem @; LGPD pede consentimento de marketing livre |
| Idade | Declaração por caixa obrigatória: "Tenho 16 anos ou mais (se tenho menos de 18, meu responsável autorizou)", gravada em `user_consents` (`idade_minima`) | Termos e Menores já dizem 16; sem colher data de nascimento (minimização) |
| Termos | Aceite no próprio cadastro (grava `terms_version`, `user_consents` termos e privacidade); conta nova não vê `/aceite` | Um passo a menos |
| Anti-robô | Campo-isca + carimbo de tempo assinado (menos de 3 s = robô) + limites por IP e por e-mail + teto global por hora e por dia + domínios descartáveis + e-mail sem MX recusado + e-mail "canônico" (Gmail sem pontos e sem `+tag`) + Turnstile **só quando as duas chaves existirem** | Funciona hoje sem chave; fica mais forte com elas |
| Interruptor | Sistema novo **"Cadastro"** em `/admin/sistemas` ("Para mim" = prévia do admin; "Para todos" = aberto). Nasce desligado. Só abre de verdade com `contas.abertura = todos` | Mesmo padrão dos 40 sistemas; rollback em 1 clique |
| Rollback | Desligar "Para todos": `/cadastro` mostra "fechado" em até 30 s e os botões "Criar conta" somem (até 60 s de CDN). Pedidos pendentes continuam confirmáveis, salvo se o admin clicar "Cancelar pedidos pendentes" em Segurança. Contas criadas continuam | Não quebra quem acabou de se cadastrar; dá para estancar ataque |
| Enumeração | Resposta da tela é sempre "Confira seu e-mail". Se o e-mail já tem conta, sai outro e-mail ("Você já tem conta", com links de entrar e de criar senha) | Não revela quem tem conta (o @ disponível já é público, ok) |
| O que a conta nova recebe | `users` + `profiles` (@, nome = @) + `wallets` zerada + consentimentos. **Sem AP de boas-vindas**; o presente é o pacote grátis de 10 figurinhas que já existe | Nada para robô farmar; AP não se transfere entre contas |
| Indicação | `/cadastro?ref=CODIGO` grava `referrals` com `status = 'pending'`, **sem prêmio** (o prêmio vem com o plano do sistema Indicações). A tela mostra "Você veio pelo convite de @fulano" | Links antigos continuam contando; nada para farmar agora |
| `/convite/:code` | Continua "volta em breve", com o texto de convite de grupo (volta com Mensagens) | Era convite de chat |
| `/w/:code` | Vira redirecionamento 302 (como no antigo): código de página ou 8 primeiros caracteres do id da matéria, com utm de WhatsApp | Links antigos do grupo voltam a funcionar |
| Missões | **Sem missão nova** para o cadastro (exceção à regra das missões, como no Anuncie): a ação acontece antes de existir conta | Registrado em decisoes.md |
| Google | **Fica para depois** (plano próprio, B7) | Precisa do cliente OAuth do dono e da regra de vínculo com as 114 identidades importadas |

## Arquivos afetados

**Novos**
- `db/migrations/063_cadastro.sql`
- `app/lib/cadastro.ts` (regras puras: e-mail canônico, domínio bloqueado com "pai", sugestão de domínio, força da senha,
  senhas comuns, esquema zod do formulário, detecção de "nome gerado")
- `app/server/auth/cadastro.server.ts` (pedir, reenviar, estado do link, confirmar e criar a conta)
- `app/server/auth/anti-robo.server.ts` (carimbo de tempo assinado, MX com cache, teto global, aviso ao admin)
- `app/server/auth/turnstile.server.ts` (`turnstileChaves()`, `conferirTurnstile(token, ip)`)
- `app/components/Turnstile.tsx`, `app/components/conta/BotoesConta.tsx`, `app/components/conta/ForcaSenha.tsx`
- `app/routes/cadastro.tsx`, `app/routes/confirmar-conta.tsx`, `app/routes/boas-vindas.tsx`,
  `app/routes/api.cadastro-usuario.ts`, `app/routes/w.ts`
- `tests/cadastro-regras.test.ts`, `tests/cadastro-db.test.ts`

**Alterados**
- `app/routes.ts`, `server-app.js` (regex `no-store`, linha 55), `app/root.tsx` (linha 63, páginas sem a casca do site)
- `app/lib/sistemas.ts` (sistema `cadastro`), `app/lib/economia/config-chaves.ts` (grupo "Cadastro"), `app/lib/legal.ts`
  (propósito `idade_minima`), `app/lib/username.ts` (reservados novos)
- `app/server/auth/emails.server.ts` (2 e-mails novos), `app/server/auth/entrar.server.ts` (erro `nao_confirmado`),
  `app/server/auth/aviso-contas.server.ts` (só `origin = 'supabase'`), `app/server/cron/jobs.server.ts` (limpeza)
- `app/routes/login.tsx`, `app/routes/aceite.tsx`, `app/routes/esqueci-senha.tsx` (Turnstile), `app/routes/contas-em-breve.tsx`,
  `app/components/ContasEmBreveConteudo.tsx`, `app/routes/home.tsx`, e as chamadas para visitante listadas no Contexto, item 5
- `app/routes/admin/seguranca.tsx` + `app/server/admin/painel-leitura.server.ts` (ou um `seguranca.server.ts` novo),
  `app/server/admin/usuarios-filtros.ts` + `usuarios.server.ts` (filtro "Contas novas"), `app/visitas/config.ts`
- `app/content/paginas/legal-privacidade.md`, `legal-termos.md` (só a data, se mexer), `site-novo.md`
- `tests/economia-config.test.ts` (incluir a 063), `tests/nav.test.ts` e testes de sistemas que conferem o catálogo
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (063), `docs/arquitetura.md` (login e cadastro),
  `docs/design.md` (telas de conta)

## Migration 063 (texto exato)

```sql
-- 063: cadastro de contas novas (docs/plano-cadastro.md). Pedido em signup_requests; a conta nasce em users ao confirmar o e-mail.
CREATE TABLE IF NOT EXISTS signup_requests (
  id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,          -- uuidv7
  token_hash CHAR(64) CHARACTER SET ascii NOT NULL,              -- sha256 do token do link; troca a cada reenvio
  email VARCHAR(255) NOT NULL,                                   -- minúsculo, como digitado
  email_canon VARCHAR(255) NOT NULL,                             -- app/lib/cadastro.ts emailCanonico
  username VARCHAR(40) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,                           -- scrypt (hashPassword)
  marketing TINYINT(1) NOT NULL DEFAULT 0,
  ref_code VARCHAR(20) NULL,
  redirect VARCHAR(200) NULL,
  ip_hash CHAR(16) CHARACTER SET ascii NOT NULL,
  terms_version VARCHAR(20) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  sent_at DATETIME(3) NULL,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  user_id CHAR(36) CHARACTER SET ascii NULL,                     -- conta criada ao confirmar (sem FK: o pedido some em 48 h)
  UNIQUE KEY signup_requests_token (token_hash),
  KEY signup_requests_email (email_canon, created_at),
  KEY signup_requests_ip (ip_hash, created_at),
  KEY signup_requests_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE users
  ADD COLUMN email_canon VARCHAR(255) NULL AFTER email,
  ADD COLUMN signup_ip_hash CHAR(16) CHARACTER SET ascii NULL AFTER origin,
  ADD KEY users_email_canon (email_canon),
  ADD KEY users_origin_created (origin, created_at);

-- Canônico das contas que já existem (mesma regra de emailCanonico: Gmail sem pontos e sem +tag; outros só sem +tag).
UPDATE users SET email_canon = CASE
  WHEN SUBSTRING_INDEX(email, '@', -1) IN ('gmail.com', 'googlemail.com')
    THEN CONCAT(REPLACE(SUBSTRING_INDEX(SUBSTRING_INDEX(email, '@', 1), '+', 1), '.', ''), '@gmail.com')
  ELSE CONCAT(SUBSTRING_INDEX(SUBSTRING_INDEX(email, '@', 1), '+', 1), '@', SUBSTRING_INDEX(email, '@', -1))
END WHERE email_canon IS NULL;

INSERT IGNORE INTO system_config (name, value) VALUES ('sistema.cadastro', '{"admin":false,"todos":false}');

INSERT IGNORE INTO economy_config (`key`, value_int) VALUES
  ('cadastro.teto_dia', 100), ('cadastro.teto_hora', 30),
  ('cadastro.ip_hora', 3), ('cadastro.ip_dia', 6), ('cadastro.email_hora', 3);
```

Sem `CAST(? AS JSON)` e sem sintaxe só do MySQL (produção é MariaDB). Os testes rodam no MySQL 8.4 (`mysql-memory-server`).

## Fluxo (servidor)

**Pedir (`POST /cadastro`, `intent=criar`)**, na ordem, parando no primeiro que falhar:
1. `sameOrigin`; isca `site` preenchida ou carimbo `t` inválido, com menos de 3 s ou mais de 2 h → **sucesso falso** (mostra
   "Confira seu e-mail", não grava pedido, registra `login_attempts` motivo `cadastro_robo`).
2. Cadastro aberto para este pedido: `lerAbertura() === "todos"` e sistema `cadastro` "Para todos"; **ou** prévia do admin
   (`sistemaAbertoPara(request, "cadastro")` com o cookie do admin) e abertura ≠ `fechado`. Senão → estado `fechado`.
3. Turnstile, se `turnstileChaves()` existir: token ausente ou recusado → erro `robo` ("Não conseguimos confirmar que você não é
   um robô. Tente de novo."). Erro de rede ou tempo esgotado (5 s) na Cloudflare → segue (os limites continuam valendo) e
   registra `turnstile_fora`.
4. Validação (zod, `app/lib/cadastro.ts`): e-mail válido até 255; @ por `motivoUsernameInvalido`; senha 8 a 200, diferente do @
   e da parte antes do `@` do e-mail, fora da lista de senhas comuns; caixa de idade marcada. Erros voltam **por campo**.
5. Limites (contados em `login_attempts`, sempre `ok = 1` para não mexer no limite do login; `ident_hash = hash16(email_canon)`):
   `cadastro.ip_hora` e `cadastro.ip_dia` por `ip_hash`; `cadastro.email_hora` por e-mail → erro `limite` ("Muitos cadastros a
   partir desta rede. Tente de novo em 1 hora."). Teto global: pedidos na última hora ≥ `cadastro.teto_hora` ou contas
   `origin = 'novo'` criadas hoje (Brasília) ≥ `cadastro.teto_dia` → erro `teto` ("Muitos cadastros agora. Tente de novo mais
   tarde.") e, uma vez por dia, e-mail de alerta ao `ADMIN_EMAIL` (`email_log.kind = 'alerta_cadastro'`).
6. Domínio em `blocked_email_domains` (o próprio ou um "pai": `x.mailinator.com` cai em `mailinator.com`) → erro no campo
   e-mail: "Esse provedor de e-mail não é aceito (e-mail temporário). Use um e-mail permanente, como Gmail ou Outlook." Domínio
   sem MX (`dns.promises.resolveMx`, 2,5 s, cache de 1 h; tempo esgotado = aceita) → "Esse domínio de e-mail não recebe
   mensagens. Confira o endereço."
7. @ já em uso em `profiles` → erro no campo @ com sugestão (`sugerirUsername`).
8. Já existe `users` com o mesmo `email` ou `email_canon` → manda o e-mail "Você já tem conta" (no máximo 1 por endereço por
   hora; motivo `cadastro_ja_existe`) e responde **igual ao sucesso**.
9. Grava `signup_requests` (token de 32 bytes `base64url`, só o sha256 no banco, `expires_at` = agora + 24 h, `redirect` passado
   por `safeRedirect`, `ref_code` só se casar `^[A-Z0-9]{4,12}$`), envia o e-mail de confirmação, grava `sent_at` e `email_log`
   (`kind = 'cadastro'`). Falha de SMTP → estado `erro_email` ("Não conseguimos enviar o e-mail agora. Tente de novo em alguns
   minutos."); o pedido fica e o "Reenviar" funciona.

**Reenviar (`intent=reenviar`, campo `email`)**: mesmos passos 1, 2 e 5 (limite por e-mail); pega o pedido mais novo não usado e
não vencido desse e-mail, troca o `token_hash`, renova `expires_at` (+24 h) e envia de novo. Sem pedido → resposta igual (nada sai).

**Confirmar (`GET /confirmar-conta?t=` mostra; `POST` confirma)**: o GET só lê (leitores de e-mail que abrem links não gastam o
link, como em `confirmar-email.tsx`). Estados: `ok`, `invalido`, `vencido`, `usado`, `fechado` (abertura = `fechado`). O POST, numa
transação (`tx`):
1. `UPDATE signup_requests SET used_at = now WHERE token_hash = ? AND used_at IS NULL AND expires_at > now` (só o primeiro vence).
2. Se já existe `users` com o e-mail → estado `ja_existe` ("Este e-mail já tem conta. Entre com ele.").
3. `INSERT users (id = uuidv7(), email, email_canon, email_confirmed_at = now, password_hash, status 'ativo', terms_version,
   terms_accepted_at = now, origin 'novo', signup_ip_hash, released_at = now)`.
4. `INSERT profiles (id, username, display_name = username, marketing_opt_in, tos_accepted_version, tos_accepted_at,
   privacy_accepted_version, privacy_accepted_at)`. @ tomado no meio do caminho → `sugerirUsername` (até 5 tentativas) e
   marca `trocouUsername = true`.
5. `INSERT IGNORE wallets (user_id)`; `user_consents`: `termos`, `privacidade`, `idade_minima` (granted 1) e
   `marketing_email` só se marcado.
6. Indicação: se `ref_code` casa um `referral_codes.code` de conta ativa, `INSERT IGNORE referrals (referred_user_id,
   referrer_user_id, code_used, status 'pending')`.
7. Grava `signup_requests.user_id`; fora da transação: `criarSessao`, `registrarTentativa(..., 'cadastro_ok')` e
   `redirect("/boas-vindas?novo=1" + (trocouUsername ? "&u=1" : "") + redirect)`.

**Login de quem ainda não confirmou** (`entrar.server.ts`): conta não achada em `users` → procura o pedido mais novo válido em
`signup_requests` pelo e-mail; se a senha bater com o `password_hash` dele → erro `nao_confirmado` (com o e-mail, para o botão
"Reenviar o link"); se não bater → `credenciais` como hoje. Gasta o tempo do hash falso como já faz.

**Limpeza** (tarefa `limpeza` em `app/server/cron/jobs.server.ts`): apagar `signup_requests` com `created_at` > 48 h; `users.signup_ip_hash
= NULL` depois de 30 dias.

## Direção visual

- **Clima:** a mesma moldura do `/login` (`AuthMoldura`: fundo `paper` com o brilho radial da marca, logo 72 px, cartão
  `rounded-3xl`), escuro como padrão e claro como opção. Convidativo, não burocrático: o valor da conta aparece antes dos
  campos. Evitar: degradê novo, ilustração, botão do Google desativado, "em breve", texto jurídico grande.
- **Hierarquia do `/cadastro`:** 1º o título "Crie sua conta" e as 3 pílulas do que se ganha; 2º os campos e o botão vermelho
  "Criar conta"; 3º a letra miúda e "Já tem conta? Entrar".
- **Tokens** (de `app/app.css`; nada novo). Claro: `paper #fcfafa`, `surface #ffffff`, `sunken #f3f0f0`, `ink #1a1314`,
  `ink-soft #5f5354`, `line #e5dede`, `brand #c2352b`, `brand-soft #fbedec`, `link #c2352b`, `ok #1f7a4d`, `warn #8a5a00`.
  Escuro: `paper #0d0d0d`, `surface #181818`, `sunken #262626`, `ink #f5f5f5`, `ink-soft #a4a4a4`, `line rgb(46 46 46 / .6)`,
  `brand #c94a40`, `brand-soft #2c1917`, `link #ef7d73`, `ok #4cc98f`, `warn #f0b04a`. Prévia: `info` / `info-soft`.
  Fontes: Outfit (`font-display`) nos títulos, Inter no resto. Campos 16 px no celular (já é o padrão dos campos).
  Raios: cartão `rounded-3xl`, campos e botões `rounded-xl`, pílulas `rounded-full`. Sombra do botão principal igual ao Entrar:
  `shadow-[0_8px_24px_rgba(194,53,43,.35)]`. Transições 150 ms, todas com `motion-reduce:transition-none`.

## Telas

### `/cadastro` (rota `routes/cadastro.tsx`, sem a casca do site, `noindex, follow`, canonical `/cadastro` sem `?ref`)

Dentro da `AuthMoldura titulo="Criar conta"`, cartão de 440 px (em 375 px: `px-4` fora, `p-6` dentro):

1. **Faixa de prévia** (só quando o admin vê com "Para mim" e "Para todos" desligado): `role="status"`, `rounded-xl border
   border-info/40 bg-info-soft px-3 py-2 text-[0.85rem] text-info`, ícone `EyeOff` 16 px: "**Prévia** · O cadastro está aberto só
   para você. Teste com um e-mail que não tenha conta." + link "Sistemas".
2. **Cabeçalho:** `h2` "Crie sua conta" `font-display text-[1.4rem] font-bold tracking-[-0.01em]`; abaixo
   `text-[0.92rem] text-ink-soft` "Grátis. Só e-mail, @usuário e senha."
3. **Pílulas do que se ganha** (`mt-4 flex flex-wrap gap-2`; em 375 px quebram em 2 linhas, sem rolagem lateral), só as dos
   sistemas abertos para todos (`useSistemas()`): `Sparkles` "10 figurinhas grátis" (figurinhas), `CalendarCheck` "AP Coins todo
   dia" (checkin), `Sofa` "Seu quarto em 3D" (quarto). Estilo: `inline-flex h-7 items-center gap-1.5 rounded-full bg-brand-soft
   px-2.5 text-[0.78rem] font-semibold text-brand dark:text-link`, ícone 14 px.
4. **Convite** (só com `?ref` válido e conta ativa dona do código): linha `mt-3 flex items-center gap-2 rounded-xl border
   border-line bg-sunken px-3 py-2 text-[0.85rem]` com o avatar 24 px redondo e "Você veio pelo convite de **@fulano**". Sem
   promessa de prêmio.
5. **Formulário** (`Form method="post" replace`, `mt-5 flex flex-col gap-4`, `Honeypot`, campo oculto `t` com o carimbo,
   `ref` e `redirect` ocultos):
   - **E-mail** (`TextField`, ícone `Mail`, `type="email"`, `autoComplete="email"`). Abaixo, quando o domínio parece erro de
     digitação (`gmial.com`, `gamil.com`, `gmail.con`, `hotmial.com`, `hotmail.con`, `outlok.com`, `yahoo.con`...): dica
     `text-[0.82rem] text-ink-soft` "Você quis dizer **fulano@gmail.com**?" + botão-texto "Usar" (`font-semibold text-link`).
   - **@usuário** (`TextField`, ícone `AtSign`, `autoComplete="username"`, `maxLength={20}`): ao sair do e-mail, se o @ estiver
     vazio, preencher com a parte antes do `@` limpa (minúsculas, só `[a-z0-9_.]`, até 20). Checagem ao vivo com 400 ms de espera
     em `GET /api/cadastro/usuario?u=`: carregando = `Loader2` 14 px girando na dica "Conferindo..."; livre = `Check` 14 px
     `text-ok` "@fulano está livre"; ocupado/inválido = `error` do campo com o motivo e, se houver, "Sugestão: @fulano2" clicável.
     Dica fixa: "Vai no seu endereço: animeprofile.com.br/u/fulano. Dá para trocar depois."
   - **Senha** (`PasswordField`, `autoComplete="new-password"`, dica "Mínimo de 8 caracteres"). Com algo digitado, a
     **barra de força** (`ForcaSenha`): 4 segmentos `h-1.5 flex-1 rounded-full` com `gap-1`; acesos em `bg-brand` (fraca),
     `bg-warn` (razoável), `bg-ok` (boa e forte), apagados em `bg-sunken`; texto `text-[0.78rem] text-ink-soft` "Senha fraca /
     razoável / boa / forte" com `aria-live="polite"`. Só informa; quem barra é o servidor.
   - **Caixa de idade e termos** (obrigatória): `input type="checkbox"` `size-5 rounded accent-[var(--brand)]` + texto
     `text-[0.88rem]`: "Tenho 16 anos ou mais (se tenho menos de 18, meu responsável autorizou) e aceito os **Termos de Uso** e a
     **Política de Privacidade**." (links abrem em nova aba). Linha inteira clicável, alvo de 44 px de altura.
   - **Caixa de novidades** (opcional, desmarcada): "Quero receber novidades do Anime Profile por e-mail."
   - **Turnstile** (só com as chaves): `<Turnstile siteKey>` com `appearance: "interaction-only"`, `theme: "auto"`,
     `language: "pt-br"`, `size: "flexible"`. A maioria não vê nada; quando aparece, ocupa a largura do cartão. Erro do widget:
     `text-[0.82rem] text-brand` "Não conseguimos carregar a verificação. Recarregue a página."
   - **Botão** `SubmitButton` "Criar conta" (`busyLabel="Criando sua conta..."`), `h-12 w-full` com a sombra do Entrar.
   - Erros gerais (`fechado` não, ver estados) acima do botão em `Notice tone="erro"`, com foco levado a ele (como no login).
6. **Rodapé** (`rodape` da moldura): `mt-6 text-center text-[0.95rem] text-ink-soft` "Já tem conta? **Entrar**" (link para
   `/login` mantendo `redirect`).

**Estados:**
- **Normal:** acima.
- **Erro de campo:** `error` no próprio campo (borda e texto em `brand`, já é o padrão do `TextField`); os valores digitados
  voltam preenchidos (menos a senha).
- **Enviando:** botão ocupado; campos continuam editáveis (padrão do `SubmitButton`).
- **Enviado ("Confira seu e-mail")**, substitui o conteúdo do cartão: círculo 56 px `bg-brand-soft` com `MailCheck` 28 px
  `text-brand dark:text-link`, centralizado; título `font-display text-[1.3rem] font-bold` "Confira seu e-mail"; texto "Enviamos um
  link para **email digitado**. Abra e toque em **Confirmar minha conta**. Ele vale por 24 horas." e
  `text-[0.85rem] text-ink-soft` "Não chegou? Olhe o spam e a aba Promoções."; botões empilhados `gap-2`: (a) se o domínio for
  conhecido, "Abrir o Gmail/Outlook/Yahoo/iCloud" (link externo, estilo principal, como no antigo); (b) "Reenviar e-mail"
  (secundário `border border-line hover:bg-sunken`, `h-11 rounded-xl`), desativado com "Reenviar em 0:45" contando 60 s
  (`tabular-nums`); depois de reenviar, `Notice tone="ok"` "E-mail reenviado."; (c) link-texto "Errei o e-mail" (volta ao formulário
  com os campos) e "Explorar o site enquanto isso" (para `/`).
- **Limite / teto:** `Notice tone="erro"` com ícone `Clock` e o texto do fluxo; formulário continua na tela.
- **Erro de e-mail (SMTP):** `Notice tone="erro"` com o texto do fluxo e o botão "Tentar de novo" (reenviar).
- **Fechado** (sistema desligado ou abertura ≠ `todos`, e não é prévia): sem formulário. Círculo 56 px `bg-sunken` com `UserPlus`
  28 px `text-ink-soft`; título "O cadastro está fechado agora"; texto "Estamos preparando a chegada de contas novas. Volte em breve.
  Já tem conta?"; botões "Entrar" (principal) e "Ir para a página inicial" (secundário). Responde 200 com `noindex`.
- **Já logado (conta comum):** `redirect` para `/` (ou o `redirect` pedido). Admin com cookie do painel vê o formulário (prévia).

### `/confirmar-conta?t=` (rota `routes/confirmar-conta.tsx`, sem a casca, `noindex, nofollow`, `referrer: no-referrer`)

Na `AuthMoldura titulo="Confirmar conta"`:
- **ok:** título "Confirme sua conta"; texto "Criar a conta **@fulano** para **fu***@gmail.com**?" (e-mail mascarado com `mascarar`);
  botão principal "Confirmar e entrar" (`MailCheck`), `busyLabel="Criando sua conta..."`; letra miúda "Não foi você? Feche esta
  página: nenhuma conta será criada."
- **vencido:** ícone `XCircle` `text-brand`; "Este link venceu (vale 24 horas)." + botão "Criar a conta de novo" (`/cadastro`).
- **usado:** "Este link já foi usado. Sua conta já existe." + botão "Entrar" (`/login`).
- **invalido:** "Este link não é válido. Copie o endereço inteiro do e-mail." + "Criar conta".
- **ja_existe:** "Este e-mail já tem conta." + "Entrar" e "Esqueceu a senha?".
- **fechado:** "O login está fechado agora. Tente mais tarde."
- **Enviando:** botão ocupado.

### `/boas-vindas` (rota `routes/boas-vindas.tsx`, sem a casca, `noindex`; exige sessão, senão `/login`)

Na `AuthMoldura titulo="Boas-vindas"`:
- Topo: avatar 64 px (inicial em `bg-brand-soft text-brand`, como no menu), título `font-display text-[1.4rem] font-bold`
  "Boas-vindas, @fulano!", texto "Sua conta está pronta. Por onde começar:".
- Se `u=1`: `Notice tone="ok"` "O @ que você escolheu foi pego antes. Sua conta ficou **@fulano2**; troque em Editar perfil."
- **Lista de 3 atalhos** (só sistemas abertos; ordem fixa): cada item é um `Link` em linha, `flex items-center gap-3
  rounded-2xl border border-line bg-surface p-3 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-link`, com círculo
  40 px `bg-brand-soft text-brand dark:text-link` + ícone 20 px, título `font-bold`, uma linha `text-[0.85rem] text-ink-soft` e
  `ChevronRight` 18 px à direita. O 1º tem `border-brand/40`.
  1. `Sparkles` "Abra seu pacote grátis" / "10 figurinhas por nossa conta." → `/figurinhas#sortear`
  2. `CalendarCheck` "Faça seu primeiro check-in" / "AP Coins todo dia, com prêmio que cresce." → `/check-in`
  3. `Sofa` "Monte seu boneco e seu quarto" / "Decore seu canto e visite os quartos da galera." → `/quarto/avatar`
- Abaixo: "Completar meu perfil" (link-texto para `/configuracoes`) e, se havia `redirect`, botão secundário "Continuar de onde
  parei"; senão "Ir para a página inicial".

### Login (`routes/login.tsx`)

- Rodapé: com o cadastro aberto para todos, "Ainda não tem conta? **Criar conta**" (link `/cadastro` com o `redirect`). Fechado: "Ainda
  não tem conta? O cadastro de contas novas está fechado agora." (sem "Saiba mais").
- Erro `nao_confirmado`: `Notice tone="erro"` "Falta confirmar seu e-mail. Abra o link que enviamos para **fu***@...**." + botão
  secundário pequeno "Reenviar o link" (`Form` para `/cadastro` com `intent=reenviar` e o e-mail oculto); depois, `Notice tone="ok"`.

### `BotoesConta` (componente novo, `app/components/conta/BotoesConta.tsx`)

`<BotoesConta redirect="/figurinhas" texto="Criar conta e sortear grátis" />`: com o sistema `cadastro` visível para todos
(`useSistemas()("cadastro").visivel`, que vem do loader da raiz, igual para todos), mostra o botão principal "Criar conta" (ou o
`texto`) para `/cadastro?redirect=` e o secundário "Já tenho conta" para `/login?redirect=`; fechado, só "Entrar" (como hoje).
Tamanhos: `h-11 rounded-xl`, lado a lado no `sm` e empilhados em 375 px (`flex flex-col gap-2 sm:flex-row`). Usar nos lugares do
Contexto, item 5, trocando só o botão "Entrar" de cada um (o texto ao redor fica; ajustar "Entre na sua conta:" para "Crie sua conta
ou entre:" quando o cadastro estiver aberto). O topo (`Header.tsx`) continua só com "Entrar" (em 375 px não cabe mais um botão);
quem entra no `/login` vê o "Criar conta".

### Home (`routes/home.tsx`, linhas 253 a 268)

O bloco vermelho "Faça parte da comunidade" (só visitante, `logado:hidden!`): texto vira "Crie sua conta grátis: AP Coins todo dia,
figurinhas, missões e o seu Quarto Otaku." e os botões, "Criar conta grátis" (branco, `text-[#a8362d]`, como o atual) para
`/cadastro` e "Entrar" (`bg-white/15`); com o cadastro fechado, "Entrar" e "Jogar um quiz" como hoje (sem "Contas em breve").

## Reuso

- `app/components/AuthMoldura.tsx`, `app/components/form.tsx` (`TextField`, `PasswordField`, `Honeypot`, `SubmitButton`, `Notice`),
  `app/components/base.tsx` (`BotaoMarca`, `CARTAO`), `app/components/admin/ui.tsx` (`Cabecalho`, `Cartao`, `Numero`, `Tabela`,
  `Selo`, `Vazio`, `Aviso`, `Confirmar`, `Botao`).
- `app/lib/username.ts` (`motivoUsernameInvalido`, `sugerirUsername`, `chaveUsername`), `conferirUsername` (fazer uma versão sem
  `userId` para visitante), `app/lib/safe-redirect.ts`, `app/lib/legal.ts`.
- `hashPassword`/`conferirSenha`/`hash16`/`registrarTentativa` (`senha.server.ts`), `criarSessao` (`sessao.server.ts`), `sendMail`
  e `registrarEmail`/`mascarar` (`emails.server.ts`), `lerConfig` (economia), `sistemaAbertoPara`, `lerAbertura`, `tx`/`uuidv7`.
- Padrão do link que só confirma por POST: `routes/confirmar-email.tsx`.

## Passos (fatias na ordem; cada fatia = `npm run typecheck`, testes dos arquivos tocados rodando de `C:\` maiúsculo, `npm run build`, commit e push)

### Fatia 0 — Conferências e correções seguras (P), nada abre
1. Conferir na produção (SSH autorizado): `SELECT name, value FROM system_config WHERE name IN ('contas.abertura','sistema.perfil')`.
   Esperado: `{"modo":"todos"}` e `"todos":true`. Se não for, anotar nas "Pendências suas" (o cadastro só abre com os dois).
2. Conferir na VPS a configuração do Traefik do Coolify: não pode ter `forwardedHeaders.insecure=true` (senão o
   `X-Forwarded-For` vem do visitante e os limites por IP podem ser burlados). Se tiver, trocar `clientIp` em
   `app/server/http.server.ts` para preferir `x-real-ip`. Anotar o resultado em `docs/deploy-vps.md`.
3. `aviso-contas.server.ts`: acrescentar `AND u.origin = 'supabase'` em `PODE_RECEBER`. Teste: conta `origin = 'novo'` confirmada
   não entra em `contarAviso`.
4. `aceite.tsx`: ler `users.origin` no loader; para `novo`, título "Atualizamos nossos termos" e só o 3º item (Termos e Privacidade);
   para `supabase`, como está.
5. `ContasEmBreveConteudo.tsx` (variante recurso): intro "Estamos refazendo esta parte. Ela volta em breve." e, em
   `text-[0.85rem] text-ink-soft` abaixo, "Tinha conta no site antigo? O que você tinha em 15/11 está guardado."
*Pronto:* testes passam; o site não muda para visitante.

### Fatia 1 — Migration 063 e regras puras (M)
6. `db/migrations/063_cadastro.sql` com o texto da seção "Migration 063".
7. `app/lib/economia/config-chaves.ts`: grupo `"Cadastro"` no fim de `GRUPOS` e 5 chaves: `cadastro.teto_dia` ("Contas novas
   por dia (todas)", qtd, 0–10000), `cadastro.teto_hora` ("Pedidos de cadastro por hora (todos)", qtd, 0–2000),
   `cadastro.ip_hora` ("Pedidos por rede por hora", qtd, 1–50), `cadastro.ip_dia` ("Pedidos por rede por dia", qtd, 1–200),
   `cadastro.email_hora` ("Pedidos por e-mail por hora", qtd, 1–20). `tests/economia-config.test.ts`: incluir a 063 na leitura.
8. `app/lib/legal.ts`: `PROPOSITOS.idade_minima = "Declaração de idade mínima (16 anos)"`.
9. `app/lib/username.ts`: acrescentar aos reservados `cadastro` (já tem), `confirmar-conta`, `boas-vindas`, `esqueci-senha`, `aceite`,
   `loja`, `missoes`, `quarto`, `quartos`, `checkin`, `notificacoes`, `salvos`, `anuncie`, `oficial`, `staff`, `moderacao`, `suporte`.
   **Não** renomear ninguém que já usa um deles (a regra vale só para @ novo; conferir que `conferirUsername` aceita o @ atual da
   própria pessoa, já aceita).
10. `app/lib/cadastro.ts` (puro, vai ao navegador): `emailCanonico(email)`, `dominioDe(email)`, `dominioBloqueado(dominio,
    lista: Set<string>)` (testa o domínio e cada "pai" até o 2º nível), `PROVEDORES_COMUNS` (gmail.com, googlemail.com, hotmail.com,
    outlook.com, live.com, msn.com, yahoo.com, yahoo.com.br, icloud.com, me.com, bol.com.br, uol.com.br, terra.com.br,
    proton.me, protonmail.com), `sugerirDominio(email)`, `forcaSenha(senha)` → 0 a 4, `SENHAS_COMUNS` (20 itens: 12345678,
    123456789, senha123, password, qwerty123, 11111111, abcd1234, animeprofile, naruto123...), `nomeGerado(local)` (letras + 3 ou mais
    dígitos no fim, ou até 3 letras), `esquemaCadastro` (zod) e `@` sugerido a partir do e-mail (`usernameDoEmail`).
11. `tests/cadastro-regras.test.ts`: canônico (pontos e `+tag` do Gmail, `googlemail.com` vira `gmail.com`, outro domínio só perde a
    `+tag`), domínio "pai", sugestão de domínio, força, senhas comuns, senha igual ao @, zod (caixa de idade obrigatória),
    `nomeGerado`; e que a regra do SQL da migration bate com `emailCanonico` para 6 exemplos (copiar a lógica num teste de tabela).
*Pronto:* migration aplicada no deploy (`schema_migrations` com 063, log do Coolify sem erro, `SELECT COUNT(*) FROM users WHERE
email_canon IS NULL` = 0); nada muda no site.

### Fatia 2 — Servidor do cadastro (G)
12. `turnstile.server.ts`: `turnstileChaves()` devolve `{ siteKey }` só se `TURNSTILE_SITE_KEY` **e** `TURNSTILE_SECRET` existirem;
    `conferirTurnstile(token, ip)` faz `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` (form: `secret`, `response`,
    `remoteip`), 5 s de limite, devolve `"ok" | "recusado" | "fora"`.
13. `anti-robo.server.ts`: `carimbo()` = `${Date.now()}.${hmac}` (HMAC-SHA256 com `SESSION_SECRET`, 16 hex) e
    `conferirCarimbo(t)` → `"ok" | "rapido" | "velho" | "falso"` (menos de 3 s, mais de 2 h); `temMx(dominio)` com `cached` 1 h;
    `tetoAtingido()` lendo `signup_requests` da última hora e `users origin='novo'` de hoje em Brasília; `avisarTeto()` (1 e-mail por
    dia ao `ADMIN_EMAIL`, `email_log.kind = 'alerta_cadastro'`).
14. `emails.server.ts`: `enviarConfirmacaoCadastro(email, username, link)` e `enviarJaTemConta(email)`, no formato de
    `textoLinkSenha` (texto + HTML com botão `#c2352b`). Textos:
    - Assunto "Confirme sua conta no Anime Profile". Corpo: "Olá, @{username}! Falta só um passo para criar sua conta no Anime
      Profile. Toque no botão para confirmar o e-mail e entrar (o link vale por 24 horas): [Confirmar minha conta]. Se não foi
      você, ignore este e-mail: nenhuma conta será criada."
    - Assunto "Você já tem conta no Anime Profile". Corpo: "Alguém (talvez você) tentou criar uma conta com este e-mail, mas ele já
      tem conta. Para entrar: {SITE}/login. Esqueceu a senha? {SITE}/esqueci-senha. Se não foi você, ignore este e-mail."
15. `cadastro.server.ts`: `pedirCadastro(request, dados)`, `reenviarCadastro(request, email)`, `estadoPedido(token)`,
    `confirmarPedido(request, token)`, exatamente como em "Fluxo (servidor)". Tipos de resultado: `{ estado: "enviado" | "fechado"
    | "robo" | "limite" | "teto" | "erro_email" } | { estado: "campos"; erros: Partial<Record<"email"|"username"|"senha"|"idade",
    string>>; sugestao?: string }`.
16. `entrar.server.ts`: erro `nao_confirmado` (com `emailMascarado`) como em "Fluxo (servidor)". `ErroEntrar` ganha o valor; o
    `login.tsx` só mostra (fatia 5).
17. Limpeza na tarefa `limpeza` (`jobs.server.ts`): pedidos com mais de 48 h e `signup_ip_hash` com mais de 30 dias.
18. `tests/cadastro-db.test.ts` (banco de verdade, no molde de `tests/auth-db.test.ts`; sem SMTP o envio vira `falhou` no
    `email_log`, conferir por ele): fechado recusa; prévia do admin aceita; isca e carimbo rápido dão sucesso falso sem gravar;
    domínio bloqueado e "pai" recusam; e-mail já existente (e o mesmo canônico com `+tag`) não grava pedido e loga
    `cadastro_ja_existe`; limites por IP, e-mail e teto; confirmar cria `users` (`origin 'novo'`, `email_confirmed_at`,
    `terms_version`), `profiles`, `wallets`, 3 consentimentos (4 com novidades) e `referrals` pendente; link usado/vencido;
    corrida de @ gera sugestão; login de pedido não confirmado com a senha certa dá `nao_confirmado` e com a errada `credenciais`;
    conta nova entra com `entrarUsuario` depois de confirmar; reenviar troca o token (o antigo vira inválido).
*Pronto:* testes passam; ainda não há tela (nada muda no site).

### Fatia 3 — Interruptor "Cadastro" (P)
19. `app/lib/sistemas.ts`: `"cadastro"` em `SISTEMA_IDS` e no catálogo: `{ id: "cadastro", nome: "Cadastro", icone: UserPlus,
    grupo: "Seu espaço", desc: "Criar conta nova em /cadastro. Só abre com o login em Todos. Contas já criadas continuam.",
    conta: "nao", rotas: [], arquivos: [], requer: ["perfil"], telaExiste: true, padrao: DESLIGADO }`. Com `rotas: []` o portão
    404 não age: a própria rota decide (estado "fechado" com 200).
20. Ajustar os testes do catálogo/sistemas que conferem ids, padrões e migration (procurar por `SISTEMA_IDS` em `tests/`).
*Pronto:* `/admin/sistemas` mostra "Cadastro" desligado no grupo "Seu espaço".

### Fatia 4 — Tela `/cadastro` (M)
21. `server-app.js` linha 55: acrescentar `cadastro|confirmar-conta|boas-vindas` à regex **antes** de criar as rotas com loader.
22. `app/root.tsx` linha 63: acrescentar `cadastro|confirmar-conta|boas-vindas` à regex `inAdmin` (páginas sem casca, sem anúncio e
    sem o bootstrap de consentimento).
23. `app/routes.ts`: `route("cadastro", "routes/cadastro.tsx")`, `route("confirmar-conta", ...)`, `route("boas-vindas", ...)`,
    `route("api/cadastro/usuario", "routes/api.cadastro-usuario.ts")`; `ACCOUNT_PENDING = ["convite/:code"]` (o `w` sai na fatia 6).
24. `routes/api.cadastro-usuario.ts`: GET `?u=`, 30 consultas por minuto por `hash16(ip)` (mapa em memória, como
    `configuracoes-username.ts`), `no-store`, resposta `{ ok: true } | { ok: false; motivo; sugestao? }` (versão de `conferirUsername`
    sem `userId`). Com o cadastro fechado para quem pergunta, 404.
25. `app/components/Turnstile.tsx`: carrega `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` uma vez
    (`<script async>` criado no `useEffect`), `turnstile.render(div, { sitekey, appearance: "interaction-only", theme: "auto",
    language: "pt-br", size: "flexible", "error-callback" })`; o widget põe o campo `cf-turnstile-response` no formulário; `reset()`
    a cada resposta de erro do servidor. Sem `siteKey`, não renderiza nada.
26. `app/components/conta/ForcaSenha.tsx` e `routes/cadastro.tsx` como em "Telas → /cadastro" (loader: viewer, estado aberto/prévia/
    fechado, `carimbo()`, `turnstileChaves()`, dono do `?ref`; action: `intent` `criar`/`reenviar`). `meta`: título "Criar conta |
    Anime Profile", `robots: noindex, follow`, canonical `/cadastro`.
27. `routes/esqueci-senha.tsx`: mesmo `<Turnstile>` e conferência no `action` quando houver chaves (B6 pedia no "esqueci" também).
*Pronto:* com "Para mim" ligado, em 375 e 1440 px, claro e escuro: o formulário inteiro aparece sem rolagem lateral; @ livre/ocupado
responde ao vivo; enviar mostra "Confira seu e-mail"; o e-mail chega; com o sistema desligado e sem cookie de admin, a tela "fechado".

### Fatia 5 — Confirmar, boas-vindas e login (M)
28. `routes/confirmar-conta.tsx` (loader com `estadoPedido`; action com `confirmarPedido`) e `routes/boas-vindas.tsx`, como em "Telas".
29. `routes/login.tsx`: erro `nao_confirmado` com "Reenviar o link"; rodapé com "Criar conta" quando aberto (ler
    `useSistemas()("cadastro").visivel`).
*Pronto:* fluxo completo de ponta a ponta numa janela anônima (pedido → e-mail → confirmar → boas-vindas → topo de logado com
AP 0); o mesmo link de novo dá "já foi usado"; entrar antes de confirmar mostra "Falta confirmar".

### Fatia 6 — Links e textos do site (M)
30. `BotoesConta.tsx` e troca nos lugares do Contexto, item 5; home como em "Telas → Home".
31. `content/paginas/site-novo.md`: `intro` e "O que volta" atualizados (contas de volta, cadastro aberto, sem Google por
    enquanto), trocar o parágrafo "deixe o seu e-mail em Login e contas" por "Ainda não tem conta? [Crie a sua](/cadastro)."; `updated`.
32. `contas-em-breve.tsx` e `ContasEmBreveConteudo.tsx`: `/convite/:code` com rótulo "Convite de grupo" e o aviso "Convites de
    grupo voltam junto com as Mensagens." (sem falar de login).
33. `routes/w.ts` (`route("w/:code", "routes/w.ts")`): código em `{ cal: "/animes/calendario", checkin: "/check-in", missoes:
    "/missoes", fig: "/figurinhas", rank: "/" , battle: "/", com: "/" }` ou 8 hex = começo do id de uma matéria publicada (conferir
    em `db/migrations/003_conteudo.sql` o nome da coluna de tipo para montar `/noticias/` ou `/artigos/`); 302 com
    `utm_source=whatsapp&utm_medium=grupo&utm_campaign=link-curto`, `Cache-Control: public, max-age=300`; desconhecido → `/`.
34. `app/visitas/config.ts`: tirar `cadastro`, `convite` e `w` de `CONTAS`; acrescentar o tipo `{ tipo: "conta", rotulo: "Conta",
    re: /^\/(login|cadastro|confirmar-conta|boas-vindas|esqueci-senha|redefinir-senha)$/ }` antes de `contas` e `"/cadastro": "Criar
    conta"` em `fixos`; renomear o rótulo de `contas` para "Páginas da conta".
*Pronto:* com o cadastro "Para todos" (em teste local), nenhum texto do site diz que o cadastro volta em breve (buscar por "volta em
breve" e "cadastro" no `app/`); com ele desligado, os botões voltam a ser só "Entrar".

### Fatia 7 — Painel (M)
35. `/admin/seguranca` (tirar o `Aviso` da linha 41) ganha, abaixo dos números de hoje:
    - Números (mesma grade): "Pedidos de cadastro (24 h)", "Contas novas (24 h)", "Confirmaram" (% de pedidos que viraram conta),
      "Captcha" (`Selo` ok "ligado" ou neutro "sem chaves").
    - `Aviso tom="erro"` quando o teto do dia foi atingido: "O teto de contas novas de hoje foi atingido às HH:MM. Ajuste em Custos →
      Cadastro ou feche em Sistemas."
    - `Cartao` "Cadastros recentes" (últimas 50 contas `origin = 'novo'`, sem a do admin): @ (link para a ficha), e-mail mascarado,
      quando, `Selo`s de alerta "nome gerado" (`nomeGerado`) e "mesma rede" (3 ou mais contas com o mesmo `signup_ip_hash` em 7 dias).
      Ações ficam na ficha (suspender) e na lista de Usuários (excluir).
    - `Cartao` "Esperando confirmação": quantos pedidos válidos; `Botao` perigo "Cancelar pedidos pendentes" com `Confirmar`
      (`UPDATE signup_requests SET expires_at = UTC_TIMESTAMP(3) WHERE used_at IS NULL`), `admin_log` `cadastro_cancelar_pendentes`.
    - `Cartao` "Domínios bloqueados": busca, lista paginada, campo "Bloquear domínio" (recusa `PROVEDORES_COMUNS` e domínio inválido)
      e "Liberar" por linha; `admin_log` `dominio_bloquear` / `dominio_liberar`.
    - `MOTIVO` ganha: `cadastro` "Pediu cadastro", `cadastro_ok` "Confirmou o cadastro", `cadastro_robo` "Robô (isca ou pressa)",
      `cadastro_ja_existe` "Cadastro com e-mail que já tem conta", `turnstile_fora` "Captcha fora do ar".
36. `/admin/users`: filtro "Contas novas" (`origin = 'novo'`) com contagem; ficha mostra "Cadastro no site em dd/mm" ou
    "Importada do site antigo".
37. `admin-nav.ts`: a `desc` de Segurança já fala de cadastros; conferir.
*Pronto:* `/admin/seguranca` e `/admin/users` em 375 px sem rolagem lateral; bloquear e liberar um domínio de teste; cancelar pendentes.

### Fatia 8 — Textos legais (P)
38. `legal-privacidade.md`: 2.1 vira "Coletamos **e-mail**, **nome de usuário** e **senha** (guardada só em *hash*) no cadastro, e a
    **declaração de que você tem 16 anos ou mais**. Nome de exibição, foto, capa, biografia e aniversário são opcionais e ficam em
    Editar perfil. Para evitar contas falsas, guardamos por 30 dias um código calculado a partir do IP do cadastro (não o IP)."; 2.2
    vira "Hoje não há entrada com o Google. Quem entrava com o Google cria uma senha pelo e-mail."; linha do Turnstile: "Verificação
    contra robôs no cadastro e no pedido de link de senha, quando ativada"; tabela de prazos ganha "Pedido de cadastro não confirmado:
    48 horas". `updated: 2026-12-17` (sem mudar `TERMOS_VERSAO`: não muda direito nem dever, só descreve; ver pergunta 7).
39. `legal-termos.md` e `legal-menores.md`: já dizem 16 anos e autorização abaixo de 18; nada a mudar além de conferir.
*Pronto:* as páginas abrem e a data de atualização mudou.

### Fatia 9 — Abrir (P) e docs
40. Deploy da última fatia saudável; conferir `/cadastro` com `curl -sI` (`no-store`).
41. **[D]** Ligar "Cadastro → Para mim" em `/admin/sistemas` e fazer o roteiro de teste (Pendências suas).
42. **[D]** Ligar "Para todos". Acompanhar 48 h em `/admin/seguranca` (pedidos, confirmações, alertas) e `/admin/emails` (falhas).
43. Docs: `README.md` (status, Próximos passos, Pendências suas), `decisoes.md`, `banco-de-dados.md` (063), `arquitetura.md`
    (cadastro, `signup_requests`, anti-robô, Turnstile), `design.md` (telas de conta).

## Google

Não existe login com Google no site novo (nenhum código de OAuth; o e-mail de reabertura avisou que o botão saiu). **Fica para
depois**, num plano próprio (B7 do [plano-contas-fase2.md](plano-contas-fase2.md)): OAuth com PKCE, reconhecer pelo `sub` de
`user_identities` (114 importadas) e depois pelo e-mail confirmado, cadastro pelo Google passando pela caixa de 16 anos e @. Depende
do dono criar o cliente OAuth no Google Cloud (tela de consentimento e domínio verificado). Não bloqueia este plano; a tela de
cadastro não mostra botão do Google (nem desativado).

## Riscos e cuidados

- **Cache:** `/cadastro`, `/confirmar-conta` e `/boas-vindas` entram na regex `no-store` do `server-app.js` **antes** de ganhar
  loader (o carimbo muda a cada pedido). As páginas públicas continuam sem ler sessão; os botões "Criar conta" vêm do estado
  público dos sistemas no loader da raiz (igual para todos).
- **React Router:** loaders e actions que leem o endereço usam `routePath(request)`; `npm run build` antes de cada push.
- **Migration:** roda sozinha no deploy; o Claude confere `schema_migrations` e o log do Coolify (permissão do dono). MariaDB na
  produção: nada de `CAST(? AS JSON)`; `ADD COLUMN` comum (a migration roda uma vez só).
- **IP:** se o Traefik confiar no `X-Forwarded-For` do visitante, os limites por rede viram enfeite (fatia 0, passo 2).
- **Zoho:** cada pedido e cada reenvio é um e-mail. O teto de 100 contas/dia e 30 pedidos/hora precisa caber no limite diário do
  plano do Zoho junto com os links de senha, e-mails sociais e de patrocinado. Falha de SMTP nunca derruba a página.
- **Robôs e economia:** AP e figurinhas não se transferem entre contas, AP social exige conta apta (3 dias, nível 3) e missões têm
  teto; o maior valor para robô seria a indicação, que fica **sem prêmio** neste plano. Quando o plano das Indicações vier: prêmio
  só com e-mail confirmado, 7 dias de check-in e nível 5 (regra do antigo), e o indicado não pode ter a mesma rede do indicador.
- **Multicontas por `+tag`:** o canônico só barra o cadastro novo; contas importadas que colidem continuam (são antigas).
- **Gmail e o canônico:** só Gmail perde os pontos; em outros provedores pontos são letras diferentes.
- **Admin x prévia:** o admin com o cookie do painel cria a conta de teste no próprio navegador, mas deve abrir o link de
  confirmação numa **janela anônima** (senão o `getViewer` continua vendo o admin). Usar um e-mail que não tenha conta.
- **Exclusão:** conta nova entra na exclusão com 7 dias como as outras (`privacidade.server.ts`); conferir que a anonimização também
  zera `email_canon` e `signup_ip_hash`.
- **Repositório público:** nada de chave, e-mail real ou hash em testes, docs ou commits (usar `@example.com`).
- **Rollback:** (a) `/admin/sistemas` → Cadastro → desligar "Para todos" (sem deploy); (b) "Cancelar pedidos pendentes" em Segurança;
  (c) contas de robô: suspender pela ficha ou excluir em massa em Usuários (filtro "Contas novas"); (d) código: `git revert` da fatia +
  deploy. A migration 063 só acrescenta; não precisa desfazer.

## Como verificar

- Em cada fatia: `npm run typecheck`, `npx vitest run tests/<arquivos tocados>` a partir de `C:\` (maiúsculo), `npm run build`.
- Produção: `schema_migrations` com 063; `SELECT name, value FROM system_config WHERE name = 'sistema.cadastro'` =
  `{"admin":false,"todos":false}` até o dono mexer; `curl -sI https://animeprofile.com.br/cadastro` com `Cache-Control: no-store`;
  `curl -sI https://animeprofile.com.br/` sem `Set-Cookie`; `curl -sI https://animeprofile.com.br/w/cal` → 302 para o calendário com utm.
- Navegador, 375 e 1440 px, escuro e claro: `/cadastro` (normal, erro de campo, @ ocupado, enviado, reenviar contando, fechado,
  prévia), `/confirmar-conta` (ok, usado, vencido), `/boas-vindas`, `/login` (rodapé e "falta confirmar"), home (bloco vermelho),
  `/figurinhas` como visitante (botões), `/admin/seguranca`, `/admin/users?filtro=contas_novas`.
- Fluxo real com um e-mail de teste: pedido → e-mail chega (inclusive spam) → confirmar → boas-vindas → abrir o pacote grátis →
  check-in → comentar (limite de 5 nas primeiras 24 h). Nenhum e-mail "Sua conta está de volta" para a conta nova.

## Perguntas em aberto (nenhuma bloqueia as fatias 0 a 8; sem resposta, vale a recomendada)

1. **Confirmar o e-mail antes de entrar?** **Recomendado: sim, obrigatório.** Alternativa: entrar na hora e só travar comentário,
   AP e pacote até confirmar (mais conversão, mais trabalho e mais brecha para robô).
2. **Idade mínima:** **recomendado: caixa obrigatória de declaração** (16+, e autorização do responsável abaixo de 18), gravada como
   consentimento. Alternativa: pedir data de nascimento (mais dado pessoal guardado, sem ganho real de verificação).
3. **Presente da conta nova:** **recomendado: nenhum AP de boas-vindas**; vale o pacote grátis de 10 figurinhas que já existe.
   Alternativa: 100 AP só depois do 1º check-in (atrai, mas é o que robô farmaria).
4. **Indicação (`?ref=`):** **recomendado: guardar como pendente, sem prêmio, mostrando "Você veio pelo convite de @x"**; o prêmio
   fica para o plano do sistema Indicações. Alternativa: ignorar o código por enquanto.
5. **Teto inicial:** **recomendado: 100 contas por dia e 30 pedidos por hora**, ajustáveis em Custos → Cadastro. Depende do limite
   diário do seu plano no Zoho (conferir no painel do Zoho).
6. **Turnstile:** **recomendado: criar as chaves grátis na Cloudflare** (`TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET` no Coolify, domínio
   `animeprofile.com.br`) antes do "Para todos". Sem elas o cadastro funciona com os outros filtros.
7. **Versão dos Termos:** **recomendado: não trocar `TERMOS_VERSAO`** (a Privacidade só passa a descrever o cadastro como ele é; troca
   de versão obrigaria todos a aceitar de novo). Alternativa: versão `2026-12b` com novo aceite.
8. **Google:** **recomendado: depois**, com plano próprio, quando você criar o cliente OAuth.
9. **Quando abrir:** **recomendado:** "Para mim" no mesmo dia do deploy, roteiro de teste, e "Para todos" no dia seguinte, num horário
   em que você possa olhar Segurança nas primeiras horas.
