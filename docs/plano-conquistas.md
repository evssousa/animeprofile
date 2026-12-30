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

## Não são entregues
- Secretas (`is_secret`), à espera da decisão do dono.
- Independência (compartilhar), "Divulgador" e Natal (ajudar quartos): o site não registra essas ações.
- "Bem-vindo", "Explorador", leituras do blog, "Pena de Ouro", "Casa cheia", recrutamento e as legadas (Fundador, Postador do Feed).
- As de `TIPOS_OCULTOS`.
