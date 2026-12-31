# Conquistas: entrega automática

Religadas em 2026-12-30 (sim do dono). O site novo mostrava as conquistas do site antigo, mas não entregava nenhuma nova.

## Como funciona
- A tarefa `conquistas` do cron passa a cada 10 minutos (`server/perfil/entrega-conquistas.server.ts`), conta o que cada pessoa já fez e
  entrega o que falta em `user_achievements`, com **um** aviso no sino por pessoa, por passagem (`type = 'conquista'`).
- Vale para quem já entrou no site novo (`last_login_at`). O que a pessoa já tinha cumprido entra na primeira passagem.
- **Não paga AP nem XP:** as Missões já pagam pelas mesmas ações, e os valores antigos (até 20.000 AP) valeriam vários itens da Loja.
  `coin_reward` e `xp_reward` seguem no catálogo, sem uso.
- Conquista entregue não sai mais, mesmo que o número caia.
- Sistema fechado em `/admin/sistemas` não entrega; Missões fechado para tudo.

## De onde sai cada número
`CONTADORES` (um por `requirement_type`) e `ACOES_EVENTO` (emblemas de data). Para conquista nova: linha em `achievements` e, se o tipo for
novo, um contador.
- **Leituras:** `mission_events` é limpa aos 35 dias; a limpeza soma antes em `achievement_counters` (migration 092). Quem ganhou "Leu N
  notícias" no site antigo parte de N.
- **Emblemas de data** (`event_achievement_calendar`, `lib/perfil/eventos.ts`): conferidos no dia e nos 2 seguintes. Dia das Mães e Black
  Friday são calculados por ano. Check-in vale pelo carimbo ou pelo relógio (a virada é ao meio-dia).

## Tarefas dos emblemas de data (migration 095)
Só com sistemas abertos; o texto do perfil não cita a tarefa, para valer também a quem ganhou no site antigo.

| Emblema | Data | Tarefa |
|---|---|---|
| Ano Novo | 01/01 | check-in |
| Heroínas | 08/03 | favoritar 3 animes |
| White Day | 14/03 | abrir 1 pacote |
| Golden Week | 29/04 a 05/05 | 7 check-ins |
| Mães | 2º domingo de maio | 1 comentário |
| Namorados | 12/06 | interagir com 2 pessoas no Quarto |
| Festa Junina | 24/06 | terminar 2 quizzes |
| Amigo | 20/07 | seguir 3 pessoas |
| Independência | 07/09 | ler 3 notícias |
| Halloween | 31/10 | check-in |
| Black Friday | sexta depois da 4ª quinta de novembro | ler 5 notícias |
| Anime BR | 15/12 | seguir 3 pessoas |
| Natal | 24 e 25/12 | interagir com 2 pessoas no Quarto |
| Réveillon | 31/12 | check-in |

Para trocar: `activity` e `threshold` em `event_achievement_calendar`, e o sistema em `SISTEMA_DO_TIPO`.

## A página `/conquistas`
Sistema `missoes`; no-store e noindex. Dados em `server/perfil/pagina-conquistas.server.ts`, regras em `lib/perfil/trilhas.ts`, telas em
`components/conquistas/`.
- **Mesmas contagens da rotina:** `CONTADORES` e `ACOES_EVENTO` aceitam o id de uma pessoa. Cumprida e ainda não entregue = "Chegando".
- **Trilhas** por `requirement_type`; tipo sem trilha cai em "Avulsas". Tipo novo: acrescentar em `TRILHAS` e o texto em `COMO`.
- **Relíquia:** a pessoa tem, mas não dá mais para ganhar (ex.: Fundador). Aparece só para ela e não conta no total.
- **"Quase lá":** as 3 com maior parte cumprida (30% ou mais). Sem três assim, vira "Comece por aqui".
- **Emblemas de data:** `proximaJanela` dá a próxima vez. `available_from` do catálogo também vale: a trava antiga do Réveillon (só das 23h
  em diante) saiu na migration 093.
- Secretas não aparecem.

## Não são entregues
- Secretas (`is_secret`), à espera da decisão do dono.
- "Divulgador": o site não registra compartilhamentos.
- "Bem-vindo", "Explorador", leituras do blog, "Pena de Ouro", "Casa cheia", recrutamento e as legadas (Fundador, Postador do Feed).
- As de `TIPOS_OCULTOS`.
