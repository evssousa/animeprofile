-- Mais missões com o que o site já tem (docs/plano-missoes.md, "mais missões"). Só dados: INSERT IGNORE, repetir não duplica.
-- Orçamento: diárias 140 de 150 AP/dia e 100 de 120 XP/dia (com o bônus); semanais 400 de 400 AP.
INSERT IGNORE INTO missions (code, event, period, target, coins, xp, title, description, route, sort_order, is_active, legacy_code) VALUES
  ('d_pacote_1', 'abrir_pacote', 'diaria', 1, 15, 10, 'Abra 1 pacote de figurinhas', 'Qualquer pacote vale.', '/figurinhas', 40, 1, NULL),
  ('d_salvar_1', 'salvar_item', 'diaria', 1, 10, 5, 'Salve 1 matéria para ler depois', 'Use o marcador numa notícia, artigo ou post.', '/noticias', 45, 1, NULL),
  ('s_salvar_5', 'salvar_item', 'semanal', 5, 40, 20, 'Salve 5 matérias na semana', 'Monte a sua lista de leitura.', '/noticias', 70, 1, NULL),

  ('u_pacote_1', 'abrir_pacote', 'unica', 1, 30, 15, 'Abra seu primeiro pacote', 'Comece a sua coleção de figurinhas.', '/figurinhas', 100, 1, NULL),
  ('u_pacote_25', 'abrir_pacote', 'unica', 25, 120, 60, 'Abra 25 pacotes de figurinhas', 'Para quem não para de colecionar.', '/figurinhas', 110, 1, NULL),
  ('u_comentar_1', 'comentar', 'unica', 1, 30, 15, 'Faça seu primeiro comentário', 'Dê a sua opinião numa notícia ou artigo.', '/noticias', 120, 1, NULL),
  ('u_comentar_25', 'comentar', 'unica', 25, 120, 60, 'Faça 25 comentários', 'Quem comenta faz o site mais vivo.', '/noticias', 130, 1, NULL),
  ('u_curtir_com_10', 'curtir_comentario', 'unica', 10, 40, 20, 'Curta 10 comentários', 'Dê um apoio a quem escreve.', '/noticias', 140, 1, NULL),
  ('u_ler_25', 'ler_materia', 'unica', 25, 80, 40, 'Leia 25 matérias', 'Cada matéria conta uma vez por dia.', '/noticias', 150, 1, NULL),
  ('u_ler_100', 'ler_materia', 'unica', 100, 250, 120, 'Leia 100 matérias', 'Um leitor de verdade.', '/noticias', 160, 1, NULL),
  ('u_quiz_10', 'fazer_quiz', 'unica', 10, 100, 50, 'Termine 10 quizzes', 'Descubra quanto você sabe.', '/quiz', 170, 1, NULL),
  ('u_curtir_10', 'curtir_blog', 'unica', 10, 60, 30, 'Curta 10 posts do blog', 'Apoie a comunidade.', '/blog', 180, 1, NULL),
  ('u_seguir_3', 'seguir_autor', 'unica', 3, 50, 25, 'Siga 3 autores do blog', 'Acompanhe quem escreve do seu jeito.', '/blog', 190, 1, NULL),
  ('u_blog_5', 'publicar_blog', 'unica', 5, 200, 100, 'Publique 5 posts no blog', 'Escreva sobre o que você ama.', '/blog/editor', 200, 1, NULL),
  ('u_salvar_1', 'salvar_item', 'unica', 1, 20, 10, 'Salve sua primeira matéria', 'Guarde para ler depois.', '/noticias', 210, 1, NULL),
  ('u_salvar_25', 'salvar_item', 'unica', 25, 100, 50, 'Salve 25 matérias', 'Uma biblioteca só sua.', '/salvos', 220, 1, NULL),
  ('u_checkin_30', 'check_in', 'unica', 30, 150, 80, 'Faça 30 check-ins', 'Dias de check-in no total, não precisam ser seguidos.', '/check-in', 230, 1, NULL),
  ('u_checkin_100', 'check_in', 'unica', 100, 400, 150, 'Faça 100 check-ins', 'Presença de veterano.', '/check-in', 240, 1, NULL),
  ('u_seq_7', 'sequencia', 'unica', 7, 100, 50, 'Faça uma sequência de 7 dias', 'Vale o seu recorde de check-in.', '/check-in', 250, 1, NULL),
  ('u_seq_14', 'sequencia', 'unica', 14, 180, 80, 'Faça uma sequência de 14 dias', 'Duas semanas sem faltar.', '/check-in', 260, 1, NULL),
  ('u_seq_60', 'sequencia', 'unica', 60, 500, 150, 'Faça uma sequência de 60 dias', 'Dois meses seguidos.', '/check-in', 270, 1, NULL),
  ('u_nivel_3', 'nivel', 'unica', 3, 60, 0, 'Chegue ao nível 3', 'Os primeiros passos.', '/check-in', 280, 1, NULL),
  ('u_nivel_15', 'nivel', 'unica', 15, 700, 0, 'Chegue ao nível 15', 'Muita estrada.', '/check-in', 290, 1, NULL),
  ('u_nivel_20', 'nivel', 'unica', 20, 1000, 0, 'Chegue ao nível 20', 'Para lendas do site.', '/check-in', 300, 1, NULL),
  ('u_loja_5', 'comprar_loja', 'unica', 5, 120, 60, 'Compre 5 itens na Loja', 'Deixe o seu perfil com a sua cara.', '/loja', 310, 1, NULL);
