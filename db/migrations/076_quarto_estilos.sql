-- Estilos do quarto (pisos, papéis, clima, tamanho e conjuntos prontos): a posse fica em world_unlocks (075). Aqui, só as missões.
INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('u_estilo_1', 'comprar_estilo', 'unica', 1, 40, 20, 'Dê um estilo novo ao quarto', 'Compre um piso, um papel de parede, um clima ou um quarto maior.', '/quarto/decorar?aba=quarto', 233, 1, NULL),
  ('u_estilo_5', 'comprar_estilo', 'unica', 5, 100, 50, 'Tenha 5 estilos de quarto', 'Cada piso, papel de parede, clima ou tamanho diferente conta uma vez.', '/quarto/decorar?aba=quarto', 234, 1, NULL);
