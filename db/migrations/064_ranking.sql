-- 064: Ranking (docs/plano-ranking.md). Índice para somar o XP da semana e do mês sem varrer o extrato inteiro.
ALTER TABLE wallet_ledger ADD KEY wallet_ledger_moeda_data (currency, created_at);
