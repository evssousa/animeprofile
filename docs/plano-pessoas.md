# Pessoas: boas-vindas, página inicial e página própria

Aprovado pelo dono em 2026-12-30, com o protótipo clicável (artifact "Protótipo Pessoas").

## Regras aprovadas

- **Quem combina:** quem ama as mesmas obras. Qualquer temporada conta como a mesma obra (`app/lib/franquia.ts`).
- **Acabou de chegar:** conta confirmada nos últimos 30 dias, **com foto e pelo menos um anime favorito**. Sem ninguém, a aba some.
- **Sair das sugestões:** todo mundo começa aparecendo; Editar perfil → Privacidade → Sugestões de pessoas desliga
  (`profiles.hide_from_suggestions`, migration 088). Vale em todo lugar que sugere gente, inclusive no Quarto e no Feed.
- Nunca aparece quem a pessoa já segue, quem tem bloqueio com ela ou quem só aceita interação de amigos (menos quem já a segue).
- Foto de perfil, com moldura, cor do nome e emblemas; o boneco só sem foto.

## Fatias

1. **Janela de boas-vindas** ✅ (2026-12-30). `/boas-vindas` é a página inicial (`routes/home.tsx`, id próprio, sem anúncio) com a janela
   `components/boas-vindas/BoasVindas.tsx` por cima; dados em `/api/eu/boas-vindas` (`server/social/chegada.server.ts`).
   Três passos: animes (cada toque já grava o favorito), pessoas e por onde começar. "Pular" vai ao passo seguinte. Passo de sistema
   fechado, ou sem ninguém para mostrar, é pulado. `redirect` e `u=1` (o @ foi trocado) continuam valendo.
2. **Bloco na página inicial** ✅ (2026-12-30, `components/home/Pessoas.tsx`, `/api/eu/pessoas`): "Pessoas para conhecer", só para quem entrou, abaixo do "Seu dia" e acima das notícias, com as abas
   "Para você" e "Acabaram de chegar"; o X esconde por 30 dias (`usar-dispensados.ts`).
3. **Página Pessoas** ✅ (2026-12-30, `/pessoas`, `routes/pessoas.tsx`, sistema `amigos`): no menu Comunidade, busca por nome ou @ enquanto
   digita e as duas listas (até 30 cada, 10 de começo). Quem saiu das sugestões ainda é achado pelo nome; quem tem bloqueio, não. Sem conta,
   um convite para entrar. Página da conta: está na lista `no-store` do `server-app.js` (`tests/cache-privado.test.ts` cobra isso das próximas).
