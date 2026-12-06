# Plano: fechar os menus e abrir o site aos usuários já cadastrados (2026-12-06)

Plano temporário, escrito em 2026-12-06 pelo planejador, a pedido do dono:

> "Vamos terminar todos os menus do painel hoje! Finalizar os menus do painel admin, passar para os menus restantes da
> frente do site e em seguida os menus do dropdown do usuário na navbar. Hoje temos que deixar no ponto para liberar o
> acesso dos usuários para colecionarem figurinhas, editarem perfis, personalizarem o quarto otaku e tudo mais."

Revê duas decisões antigas: "login só com tudo 100%" (29/11) e a Parte B do [plano-contas-fase2.md](plano-contas-fase2.md),
que vira aqui uma **Parte B enxuta** (B1 reduzida, B2, B3, B4 mínima e B5 em ondas). Segue a abertura em etapas de 05/12:
(1) login, criar senha por e-mail, perfil, saldo, coleção para ver; (2) check-in e abrir pacotes; (3) loja, missões, Rubis.

## Objetivo

Hoje: deixar o login dos 171 cadastrados **pronto e ligado em modo "lista"** (só quem o dono liberar entra), com perfil,
editar perfil, coleção real nas figurinhas, quarto otaku e avatar, blog e as telas do painel que a abertura exige.
"Todos" e o aviso por e-mail ficam para quando o dono testar e aprovar os textos (amanhã, se tudo der certo).

## Contexto

- **Login hoje:** só o admin das variáveis `ADMIN_*` (`app/server/admin/auth.server.ts`, cookie `__ap_admin`, limite em
  memória de 5 por IP e 30 no total). `getViewer` (`app/server/auth/viewer.server.ts`) só conhece esse admin.
  `obterUsuarioLogado` (`app/server/auth/usuario.server.ts`) devolve `null`, e é ele que destrava, sem mais código, o
  `/quarto`, `/quarto/avatar`, `/blog/dashboard`, `/blog/editor`, `/blog/imagem` e `/api/blog/leitor` (já prontos).
- **Cache:** páginas públicas saem iguais para todos (60 s); o navegador só pergunta `/api/eu` quando existe o marcador
  `ap_logado` (`app/lib/session-hint.ts`, `app/lib/use-marcador.ts`). Regex `no-store` + `noindex` em `server-app.js`
  linha 54: `admin|api|login|sair|quarto|blog/(editor|dashboard|imagem)`.
- **Dados:** 171 `users` (57 só senha, 107 só Google, 7 os dois; senhas bcrypt do Supabase em `users.password_hash`),
  `profiles` (fotos em `/media/perfil`), `wallets` (saldos), `user_stickers` (2.234), `user_equipped`, `reports` (026),
  `system_config` (001). Próxima migration livre: **028**. Não existe `bcryptjs` no `package.json` (só `nodemailer` e `zod`).
- **Topo:** `app/server/economia-topo.server.ts` devolve zeros fixos; a curva de nível do antigo é
  `xpForLevel(l) = ceil(200 * (1.5^(l-1) - 1))` (`../animeprofile-old/src/lib/level-admin.ts`).
- **Painel:** 16 itens caem na rota coringa `admin/*` → `routes/admin/em-construcao.tsx`. Denúncias de blog já são
  moderadas dentro de `/admin/blog` (filtro "denunciados", `app/server/blog/leitor.server.ts`); as de quarto têm funções em
  `app/server/mundo/social.server.ts`, mas visitas estão fechadas (`VISITAS_ABERTAS = false`).
- **Menus:** `app/lib/nav.ts` (`NAV`, `USER_MENU`, `HEADER_ACOES`); todos os destinos de conta estão em `ACCOUNT_PENDING`
  (`app/routes.ts`) e caem em `routes/contas-em-breve.tsx`, que fala "contas voltam em breve" (errado para quem já entrou).

## Decisões deste plano (propostas; o dono pode mudar)

| Ponto | Decisão | Por quê |
|---|---|---|
| Abertura | Interruptor `contas.abertura` em `system_config`: `fechado` / `lista` / `todos`. Em `lista`, só entra quem tem `users.released_at`. **Em `fechado`, sessões existentes são ignoradas** (rollback na hora, sem deploy) | Abrir em ondas e desligar em 1 clique |
| Equipe | Nesta fase, contas do banco entram **sem papéis** (`papeis: []`); painel só pelo admin das variáveis | Os 2 admins e 3 moderadores importados não são conferidos; evita painel aberto por engano (pergunta 1) |
| Senha | `bcryptjs` (JS puro) confere o hash do Supabase; no 1º login certo, regrava em scrypt com `hashPassword` de `app/server/admin/hash.ts` | Mesma senha do site antigo; sem dependência nativa |
| Quem só tinha Google (107) | "Criar ou recuperar senha" por e-mail (Zoho), resposta igual exista ou não a conta; o link confirma o e-mail | Google OAuth (B7) depende do cliente do dono; não segura a abertura |
| Limites | Por banco (`login_attempts`): 10 falhas por IP e 8 por identificador em 15 min; e-mails de senha: 3 por conta/hora e 10 por IP/hora. Turnstile no "criar senha" **só se** `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET` existirem | Funciona hoje sem chave; fica mais forte quando o dono criar |
| Cadastro novo | **Não** nesta fase (`/cadastro` continua "em breve") | Tira Segurança completa e Turnstile obrigatório do caminho |
| Menus sem tela | Continuam no menu (sem selo, decisão de 19/11), levando a uma página "volta em breve" **própria de recurso** (texto novo para logado) | Honesto e sem beco |
| Comentários e chat | Continuam fechados | Menos moderação no 1º dia |
| Painel: Eventos | Sai da barra (os emblemas de datas vão para Emblemas, quando existir) | Eventos saíram do site em 12/11 |
| Painel: Sistemas | Vira a tela das **chaves** (abertura do login, encerrar todas as sessões) | Era "ligar e desligar partes do site": é exatamente o que a abertura precisa |
| Painel: Agendamentos | Fica, como tela só leitura (P), **depois** | Útil, mas não bloqueia |

## 1. Triagem dos 16 itens do painel

| Item | Decisão | Tamanho | Quando |
|---|---|---|---|
| **Sistemas** (`/admin/sistemas`) | **Indispensável.** Chaves: modo da abertura (fechado/lista/todos), contagem de liberados, "Encerrar todas as sessões" | P | Hoje (fatia 5) |
| **Usuários** (ações, B1 reduzida) | **Indispensável.** Na ficha: liberar/tirar da lista, suspender/reativar (motivo), encerrar sessões, enviar link de criar senha; tudo em `admin_log` | M | Hoje (fatia 5) |
| **Segurança** (`/admin/seguranca`) | **Mínima só leitura:** tentativas de login (24 h, por motivo, IP/identificador em hash curto), sessões ativas, domínios bloqueados (`blocked_email_domains`) | P | Hoje se sobrar (fatia 10) |
| **E-mails** (`/admin/emails`) | **Mínima só leitura:** `email_log` (tipo, destinatário mascarado, status, erro) + "Enviar e-mail de teste" para o `ADMIN_EMAIL` | P | Hoje se sobrar (fatia 10) |
| **Denúncias** (`/admin/denuncias`) | **Mínima:** fila única de `reports` (blog e quarto), "Resolver"/"Descartar", link para o alvo (`/admin/blog?filtro=denunciados`, ficha do usuário). Reaproveita `leitor.server.ts` e `social.server.ts` | P | Hoje se sobrar (fatia 10) |
| **Figurinhas** (admin) | Só leitura primeiro (álbuns, figurinhas, donos); sorteio/preço do pacote junto com a etapa 2 | M | Etapa 2 |
| **Custos** | Valores de check-in, pacote e prêmios (lidos pelo check-in e pacotes) | M | Etapa 2 |
| **Níveis** | Trilha e recompensas (`level_rewards` já importado) | M | Etapa 2/3 |
| **Molduras**, **Emblemas** | Catálogos só leitura (já importados); preço e loja na etapa 3 | P cada | Etapa 3 |
| **Receita** | Mercado Pago e Rubis | M | Etapa 3 |
| **Bug reports** | "Reportar um problema" segue indo para `/contato`; tela com recompensa depois | P | Etapa 3 |
| **Agendamentos** | Só leitura de `cron_jobs`/`cron_runs` | P | Próximos dias |
| **Mídias** | Lista `/media/painel`, `/media/robo`, `/media/blog`, `/media/perfil`, apagar o que ninguém usa | M | Próximos dias |
| **Categorias e tags** | Criar, renomear (`tag_redirects`), mesclar | M | Próximos dias |
| **Redes sociais** | Plano próprio (fase dos robôs) | G | Depois |
| **Eventos** | **Sai da barra** | — | Hoje (fatia 0) |

## 2. Triagem dos menus do site, do dropdown e do topo

| Menu | Destino | Hoje | Depois |
|---|---|---|---|
| Quarto Otaku (`/quarto`) | já pronto atrás do login | **Abre** (tira `soon`); visitas seguem fechadas (`VISITAS_ABERTAS = false`) | Entrega 6 (visitas, vitrine) |
| Figurinhas (`/figurinhas`) | catálogo em silhueta | **Coleção real para quem está logado** (as que tem abertas, contagem por álbum); visitante igual | Abrir pacotes: etapa 2 |
| Blog (escrita) | já pronto atrás do login | **Abre** sozinho com a sessão | — |
| Meu perfil (`/perfil`) | "em breve" | **`/perfil` → `/u/:username`** (página pública) | Vitrine de conquistas, quarto |
| Editar perfil (`/configuracoes`) | "em breve" | **Perfil + Conta** (foto, capa, nome, @, bio, senha, sair dos aparelhos) | E-mail, excluir conta pelo site |
| Privacidade e dados | `/configuracoes` | **Aba "Privacidade"** com "Baixar meus dados" (JSON) e "Pedir exclusão" (`mailto:` com assunto pronto) | Exclusão pelo site |
| Meu avatar (novo) | `/quarto/avatar` | **Entra no `USER_MENU`** | — |
| Sino (topo) | — | Abre "Nada novo por aqui" (pergunta 3) | Notificações reais |
| Salvos (`/salvos`) | `post_bookmarks` importado | Fica "em breve" | Lista só leitura (P), próximos dias |
| Check-in (`/check-in`) | — | "em breve" | **Etapa 2** |
| App e notificações, Mensagens, Loja, Premium, Pagamentos, Indicações, Feed, Missões, Ranking, Conquistas | — | "em breve" com texto de recurso (fatia 8) | Etapas 2 e 3 / depois |
| Reportar um problema | `/contato` | igual | — |

## 3. Caminho do login (Parte B enxuta)

1. **Sessão:** cookie `ap_session` (32 bytes aleatórios em base64url; `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, 60 dias),
   no banco só o SHA-256 (`sessions.id`). `last_seen_at` renovado no máximo 1 vez por hora; expiração deslizante.
   Marcador `ap_logado=1` com a mesma validade (`hintCookie([])` já gera `1`).
2. **`getViewer`:** cookie do admin primeiro (como hoje); senão, sessão do banco **se** `contas.abertura` ≠ `fechado` e
   (modo `todos` ou `released_at` preenchido) e `users.status = 'ativo'`. Devolve `{ id, nome, inicial, papeis: [] }`.
   `obterUsuarioLogado` usa a mesma leitura (`{ userId, nome, username }`).
3. **`/login`:** se o identificador for o do admin **e** a senha bater com `ADMIN_PASSWORD_HASH` → admin (como hoje);
   senão, tenta `users` por e-mail (minúsculo) ou `profiles.username`. Conta sem `password_hash` (só Google) recebe a
   mesma resposta genérica "E-mail ou senha incorretos" (não revela quem existe); o aviso "Entrava com o Google? Use Criar
   ou recuperar senha" fica fixo no topo da página. Senha certa e: fora da lista → "Sua conta entra numa das próximas levas.
   Avisaremos por e-mail."; suspenso → "Conta suspensa até dd/mm."; fechado → "O login está fechado agora.".
4. **Criar ou recuperar senha (`/esqueci-senha` → `/redefinir-senha?t=`):** token de 32 bytes, guardado em hash
   (`auth_tokens`), 30 min, uso único; ao definir a senha: grava scrypt, `email_confirmed_at` se vazio, apaga todas as
   sessões da conta e entra. Resposta sempre "Se existir uma conta com esse e-mail, enviamos o link." E-mail em texto e HTML
   simples pelo `mail.server.ts` (Zoho já configurado), registrado em `email_log`.
5. **Aceite:** 1º login sem `users.terms_version` → `/aceite` (3 itens do desenho da Parte B) → grava versão e data.
6. **`/api/eu`:** acrescenta `username`, `avatar` (foto ou `avatars.face_url`), e `economia` real de `wallets`
   (`streak_days`, `ap_coins`, `rubis`, `level`, `xp` e o próximo pela curva do antigo). Nunca e-mail.
7. **Segurança extra:** `sameOrigin` em toda `action`; isca (`Honeypot`) no login e no "criar senha"; IP guardado só como
   hash (`sha256(ip + SESSION_SECRET)`, 16 hex); limite de falhas sem bloqueio global (o de 30 vale só para o admin).
8. **Aviso aos 171 (amanhã):** tarefa `aviso-contas` no cron, lotes de 20 a cada 10 min, só e-mail confirmado ou com
   identidade Google, com link de descadastro (`email_unsubscribe_tokens`/`/unsubscribe`), texto aprovado pelo dono.
9. **Ondas:** hoje `lista` com a conta do dono; depois 5 a 10 contas; depois `todos` + aviso por e-mail.
10. **Rollback:** (a) `/admin/sistemas` → `fechado` (sessões ignoradas na hora, páginas voltam ao "em breve" de quem
    está fora); (b) "Encerrar todas as sessões"; (c) código: `git revert` do commit da fatia + deploy. Migration 028 só
    acrescenta tabelas e uma coluna; não precisa desfazer.

## Arquivos afetados

**Novos**
- `db/migrations/028_login_usuarios.sql`
- `app/server/auth/sessao.server.ts` (criar, ler, renovar, encerrar sessão; cookies)
- `app/server/auth/senha.server.ts` (bcrypt + scrypt, regravar, limites em `login_attempts`)
- `app/server/auth/abertura.server.ts` (ler/gravar `contas.abertura`, cache de 30 s, `podeEntrar(user)`)
- `app/server/auth/tokens.server.ts` (links de senha) e `app/server/auth/emails.server.ts` (textos + `email_log`)
- `app/server/auth/turnstile.server.ts` (só confere se as variáveis existirem)
- `app/lib/nivel.ts` (`xpForLevel`, `levelForXp`, testes)
- `app/components/AuthMoldura.tsx` (moldura extraída de `routes/login.tsx`)
- `app/routes/esqueci-senha.tsx`, `redefinir-senha.tsx`, `aceite.tsx`, `perfil.ts` (redireciona), `perfil-publico.tsx`
  (`/u/:username`), `configuracoes.tsx`, `configuracoes-foto.ts` (envio de foto/capa), `configuracoes-dados.ts` (baixar JSON),
  `api.eu-colecao.ts` (`/api/eu/colecao`)
- `app/server/perfil/perfil.server.ts`, `app/server/perfil/colecao.server.ts`
- `app/routes/admin/sistemas.tsx`, `seguranca.tsx`, `emails.tsx`, `denuncias.tsx`; `app/server/admin/contas-admin.server.ts`
- `tests/auth-sessao.test.ts`, `tests/auth-senha.test.ts`, `tests/nivel.test.ts`, `tests/abertura.test.ts`

**Alterados**
- `package.json` (+ `bcryptjs`), `server-app.js` (regex `no-store`), `app/routes.ts` (rotas novas, `ACCOUNT_PENDING` menor,
  `FEATURE_SOON` novo), `app/routes/login.tsx`, `app/routes/sair.ts`, `app/routes/api.eu.ts`,
  `app/server/auth/viewer.server.ts`, `app/server/auth/usuario.server.ts`, `app/server/economia-topo.server.ts`,
  `app/server/mail.server.ts` (`sendMail({ to, subject, text, html })`, sem quebrar `sendSiteMail`),
  `app/routes/admin/usuario.tsx` + `app/server/admin/usuarios.server.ts` (ações), `app/lib/admin-nav.ts`,
  `app/lib/nav.ts`, `tests/nav.test.ts`, `app/routes/contas-em-breve.tsx` + `app/components/ContasEmBreveConteudo.tsx`,
  `app/routes/figurinhas.tsx`, `app/routes/figurinha-album.tsx`, `app/components/stickers.tsx`,
  `app/components/layout/UserMenu.tsx` (avatar real, "Meu avatar"), `app/components/layout/AvisoContas.tsx`,
  `app/content/paginas/legal-cookies.md`, `legal-privacidade.md`, `site-novo.md`.
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (028), `docs/arquitetura.md` (login).

## Fatias (na ordem de execução)

Marcação: **[C]** Claude, **[D]** dono. Hoje = ✅ **cabe hoje**; ➕ **hoje se sobrar**; ⏭ **próximos dias**.
Cada fatia: `npm run typecheck`, `npm test` (de `C:\` maiúsculo), `npm run build`, commit e push. Nada muda para o
público enquanto o modo for `fechado` (é o padrão da migration), então as fatias podem ir ao ar uma a uma.

### Fatia 0 — Barra do painel (P) ✅
1. `app/lib/admin-nav.ts`: remover "Eventos"; trocar a `desc` de "Sistemas" para "Chaves do site: abertura do login e
   sessões." e atualizar o comentário do topo (Eventos saiu; Sistemas = chaves).
*Pronto:* a barra não tem Eventos; `/admin/eventos` cai no "em construção" (ninguém chega lá pelo menu).

### Fatia 1 — Migration 028 e núcleo da sessão (M) ✅
1. `npm i bcryptjs` (+ `@types/bcryptjs` se preciso).
2. `db/migrations/028_login_usuarios.sql`:
   ```sql
   -- 028: login dos usuários (docs/plano-fechar-menus-e-abrir-usuarios.md). Abre em ondas pelo interruptor contas.abertura.
   ALTER TABLE users ADD COLUMN released_at DATETIME(3) NULL AFTER last_login_at, ADD KEY users_released (released_at);

   CREATE TABLE IF NOT EXISTS sessions (
     id CHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,      -- sha256 hex do token do cookie ap_session
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     expires_at DATETIME(3) NOT NULL,
     ip_hash CHAR(16) CHARACTER SET ascii NULL,
     user_agent VARCHAR(160) NULL,
     KEY sessions_user (user_id),
     KEY sessions_expires (expires_at),
     CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE IF NOT EXISTS login_attempts (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     ip_hash CHAR(16) CHARACTER SET ascii NOT NULL,
     ident_hash CHAR(16) CHARACTER SET ascii NOT NULL,
     ok TINYINT(1) NOT NULL DEFAULT 0,
     motivo VARCHAR(20) NULL,                                     -- credenciais|bloqueado|fechado|fora_da_lista|suspenso|sem_senha
     user_id CHAR(36) CHARACTER SET ascii NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY login_attempts_ip (ip_hash, created_at),
     KEY login_attempts_ident (ident_hash, created_at),
     KEY login_attempts_created (created_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE IF NOT EXISTS auth_tokens (
     id CHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,       -- sha256 hex do token do link
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     kind VARCHAR(12) NOT NULL,                                   -- senha
     expires_at DATETIME(3) NOT NULL,
     used_at DATETIME(3) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY auth_tokens_user (user_id, kind, created_at),
     CONSTRAINT auth_tokens_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE IF NOT EXISTS email_log (
     id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
     user_id CHAR(36) CHARACTER SET ascii NULL,                   -- sem FK: o registro fica mesmo se a conta sair
     to_masked VARCHAR(120) NOT NULL,                             -- jo***@gmail.com
     kind VARCHAR(20) NOT NULL,                                   -- senha|aviso_abertura|teste
     status VARCHAR(10) NOT NULL,                                 -- enviado|falhou|barrado
     error VARCHAR(300) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY email_log_created (created_at),
     KEY email_log_user (user_id, kind)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   INSERT IGNORE INTO system_config (name, value) VALUES ('contas.abertura', '{"modo":"fechado"}');
   ```
3. `abertura.server.ts`: `lerAbertura()` (cache 30 s, padrão `fechado` se faltar a linha), `gravarAbertura(modo)`
   (limpa o cache), `podeEntrar({ status, released_at }, modo)` pura (testada).
4. `sessao.server.ts`: `criarSessao(userId, request)` → `{ cookies: [ap_session, hintCookie([])] }`;
   `lerSessao(request)` (junta `users`, `profiles`; confere `expires_at`, status e `podeEntrar`; renova `last_seen_at`/
   `expires_at` se passou 1 h); `encerrarSessao(request)`, `encerrarTodas(userId?)`.
5. `senha.server.ts`: `conferirSenha(hash, senha)` (bcrypt se começa com `$2`, senão `verifyPassword`),
   `regravarSeBcrypt(userId, senha)`; `limiteLogin(ipHash, identHash)` e `registrarTentativa(...)`.
6. `viewer.server.ts` e `usuario.server.ts` passam a usar `lerSessao` (admin das variáveis continua primeiro).
7. Limpeza: na tarefa `limpeza` existente, apagar `sessions` vencidas, `login_attempts` com mais de 30 dias,
   `auth_tokens` vencidos há 1 dia.
8. Testes: `podeEntrar` (3 modos × liberado/suspenso), bcrypt `$2a$` gerado no teste confere e vira scrypt, limite 8/10.
*Pronto:* migration aplicada na produção (`schema_migrations` tem 028; log do Coolify sem erro); com o modo `fechado`,
nada muda no site (`/login` igual, `/quarto` com "volta em breve").

### Fatia 2 — `/login` para todos, `/sair`, `/api/eu` e cache (M) ✅
1. `server-app.js` linha 54: acrescentar `aceite|perfil|configuracoes|esqueci-senha|redefinir-senha` à regex
   (**antes** de criar as rotas com sessão). `/u/` **não** entra (pública, cacheável, `noindex` por `meta`).
2. `AuthMoldura.tsx`: extrair logo + cartão + rodapé de `routes/login.tsx` (sem mudar o visual).
3. `login.tsx` `action`: fluxo do item 3 da seção "Caminho do login"; sucesso → `last_login_at`, regrava bcrypt, cria
   sessão; `redirect` para `/aceite?redirect=...` se faltar aceite. Mensagens novas em `MENSAGENS`
   (`fora_da_lista`, `suspenso`, `fechado`). Textos da página com o modo lido no `loader` (o `/login` já é `no-store`):
   - `fechado`: o aviso atual ("As contas da comunidade voltam em breve...").
   - `lista`/`todos`: aviso info "Bem-vindo de volta! Entre com o mesmo e-mail (ou @usuário) e senha do site antigo.
     Entrava com o Google? Use **Criar ou recuperar senha**."; link "Criar ou recuperar senha" à direita, logo abaixo do
     campo de senha (`text-[0.85rem] font-semibold text-link`). Botão do Google segue desativado com "Em breve".
     Rodapé: "Ainda não tem conta? O cadastro de contas novas volta em breve."
4. `sair.ts`: apaga a sessão do banco + os dois cookies (admin continua igual).
5. `api.eu.ts` + `economia-topo.server.ts` (lê `wallets`; `app/lib/nivel.ts`) + `username`/`avatar`.
6. `UserMenu.tsx`: avatar da conta (40 px, `rounded-full`, sem foto: inicial em `bg-brand-soft text-brand`), nome e
   `@usuario` no alto do menu.
*Pronto:* local com modo `lista` e uma conta de teste liberada: entra com senha bcrypt; o 2º login confere scrypt; o topo
mostra AP Coins, Rubis, nível e sequência da `wallets`; `curl -I /` sem `Set-Cookie` e com o mesmo `Cache-Control` de antes;
`/api/eu` sem e-mail; 9 senhas erradas no mesmo identificador → "Muitas tentativas".

### Fatia 3 — Criar ou recuperar senha (M) ✅
1. `mail.server.ts`: `sendMail({ to, subject, text, html })`; `sendSiteMail` passa a usá-la.
2. `tokens.server.ts`, `emails.server.ts` (assunto "Crie sua senha do Anime Profile"; corpo curto com o link
   `https://animeprofile.com.br/redefinir-senha?t=<token>`, validade de 30 min, "Se não foi você, ignore"), `email_log`.
3. `esqueci-senha.tsx` (campo e-mail, isca, Turnstile se configurado, limites; resposta igual sempre) e
   `redefinir-senha.tsx` (token inválido/vencido/usado → aviso + "Pedir outro link"; senha 8+ caracteres com o
   `PasswordField`, repetir; ao salvar, encerra sessões, confirma e-mail, cria sessão e vai para `/aceite` ou `/`).
4. `ACCOUNT_PENDING`: tirar `esqueci-senha` e `redefinir-senha`.
*Pronto:* com o SMTP real, pedir o link para a conta de teste chega na caixa; o link funciona 1 vez; o 2º uso dá "link já
usado"; `email_log` tem a linha com e-mail mascarado; e-mail inexistente responde igual e não grava envio.

### Fatia 4 — Aceite e textos legais (P) ✅
1. `aceite.tsx` na `AuthMoldura`: título "O Anime Profile mudou de casa"; 3 itens com `CheckCircle2` 18 px `text-ok`:
   "Mesma conta e mesma senha", "O que você tinha em 15/11 está guardado (moedas, Rubis, figurinhas, molduras)",
   "Termos de Uso e Política de Privacidade novos" (links); botão primário "Aceitar e continuar"; link "Agora não" → `/sair`.
   Grava `users.terms_version = '2026-12'` e `terms_accepted_at`.
2. `legal-cookies.md` e `legal-privacidade.md`: `ap_session` (sessão, 60 dias, essencial) e `ap_logado` (marcador).
*Pronto:* 1º login cai no aceite; depois de aceitar não volta; recusar sai da conta.

### Fatia 5 — Painel: Sistemas e ações em Usuários (M) ✅
1. `routes/admin/sistemas.tsx` (rota `sistemas` antes do coringa; `pronto: true`): `Cabecalho` "Sistemas", desc "Chaves
   do site." Um `Cartao` escuro (o único da tela, `bg-night text-night-ink rounded-[14px] p-5`) "Login dos usuários" com 3
   botões segmentados (Fechado · Só a lista · Todos; ativo `bg-brand text-brand-ink`), abaixo "Liberados: N de 171 ·
   Sessões ativas agora: M". Trocar para "Todos" abre `Confirmar` ("Todas as 171 contas poderão entrar."). Cartão branco
   "Sessões": "Encerrar todas as sessões" (`Botao` perigo + `Confirmar`). Tudo em `admin_log`.
2. Ficha `/admin/users/:id` (`routes/admin/usuario.tsx`): cartão "Acesso" no alto da coluna esquerda com: selo "Liberado
   em dd/mm" (ok) ou "Fora da lista" (neutro) + "Liberar"/"Tirar da lista"; "Enviar link de criar senha" (usa a fatia 3;
   retorno "Enviado para jo***@gmail.com"); "Encerrar sessões (N)"; "Suspender" (dias 1/7/30/sem prazo + motivo em
   `TextArea`) / "Reativar". Lista `/admin/users`: filtro novo "Liberados" e selo "Liberado".
3. Ações com `requireAdmin` + `zod` (`intent`), `admin_log` (`liberar`, `tirar_lista`, `suspender`, `reativar`,
   `encerrar_sessoes`, `link_senha`).
*Pronto:* liberar a conta de teste, entrar com ela no modo `lista`, voltar para `fechado` e ver o topo de logado sumir no
próximo carregamento; encerrar sessões derruba o outro navegador.

**→ Marco do dia [D]:** com as fatias 1 a 5 no ar, o dono escolhe a própria conta importada em Usuários → "Liberar" →
"Enviar link de criar senha" (ou entra com a senha antiga) e põe Sistemas em **"Só a lista"**. Daqui em diante ele testa
enquanto o resto é construído.

### Fatia 6 — Quarto, avatar, blog e menus de quem entrou (P) ✅
1. `nav.ts`: tirar `soon` do "Quarto Otaku"; `USER_MENU` grupo 1: Meu perfil, **Meu avatar** (`/quarto/avatar`, ícone
   `Shirt`), Editar perfil, **Meu blog** (`/blog/dashboard`, ícone `PenSquare`), App e notificações, Loja, Premium.
   "Privacidade e dados" → `/configuracoes?aba=privacidade`. `tests/nav.test.ts` atualizado.
2. `BOTTOM_NAV`: com logado, "Quiz" dá lugar a "Perfil" **só no navegador** (o comentário do arquivo já prevê; trocar
   por CSS `logado:` como os itens `auth`, sem mudar o HTML).
3. Conferir `/quarto` e `/quarto/avatar` com a conta de teste (primeira visita com os quartos-modelo "Pronto").
*Pronto:* logado, o menu leva ao quarto e ao avatar reais; visitante não vê nada novo.

### Fatia 7 — Perfil público e Editar perfil (M) ✅
1. `perfil.ts`: `/perfil` → `/u/<username>` (sem @ → `/configuracoes`); sem sessão → `/login?redirect=/perfil`.
2. `perfil-publico.tsx` (`/u/:username`, tirar de `ACCOUNT_PENDING`): sem sessão no `loader`, `meta` com `noindex` e Open
   Graph; desenho já decidido na Parte B (capa 140/200/240 px `rounded-[18px]`, sem capa `bg-night` com brilho radial da
   marca; avatar 88/112 px com `ring-4 ring-paper`, sem foto o rosto do boneco `avatars.face_url`, senão a inicial; nome
   `text-[1.75rem] sm:text-[2rem] font-extrabold`; `@usuario` · "Membro desde mar/2025"; selos Nível N e Premium).
   Grade `lg:grid-cols-[1fr_320px] gap-6`: esquerda "Sobre" (bio) e "Coleção" (figurinhas: total e 3 álbuns com barra
   `h-1.5 rounded-full bg-sunken` preenchida `bg-brand`, álbuns completos); direita "Blog" (3 últimos posts) e
   "Seguidores · Seguindo" (números). Botão "Editar perfil" aparece só no navegador do dono (compara `username` do `/api/eu`).
   Conta suspensa ou inexistente → 404 com o layout padrão.
3. `configuracoes.tsx` (tirar de `ACCOUNT_PENDING`; `exigirUsuario`): `Abas` "Perfil · Conta · Privacidade" na URL
   (`?aba=`), coluna única `max-w-[720px]`, cartões `rounded-[14px] border border-line bg-surface p-5`:
   - **Perfil:** foto (prévia 96 px redonda + "Trocar foto"/"Remover"), capa (prévia 16:5 `rounded-[12px]` + "Trocar
     capa"), Nome (até 40), @ (regra de `app/lib/username.ts`; 1 troca a cada 30 dias por `username_changed_at`; aviso
     "Seu endereço muda para /u/novo"), Bio (até 300, contador). "Salvar" primário; "Salvo" com `Check` em `text-ok` por 3 s.
     Envio por `configuracoes-foto.ts` → `saveOwnMedia("perfil", ...)` (até 5 MB; avatar 512×512, capa até 1600 px).
     Grava `profiles.edited_at` (a importação não sobrescreve).
   - **Conta:** e-mail (só leitura), "Trocar senha" (atual + nova + repetir; quem não tem senha vê "Criar senha" que manda o
     link), "Sair de todos os aparelhos (N)".
   - **Privacidade:** "Baixar meus dados" (`configuracoes-dados.ts`: JSON com conta sem hash, perfil, carteira, figurinhas,
     cosméticos, posts do blog) e "Pedir exclusão da conta" (`mailto:contato@animeprofile.com.br` com assunto "Excluir
     minha conta - @usuario"), com o texto "Respondemos em até 15 dias, como manda a LGPD".
   - Estados: erro de validação no campo (`Notice tone="erro"` acima do botão); enviando (`busy`); erro do servidor genérico.
*Pronto:* em 375 e 1440 px: perfil com e sem capa; trocar foto aparece no topo após recarregar; @ repetido recusa com
mensagem; "Baixar meus dados" baixa um JSON sem `password_hash`.

### Fatia 8 — Páginas "em breve" de recurso (P) ✅
1. `routes.ts`: dividir `ACCOUNT_PENDING` em `ACCOUNT_PENDING` (só `cadastro`, `convite/:code`, `w/:code`) e
   `FEATURE_SOON` (check-in, notificacoes, salvos, missoes, conquistas, ranking, loja, premium, rubi, pagamentos, convidar,
   indicacoes, feed, feed/post/:id, mensagens, explorar, animes/favoritos, animes/seguindo), ambos para
   `contas-em-breve.tsx` com `id` distinto; o `loader` sabe qual é pelo `id`/caminho.
2. `ContasEmBreveConteudo.tsx`: variante "recurso": título "<Item> volta em breve", texto "Estamos refazendo esta parte.
   O que você tinha em 15/11 está guardado e aparece aqui quando ela voltar." e dois botões: "Ir para Figurinhas" e "Meu
   quarto". Sem mencionar login. Mantém 200 + `noindex` e cache público (não lê sessão).
3. Sino (`HEADER_ACOES` "notificacoes"): painel pequeno "Nada novo por aqui" com `Bell` 20 px `text-ink-soft`.
4. `tests/nav.test.ts`: itens `soon` precisam estar em `ACCOUNT_PENDING` **ou** `FEATURE_SOON`.
*Pronto:* logado, Loja/Premium/Check-in mostram o texto novo; nenhum fala "contas voltam em breve".

### Fatia 9 — Figurinhas com a coleção real (M) ✅
1. `api.eu-colecao.ts` (`/api/eu/colecao?album=<slug>` ou sem `album` = resumo por álbum), `no-store`, só com sessão:
   `{ album: { tem: { [sticker_id]: count }, total, possui } }` de `user_stickers` + `sticker_catalog`.
2. `figurinhas.tsx` e `figurinha-album.tsx`: só no navegador, com `ap_logado`, buscam a coleção. Figurinha que a pessoa tem:
   sem silhueta (o `hidden` de `components/stickers.tsx` passa a ser `!MOSTRAR_ABERTAS && !tem`), selo de repetidas
   "×3" (`rounded-full bg-night text-night-ink text-[0.7rem] font-bold px-1.5`) no canto superior direito; que não tem:
   silhueta como hoje. No topo do álbum, barra de progresso "12 de 40" (`h-2 rounded-full bg-sunken`, preenchimento
   `bg-brand`, número `tabular-nums`) e filtro "Todas · Tenho · Faltam" (pílulas como as de `/admin/users`). Na lista de
   álbuns, cada cartão ganha "12/40" e a barra fina. Carregando: barra cinza pulsando (`animate-pulse`, respeita
   `motion-reduce`); erro: some sem aviso (a página continua o catálogo).
3. Visitante: nada muda (HTML igual; `MOSTRAR_ABERTAS` segue `false`).
*Pronto:* com a conta de teste, um álbum mostra exatamente as figurinhas da ficha `/admin/users/:id` (cartão Coleção).

### Fatia 10 — Painel só leitura: Segurança, E-mails, Denúncias (P cada) ➕
1. `seguranca.tsx`: 3 `Numero` (falhas 24 h, IPs bloqueados agora, sessões ativas) e `Tabela` das últimas 100 tentativas
   (hora, motivo em `Selo`, IP e identificador como hash de 6 caracteres); aba "Domínios bloqueados" (só leitura).
2. `emails.tsx`: `Tabela` de `email_log` (hora, tipo, para, status, erro) com filtro de status; botão "Enviar teste para
   mim" (vai ao `ADMIN_EMAIL`).
3. `denuncias.tsx`: lista única de `reports` abertas (tipo, motivo, nota, quando, quem denunciou), "Resolver" e
   "Descartar" pelas funções que já existem; vazio `Vazio icone={CheckCircle2}` "Nenhuma denúncia aberta".
4. `pronto: true` nos três em `admin-nav.ts`.
*Pronto:* as três abrem em 375 px sem rolagem lateral; trocar uma senha errada aparece em Segurança; o link de senha
aparece em E-mails.

### Fatia 11 — Aviso por e-mail e "Todos" (M) ⏭ amanhã, depende do dono
1. Tarefa `aviso-contas` em `app/server/cron/jobs.server.ts` (a cada 10 min, 20 por vez, `email_log` evita repetir),
   só quando `contas.abertura = todos`. Texto aprovado pelo dono [D] (rascunho: "O Anime Profile voltou: sua conta,
   suas moedas, suas figurinhas e o quarto otaku novo estão esperando. Entre com a mesma senha ou crie uma em 1 minuto.").
2. Textos de abertura: `AvisoContas.tsx`, `Header.tsx`, `home.tsx`, `site-novo.md`.
3. Premium: somar os dias sem contas (17/11 até o dia de "Todos") em `wallets.premium_until` dos 4 Premium ativos (pergunta 6).
4. Acompanhamento de 48 h: Segurança, E-mails, log do Coolify.

### Depois (próximos dias, em ordem)
1. Etapa 2: Custos (P/M) → check-in `/check-in` com a regra do antigo (`check_ins`, `wallets.streak_days`) → Figurinhas
   admin (sorteio) → abrir pacotes. Plano próprio antes (planejador).
2. Salvos (lista de `post_bookmarks`, P) e notificações reais.
3. Agendamentos, Mídias, Categorias e tags (painel).
4. Etapa 3: Níveis, Molduras, Emblemas, loja, missões, Rubis (Mercado Pago), Receita, Bug reports.
5. Cadastro novo + Turnstile obrigatório + Segurança completa; Google OAuth (B7).
6. Quarto: entrega 6 (visitas, vitrine), `VISITAS_ABERTAS = true`.

## Direção visual (telas novas)

- **Clima:** o mesmo do site e do painel de hoje (claro "Top 10", Sora, vermelho da marca só na ação principal e no
  ativo, um único bloco escuro por tela no painel). Nada de degradê novo além do brilho radial já usado no `/login`.
  Evitar telas de conta "genéricas": as de conta usam **sempre** a `AuthMoldura` (logo 72 px com sombra vermelha,
  cartão `rounded-3xl`, fundo `bg-paper` com o radial da marca), e as de dentro do site o layout padrão com lateral.
- **Hierarquia:** login → o aviso de "bem-vindo de volta" e os campos; perfil → capa, avatar e nome, depois coleção;
  configurações → o formulário da aba ativa; figurinhas → o progresso do álbum, depois a grade.
- **Tokens:** os do `app/app.css`/`design.md` (`paper`, `surface`, `sunken`, `line`, `ink`, `ink-soft`, `brand`,
  `brand-soft`, `night`, `ok`, `warn`, `info`), claro e escuro já resolvidos por eles. Raios: cartões 14 px, campos 10 px,
  botões pílula; foco global (contorno 2 px azul). Transições 150 ms com `motion-reduce`.
- **Reuso:** `app/components/form.tsx` (`TextField`, `PasswordField`, `Notice`, `Honeypot`, `SubmitButton`),
  `app/components/admin/ui.tsx` (`Cabecalho`, `Cartao`, `Selo`, `Numero`, `Vazio`, `Botao`, `Aviso`, `Confirmar`, `Abas`,
  `Tabela`), `app/components/stickers.tsx`, `saveOwnMedia`.
- **Critério de pronto visual:** em 375 px e 1440 px, claro e escuro: login aberto com o link "Criar ou recuperar
  senha" visível sem rolar; perfil com e sem capa sem quebrar o nome; configurações sem rolagem lateral e com campos de
  16 px no celular; álbum com progresso e silhuetas certas; Sistemas com um só bloco escuro.

## Riscos e cuidados

- **Cache:** nenhuma página pública chama `getViewer`/`obterUsuarioLogado`. Rotas de conta entram na regex do
  `server-app.js` **antes** de ganhar `loader` com sessão (fatia 2.1). `/u/:username` e as páginas "em breve" seguem públicas.
- **Admin x conta do dono:** o e-mail do `ADMIN_EMAIL` pode ser o mesmo da conta importada do dono. O login tenta o admin
  só com a senha das variáveis; senão, cai na conta. Testar os dois.
- **Papéis importados:** ficam sem efeito nesta fase (decisão acima). Não usar `user_roles` em `getViewer` até o dono confirmar.
- **E-mail:** Zoho tem limite diário de envio (conferir no painel do Zoho antes do aviso aos 171; lotes de 20/10 min dão
  120/h). Falha de SMTP nunca derruba a página; vira `email_log` "falhou".
- **bcrypt:** só `$2a$/$2b$/$2y$`; custo do Supabase (10) leva ~80 ms em JS puro, aceitável. Nunca logar senha nem hash.
- **Importação:** perfis editados ganham `edited_at`, então uma reimportação não sobrescreve.
- **Rollback:** modo `fechado` é instantâneo (cache de 30 s); a migration 028 não precisa ser desfeita.
- **React Router:** loaders que leem o endereço usam `routePath(request)`; `npm run build` antes de cada push; a rota
  `sistemas`, `seguranca`, `emails`, `denuncias` vêm **antes** do `route("*")` do painel.
- **Migration:** roda sozinha no deploy; o Claude confere `schema_migrations` e o log do Coolify (permissão do dono).
- **Repositório público:** nada de segredo, e-mail real ou hash em testes, docs ou commits.
- **Uso da IA:** se o limite apertar, parar depois do marco (fatias 1 a 5) e deixar 6 a 10 anotadas em "Onde parei".

## Como verificar

- `npm run typecheck`, `npm test` (a partir de `C:\`), `npm run build` em cada fatia.
- Local, banco de teste: modo `fechado` → nada muda; `lista` com uma conta liberada → entra; sem liberar → mensagem da
  lista; `todos` → qualquer ativa entra; suspensa → mensagem; 9 erros → bloqueio.
- Produção: `curl -sI https://animeprofile.com.br/` sem `Set-Cookie`; `curl -sI .../configuracoes` com `no-store`;
  `/api/eu` sem e-mail; `schema_migrations` com 028; `/admin/sistemas` mostra o modo; o dono entra com a própria conta.
- Navegador (375 e 1440 px, claro e escuro): login, aceite, perfil, configurações, um álbum, `/quarto`, `/quarto/avatar`,
  `/blog/dashboard`, Loja (em breve de recurso).

## Perguntas ao dono (nenhuma bloqueia; sem resposta, vale a recomendada)

1. **Papéis importados (2 admins, 3 moderadores, 2 autores):** dão acesso ao painel? **Recomendado: não nesta fase**;
   painel só pelo login das variáveis; papéis por Usuários depois de você conferir quem são.
2. **Quem entra primeiro:** **recomendado:** hoje só a sua conta; amanhã 5 a 10 contas mais ativas (último acesso no
   antigo); depois "Todos" com o aviso por e-mail.
3. **Notificações antigas (2.817 não lidas, de recursos que saíram):** **recomendado: não mostrar**; o sino começa vazio
   e elas ficam guardadas.
4. **Turnstile:** **recomendado: criar as chaves grátis na Cloudflare** e pôr `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET` no
   Coolify; sem elas, o "criar senha" usa limites e a isca.
5. **Itens do menu ainda "em breve" (Check-in, Mensagens, Loja, Premium, Pagamentos, Indicações, Feed, Missões,
   Ranking):** **recomendado: manter no menu** com a página "volta em breve" de recurso (sem selo, como decidido em
   19/11). Alternativa: esconder até existirem.
6. **Premium e a lacuna:** **recomendado:** no dia de "Todos", somar aos 4 Premium ativos os dias de 17/11 até a
   abertura, registrado no extrato.
