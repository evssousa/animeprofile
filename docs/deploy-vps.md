# Deploy na VPS (Coolify)

Status: ✅ no ar na VPS desde **2026-11-26** (virada às 19:18–19:30 UTC, 16:18–16:30 de Brasília). Antes: Hostinger Cloud
Startup ([deploy-hostinger.md](deploy-hostinger.md), agora histórico). Plano e andamento: [plano-vps.md](plano-vps.md).
A VPS é a mesma do criasite, do respawnou e do vibecoin (base em `criasite/docs/deploy-vps.md`).

| Item | Valor |
|---|---|
| Servidor | VPS Hostinger KVM 1 (1 vCPU, 4 GB, 50 GB, swap 4 GB), Ubuntu 24.04, IPv4 `189.24.17.85` (sem AAAA) |
| Painel | Coolify 4 em `https://painel.midiakest.com.br`. Acesso de emergência: SSH root só por chave (`~/.ssh/criasite_vps`) |
| App | projeto `animeprofile` (uuid `tmztf7cm03hse0xiunvgiirl`) → app `animeprofile` (uuid **`5yepytlhxqhfz9wsi4beomjb`**), build pelo `Dockerfile` da raiz, porta 3000, healthcheck `/robots.txt`, limite 1024 MB |
| Deploy | **auto-deploy a cada push** na `main` (GitHub App `coolify-sites-evssousa`) |
| Domínios | `https://animeprofile.com.br` (principal), `https://www.animeprofile.com.br` (301 para o principal) (o endereço temporário de ensaio saiu em 2026-12-03) |
| SSL | Let's Encrypt pelo Traefik do Coolify, renovação automática |
| CDN | **nenhuma** (o Traefik não guarda cache; segura a carga o cache em memória do app). Reavaliar Cloudflare grátis se a CPU passar de 70% ou o TTFB de 0,8 s (exige trocar os nameservers, inclusive do e-mail) |
| Banco | MariaDB 11.8 compartilhado `mariadb-sites` (container `djg6eojhrivnayhax7ohoszd`, projeto `bancos`), banco e usuário `animeprofile`; `DB_HOST` = nome interno do serviço; sem porta pública. Migrations rodam a cada início do app |
| Imagens | `/srv/sites/animeprofile/media` no servidor → `/data/media` no container (`MEDIA_DIR` no Dockerfile). 3.307 arquivos, 301 MB na virada |
| Versões recentes | JS e CSS dos últimos 7 dias em `_assets`, na mesma pasta das imagens (`versoes.mjs`, a cada início). Não apagar: evita site sem estilo na troca de versão |
| Variáveis | cadastradas no app do Coolify (só `VITE_SITE_URL` como build). Cópia local do dono em `projetos\_segredos\animeprofile-vps.env`. `CRON_TOKEN` novo (também no `sites.json` do escritório) |
| Tarefa | Scheduled Task `tick`, `*/5 * * * *`: `sh -c 'curl -fsS -m 50 -H "x-cron-token: $CRON_TOKEN" http://127.0.0.1:3000/api/cron/tick'`. Os horários das tarefas ficam no código (`app/server/cron/jobs.server.ts`, horário de Brasília) |
| Backup | banco: todos os bancos do `mariadb-sites`, diário `30 6 * * *` UTC, 14 cópias locais |
| E-mail | Zoho Mail desde 2026-11-26; em uso pelo dono (confirmado em 2026-12-03). MX, SPF e DKIM do Zoho na zona |

## Rótulos do proxy (atenção)

Os redirecionamentos do Coolify saem como 302 e o middleware `redirect-to-https` é compartilhado por todos os apps da VPS.
O app usa **rótulos próprios** (gerenciamento automático desligado) com `permanent=true` no `to-non-www` e no
`redirect-to-https`. Se um app declarar o middleware sem `permanent=true`, **todo http da VPS dá 503**. Para trocar
domínio: ligar "Readonly labels", salvar o domínio, deixar o Coolify gerar os rótulos, aplicar de novo as duas linhas
`permanent=true`, desligar o automático e fazer deploy. Conferir `curl -s -o /dev/null -w '%{http_code}' http://criasite.app/x` → 301.

**Deploy sem certificado provisório (lição 14 de `criasite/docs/migracao-vps.md`, 2026-11-27):** num deploy, o container
antigo e o novo ficam no ar juntos por alguns minutos. Se um roteador com o **mesmo nome** tem configuração diferente nos
dois (regra, middlewares, TLS), o Traefik descarta o roteador e o site responde com o certificado provisório do Traefik
("não seguro") até o antigo sair (~4 min). Deploy comum (rótulos iguais) não tem esse problema (medido em 27/11: zero
segundos). Tirar um domínio só apaga roteadores e é seguro. Para **mudar** um roteador existente, dar a ele um nome novo
(ex.: `https-0-<uuid>` → `https-0b-<uuid>`, junto com o `service`), para os dois conviverem durante o deploy.

## Comandos úteis (SSH)

- Logs do app: `docker logs --since 1h $(docker ps -qf name=5yepytlhxqhfz9wsi4beomjb)`
- Status do robô: `docker exec <container> sh -c 'curl -s -H "x-cron-token: $CRON_TOKEN" http://127.0.0.1:3000/api/cron/status'`
- Rodar uma tarefa: `.../api/cron/run?nome=<tarefa>&wait=1`
- SQL: `docker exec -it djg6eojhrivnayhax7ohoszd sh -c 'mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" animeprofile'`
- Variável nova só entra no container com **deploy** (o `docker restart` não basta).

## Proxy e IP do visitante (conferido em 2026-12-17)

O Traefik do Coolify não usa `forwardedHeaders.insecure` nem `trustedIPs`: o `X-Forwarded-For` mandado pelo visitante é
descartado, então os limites por rede (login e cadastro) valem. Se isso mudar (ex.: CDN na frente), rever `clientIp`.

## Painel da agência (Mídia Kest)

Desde 2026-12-19, `painel-midiakest.mjs` pergunta a cada minuto ao painel da Mídia Kest se o site pode ficar no ar e manda a contagem de
páginas abertas. Variáveis no Coolify: `MIDIAKEST_URL` e `MIDIAKEST_CHAVE`; sem elas, não faz nada. Sem mensalidade, o site só sai do ar se o dono
tirar em `/admin/sites` do painel. Os avisos do Mercado Pago (`/api/public/payments/`) continuam respondendo. Se o painel cair, o site fica como estava. Detalhes: `midiakest/docs/ecossistema.md`.
