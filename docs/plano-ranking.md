# Plano: página de Ranking (`/ranking`)

Criado em 2026-12-17. Referência visual: `animeprofile-old/src/routes/ranking.tsx` (feito parecido, adaptado ao site novo).

## O que entra

- **Três rankings:** XP, Check-in e Colecionador (poder da coleção de figurinhas, a mesma regra do quadro de `/figurinhas`).
  "Conquistas" do antigo fica de fora porque o site novo não tem conquistas.
- **Períodos:** Semana (padrão), Mês e Geral. A semana começa na segunda-feira e o mês no dia 1, os dois na hora da virada do
  check-in (a mesma das missões). Colecionador só tem Geral.
  - XP da semana/mês: soma do XP ganho no período (`wallet_ledger`, moeda `xp`, sem lançamentos do admin). XP geral: `wallets.xp`.
  - Check-in da semana/mês: quantos check-ins no período. Geral: a sequência atual (só vale se o último check-in foi hoje ou ontem).
- **Quem:** Todos ou Quem eu sigo (este só com "Seguir e amigos" aberto para a pessoa).
- **Tela:** título, 4 números (no ranking, líder, sua posição, quanto falta para passar o de cima), filtros, pódio do 1º ao 3º,
  lista do 4º ao 100º com busca, a sua linha no fim quando você está fora do Top 100, e 3 atalhos (check-in, missões, figurinhas).
- Moldura, cor do nome e emblema aparecem como no perfil (só os recursos de personalização abertos).
- Entra no ranking quem tem @, conta ativa, sem banimento e valor maior que zero.
- Visitante sem conta vê o ranking e o convite para entrar. A página é `noindex` e `no-store`.
- Filtros no endereço (`?m=xp&p=semana&q=seguindo`), para os links funcionarem sem JavaScript.
- Lista do Top 100 em cache de 60 s por combinação; a posição de quem vê é calculada na hora.
- Migration 064: índice `(currency, created_at)` no `wallet_ledger`, para a soma da semana não varrer o extrato inteiro.

## O que fica para depois

- Setas de subiu/caiu desde ontem (precisa guardar uma foto diária do ranking).
- Prêmio semanal em AP para o Top 10 (decisão de economia: ver perguntas).

## Fatias

1. Regras puras (`app/lib/ranking.ts`) + servidor (`app/server/ranking/ranking.server.ts`) + migration 064 + testes.
2. Tela (`app/routes/ranking.tsx`, `app/components/ranking/RankingTela.tsx`), sistema com `telaExiste`, menu sem "em breve", no-store.
3. Docs e o dono liga "Para mim" em `/admin/sistemas`, confere e abre "Para todos".

## Perguntas (sem resposta, valem as recomendadas)

1. Período padrão: **Semana** (recomendado: quem chegou agora consegue competir com quem trouxe XP do site antigo) ou Geral?
2. Prêmio semanal em AP para o Top 10 de XP, como no antigo (1.500 / 1.000 / 700 / 300)? Recomendado: **ainda não**; ver primeiro
   quanta gente usa e então decidir valores que caibam no orçamento de AP.
3. Equipe (admin) aparece no ranking? Recomendado: **sim**, como no antigo.
4. Opção no perfil para não aparecer no ranking? Recomendado: **não por enquanto**.
