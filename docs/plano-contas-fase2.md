# Plano: contas fase 2 (contas de todos, importação do dump e telas do painel)

Plano temporário, escrito em 2026-11-29 pelo planejador. Detalha a "Fase 2" que o [plano-contas-login.md](plano-contas-login.md)
deixou resumida, e a **fase B** (mais o começo da C) da [plano-virada-parcial.md](plano-virada-parcial.md), Parte 4.
O Google (fase 3) continua com o resumo daquele plano e entra como a última entrega daqui.

## Objetivo

Fazer os 171 usuários do site antigo **voltarem a entrar com a mesma conta e a mesma senha** e verem o próprio perfil,
importando os dados do dump de 15/11 por uma tela do painel (`/admin/importacao`), com ensaio sem gravar, conflitos e
log, e dar ao admin a tela **Usuários** (lista, busca, ficha, papéis, suspender/desativar) para dar suporte a eles.

## Contexto

- **Hoje (fase 1, feita em 2026-11-19):** só o admin entra, pelas variáveis `ADMIN_EMAIL`, `ADMIN_USERNAME`,
  `ADMIN_PASSWORD_HASH` e `SESSION_SECRET` (`app/server/admin/auth.server.ts`, cookie assinado `__ap_admin`). Quem está
  logado é lido por `getViewer(request)` (`app/server/auth/viewer.server.ts`), que hoje só conhece o admin. O navegador
  sabe que alguém está logado pelo marcador `ap_logado` (valor = papéis unidos por ".", ou `1`) e pergunta a
  `GET /api/eu` (`no-store`). O HTML público é igual para todos (`server-app.js`: `s-maxage=60`; hoje não há CDN na VPS,
  mas o cache em memória do app e uma futura Cloudflare dependem disso).
- **Menus de logado prontos** (plano-menus-logado): itens só de logado aparecem por CSS (`logado:`); os destinos sem
  tela caem em `routes/contas-em-breve.tsx` (lista `ACCOUNT_PENDING` em `app/routes.ts`).
- **Painel:** barra com 27 itens em `app/lib/admin-nav.ts` (campo `pronto`); kit visual em `app/components/admin/ui.tsx`
  (`Cabecalho`, `Cartao`, `Selo`, `Numero`, `Vazio`, `Botao`, `Aviso`, `Confirmar`, `Abas`). Telas de referência:
  `app/routes/admin/posts.tsx` (lista com abas e filtros), `app/routes/admin/ai-news.tsx` (abas por `?aba=`),
  `app/routes/admin/metricas.tsx`.
- **Dump:** `C:\Users\evsli\animeprofile-backup\animeprofile_261115.backup` (PostgreSQL `pg_dump -Fc` com zstd, 377
  tabelas com dados; validado em 15/11: 171 usuários, 64 com hash bcrypt, 114 identidades do Google, 2.235
  `user_stickers`). O dump final foi dispensado (decisão de 2026-11-26). Os arquivos do storage (fotos de perfil no
  bucket `profile-media`, 175 arquivos, 36 MB) estão em
  `C:\Users\evsli\animeprofile-backup\2026-11-15-dump1\storage\arquivos\profile-media\` (conferir o caminho no passo 1.1).
- **E-mail:** Zoho Mail (`SMTP_HOST=smtppro.zoho.com`, porta 465, `SMTP_USER=admin@animeprofile.com.br`,
  `MAIL_FROM="Anime Profile <contato@animeprofile.com.br>"`), login SMTP testado. `app/server/mail.server.ts` só sabe
  mandar para a caixa do site.
- **Por que agora:** há usuários esperando para voltar. Eles precisam, primeiro, **entrar com a conta antiga e ver o
  perfil**; economia, figurinhas e o resto vêm nas fases D, E e F (a tela de importação já nasce com essas etapas).
- **Números:** 171 usuários; 64 com senha; 114 com Google; logo **cerca de 107 só entravam pelo Google** e não têm senha.
  Sem o Google OAuth, eles entram criando uma senha pelo e-mail (entrega 5). O ensaio da entrega 2 dá os números exatos.

## Decisões de arquitetura

| Ponto | Decisão | Por quê |
|---|---|---|
| Como o dump chega ao app | O Claude copia o `.backup` para a VPS, restaura num PostgreSQL 17 descartável (container Docker) e exporta um **pacote** de arquivos JSON Lines, um por tabela. O app lê só o pacote (pasta montada **só leitura**). O container do PostgreSQL é apagado em seguida | O app não ganha dependência de PostgreSQL; o pacote é simples de conferir e de apagar (LGPD) |
| Ensaio | A **mesma rotina** da importação, dentro de uma transação que é **desfeita** no fim (`ROLLBACK`). Progresso e log vão por outra conexão (do pool), para sobreviverem ao `ROLLBACK`. No ensaio, nenhum arquivo é gravado (as fotos só são conferidas) | O ensaio mostra exatamente o que a importação faria, sem código paralelo que possa divergir |
| Repetir a importação | Idempotente: tudo por `id` do Supabase (`INSERT ... ON DUPLICATE KEY UPDATE`). Linha que o usuário ou o admin já editou no site novo (`edited_at` preenchido, ou `last_login_at` para a senha) **não é sobrescrita** | Dá para corrigir um erro e rodar de novo sem estragar o que já mudou |
| IDs | Os `uuid` do Supabase são mantidos (`CHAR(36) CHARACTER SET ascii`); contas novas usam UUID v7 (`uuid()` de `db.server.ts`) | Regra do [banco-de-dados.md](banco-de-dados.md); comentários, blog e figurinhas já apontam para esses IDs |
| Senha | Aceita bcrypt do Supabase (`$2a$`, `$2b$`, `$2y$`) com `bcryptjs` (sem dependência nativa) e o `scrypt:` atual (`app/server/admin/hash.ts`). No primeiro login certo com bcrypt, a senha é regravada em `scrypt` | Ninguém troca de senha (decisão do inventário) |
| Sessão | Tabela `sessions` com o **hash SHA-256** do token; cookie `ap_session` (`HttpOnly`, `Secure` em produção, `SameSite=Lax`, `Path=/`, 60 dias, renovado quando faltar menos de 30 dias, no máximo 1 gravação por dia). Marcador `ap_logado` com o mesmo prazo | Regra de [arquitetura.md](arquitetura.md); dá para encerrar sessões (sair de todos, suspensão, troca de senha) |
| Cache | **Nenhuma página pública chama `getViewer`.** Só `/api/eu`, `/admin/*` e as páginas de conta (lista no passo 4.7, todas `no-store`). `/u/:username` é pública e igual para todos (o botão "Editar perfil" aparece no navegador comparando o `id` do `/api/eu`) | Mantém o HTML público em cache sem vazar sessão |
| Admin das variáveis | Continua como **acesso de emergência por 30 dias** depois da abertura. O login tenta primeiro a conta do banco; só se ela não bater e o identificador for o `ADMIN_EMAIL`/`ADMIN_USERNAME`, tenta as variáveis. O dono passa a entrar com a **própria conta importada** (papel `admin` vindo do `user_roles` do dump) | Uma conta real para o dono (perfil, avatar), sem perder a porta de emergência |
| Login aberto ou fechado | Interruptor `contas.login_aberto` em `system_config` (padrão **fechado**). Fechado: só quem tem papel de equipe (`admin`, `moderator`, `author`) entra; os outros recebem "As contas da comunidade voltam em breve". O interruptor fica na tela de importação | Dá para importar, conferir e testar com contas reais antes de abrir, e abrir com um clique |
| Limite de tentativas | Sai da memória e vai para a tabela `login_attempts`: 10 erros por IP e 8 por identificador (e-mail ou usuário) em 15 min. **Sem limite global** (o de 30 da fase 1 bloquearia todo mundo na abertura) | 171 pessoas tentando a senha antiga ao mesmo tempo é o cenário esperado |
| Contador de visitas | Ignora também quem tem `ap_logado` com papel de equipe (`admin`, `moderator`, `author`), além do `__ap_admin` | A equipe continua fora das visitas depois que o dono entra pela conta do banco |
| Migrations | **016 contas, 017 perfis, 018 importação.** A tela "Artigos com IA" (que o [plano-telas-painel.md](plano-telas-painel.md) chamou de 016) passa a usar o próximo número livre quando for feita | As contas são a prioridade agora; o `db/migrate.mjs` aplica em ordem e aceita qualquer número ainda não aplicado |

## Arquivos afetados

**Novos**
- `scripts/import/gerar-pacote.sh` (roda na VPS: restaura o dump num PostgreSQL descartável e gera o pacote),
  `scripts/import/tabelas.txt` (lista de tabelas do pacote), `scripts/import/README.md` (como usar).
- `db/migrations/016_contas.sql`, `017_perfis.sql`, `018_importacao.sql`.
- `app/server/auth/password.server.ts` (bcrypt + scrypt), `session.server.ts` (sessões no banco), `limits.server.ts`
  (tentativas), `login.server.ts` (login de todos), `tokens.server.ts` (links de e-mail), `contas.server.ts` (criar,
  suspender, desativar, excluir, papéis; grava `admin_log`).
- `app/server/importacao/pacote.server.ts` (lê o pacote), `runner.server.ts` (execução, trava, progresso, log),
  `etapas/index.ts` (registro das etapas), `etapas/contas.server.ts`, `etapas/perfis.server.ts`, `conflitos.server.ts`,
  `mascara.ts` (mascarar e-mail).
- `app/server/admin/usuarios.server.ts` (consultas da tela Usuários).
- `app/server/perfil/perfil.server.ts` (perfil público e edição).
- `app/server/mail/modelos.ts` (textos dos e-mails; o `sendUserMail()` entra no `app/server/mail.server.ts` existente).
- Rotas do painel: `app/routes/admin/importacao.tsx`, `importacao-estado.ts` (JSON para o andamento),
  `usuarios.tsx`, `usuario.tsx`.
- Rotas do site: `app/routes/esqueci-senha.tsx`, `redefinir-senha.tsx`, `confirmar-email.tsx`, `aceite.tsx`,
  `perfil.ts` (só redireciona), `u.tsx` (perfil público), `configuracoes.tsx`, `perfil-imagem.ts` (envio de foto/capa).
- `app/components/auth/AuthMoldura.tsx` (moldura do `/login` extraída para reaproveitar), `app/components/perfil/*`.
- `app/lib/termos.ts` (`TERMOS_VERSAO`), `app/lib/username.ts` (regras e lista de reservados, roda nos dois lados).
- Testes: `tests/contas-senha.test.ts`, `tests/contas-sessao.test.ts`, `tests/contas-login.test.ts`,
  `tests/importacao.test.ts` (com `tests/fixtures/pacote-mini/`, **só dados inventados**), `tests/contas-cache.test.ts`.

**Alterados**
- `app/server/auth/viewer.server.ts` (`getViewer` lê a sessão do banco; fallback para o admin das variáveis).
- `app/server/admin/auth.server.ts` (limites saem daqui; `login` vira só o caminho de emergência).
- `app/routes/login.tsx`, `app/routes/sair.ts`, `app/routes/api.eu.ts`, `app/routes.ts` (rotas novas, tirar itens de
  `ACCOUNT_PENDING`), `app/routes/contas-em-breve.tsx`.
- `server-app.js` (rotas de conta em `no-store` + `noindex`).
- `app/lib/admin-nav.ts` (item "Importação"; `pronto` em Usuários), `app/components/admin/ui.tsx` (`Interruptor`,
  `Tabela`, `Progresso`).
- `app/components/layout/UserMenu.tsx` (avatar real, "Meu perfil", "Configurações").
- `app/visitas/config.ts` e `app/visitas/server/coleta.server.ts` (ignorar equipe pelo marcador).
- `app/server/cron/jobs.server.ts` (limpeza de sessões, links e tentativas vencidos; tarefa `avisar-contas`).
- `app/server/content/media-import.server.ts` (`saveOwnMedia` aceita a pasta `perfil`).
- Textos da abertura: `app/components/layout/AvisoContas.tsx`, `app/components/layout/Header.tsx`, `app/routes/home.tsx`,
  `app/lib/nav.ts`, `app/components/AnimeTabs.tsx`, `app/content/paginas/site-novo.md`,
  `app/content/paginas/legal-privacidade.md` e `legal-cookies.md` (cookies `ap_session` e `ap_logado`).
- `package.json` (`bcryptjs`).
- Docs: `docs/README.md`, `docs/decisoes.md`, `docs/banco-de-dados.md` (tabelas 016–018), `docs/arquitetura.md`
  ("Contas e login"), `docs/plano-contas-login.md` (aponta para este plano).

**Fora do repositório (nunca no git):** `/srv/sites/animeprofile/importacao/` na VPS (dump, pacote, fotos).

## Entregas (em ordem; cada uma vai para o ar sozinha)

| # | Entrega | Tamanho | O usuário vê? |
|---|---|---|---|
| 1 | Banco (016–018), pacote na VPS e tela **Importação** só de leitura ("o que existe no dump") | M | Não |
| 2 | Etapas **contas** e **perfis** na tela Importação: ensaio, conflitos, log e importar (com as fotos) | G | Não |
| 3 | Tela **Usuários**: lista, busca, filtros, ficha, papéis, advertir/suspender/desativar, histórico | M | Não |
| 4 | **Login de todos** (sessão no banco, bcrypt → scrypt, limites, suspensão, aceite dos Termos), ainda com o interruptor fechado | M | Só a equipe |
| 5 | **E-mails:** criar ou recuperar senha, redefinir, confirmar e-mail, registro de envios | M | Só a equipe |
| 6 | **Perfil:** `/perfil`, `/u/:username` e `/configuracoes` (perfil, senha, sessões, excluir conta) | M | Só a equipe |
| 7 | **Abertura:** interruptor aberto, textos do site, aviso por e-mail em lotes, acompanhamento | P | **Sim** |
| 8 | Cadastro de contas novas + tela **Segurança** + Turnstile | M | Sim |
| 9 | Entrar com o Google (fase 3 do [plano-contas-login.md](plano-contas-login.md)) | M | Sim |
| — | Etapas **economia**, **figurinhas e missões** e **resto** da importação: entram nas fases D, E e F (a tela já mostra as etapas, bloqueadas) | — | — |

As entregas 4, 5 e 6 podem ir ao ar antes da 7 porque o interruptor está fechado: o dono testa com a própria conta
importada e, se quiser, com uma conta de teste.

---

## Passos

Marcação: **[C]** Claude, **[D]** dono. Tamanho P/M/G. Cada passo termina com `npm run typecheck` e, quando houver
teste, `npm test`. Antes de cada push: `npm run build`. Commit e push ao fim de cada passo (ou grupo pequeno de passos).

### Entrega 1 — Banco, pacote e tela Importação (leitura)

1.1 **[C] P — Pasta na VPS e cópia do dump.**
   - SSH (`~/.ssh/criasite_vps`): `mkdir -p /srv/sites/animeprofile/importacao/{origem,pacote/tabelas,pacote/arquivos}`.
   - Descobrir o usuário do container do app: `docker exec $(docker ps -qf name=5yepytlhxqhfz9wsi4beomjb) id -u`
     (provável `1000`). `chown -R <uid>:<uid> /srv/sites/animeprofile/importacao && chmod -R 700 /srv/sites/animeprofile/importacao`.
   - Do PC: `scp -i ~/.ssh/criasite_vps "C:\Users\evsli\animeprofile-backup\animeprofile_261115.backup" root@189.24.17.85:/srv/sites/animeprofile/importacao/origem/`
     e `scp -r` da pasta `profile-media` do storage para `.../pacote/arquivos/profile-media/`. Conferir antes, no PC, que a
     pasta existe e tem ~175 arquivos (se o caminho for outro, procurar `profile-media` dentro de `C:\Users\evsli\animeprofile-backup\`).
   - Conferir `sha256sum` do `.backup` na VPS igual ao do PC (`Get-FileHash`).
   *Verificar:* `ls -la` mostra os arquivos com dono `<uid>` e modo `700`/`600`.

1.2 **[C] M — `scripts/import/gerar-pacote.sh` e `tabelas.txt`.** Bash, recebe `<arquivo .backup> <pasta do pacote>`:
   1. `docker run -d --name ap-pg-import --rm -e POSTGRES_PASSWORD=$(openssl rand -hex 16) -v <pasta importacao>:/work postgres:17-alpine`; esperar `pg_isready`.
   2. `createdb imp` e `pg_restore --no-owner --no-acl --schema=public --schema=auth -d imp /work/origem/<arquivo>`
      (erros de extensão/papel do Supabase são esperados: gravar a saída em `/work/pacote/restore.log` e seguir).
   3. Conferir: `select count(*) from auth.users` tem de dar 171; senão parar com "RESTAURAÇÃO INCOMPLETA".
   4. Para cada linha de `tabelas.txt` (`schema.tabela`), se existir: `psql -At -c "SELECT row_to_json(t)::text FROM <schema.tabela> t" -o /work/pacote/tabelas/<schema.tabela>.jsonl`
      (`-At` grava o JSON cru, uma linha por registro; **não usar `\copy`**, que dobra as barras invertidas).
      Exceções com colunas escolhidas (minimização, LGPD):
      - `auth.users`: `id, email, encrypted_password, email_confirmed_at, created_at, last_sign_in_at, banned_until, deleted_at, is_anonymous, raw_user_meta_data->>'full_name' AS meta_nome, raw_user_meta_data->>'avatar_url' AS meta_avatar`
        (sem `phone`, sem o resto dos metadados);
      - `auth.identities`: `id, user_id, provider, provider_id, email, created_at, last_sign_in_at` (sem `identity_data`);
      - `public.user_consents`: sem `ip` e sem `user_agent`.
   5. Gravar `/work/pacote/manifest.json` com `printf`: `{"versao":1,"dump":"<nome>","dump_sha256":"<sha>","dump_data":"2026-11-15","gerado_em":"<ISO UTC>"}`.
   6. `docker rm -f ap-pg-import` (o banco restaurado some junto) e `rm /work/origem/<arquivo>` **só** com a opção `--apagar-dump`.
   - `tabelas.txt` = as tabelas que "vêm" no [inventario.md](inventario.md) §1 a §8 (mesma lista do passo 0.4 da
     virada parcial), mais `auth.users` e `auth.identities`. Comentários com `#` dizem a etapa de cada uma.
   - O script imprime só contagens (nunca e-mails nem hashes).
   *Verificar:* rodar na VPS; `wc -l pacote/tabelas/auth.users.jsonl` = 171; `head -c 300` de `public.profiles.jsonl`
   mostra JSON válido (olhar só os nomes das colunas, sem copiar valores para o chat).

1.3 **[C] P — Colunas reais.** Ler os nomes das colunas de `public.profiles`, `public.user_roles`, `public.user_sanctions`,
   `public.user_follows`, `public.user_blocks`, `public.user_consents`, `public.suppressed_emails` a partir da primeira
   linha de cada `.jsonl` (`head -1 | jq 'keys'` dentro de um container `alpine` com `jq`, ou `node -e` no container do
   app). Anotar a lista **só de nomes** numa seção "Colunas do dump" no fim deste plano. É dela que saem as migrations 016
   e 017 (uma migration aplicada não pode ser corrigida; por isso este passo vem antes).

1.4 **[C] M — Migration `016_contas.sql`.** (MariaDB 11.8 e MySQL 8; JSON gravado como texto; `utf8mb4_unicode_ci`.)
   ```sql
   -- 016: contas de todos (docs/plano-contas-fase2.md). IDs do Supabase mantidos.
   CREATE TABLE users (
     id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
     email VARCHAR(255) NOT NULL,                 -- sempre minúsculo e sem espaços
     email_confirmed_at DATETIME(3) NULL,
     password_hash VARCHAR(255) NULL,             -- bcrypt do Supabase ($2a$/$2b$/$2y$) ou scrypt:...; NULL = só Google
     status VARCHAR(12) NOT NULL DEFAULT 'ativo',
     status_reason VARCHAR(500) NULL,
     suspended_until DATETIME(3) NULL,
     terms_version VARCHAR(20) NULL,
     terms_accepted_at DATETIME(3) NULL,
     origin VARCHAR(10) NOT NULL DEFAULT 'novo',
     imported_at DATETIME(3) NULL,
     old_last_sign_in_at DATETIME(3) NULL,        -- último login no site antigo
     last_login_at DATETIME(3) NULL,              -- último login no site novo
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     edited_at DATETIME(3) NULL,                  -- mudado no site novo: a importação não sobrescreve
     UNIQUE KEY users_email (email),
     KEY users_status (status),
     CONSTRAINT users_status_chk CHECK (status IN ('ativo','suspenso','desativado','excluido')),
     CONSTRAINT users_origin_chk CHECK (origin IN ('supabase','novo'))
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE user_identities (
     id CHAR(36) CHARACTER SET ascii NOT NULL PRIMARY KEY,
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     provider VARCHAR(20) NOT NULL,               -- 'google' (as de 'email' do Supabase não vêm)
     provider_id VARCHAR(255) NOT NULL,           -- 'sub' do Google
     email VARCHAR(255) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     last_sign_in_at DATETIME(3) NULL,
     UNIQUE KEY user_identities_provider (provider, provider_id),
     KEY user_identities_user (user_id),
     CONSTRAINT user_identities_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE user_roles (
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     role VARCHAR(12) NOT NULL,
     granted_by CHAR(36) CHARACTER SET ascii NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     PRIMARY KEY (user_id, role),
     CONSTRAINT user_roles_role_chk CHECK (role IN ('admin','moderator','author')),
     CONSTRAINT user_roles_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE sessions (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     token_hash BINARY(32) NOT NULL,              -- SHA-256 do token do cookie
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     expires_at DATETIME(3) NOT NULL,
     last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     user_agent VARCHAR(200) NULL,                -- só para a lista "seus aparelhos"
     UNIQUE KEY sessions_token (token_hash),
     KEY sessions_user (user_id),
     KEY sessions_expires (expires_at),
     CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE auth_tokens (
     token_hash BINARY(32) NOT NULL PRIMARY KEY,
     user_id CHAR(36) CHARACTER SET ascii NOT NULL,
     kind VARCHAR(12) NOT NULL,                   -- 'senha' (criar/recuperar) | 'confirmar'
     expires_at DATETIME(3) NOT NULL,
     used_at DATETIME(3) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY auth_tokens_user (user_id, kind),
     CONSTRAINT auth_tokens_kind_chk CHECK (kind IN ('senha','confirmar')),
     CONSTRAINT auth_tokens_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE login_attempts (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     ip_hash CHAR(64) CHARACTER SET ascii NOT NULL,      -- HMAC(SESSION_SECRET, ip)
     ident_hash CHAR(64) CHARACTER SET ascii NOT NULL,   -- HMAC(SESSION_SECRET, identificador minúsculo)
     ok TINYINT(1) NOT NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY login_attempts_ip (ip_hash, created_at),
     KEY login_attempts_ident (ident_hash, created_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE suppressed_emails (
     email VARCHAR(255) NOT NULL PRIMARY KEY,
     reason VARCHAR(40) NOT NULL DEFAULT 'descadastro',
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE email_log (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     user_id CHAR(36) CHARACTER SET ascii NULL,
     to_masked VARCHAR(120) NOT NULL,             -- "jo***@gmail.com"; nunca o endereço inteiro
     kind VARCHAR(30) NOT NULL,                   -- 'senha' | 'confirmar' | 'aviso-volta' ...
     status VARCHAR(10) NOT NULL,                 -- 'enviado' | 'falhou' | 'barrado'
     error VARCHAR(300) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY email_log_created (created_at),
     KEY email_log_user (user_id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE admin_log (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     admin_id CHAR(36) CHARACTER SET ascii NULL,  -- NULL = admin das variáveis
     target_user_id CHAR(36) CHARACTER SET ascii NULL,
     action VARCHAR(40) NOT NULL,                 -- 'papel_dar','papel_tirar','advertir','suspender','reativar','desativar','confirmar_email','encerrar_sessoes','excluir','importar' ...
     detail TEXT NULL,                            -- JSON como texto
     reason VARCHAR(500) NULL,
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY admin_log_target (target_user_id, created_at),
     KEY admin_log_created (created_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
   ```

1.5 **[C] M — Migration `017_perfis.sql`.** Colunas com os **mesmos nomes do dump** (passo 1.3). Base (ajustar só os
   nomes ao que o dump tiver; o que for de economia, cosméticos ou quarto **não** entra aqui, vem nas fases D a F):
   - `profiles`: `id` (PK e FK para `users.id`, `ON DELETE CASCADE`), `username VARCHAR(20) NULL` + `UNIQUE KEY`,
     `display_name VARCHAR(60)`, `avatar_url VARCHAR(500)`, `cover_url VARCHAR(500)` (ou o nome da capa no dump),
     `bio VARCHAR(500)`, `personal_bio TEXT` (se existir), `birthdate DATE`, `gender VARCHAR(30)`, `location VARCHAR(80)`,
     `created_at DATETIME(3)`, `imported_at DATETIME(3) NULL`, `edited_at DATETIME(3) NULL`.
   - `user_sanctions`: `id CHAR(36)` PK, `user_id` FK, `kind VARCHAR(12)` (`warning|suspension|lift|deactivate`),
     `reason VARCHAR(500)`, `until DATETIME(3) NULL`, `created_by CHAR(36) NULL`, `created_at`.
   - `user_follows`: `follower_id`, `following_id`, `created_at`, PK nos dois, FKs com cascade.
   - `user_blocks`: `blocker_id`, `blocked_id`, `created_at`, PK nos dois, FKs com cascade.
   - `user_consents`: `id CHAR(36)` PK, `user_id` FK, `purpose VARCHAR(40)`, `granted TINYINT(1)`, `version VARCHAR(20)`,
     `created_at` (sem IP e sem navegador).
   - Cabeçalho do arquivo: `-- 017: perfis (docs/plano-contas-fase2.md). Nomes das colunas iguais aos do site antigo.`

1.6 **[C] P — Migration `018_importacao.sql`.**
   ```sql
   -- 018: execuções da importação do site antigo (tela /admin/importacao).
   CREATE TABLE import_runs (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     etapa VARCHAR(20) NOT NULL,                  -- 'contas' | 'perfis' | 'economia' | 'figurinhas' | 'resto'
     modo VARCHAR(8) NOT NULL,                    -- 'ensaio' | 'aplicar'
     status VARCHAR(10) NOT NULL DEFAULT 'rodando', -- 'rodando' | 'ok' | 'erro'
     pacote VARCHAR(80) NOT NULL,                 -- dump_sha256 (16 primeiros) + gerado_em
     feitos INT NOT NULL DEFAULT 0,
     total INT NOT NULL DEFAULT 0,
     resumo TEXT NULL,                            -- JSON: por tabela destino {origem, criar, atualizar, pular, conflitos}
     erro VARCHAR(500) NULL,
     admin_id CHAR(36) CHARACTER SET ascii NULL,
     started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     finished_at DATETIME(3) NULL,
     KEY import_runs_etapa (etapa, started_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE import_log (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     run_id BIGINT NOT NULL,
     nivel VARCHAR(6) NOT NULL,                   -- 'info' | 'aviso' | 'erro'
     msg VARCHAR(500) NOT NULL,                   -- nunca e-mail inteiro, hash ou senha
     ref VARCHAR(80) NULL,                        -- id da linha de origem
     created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
     KEY import_log_run (run_id, id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

   CREATE TABLE import_conflicts (
     id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
     etapa VARCHAR(20) NOT NULL,
     tipo VARCHAR(30) NOT NULL,
     origem_id VARCHAR(80) NOT NULL,
     detalhe TEXT NULL,                           -- JSON com dados mascarados
     bloqueia TINYINT(1) NOT NULL DEFAULT 1,
     resolucao VARCHAR(20) NOT NULL DEFAULT 'pendente', -- 'pendente' | 'pular' | 'renomear' | 'manter' | 'aceito'
     valor VARCHAR(255) NULL,                     -- ex.: o @usuário novo escolhido
     resolvido_em DATETIME(3) NULL,
     UNIQUE KEY import_conflicts_chave (etapa, tipo, origem_id)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
   ```
   *Verificar (1.4 a 1.6):* `npm run db:migrate` local roda limpo duas vezes; testes passam. Depois do deploy, as três
   aparecem em `schema_migrations` (SQL pelo `docker exec` do [deploy-vps.md](deploy-vps.md)).

1.7 **[C] P — Volume no Coolify.** No app `animeprofile`, armazenamento persistente: origem
   `/srv/sites/animeprofile/importacao/pacote` → destino `/data/importacao`, **só leitura**. Variável `IMPORT_DIR=/data/importacao`.
   Deploy (variável nova só entra com deploy). *Verificar:* `docker exec <container> ls /data/importacao` lista
   `manifest.json` e `tabelas/`; `curl -s -o /dev/null -w '%{http_code}' https://animeprofile.com.br/media/../importacao/manifest.json` dá 404.

1.8 **[C] M — `app/server/importacao/pacote.server.ts`.**
   - `lerPacote()`: lê `IMPORT_DIR/manifest.json`; para cada arquivo de `tabelas/`: nome, linhas (conta `\n`), tamanho,
     colunas (chaves da 1ª linha); para `arquivos/<bucket>`: quantidade e bytes. Guarda em memória por 10 min (chave =
     `gerado_em`). Sem pacote: devolve `null`.
   - `linhas(tabela)`: gerador assíncrono que lê o `.jsonl` linha a linha (`readline`), com `JSON.parse`.
   - `idPacote` = `dump_sha256.slice(0,16) + "@" + gerado_em`.
   - Nunca devolve valores para a tela, só contagens e nomes de colunas.

1.9 **[C] M — Tela `/admin/importacao` (só leitura)** — desenho na seção "Visual". Nesta entrega: cabeçalho, números,
   aviso de "sem pacote", aba **Etapas** com as 5 etapas e as tabelas de origem de cada uma (contagens), todas com o
   selo "Ainda não rodada" e os botões desativados com a dica "Chega na entrega 2". Aba **Pacote** (lista completa
   das tabelas do pacote, agrupadas por etapa, com linhas e colunas). Item novo na barra (`admin-nav.ts`, grupo
   "Usuários", primeiro item): `{ label: "Importação", href: "/admin/importacao", icon: DatabaseBackup, desc: "Trazer contas, perfis e o resto do site antigo (dump de 15/11), com ensaio antes.", papeis: ADMIN, pronto: true }`.
   `loader` e `action` chamam `requireAdmin` no começo. Rotas: `route("importacao", "routes/admin/importacao.tsx")` e
   `route("importacao/estado", "routes/admin/importacao-estado.ts")` dentro do `admin`.
   *Verificar:* em 1440 e 375 px a tela mostra 171 em `auth.users`; sem rolagem lateral no celular.

### Entrega 2 — Importar contas e perfis

2.1 **[C] M — Runner (`runner.server.ts`).**
   - `iniciar(etapa, modo, adminId)`: recusa se houver `import_runs.status='rodando'` com menos de 15 min (mais que isso:
     marca `erro` "interrompida" e segue). Cria a linha e roda **sem esperar** (`void executar(...)`); a `action`
     devolve o `id`. Recusa `aplicar` se a etapa anterior (pela ordem do registro) não estiver importada com o pacote
     atual, se não houver um **ensaio ok do mesmo pacote nas últimas 24 h**, ou se houver conflito `bloqueia=1` pendente.
   - `executar`: pega uma conexão própria (`getConnection`), `SET time_zone='+00:00'`, `START TRANSACTION`, chama a
     etapa com `ctx = { conn, log(nivel,msg,ref), progresso(feitos,total), conflito(tipo, origemId, detalhe, bloqueia), ensaio }`.
     `log`, `progresso` (a cada 25 linhas) e `conflito` usam o **pool**, não a `conn`. Fim: ensaio → `ROLLBACK`;
     aplicar → conferência (passo 2.4) e `COMMIT`, ou `ROLLBACK` com `status='erro'`. Grava `resumo`, `finished_at`.
     Ao aplicar com sucesso: `admin_log` (`action='importar'`, `detail` = etapa + resumo) e `clearCache()`.
   - Registro `etapas/index.ts`: `{ id, titulo, desc, tabelasOrigem: string[], depoisDe?: id, disponivel(): Promise<true | string> }`.
     `disponivel` confere se as tabelas de destino existem (`information_schema.tables`); se não: "Chega com a fase D"
     (economia), "Chega com a fase E" (figurinhas e missões), "Chega com a fase F" (resto).

2.2 **[C] G — Etapa `contas` (`etapas/contas.server.ts`).** Origem: `auth.users`, `auth.identities`, `public.user_roles`.
   Para cada usuário:
   - **Pular** (com log `info`): `is_anonymous = true`, `deleted_at` preenchido, e-mail vazio ou inválido.
   - E-mail: `trim().toLowerCase()`. Dois usuários com o mesmo e-mail → conflito `email_duplicado` (bloqueia;
     resoluções: `manter` um id, o outro `pular`). E-mail que já existe em `users` com **outro** `id` → conflito
     `email_ja_existe` (bloqueia; resolução `pular` ou `manter`=substituir só se o existente for `origin='novo'` sem login).
   - `password_hash = encrypted_password` se começar com `$2a$`, `$2b$` ou `$2y$`; senão `NULL`. Se o `users` já tiver
     `last_login_at` (a pessoa já entrou no site novo), **não** mexe na senha.
   - `email_confirmed_at`, `created_at`, `old_last_sign_in_at = last_sign_in_at`, `origin='supabase'`, `imported_at=NOW(3)`.
   - `banned_until` no futuro → `status='suspenso'`, `suspended_until`, conflito informativo `banido` (`bloqueia=0`).
   - Identidades: só `provider='google'` → `user_identities` (o `id` da identidade, `provider_id`, `email`).
   - Sem senha e sem Google → conflito informativo `sem_forma_de_entrar` (`bloqueia=0`; entra criando senha pelo e-mail).
   - Papéis: `user_roles` com `role` em `admin|moderator|author` (o `user` do enum antigo não vem).
   - Depois do laço: se nenhum usuário com papel `admin` tiver o e-mail `ADMIN_EMAIL` → conflito `admin_ausente`
     (`bloqueia=0`, resolução `aceito` = dar o papel `admin` à conta com esse e-mail, se existir). Comparar sem nunca
     gravar o e-mail no log.
   - Contagens no `resumo`: `users` (origem, criar, atualizar, pular), `user_identities`, `user_roles`, e quantos com
     senha, só Google, os dois, nenhum, não confirmados, suspensos.

2.3 **[C] G — Etapa `perfis` (`etapas/perfis.server.ts`).** Origem: `public.profiles`, `user_sanctions`,
   `user_follows`, `user_blocks`, `user_consents`, `suppressed_emails` e `arquivos/profile-media`. Só para ids presentes em `users`.
   - **@usuário** (`app/lib/username.ts`): minúsculo, `^[a-z0-9_.]{3,20}$`, sem `..`, e fora da lista de reservados
     (`admin`, `administrador`, `animeprofile`, `api`, `login`, `sair`, `perfil`, `u`, `configuracoes`, `cadastro`,
     `suporte`, `contato`, `equipe`, `moderador`, `noticias`, `artigos`, `blog`, `quiz`, `animes`, `figurinhas`, `media`,
     `root`, `null`, `undefined`). Exceção: `animeprofile` pode ficar com a conta que tem papel `admin`.
     - Inválido ou reservado → conflito `username_invalido` (bloqueia; sugestão: versão limpa + sufixo numérico livre).
     - Dois iguais ignorando maiúsculas/acentos → conflito `username_duplicado` (bloqueia; sugestão para o mais novo:
       `<nome>2`, `<nome>3`...). Botão "Aceitar sugestões" resolve todos de uma vez.
     - Sem @usuário → fica `NULL` (log `aviso`); a pessoa escolhe no primeiro acesso a `/configuracoes`.
   - Perfil com `edited_at` preenchido no banco novo → pular (log `info`).
   - **Fotos:** `avatar_url`/capa do Supabase (`/storage/v1/(object|render/image)/public/profile-media/<caminho>`) →
     arquivo `arquivos/profile-media/<caminho>`. No ensaio: só confere se existe. Ao aplicar: `saveOwnMedia("perfil", ...)`
     (WebP, avatar 512×512 recortado ao centro, capa até 1600 px de largura, qualidade 82; GIF fica como está) →
     `/media/perfil/<sha1 24 hex>.webp`. Arquivo que falta → `NULL` + log `aviso`. Foto externa do Google
     (`googleusercontent.com`, também em `auth.users.meta_avatar` quando o perfil não tem foto): baixar com tempo
     máximo de 8 s e guardar igual (pergunta 10); se falhar, `NULL`.
   - `user_sanctions` (todas, para o histórico), `user_follows` e `user_blocks` (só pares com os dois ids presentes),
     `user_consents` (sem IP), `suppressed_emails` (minúsculo; mesmo de quem não tem conta: é obrigação legal).
   - `display_name` vazio → `meta_nome` do Google, se houver.

2.4 **[C] P — Conferência ao aplicar.** Antes do `COMMIT`, por tabela destino: `linhas novas + atualizadas = origem − puladas`
   (contando no banco com `WHERE imported_at >= início da execução` ou pelos ids). Se não bater: `ROLLBACK`, `status='erro'`,
   `erro` = "Conferência não bateu em <tabela>: esperado X, gravado Y".

2.5 **[C] M — Tela: ensaio, importar, conflitos e log** (desenho na seção "Visual"). Ações por `intent` validado com `zod`:
   `ensaiar`, `importar`, `resolver` (conflito + resolução + valor), `aceitar_sugestoes` (etapa). Andamento por polling
   de `importacao/estado?run=<id>` a cada 1,5 s enquanto `rodando` (resposta `no-store`: `{status, feitos, total, erro}`),
   depois `useRevalidator().revalidate()`.

2.6 **[C] M — Testes `tests/importacao.test.ts`** com `tests/fixtures/pacote-mini/` (10 usuários **inventados**:
   e-mail `@example.com`, hash bcrypt gerado no próprio teste): ensaio não grava nada (contagens antes = depois);
   aplicar grava o esperado; aplicar 2 vezes dá o mesmo resultado; conflitos detectados (e-mail duplicado com
   maiúscula, @ reservado, @ duplicado); `edited_at` protege o perfil; a senha não é tocada quando há `last_login_at`;
   `aplicar` recusado sem ensaio ou com conflito pendente.

2.7 **[C] P — Rodar em produção.** Ensaio de `contas` → ler o resumo (números esperados: 171 na origem, ~64 com senha)
   → resolver conflitos → importar. O mesmo para `perfis`. Anotar no README só números (nenhum dado pessoal).

### Entrega 3 — Tela Usuários

3.1 **[C] M — `app/server/admin/usuarios.server.ts`.** `listar({ q, filtro, ordem, pagina })` (25 por página; busca em
   `@usuário`, nome, e-mail e id, com `LIKE` e o termo escapado), `contagens()` por filtro, `ficha(id)` (users + profiles
   + papéis + identidades + sanções + `admin_log` do alvo + sessões ativas + contagem de comentários e posts de blog se
   já ligados). Filtros: `todos`, `voltaram` (`last_login_at` preenchido), `nao_voltaram`, `so_google`, `sem_senha_sem_google`,
   `nao_confirmados`, `suspensos`, `desativados`, `equipe` (qualquer papel). Ordem: `cadastro` (mais recente),
   `acesso` (último login no site novo, depois o do antigo), `nome`.

3.2 **[C] M — Ações em `app/server/auth/contas.server.ts`** (todas numa transação, todas gravam `admin_log`):
   `darPapel`/`tirarPapel` (recusa tirar o próprio `admin` e tirar o último `admin`), `advertir(motivo)`,
   `suspender(dias, motivo)` (`status='suspenso'`, `suspended_until`, apaga as sessões do alvo, linha em `user_sanctions`),
   `reativar(motivo)` (`status='ativo'`, `kind='lift'`), `desativar(motivo)` (`status='desativado'`, sem prazo, apaga
   as sessões, `kind='deactivate'`), `confirmarEmail()`, `encerrarSessoes()`. Recusa qualquer ação contra a própria conta,
   exceto encerrar sessões. Suspensão vencida volta a `ativo` sozinha no próximo login (e na limpeza diária).

3.3 **[C] M — Rotas e tela** `route("users", "routes/admin/usuarios.tsx")` e `route("users/:id", "routes/admin/usuario.tsx")`;
   `pronto: true` no item Usuários. Desenho na seção "Visual". Componentes novos no kit: `Interruptor`, `Tabela` (lista
   com linhas clicáveis), `Progresso`.
   *Verificar:* buscar por parte do @ e do e-mail; filtros com contagem; suspender uma conta de teste e ver o selo.

### Entrega 4 — Login de todos (interruptor fechado)

4.1 **[C] P — `bcryptjs`.** `npm i bcryptjs` (e `@types/bcryptjs` se preciso). `password.server.ts`:
   `verificar(senha, hash)` → `{ ok, precisaRegravar }` (`$2a$/$2b$/$2y$` com `bcrypt.compare`; `scrypt:` com o
   `verifyPassword` existente); `gerar(senha)` = `hashPassword` atual. Senha nova: 8 a 200 caracteres.
   Usuário inexistente: comparar com um hash scrypt fixo para o tempo de resposta ser igual.

4.2 **[C] M — `session.server.ts`.** `criarSessao(userId, request)` → token de 32 bytes `base64url`; grava
   `sha256(token)`, `expires_at = agora + 60 dias`, `user_agent` (200 caracteres). Cookie
   `ap_session=<token>; Path=/; HttpOnly; SameSite=Lax; Max-Age=5184000` (+ `Secure` em produção).
   `lerSessao(request)` → `{ user, sessaoId }` ou `null` (sessão vencida, usuário `excluido`/`desativado`, ou `suspenso`
   com prazo no futuro → `null`). Renova (`expires_at` e cookie) quando faltar menos de 30 dias; atualiza `last_seen_at`
   no máximo 1 vez por dia. `encerrar(sessaoId)`, `encerrarTodas(userId, excetoId?)`.

4.3 **[C] M — `getViewer` real** (`viewer.server.ts`): 1) `lerSessao` → `Viewer` com `id`, `nome` (`display_name`
   ou `@username` ou "Membro"), `username`, `avatar`, `inicial`, `papeis` (de `user_roles`); 2) senão, o admin das
   variáveis como hoje (`id: "admin"`). Mantém a assinatura (quem chama não muda). Uma consulta só (join de `users`,
   `profiles` e `GROUP_CONCAT` dos papéis).

4.4 **[C] M — `login.server.ts` + `limits.server.ts`.**
   - Identificador com `@` no meio → e-mail; senão → `@usuário` (tira o `@` do começo) em `profiles.username`.
   - Ordem: limites (10 por IP, 8 por identificador, 15 min; contam só erros) → conta do banco → se não bater e o
     identificador for o do admin das variáveis, o caminho de emergência atual (`auth.server.ts`).
   - Resultados: `ok` (cria sessão; `last_login_at`; regrava em scrypt se preciso; `status` suspenso vencido → `ativo`),
     `credenciais`, `bloqueado`, `suspenso` (com data e motivo), `desativado`, `nao_confirmado` (senha certa, e-mail sem
     confirmação: dispara o link de confirmação quando a entrega 5 existir), `fechado` (interruptor fechado e sem papel
     de equipe; só depois da senha certa, para não revelar quem tem conta).
   - `login_attempts`: grava toda tentativa; a limpeza diária apaga as com mais de 24 h.
   - Remover de `auth.server.ts` o limite em memória e o global de 30 (o teste antigo muda junto).

4.5 **[C] P — `/login`** (desenho em "Visual"): mensagens novas; link "Criar ou recuperar senha" (aparece na entrega 5);
   aviso do topo depende do interruptor (lido no `loader`, que já é `no-store`). Depois de entrar: se
   `terms_version` ≠ `TERMOS_VERSAO` → `/aceite?redirect=<destino>`; senão o destino (padrão: `/` para usuários,
   `/admin` para quem tem papel de equipe e veio sem `redirect`).

4.6 **[C] P — `/aceite`** (moldura do login): grava `terms_version`, `terms_accepted_at` e uma linha em `user_consents`
   (`purpose='termos'`, `version`). Sem aceitar, "Sair" encerra a sessão. Toda rota de conta (passo 4.7) manda para
   `/aceite` enquanto faltar o aceite. `TERMOS_VERSAO = "2026-11"` em `app/lib/termos.ts`.

4.7 **[C] P — Cache e índice.** `server-app.js`: a regex dos dois blocos passa a incluir
   `admin|api|login|sair|aceite|perfil|configuracoes|esqueci-senha|redefinir-senha|confirmar-email|cadastro`
   (com `(\.data)?`), saindo `no-store` + `noindex, nofollow`. `/u/` **não** entra (é pública e cacheável).

4.8 **[C] P — `/sair`, `/api/eu`, menu e visitas.** `/sair` encerra a sessão do banco e apaga `ap_session`,
   `__ap_admin` e `ap_logado`. `/api/eu` devolve também `id`, `username` e `avatar` (nunca e-mail). `UserMenu`: avatar
   real (imagem 36 px; sem foto, a inicial), itens "Meu perfil" (`/perfil`), "Configurações" (`/configuracoes`),
   "Administração" (equipe) e "Sair". Visitas: `VISITAS.ignorar = /(?:^|; )(?:__ap_admin=|ap_logado=[^;]*(?:admin|moderator|author))/`.

4.9 **[C] M — Testes** `contas-senha`, `contas-sessao`, `contas-login`, `contas-cache`: bcrypt `$2a$` gerado no teste
   entra e vira `scrypt:`; senha errada não regrava; suspenso não entra e recebe a data; sessão vencida → `null`;
   renovação; limites por IP e por identificador; interruptor fechado barra usuário comum e deixa a equipe; `curl -I`
   (pelo handler) de `/perfil` e `/aceite` com `no-store`; `/u/x` sem `set-cookie`.

### Entrega 5 — E-mails (criar ou recuperar senha, confirmar)

5.1 **[C] P — SMTP no Coolify.** Conferir se `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` estão no
   app. Se faltar `SMTP_PASSWORD`: pendência do dono (gerar uma senha de aplicativo no Zoho só para o site e colar no
   chat ou no Coolify). Deploy depois de cadastrar.

5.2 **[C] M — `sendUserMail({ userId, to, kind, subject, text, html })`** em `mail.server.ts`: confere
   `suppressed_emails` (só para avisos; os de senha e confirmação vão sempre), envia com o transporte atual, grava
   `email_log` (`to_masked`), nunca lança. Modelos em `app/server/mail/modelos.ts` (texto + HTML simples, 600 px,
   logo, botão vermelho `#c2352b`, rodapé com o endereço do site): `senha` ("Crie ou recupere sua senha", link vale 30 min),
   `confirmar` (24 h), `aviso-volta` (entrega 7).

5.3 **[C] M — `tokens.server.ts`.** `criarToken(userId, kind)` (32 bytes, grava o hash, invalida os anteriores do mesmo
   tipo), `usarToken(token, kind)` (confere prazo e `used_at`, marca usado numa transação). Limite: 3 pedidos por conta e
   5 por IP por hora (resposta igual mesmo quando bloqueia).

5.4 **[C] M — Páginas** (moldura do login; desenho em "Visual"): `/esqueci-senha` ("Criar ou recuperar senha"; resposta
   sempre igual: "Se houver uma conta com esse e-mail, enviamos um link. Confira também o spam."), `/redefinir-senha?t=`
   (o `loader` valida o token e o põe num campo escondido; cabeçalho `Referrer-Policy: no-referrer`; ao salvar: grava
   scrypt, confirma o e-mail, encerra **todas** as sessões, cria uma nova e segue para `/aceite` ou o destino),
   `/confirmar-email?t=` (confirma e mostra "E-mail confirmado" com botão "Entrar"). Tirar `esqueci-senha` e
   `redefinir-senha` de `ACCOUNT_PENDING`.

5.5 **[C] P — Ficha do usuário:** botão "Enviar link de senha" (usa o mesmo fluxo; `admin_log`) e lista dos últimos 10
   e-mails da conta (de `email_log`).

### Entrega 6 — Perfil

6.1 **[C] M — `perfil.server.ts`.** `perfilPublico(username)` (só contas com `status='ativo'`; suspensas,
   desativadas e excluídas dão 404), com seguidores/seguindo e a contagem de posts no blog (`blog_posts` pelo autor, se já
   ligado). `salvarPerfil(userId, dados)` (valida com `zod`, `@usuário` livre e válido, marca `profiles.edited_at`),
   `trocarSenha`, `excluirConta` (LGPD: `status='excluido'`, e-mail trocado por `excluido+<id>@invalid`, `password_hash`
   e identidades apagados, perfil vira "Usuário removido" sem foto, bio e @, sessões apagadas; comentários ficam com o
   nome "Usuário removido"; linha em `admin_log` quando for o admin).

6.2 **[C] M — Rotas.** `/perfil` (loader: sem sessão → `/login?redirect=/perfil`; sem @ → `/configuracoes?aba=perfil`;
   senão → `/u/<username>`), `/u/:username` (pública, `noindex` até a pergunta 5, fora do sitemap), `/configuracoes`
   (`?aba=perfil|conta`), `perfil-imagem` (POST de foto/capa: até 5 MB, jpg/png/webp/gif, mesmo `saveOwnMedia`).
   Tirar `perfil`, `u/:username` e `configuracoes` de `ACCOUNT_PENDING`.

6.3 **[C] M — Telas** (desenho em "Visual"). *Verificar:* em 1440 e 375 px, claro e escuro.

### Entrega 7 — Abertura

7.1 **[D] P —** aprovar os textos: aviso do `/login`, `/aceite`, e-mail `aviso-volta`, Privacidade e Cookies (contas,
   `ap_session`, `ap_logado`). Responder as perguntas em aberto que bloqueiam (1, 2, 4, 7).
7.2 **[C] P — Textos do site:** `AvisoContas.tsx`, `Header.tsx` (o botão "Contas em breve" vira só "Entrar"; o cadastro
   continua fechado até a entrega 8), `home.tsx`, `nav.ts` (comentários), `AnimeTabs.tsx`, `site-novo.md`,
   `contas-em-breve.tsx` (o texto passa a "Esta parte volta em breve. Sua conta já funciona: entre para ver seu perfil."),
   `legal-privacidade.md`, `legal-cookies.md`.
7.3 **[C] P — Abrir:** interruptor "Login da comunidade" em `/admin/importacao` → aberto (`admin_log`).
7.4 **[C] P — Aviso por e-mail** (se a pergunta 7 for sim): tarefa `avisar-contas` no cron (a cada 10 min, lotes de 20,
   só e-mails confirmados, fora de `suppressed_emails`, uma vez por conta: chave em `email_log` `kind='aviso-volta'`).
   Para quando o Zoho recusar (erro 5xx de cota): para o lote e tenta na próxima rodada.
7.5 **[C] P — Acompanhar** por 48 h: logins por hora (`login_attempts.ok`), erros de login por motivo, e-mails
   enviados/falhos, logs do app sem 5xx. Anotar números no README.

### Entrega 8 — Cadastro novo, Segurança e Turnstile (resumo; detalhar antes de começar)

- `/cadastro` no formato do antigo (e-mail, senha com barra de força, @usuário, aceite dos Termos com idade mínima,
  Turnstile), conta `origin='novo'`, e-mail de confirmação obrigatório antes de entrar.
- Turnstile em `/cadastro` e `/esqueci-senha` (`TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`; do dono).
- Tela **Segurança** (`/admin/seguranca`): cadastros recentes com sinais (e-mail descartável, não confirmou, nome gerado),
  domínios bloqueados (tabela nova `blocked_email_domains`, migration seguinte livre), tentativas de login recentes
  (de `login_attempts`, só contagens por hora e por motivo) e o registro do painel (`admin_log`).
- Tela **E-mails** (`/admin/emails`) com `email_log` (P).

### Entrega 9 — Google (fase 3)

Como no resumo do [plano-contas-login.md](plano-contas-login.md): OAuth com PKCE pelo servidor; reconhece pelo `sub`
(`user_identities`) e, na falta, pelo e-mail confirmado pelo Google; botão do `/login` deixa de ser "Em breve". Do dono:
criar o cliente OAuth (retorno `https://animeprofile.com.br/api/auth/google/callback`) e passar `GOOGLE_CLIENT_ID` e
`GOOGLE_CLIENT_SECRET`.

### Depois — Etapas economia, figurinhas e resto

Cada fase (D, E, F) cria as próprias migrations e o arquivo `etapas/<id>.server.ts` no mesmo modelo (ensaio por
`ROLLBACK`, conflitos, conferência por contagem **e por soma**: AP Coins e Rubis por soma total, `user_stickers` por
contagem por usuário). A tela já lista essas etapas com o selo "Chega com a fase X". Se o pacote já tiver sido apagado,
o passo 1.2 é repetido (o dump continua no PC).

---

## Visual

### Direção

Ferramenta de trabalho, no mesmo idioma visual das telas Posts, Notícias IA e Métricas: página `paper`, cartões brancos
com borda fina, vermelho só em ação principal e ativo, **um único bloco escuro por tela** (o número que mais importa),
números com `tabular-nums`. Na Importação, o olho vê primeiro **o que pede ação** (conflitos pendentes, em âmbar),
depois o número de contas importadas, depois a lista de etapas; o log fica por último, numa aba. Evitar: degradê,
brilho, tabelas largas que rolam para o lado no celular, e qualquer dado pessoal inteiro na tela (e-mail sempre
mascarado na Importação; inteiro só na ficha do usuário).

### Tokens (de `app/app.css`; não criar cores)

| Uso | Claro | Escuro |
|---|---|---|
| Fundo `paper` / cartão `surface` / campo `sunken` | `#faf7f7` / `#ffffff` / `#f4eded` | `#121014` / `#1b171a` / `#231e21` |
| Borda `line` | `#efe6e6` | `#2f282b` |
| Texto `ink` / `ink-soft` | `#1c1414` / `#6e5f5f` | `#f4eff0` / `#ab9d9f` |
| Marca `brand` / `brand-soft` | `#c2352b` / `#fbedec` | `#c2352b` / `#3a1b19` |
| Bloco escuro `night` / `night-ink` | `#0d0d10` / `#f4f4f6` | `#0b0b0e` / `#f4f4f6` |
| ok / ok-soft | `#1f7a4d` / `#e8f5ee` | `#4cc98f` / `#15291f` |
| warn / warn-soft | `#8a5a00` / `#fdf3dc` | `#f0b04a` / `#2e2412` |
| info / info-soft | `#2558b8` / `#e9f0fc` | `#6f9cf0` / `#18233a` |

- Fonte Sora; título de tela 1.75rem `font-extrabold` (`Cabecalho`); títulos de cartão 1rem `font-bold`; texto 0.9rem;
  rótulos 0.7rem caixa alta `tracking-[0.08em]`.
- Raios: cartões `rounded-[14px]` (kit), linhas internas `rounded-xl`, selos e botões `rounded-full` (kit).
- Espaçamento: `space-y-5` entre blocos; `gap-4` nas grades; cartões `p-4 sm:p-5` (kit).
- Foco: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link` em tudo que é clicável.

### Componentes novos no kit (`app/components/admin/ui.tsx`)

- **`Interruptor`** `{ ligado, onMudar, rotulo, dica?, desativado? }`: `button role="switch" aria-checked`, trilho
  `w-11 h-6 rounded-full` (`bg-sunken` desligado, `bg-brand` ligado), bolinha `size-5 bg-white shadow` com
  `translate-x-5` em 150 ms (`motion-reduce:transition-none`); rótulo à esquerda `font-semibold`, dica `text-[0.8rem] text-ink-soft`.
  Desativado: `opacity-50 cursor-not-allowed`.
- **`Progresso`** `{ feitos, total, rotulo }`: barra `h-2 rounded-full bg-sunken` com preenchimento `bg-brand`
  (largura em %), texto "1.240 de 2.235 · 55%" `text-[0.8rem] tabular-nums` acima à direita; `role="progressbar"` com
  `aria-valuenow/min/max`.
- **`Tabela`** `{ colunas, linhas }`: no computador, `table` com cabeçalho `text-[0.7rem] uppercase text-ink-soft`, linhas
  `h-11 border-t border-line`, números à direita; **abaixo de 640 px vira lista de cartões** (cada linha um bloco com
  `rotulo: valor` em duas colunas). Nunca rola para o lado.

### Tela `/admin/importacao`

**Estrutura (de cima para baixo):**
1. `Cabecalho` — título "Importação do site antigo"; desc "Dados do dia 15/11 (cópia do banco do site antigo). Cada etapa
   tem um ensaio, que mostra o que aconteceria sem gravar nada." Ações: nenhuma.
2. **Aviso de conflitos** (só se houver pendentes que bloqueiam): `Aviso tom="aviso"`: "**3 conflitos** impedem importar
   a etapa Perfis." + link "Resolver" (vai para `?aba=conflitos`).
3. **Números** — grade `grid-cols-2 lg:grid-cols-4 gap-4`:
   - `Numero escuro` "Contas importadas" = `142` de 171, sub "64 com senha · 107 só Google".
   - "Voltaram ao site" = contas com `last_login_at` (0 até a abertura), sub "desde a abertura".
   - "Conflitos pendentes" = n, sub "x bloqueiam"; tom âmbar no número se > 0 (`text-warn`).
   - "Pacote" = "15/11/2026", sub "gerado em 29/11 · 38 tabelas · 41 MB".
4. **Login da comunidade** — `Cartao titulo="Login da comunidade" icone={DoorOpen}`: `Interruptor` "Aberto para todos"
   com dica "Fechado: só a equipe entra. Aberto: quem tinha conta entra com a mesma senha." Ligar pede `Confirmar`
   (tom primário): "Abrir o login para os 171 usuários?". Desligar também confirma.
5. `Abas`: **Etapas** · **Conflitos (n)** · **Log** · **Pacote**.
6. Conteúdo da aba.

**Aba Etapas** — lista vertical de 5 cartões (`space-y-4`), um por etapa, com uma linha vertical de 2 px `bg-line` à
esquerda ligando os círculos numerados (estilo "passos"):

```
 (1)─ Contas                                         [IMPORTADA 29/11]        [Ensaiar] [Importar]
  │   E-mail, senha e login do Google, papéis.
  │   auth.users 171 · auth.identities 178 · user_roles 4
  │   Último resultado (aplicar, 29/11 14:02, 3 s) ▾
  │   ┌ Tabela ────────────────────────────────────────────────────────────────┐
  │   │ Destino          Origem   Criar   Atualizar   Pular   Conflitos          │
  │   │ users              171     168        0          3        2             │
  │   │ user_identities    114     114        0          0        0             │
  │   │ user_roles           4       4        0          0        0             │
  │   └────────────────────────────────────────────────────────────────────────┘
  │   ✓ Conferência bateu em todas as tabelas
 (2)─ Perfis                                         [ENSAIO OK]              [Ensaiar] [Importar]
  │   ...
 (3)─ Economia                                       [CHEGA COM A FASE D]     (botões ocultos)
 (4)─ Figurinhas e missões                           [CHEGA COM A FASE E]
 (5)─ Resto (mensagens, quarto, animes, blog)        [CHEGA COM A FASE F]
```

- Círculo: `size-8 rounded-full grid place-items-center font-extrabold text-[0.9rem]`; importada = `bg-ok text-white`
  com ícone `Check`; com ensaio ok = `bg-info-soft text-info`; rodando = `bg-brand text-brand-ink` com `Loader2` girando;
  bloqueada/indisponível = `bg-sunken text-ink-soft`.
- Selos (`Selo`): "Ainda não rodada" (neutro), "Ensaio ok" (info), "Ensaio com conflitos" (aviso), "Importada dd/mm" (ok),
  "Erro" (erro), "Depois de Contas" (neutro, quando falta a anterior), "Chega com a fase D/E/F" (neutro).
- Botões: "Ensaiar" `Botao variante="secundario" icone={FlaskConical}`; "Importar" `Botao variante="primario"
  icone={Download}`, **desativado** sem ensaio ok do pacote atual nas últimas 24 h ou com conflito que bloqueia, com
  `title` dizendo o motivo ("Rode o ensaio primeiro" / "Resolva 3 conflitos"). "Importar" abre `Confirmar` tom primário:
  "Importar Contas? 168 contas novas, 3 puladas. Dá para rodar de novo depois sem duplicar."
- Fontes da etapa: linha `text-[0.8rem] text-ink-soft` com `nome linhas` separados por "·"; tabela ausente do pacote
  aparece riscada com a dica "não está no pacote".
- **Rodando:** os dois botões somem; aparece `Progresso` ("Lendo auth.users · 120 de 171") e o texto "Pode sair desta
  tela; a importação continua." Todas as outras etapas ficam com os botões desativados.
- **Resultado:** `<details>` aberto por padrão no último resultado; dentro, `Tabela` com Destino, Origem, Criar,
  Atualizar, Pular, Conflitos (números à direita; "0" em `text-ink-soft`). Embaixo: "✓ Conferência bateu em todas as
  tabelas" (`text-ok`, ícone `CheckCircle2`) ou `Aviso tom="erro"` com a mensagem e o link "Ver no log". Em ensaio, a
  primeira linha do bloco diz "Ensaio: nada foi gravado." (`text-info`).
- **Vazio (sem pacote):** no lugar das abas, `Cartao` com `Vazio icone={PackageOpen}` "Nenhum pacote encontrado" e o
  texto "O pacote é gerado na VPS a partir da cópia de 15/11 (docs/plano-contas-fase2.md, passos 1.1 e 1.2)."
- **Erro ao ler o pacote:** `Aviso tom="erro"` "Não deu para ler o pacote: <motivo>." (motivo sem caminho do servidor).

**Aba Conflitos** — filtro em pílulas no topo ("Pendentes n", "Resolvidos n", "Todos") e, à direita, "Aceitar
sugestões" (`Botao secundario icone={Wand2}`, só quando houver conflitos de @ pendentes). Lista (`divide-y`), uma linha
por conflito:
- Esquerda: `Selo` do tipo ("E-mail repetido", "@ repetido", "@ inválido", "Já existe no site novo", "Banido no antigo",
  "Sem forma de entrar", "Admin sem papel"), com tom aviso se bloqueia e neutro se só informa.
- Meio: conta em uma linha `font-semibold` ("@joao · jo***@gmail.com · id 3f2a…") e o detalhe em `text-[0.8rem]
  text-ink-soft` ("Igual a @Joao, cadastrado antes").
- Direita (resolução): para @: campo `TextField` 180 px já preenchido com a sugestão + `Botao` "Usar"; para e-mail
  repetido: dois botões "Manter este" / "Pular"; informativos: "Ok, entendi" (`fantasma`). Resolvido: texto
  "Resolvido: @joao2" `text-ok` + "Desfazer" (`fantasma`).
- Celular: a resolução desce para baixo do texto, largura total.
- Vazio: `Vazio icone={CheckCircle2}` "Nenhum conflito pendente".

**Aba Log** — seletor da execução (`select` "Execução: #12 Perfis · ensaio · 29/11 14:05"), lista mono
`font-mono text-[0.8rem]` com hora `HH:mm:ss` em `text-ink-soft`, `Selo` do nível (info neutro, aviso âmbar, erro
vermelho) e a mensagem; filtro "Só avisos e erros". 200 linhas por página com "Mais antigas". Vazio: "Sem registros nesta execução".

**Aba Pacote** — `Tabela`: Tabela de origem, Etapa, Linhas, Colunas (número; ao tocar, mostra os nomes em `<details>`).
Rodapé: "Fotos de perfil: 175 arquivos, 36 MB". Mostra também o `idPacote` em `font-mono text-[0.75rem]`.

**Celular (375 px):** números em 2 colunas; etapas com o círculo de 28 px, botões em linha cheia abaixo do texto
(`grid grid-cols-2 gap-2`); `Tabela` vira cartões; nada rola para o lado.

### Tela `/admin/users` (lista)

1. `Cabecalho` "Usuários", desc "n contas · m voltaram ao site novo".
2. Barra (`flex flex-col lg:flex-row gap-2`): busca (`<Form method="get">` com `TextField icon={Search}`, placeholder
   "Buscar por @usuário, nome, e-mail ou ID…", envia ao apertar Enter e 400 ms depois de parar de digitar) e `select`
   de ordem ("Cadastro mais recente", "Último acesso", "Nome").
3. Pílulas de filtro (`flex flex-wrap gap-1.5`, `rounded-full border px-3 h-8 text-[0.8rem] font-semibold`; ativa
   `border-brand bg-brand-soft`): Todos · Voltaram · Ainda não voltaram · Só Google · Não confirmados · Suspensos ·
   Desativados · Equipe, cada uma com a contagem em `opacity-60`. Pílulas com 0 somem (menos "Todos" e a ativa).
4. Lista em `Cartao` sem título, `divide-y`, cada linha um `Link` `flex items-center gap-3 px-3 py-3 hover:bg-sunken`:
   avatar 40 px (`rounded-full object-cover`; sem foto, inicial em `bg-brand-soft text-brand`); bloco central com nome
   `font-semibold truncate` + selos (Admin, Moderador, Autor em `info`; Suspenso em `erro`; Desativado neutro; Não
   confirmado em `aviso`) e, embaixo, `@usuario · e-mail · Google/Senha/Google e senha` em `text-[0.8rem] text-ink-soft
   truncate`; à direita (≥ 768 px) "Entrou no site novo há 2 h" ou "Ainda não voltou" (`text-ink-soft`) e `ChevronRight`.
5. Paginação embaixo ("Mostrando 1–25 de 171", Anterior/Próxima), 25 por página, estado na URL (`?q=&filtro=&ordem=&pagina=`).
- Vazio: `Vazio icone={Users}` "Nenhum usuário encontrado" + "Limpar busca". Carregando: é SSR (nada especial; ao
  buscar, a lista fica `opacity-60` durante a navegação).

### Tela `/admin/users/:id` (ficha)

- Link "← Voltar aos usuários" (`text-[0.8rem] font-semibold text-ink-soft`), mantendo a busca.
- **Cabeçalho** (`Cartao`): avatar 64 px, nome `text-[1.4rem] font-extrabold` + selos de papel e de status; linha
  `@usuario · e-mail completo`; linha `text-[0.8rem] text-ink-soft` "Cadastro em 12/03/2025 · último acesso no antigo
  14/11 · no novo: ainda não". À direita, "Ver perfil" (`Botao secundario icone={ExternalLink}`, só com @).
- Grade `lg:grid-cols-2 gap-5`, coluna esquerda:
  - **Conta e acesso** (`icone={KeyRound}`): lista `flex justify-between` — Entra com (Senha / Google / os dois /
    nenhum), E-mail (confirmado em `text-ok` com `CheckCircle2` / não confirmado em `text-warn` com `MailWarning`),
    Sessões ativas (n), Último login. Botões: "Confirmar e-mail" (se não confirmado), "Enviar link de senha" (entrega 5),
    "Encerrar sessões" (se n > 0). Dica embaixo: "Você nunca vê nem define a senha de ninguém."
  - **E-mails enviados** (entrega 5): últimos 10 (tipo, status em selo, data).
  - **Histórico do painel** (`icone={History}`): `admin_log` do alvo, mais recente primeiro (ação, motivo, quem, data).
- Coluna direita:
  - **Papéis** (`icone={UserCog}`): três `Interruptor` — Administrador ("Acesso a todo o painel."), Moderador
    ("Denúncias e comentários."), Autor ("Escreve e publica notícias e artigos."). Dar admin pede `Confirmar`. Na
    própria ficha, o interruptor de admin fica desativado com a dica "Você não pode tirar seu próprio acesso".
  - **Moderação** (`icone={ShieldAlert}`): estado atual em uma linha ("Ativa" `text-ok` / "Suspensa até 05/12 · motivo"
    `text-brand` / "Desativada"); ações: "Advertir" (secundário), "Suspender" (perigo; abre um painel com pílulas 1 · 3 ·
    7 · 30 dias · outro, campo "Motivo" obrigatório até 500 caracteres e o botão "Suspender por 7 dias"), "Desativar"
    (perigo, `Confirmar`), "Reativar" (primário, só quando suspensa/desativada). Lista das sanções (antigas do site
    antigo também), com data e motivo.
  - **Zona de perigo** (entrega 6; `border-brand/40`): "Excluir conta…" abre `Confirmar` com campo "digite EXCLUIR" e
    o texto do efeito (LGPD).
- Toda ação: botão com `ocupado` enquanto envia; sucesso → `Aviso tom="ok"` no topo da ficha por 4 s ("Conta suspensa até
  05/12."); erro → `Aviso tom="erro"` com a mensagem do servidor.
- Celular: uma coluna, na ordem Cabeçalho, Moderação, Conta e acesso, Papéis, Histórico.

### Páginas de conta do site (`/login`, `/esqueci-senha`, `/redefinir-senha`, `/confirmar-email`, `/aceite`)

Todas usam a moldura do `/login` atual (logo, "Anime Profile", "Sua comunidade otaku", cartão de 440 px), extraída para
`app/components/auth/AuthMoldura.tsx` com `{ titulo, subtitulo?, children, rodape? }`.

- **`/login` com o interruptor aberto:** o aviso do topo do cartão muda para tom info (`border-info/30 bg-info-soft`,
  ícone `PartyPopper` em `text-info`): "**Bem-vindo de volta!** Entre com o mesmo e-mail (ou @usuário) e senha do site
  antigo. Entrava com o Google? Use *Criar ou recuperar senha*." Fechado: o aviso de hoje. Abaixo do campo de senha,
  alinhado à direita, o link "Criar ou recuperar senha" (`text-[0.85rem] font-semibold text-link`). Rodapé: "Ainda não
  tem conta? O cadastro de contas novas volta em breve." (até a entrega 8).
- **Mensagens novas** (`Notice tone="erro"`, foco no aviso como hoje):
  - credenciais: "E-mail, usuário ou senha incorretos. Se você entrava com o Google, use Criar ou recuperar senha.";
  - suspenso: "Sua conta está suspensa até 05/12. Motivo: <motivo>." (ícone `Clock`);
  - desativado: "Esta conta está desativada. Fale com contato@animeprofile.com.br.";
  - não confirmado (`tone="info"`): "Falta confirmar seu e-mail. Enviamos um link para jo***@gmail.com.";
  - fechado (`tone="info"`): "As contas da comunidade voltam em breve. O que é seu está guardado.".
- **`/esqueci-senha`:** título "Criar ou recuperar senha", subtítulo "Vale também para quem entrava com o Google."; campo
  E-mail + botão "Enviar link". Depois de enviar, o cartão troca para um estado de sucesso: ícone `MailCheck` 40 px em
  `text-ok`, "Confira seu e-mail", o texto de resposta igual para todos e "Voltar para entrar".
- **`/redefinir-senha`:** título "Escolha sua senha"; "Nova senha" e "Repetir a senha" (`PasswordField`), dica "8 ou mais
  caracteres"; botão "Salvar e entrar". Link vencido/usado: estado de erro com `LinkIcon` em `text-brand`, "Este link
  venceu ou já foi usado." e o botão "Pedir outro link".
- **`/confirmar-email`:** sucesso (`CheckCircle2` `text-ok`, "E-mail confirmado", botão "Entrar") ou o mesmo estado de link vencido.
- **`/aceite`:** título "O Anime Profile mudou de casa"; lista de 3 itens com ícones 18 px em `text-brand`:
  `KeyRound` "Sua conta e sua senha são as mesmas.", `Archive` "O que você tinha em 15/11 está guardado (moedas,
  figurinhas, conquistas) e volta aos poucos.", `FileText` "Os Termos de Uso e a Política de Privacidade foram
  atualizados para o site novo." (links). Botão "Aceitar e continuar" (principal, largura total) e, embaixo, "Sair"
  (`text-ink-soft underline`).

### Perfil (`/u/:username`) e configurações

- **Direção:** perfil limpo, como cartão de visita: capa, avatar grande, nome, @ e "Membro desde". Sem abas vazias:
  Progresso, Conquistas, Álbum e Quarto voltam com as fases D a F.
- **Estrutura (largura da coluna de conteúdo, `max-w-[1080px] mx-auto px-4`):**
  1. Capa: `h-[140px] sm:h-[200px] lg:h-[240px] rounded-[18px] overflow-hidden`, imagem `object-cover`; sem capa:
     `bg-night` com `bg-[radial-gradient(70%_90%_at_85%_0%,color-mix(in_oklab,var(--brand)_35%,transparent),transparent)]`.
  2. Linha do avatar: avatar `size-[88px] sm:size-[112px] rounded-full ring-4 ring-paper -mt-11 sm:-mt-14 ml-4 sm:ml-6`
     (sem foto: inicial `text-[2.25rem] font-extrabold` em `bg-brand text-brand-ink`). À direita, na mesma linha,
     "Editar perfil" (`rounded-[9px] border border-line bg-surface h-10 px-4 font-semibold`, ícone `PenLine`), **escondido
     no HTML** e mostrado pelo navegador só quando `/api/eu.id === profile.id` (`data-dono`), para o HTML seguir igual para todos.
  3. Nome `h1 text-[1.75rem] sm:text-[2rem] font-extrabold tracking-[-0.02em]`, selos ("Equipe" para admin/moderador,
     "Autor") ao lado; `@usuario` em `text-ink-soft`; linha `text-[0.9rem] text-ink-soft`: "Membro desde mar. 2025 ·
     **12** seguidores · **8** seguindo".
  4. Grade `lg:grid-cols-[1fr_320px] gap-5 mt-6`:
     - Esquerda: cartão **Sobre** (`rounded-[14px] border border-line bg-surface p-5`): bio com quebras de linha
       (`whitespace-pre-line`, links sem `href`); abaixo, lista com ícones 16 px em `text-ink-soft`: `Cake` aniversário
       (só dia e mês), `MapPin` local. Sem nada: "Ainda sem bio." em `text-ink-soft`.
     - Direita: cartão **Blog** (só se houver posts: "n posts no blog" + "Ver posts" para `/blog/u/:username`) e cartão
       **Guardado do site antigo**, também escondido no HTML e mostrado só ao dono: ícone `Archive` em `bg-brand-soft
       text-brand`, título "Seu inventário está guardado", texto "AP Coins, Rubis, figurinhas, molduras e conquistas de
       15/11 voltam quando a loja e o álbum reabrirem.".
  - Celular: tudo em uma coluna; "Editar perfil" vira só o ícone (`size-10`, `aria-label`).
- **`/configuracoes`:** `max-w-[760px]`, título "Configurações", `Abas` Perfil · Conta (as mesmas do painel, sublinhado).
  - Perfil: linha da foto (avatar 88 px + "Trocar foto" secundário + "Remover" fantasma; enviando: avatar com véu e
    `Loader2`), capa (prévia `aspect-[16/5] rounded-xl` + "Trocar capa"), campos `TextField` Nome (60), @usuário (prefixo
    "@" fixo, ajuda "3 a 20 letras minúsculas, números, _ ou ."; erro "Esse @ já está em uso"), Bio (`TextArea` 500 com
    contador "120/500"), Aniversário (`type="date"`), Local (80). Botão "Salvar" principal à direita; sucesso: `Notice
    tone="ok"` "Perfil salvo." no topo.
  - Conta: cartão "E-mail" (endereço + selo confirmado); cartão "Senha" ("Senha atual", "Nova senha", "Repetir"; quem
    não tem senha vê só "Criar senha" que manda o link); cartão "Aparelhos" ("Conectado em 2 aparelhos" + lista curta
    com o navegador e "último uso" + "Sair dos outros aparelhos"); cartão "Excluir conta" com borda `border-brand/40`,
    texto do efeito e o botão perigo que abre a confirmação "digite EXCLUIR".

### Critério de pronto (visual)

- Importação em 1440 px: o aviso âmbar (se houver conflito) é a primeira coisa abaixo do título; um único bloco escuro
  (Contas importadas); etapas com a linha vertical e os círculos; os botões "Importar" desativados mostram o motivo ao
  passar o mouse. Em 375 px: números 2×2, botões das etapas em linha cheia, `Tabela` como cartões, nenhuma rolagem lateral.
- Usuários em 1440 e 375 px: busca + pílulas + lista; a coluna de último acesso some abaixo de 768 px; selos não quebram o nome.
- Ficha: na própria conta, o interruptor de admin está travado com a dica.
- `/login` aberto e fechado, `/esqueci-senha`, `/redefinir-senha` (normal e vencido), `/aceite`: claro e escuro, 375 e 1440 px.
- `/u/:username` sem capa e com capa; "Editar perfil" e "Guardado" só aparecem para o dono, depois de carregar, sem
  piscar o layout (o espaço do botão existe no HTML com `invisible`, não `hidden`).

## Riscos e cuidados

- **Cache (o mais importante):** página pública nunca chama `getViewer` nem lê cookie no `loader`. Toda rota de conta
  entra na regex `no-store` do passo 4.7 **antes** de ganhar `loader` com sessão. `/u/:username` é pública: o que depende
  de quem olha (Editar, Guardado) é decidido no navegador. Teste `contas-cache` trava isso.
- **Rotas:** `loader` usa `routePath(request)` para o caminho (o `.data` da navegação por clique); `searchParams` só para a busca.
- **E-mails duplicados:** o Supabase já garante e-mail único, mas maiúsculas e espaços podem gerar duplicatas no
  MySQL (colação sem distinção de maiúsculas). O ensaio mostra e bloqueia; nada é importado com dúvida.
- **Usuários Google sem senha (~107):** até a entrega 9, só entram criando senha pelo e-mail. Se o e-mail da conta
  Google não recebe (raro), o suporte é "Enviar link de senha" na ficha. A mensagem de erro do login sempre lembra o caminho.
- **Enumeração de contas:** login e "esqueci a senha" respondem igual exista a conta ou não; "suspenso", "desativado" e
  "fechado" só aparecem depois da senha certa.
- **Zoho:** cota de envio por hora/dia; por isso o aviso em lotes. E-mail de senha e confirmação tem prioridade (não
  passa pela fila). Se `SMTP_PASSWORD` faltar, o "esqueci a senha" diz "Não conseguimos enviar agora. Tente mais tarde." e loga.
- **LGPD:**
  - Minimização: não vêm telefone, metadados do Google além de nome e foto, IP e navegador dos consentimentos, sessões antigas.
  - O pacote fica fora do repositório e fora do `/media`, pasta `700` montada só leitura; logs e tela nunca mostram e-mail
    inteiro, hash ou senha (e-mail inteiro só na ficha do usuário, para o admin). Nada de dado real em `tests/fixtures`.
  - Apagar o pacote e o `.backup` da VPS no prazo da pergunta 8 (`rm -rf` + conferir `ls`); o `.backup` do PC segue a
    regra da virada parcial (apagar 30 dias depois da fase E estável).
  - O backup diário do banco na VPS passa a ter dados pessoais (já era esperado); não copiar para fora da VPS.
  - Excluir conta (pessoa ou admin) precisa existir na abertura (entrega 6). `suppressed_emails` é respeitado em todo aviso.
  - Política de Privacidade e Cookies atualizadas (contas, `ap_session` essencial, `ap_logado` essencial) antes da abertura.
- **Admin das variáveis:** se o dono não tiver o papel `admin` no dump, o conflito `admin_ausente` resolve; até lá, o
  acesso de emergência continua. Tirar as variáveis `ADMIN_*` 30 dias depois da abertura (passo de limpeza no README).
- **Limites:** o limite global de 30 da fase 1 **tem de sair** na entrega 4; senão a abertura trava o login de todos.
- **Polling da importação:** a rota de estado é `no-store` e protegida por `requireAdmin`; a execução segue mesmo se a
  aba fechar. Um deploy no meio mata a execução: a trava de 15 min marca como "interrompida" e a transação já foi
  desfeita pelo banco (nada fica pela metade).
- **MariaDB:** JSON como texto (sem `CAST(? AS JSON)`); `ON DUPLICATE KEY UPDATE col = VALUES(col)` funciona nos dois.
- **Migrations:** imutáveis depois de aplicadas; por isso o passo 1.3 confirma as colunas antes de escrever 016 e 017.
  Elas rodam sozinhas no deploy (o Claude confere em `schema_migrations` e no log do Coolify).
- **Repositório público:** antes de cada commit, `git status` só com `app/`, `db/`, `scripts/`, `tests/`, `docs/`,
  `public/` e arquivos já conhecidos da raiz. O pacote nunca passa pela pasta do repositório.
- **Rollback:** cada entrega é um commit; o interruptor fechado desfaz a abertura sem deploy. As tabelas novas não
  atrapalham nada se o código voltar.

## Como verificar

**Local**
- `npm run typecheck`, `npm test`, `npm run build` passam em cada entrega.
- Com o pacote de teste (`IMPORT_DIR=tests/fixtures/pacote-mini`): ensaio de Contas e Perfis mostra os números do
  fixture, não grava nada (`SELECT COUNT(*) FROM users` = 0), importa, roda de novo sem mudar nada.
- Entrar com um usuário do fixture (senha bcrypt) → a senha vira `scrypt:` no banco; sair; entrar de novo.
- `curl -sI localhost:3000/` sem `set-cookie` e com `s-maxage=60`; `curl -sI localhost:3000/perfil` com `no-store`;
  `curl -sI localhost:3000/u/<algum>` sem `set-cookie`.

**Produção**
- Entrega 1: `/admin/importacao` mostra 171 em `auth.users`; `/data/importacao` não é servido por nenhuma URL.
- Entrega 2: depois de importar, `SELECT COUNT(*) FROM users` = 171 − puladas; `user_identities` = identidades Google;
  fotos em `/media/perfil/` abrem.
- Entrega 4: o dono entra com a **própria conta importada** (e-mail ou @) e a senha do site antigo; vê o avatar no topo,
  "Administração" e o `/admin`. Com o interruptor fechado, uma conta comum de teste recebe "voltam em breve".
- Entrega 5: "Criar ou recuperar senha" chega no e-mail (Zoho), link entra; `email_log` com `enviado`.
- Entrega 7: logins por hora e erros por motivo nas primeiras 48 h; nenhum 5xx no log; visitas da equipe continuam fora do contador.

## Perguntas em aberto (para o dono)

Cada uma tem a resposta recomendada; sem resposta, o Claude segue com ela. As marcadas **(bloqueia a abertura)**
precisam de resposta antes da entrega 7.

1. **Abrir as contas antes de terminar as telas de logado?** Em 19/11 a decisão foi construir tudo antes de importar as
   contas. Com gente esperando, **recomendado: abrir já** (entrar, perfil, configurações); o que não existe segue com
   "volta em breve". **(bloqueia a abertura)**
2. **Quem entrava pelo Google (~107 pessoas):** **recomendado:** na abertura, entram criando uma senha pelo e-mail, e você
   cria o cliente OAuth do Google agora para a entrega 9 vir logo depois. Alternativa: esperar o Google para abrir.
   **(bloqueia a abertura)**
3. **Cadastro de contas novas:** **recomendado:** só depois da abertura, com Turnstile e a tela Segurança (entrega 8);
   a abertura é só para quem já tinha conta.
4. **Aceite dos Termos novos no primeiro login:** **recomendado: obrigatório**, com a tela `/aceite` (texto para você
   aprovar). **(bloqueia a abertura)**
5. **Perfis `/u/:username` no Google:** **recomendado: `noindex` por enquanto** (são poucas páginas, finas, e é dado de
   pessoas); reavaliar quando o perfil tiver conteúdo.
6. **Saldos no perfil antes da fase D:** **recomendado: só o texto "seu inventário está guardado"**, sem números (os
   números exigiriam adiantar as tabelas da economia). Alternativa: importar os saldos já, só para mostrar.
7. **E-mail avisando os 171 que as contas voltaram:** **recomendado: sim**, em lotes de 20 a cada 10 min, só para e-mails
   confirmados e fora da lista de descadastro, com o texto aprovado por você. **(bloqueia a abertura)**
8. **Por quanto tempo o pacote fica na VPS:** **recomendado: apagar 7 dias depois da abertura** e gerar de novo quando a
   fase D começar (o dump continua no seu PC).
9. **Login pelas variáveis `ADMIN_*`:** **recomendado: manter 30 dias como emergência** depois da abertura e então tirar.
10. **Fotos de perfil que vinham do Google:** **recomendado: baixar e guardar uma cópia** na importação (sem depender do
    Google); se falhar, fica sem foto.
11. **Contas que nunca confirmaram o e-mail no antigo:** **recomendado: importar todas**; ao entrar com a senha certa,
    recebem o link de confirmação.
12. **Limite de tentativas:** **recomendado: 10 erros por IP e 8 por conta em 15 minutos, sem limite global.**

## Colunas do dump

(Preencher no passo 1.3, só com nomes de colunas, sem nenhum valor.)
